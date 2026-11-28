"""КлючРемонт: стандартная библиотека Python, SQLite, без внешних зависимостей."""
import os, json, sqlite3, secrets, hashlib, hmac, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get('KR_DATA_DIR', str(ROOT / 'data')))
DATA.mkdir(parents=True, exist_ok=True)
DB = DATA / 'leads.sqlite3'
ADMIN = os.environ.get('KR_ADMIN_TOKEN', '')
SALT = os.environ.get('KR_RATE_SALT', secrets.token_hex(32)).encode()
LIMITS = {}
RATES = {'cosmetic': 4500, 'capital': 9000, 'designer': 15000}
def connect():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c
with connect() as c:
    c.execute('CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP, name TEXT, phone TEXT, message TEXT, area INTEGER, package TEXT, design INTEGER, estimate INTEGER, status TEXT DEFAULT "new", consent TEXT)')
    c.execute('CREATE TABLE IF NOT EXISTS notifications (lead_id TEXT PRIMARY KEY, attempts INTEGER DEFAULT 0, next_try REAL DEFAULT 0, sent_at TEXT, last_error TEXT)')
try: os.chmod(DB, 0o600)
except OSError: pass
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=str(ROOT / 'static'), **kw)
    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Referrer-Policy','same-origin')
        self.send_header('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
        super().end_headers()
    def reply(self, code, value):
        b = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(code); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def auth(self):
        return bool(ADMIN) and hmac.compare_digest(self.headers.get('Authorization',''), 'Bearer '+ADMIN)
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/api/leads':
            if not self.auth(): return self.reply(401, {'error':'Нет доступа'})
            with connect() as c: rows = [dict(x) for x in c.execute('SELECT * FROM leads ORDER BY created DESC LIMIT 500')]
            return self.reply(200, {'leads':rows})
        if path.startswith('/api/'): return self.reply(404, {'error':'Не найдено'})
        if path == '/admin': self.path = '/admin.html'
        super().do_GET()
    def do_POST(self):
        path = urlsplit(self.path).path
        if path not in ('/api/leads','/api/status'): return self.reply(404, {'error':'Не найдено'})
        if path == '/api/status' and not self.auth(): return self.reply(401, {'error':'Нет доступа'})
        # Reject cross-origin browser submissions; no permissive CORS.
        origin = self.headers.get('Origin')
        if origin and urlsplit(origin).netloc != self.headers.get('Host'): return self.reply(403, {'error':'Недопустимый источник'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 8192: return self.reply(413, {'error':'Недопустимый размер запроса'})
            if self.headers.get('Content-Type','').split(';')[0] != 'application/json': return self.reply(415, {'error':'Ожидается JSON'})
            d = json.loads(self.rfile.read(size))
            if not isinstance(d,dict): raise ValueError()
        except (ValueError, json.JSONDecodeError): return self.reply(400, {'error':'Некорректный запрос'})
        if path == '/api/status':
            if d.get('status') not in ('new','contacted','done'): return self.reply(400, {'error':'Недопустимый статус'})
            with connect() as c: result = c.execute('UPDATE leads SET status=? WHERE id=?',(d['status'],str(d.get('id',''))))
            return self.reply(200 if result.rowcount else 404, {'ok':bool(result.rowcount)})
        if d.get('website'): return self.reply(400, {'error':'Запрос отклонён'})
        key = hmac.new(SALT,self.client_address[0].encode(),hashlib.sha256).hexdigest()
        now = time.monotonic()
        for k in list(LIMITS):
            if now - LIMITS[k][-1] > 600: del LIMITS[k]
        recent = [x for x in LIMITS.get(key,[]) if now-x < 600]
        if len(recent) >= 5: return self.reply(429, {'error':'Слишком много заявок. Попробуйте через 10 минут.'})
        try:
            name = str(d.get('name','')).strip(); phone = ''.join(x for x in str(d.get('phone','')) if x.isascii() and x.isdigit())
            message = str(d.get('message','')).strip(); area = int(d.get('area',54)); package = d.get('package','capital')
            if not 2 <= len(name) <= 80 or not (len(phone)==10 or (len(phone)==11 and phone[0] in '78')): raise ValueError()
            if len(message)>2000 or not 10 <= area <= 300 or package not in RATES or d.get('consent') is not True: raise ValueError()
        except (ValueError,TypeError): return self.reply(400, {'error':'Проверьте имя, телефон, площадь и согласие на обработку данных.'})
        design = d.get('design') is True; estimate = area*(RATES[package]+(1500 if design else 0)); ident = secrets.token_hex(6)
        with connect() as c:
            c.execute('INSERT INTO leads (id,name,phone,message,area,package,design,estimate,consent) VALUES (?,?,?,?,?,?,?,?,?)',(ident,name,phone,message,area,package,int(design),estimate,'privacy-v1'))
            c.execute('INSERT INTO notifications (lead_id) VALUES (?)', (ident,))
        LIMITS[key] = recent+[now]
        self.reply(201, {'id':ident,'estimate':estimate})
    def log_message(self, fmt, *args):
        # Do not log form bodies, phone numbers or authorization headers.
        pass
if __name__ == '__main__':
    print('КлючРемонт: порт '+os.environ.get('PORT','8001'), flush=True)
    ThreadingHTTPServer(('0.0.0.0',int(os.environ.get('PORT','8001'))),Handler).serve_forever()
