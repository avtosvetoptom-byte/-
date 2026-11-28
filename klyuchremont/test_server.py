import unittest, subprocess, tempfile, os, sys, json, time, socket
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from pathlib import Path
class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory()
        with socket.socket() as s:
            s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
        cls.base=f'http://127.0.0.1:{port}'
        cls.process=subprocess.Popen([sys.executable,str(Path(__file__).with_name('server.py'))],env={**os.environ,'PORT':str(port),'KR_DATA_DIR':cls.tmp.name,'KR_ADMIN_TOKEN':'test-only-token'},stdout=subprocess.PIPE)
        cls.process.stdout.readline()
    @classmethod
    def tearDownClass(cls):
        cls.process.terminate();cls.process.wait();cls.process.stdout.close();cls.tmp.cleanup()
    def req(self,path,data=None,token=None):
        headers={'Content-Type':'application/json'}
        if token: headers['Authorization']='Bearer '+token
        r=Request(self.base+path,data=json.dumps(data).encode() if data is not None else None,headers=headers)
        try:
            with urlopen(r,timeout=5) as response: return response.status,response.read()
        except HTTPError as e: return e.code,e.read()
    def test_flow(self):
        for path in ['/','/app.js','/style.css','/admin','/privacy.html','/images/hero.jpg',
                     '/favicon.ico','/apple-touch-icon.png','/images/og-cover.jpg',
                     '/images/hero-1200.webp','/images/hero-800.webp',
                     '/images/project-kitchen-600.webp','/images/project-bedroom-600.webp']:
            self.assertEqual(self.req(path)[0],200)
        code,body=self.req('/')
        self.assertIn(b'og:image',body)
        self.assertIn(b'hero-1200.webp',body)
        self.assertNotIn(b'<script>alert(1)</script>',body)
        self.assertEqual(self.req('/api/leads')[0],401)
        # SEO-файлы и абсолютный og:image за прокси
        # За nginx лимит считается по X-Real-IP, а не по адресу прокси
        import urllib.request as uu
        def post_lead(real_ip):
            rq=uu.Request(self.base+'/api/leads',
                          data=json.dumps({'name':'Клиент','phone':'+7 999 111-22-33','area':40,
                                           'package':'cosmetic','consent':True}).encode(),
                          headers={'Content-Type':'application/json','X-Real-IP':real_ip})
            try:
                with uu.urlopen(rq,timeout=5) as resp: return resp.status
            except HTTPError as e: return e.code
        self.assertEqual(post_lead('203.0.113.10'),201)
        for path in ['/robots.txt','/sitemap.xml']:
            self.assertEqual(self.req(path)[0],200)
        import urllib.request as u
        r=u.Request(self.base+'/',headers={'X-Forwarded-Proto':'https','Host':'klyuchremont-samara.ru'})
        with u.urlopen(r,timeout=5) as response:
            html=response.read().decode()
        self.assertIn('https://klyuchremont-samara.ru/images/og-cover.jpg',html)
        self.assertIn('application/ld+json',html)
        self.assertEqual(self.req('/data/leads.sqlite3')[0],404)
        self.assertEqual(self.req('/healthz'),(200,b'ok'))
        self.assertEqual(self.req('/api/leads',{'name':'x'})[0],400)
        data={'name':'Тестовый клиент','phone':'+7 999 123-45-67','message':'<script>alert(1)</script>','area':54,'package':'capital','design':True,'consent':True,'source':'avito','calltime':'evening'}
        code,body=self.req('/api/leads',data); self.assertEqual(code,201)
        result=json.loads(body); self.assertEqual(result['estimate'],567000)
        code,body=self.req('/api/leads',token='test-only-token');self.assertEqual(code,200)
        lead=[x for x in json.loads(body)['leads'] if x['id']==result['id']][0]
        # источник заявки и пожелание по времени звонка
        self.assertEqual(lead['source'],'avito')
        self.assertIn('17:00',lead['message'])
        self.assertEqual(self.req('/api/status',{'id':lead['id'],'status':'done'},'test-only-token')[0],200)
        self.assertEqual(self.req('/api/status',{'id':lead['id'],'status':'invalid'},'test-only-token')[0],400)
        self.assertEqual(self.req('/api/leads',{**data,'consent':False})[0],400)
        for _ in range(4):self.assertEqual(self.req('/api/leads',data)[0],201)
        self.assertEqual(self.req('/api/leads',data)[0],429)
if __name__=='__main__': unittest.main()
