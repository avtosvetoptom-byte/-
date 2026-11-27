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
        for path in ['/','/app.js','/style.css','/admin','/privacy.html','/images/hero.jpg']:
            self.assertEqual(self.req(path)[0],200)
        self.assertEqual(self.req('/api/leads')[0],401)
        self.assertEqual(self.req('/data/leads.sqlite3')[0],404)
        self.assertEqual(self.req('/api/leads',{'name':'x'})[0],400)
        data={'name':'Тестовый клиент','phone':'+7 999 123-45-67','message':'<script>alert(1)</script>','area':54,'package':'capital','design':True,'consent':True}
        code,body=self.req('/api/leads',data); self.assertEqual(code,201)
        result=json.loads(body); self.assertEqual(result['estimate'],1053000)
        code,body=self.req('/api/leads',token='test-only-token');self.assertEqual(code,200)
        lead=json.loads(body)['leads'][0]; self.assertEqual(lead['id'],result['id'])
        self.assertEqual(self.req('/api/status',{'id':lead['id'],'status':'done'},'test-only-token')[0],200)
        self.assertEqual(self.req('/api/status',{'id':lead['id'],'status':'invalid'},'test-only-token')[0],400)
        self.assertEqual(self.req('/api/leads',{**data,'consent':False})[0],400)
        for _ in range(4):self.assertEqual(self.req('/api/leads',data)[0],201)
        self.assertEqual(self.req('/api/leads',data)[0],429)
if __name__=='__main__': unittest.main()
