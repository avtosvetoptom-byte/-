"""Run ONE worker per database: python3 klyuchremont/max_worker.py"""
import os
import json
import time
import ssl
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from server import connect

def settings():
    token = os.environ.get('KR_MAX_TOKEN', '')
    chat = os.environ.get('KR_MAX_CHAT_ID', '')
    if not token or not chat or not chat.lstrip('-').isdigit():
        raise ValueError('Задайте KR_MAX_TOKEN и числовой KR_MAX_CHAT_ID в окружении сервера.')
    return token, chat

def send(token, chat, text):
    request = Request('https://platform-api2.max.ru/messages?' + urlencode({'chat_id':chat}),
                      data=json.dumps({'text':text}, ensure_ascii=False).encode(),
                      headers={'Authorization':token,'Content-Type':'application/json'},method='POST')
    # Use system trust or an explicitly configured CA bundle. Never disable TLS verification.
    context = ssl.create_default_context(cafile=os.environ.get('KR_MAX_CA_FILE') or None)
    with urlopen(request, timeout=15, context=context) as response:
        data = json.loads(response.read(65536))
        if not isinstance(data, dict) or not data.get('message', {}).get('body', {}).get('mid'):
            raise ValueError('unexpected_response')

def tick(token, chat):
    with connect() as c:
        row = c.execute('SELECT n.lead_id,n.attempts FROM notifications n WHERE n.sent_at IS NULL AND n.next_try <= ? ORDER BY n.next_try LIMIT 1',(time.time(),)).fetchone()
    if row is None: return False
    # Deliberately no customer phone/name/message in external notification.
    text = f'КлючРемонт: новая заявка № {row["lead_id"]}. Откройте защищённую панель сайта, чтобы увидеть контакты и расчёт.'
    error = None
    try: send(token, chat, text)
    except HTTPError as e: error = 'http_' + str(e.code)
    except (URLError, TimeoutError, OSError): error = 'network_or_tls'
    except (ValueError, TypeError, AttributeError): error = 'unexpected_response'
    with connect() as c:
        if error:
            delay = min(3600, 30 * 2 ** min(row['attempts'], 7))
            c.execute('UPDATE notifications SET attempts=attempts+1,next_try=?,last_error=? WHERE lead_id=?',(time.time()+delay,error,row['lead_id']))
        else:
            c.execute('UPDATE notifications SET attempts=attempts+1,sent_at=CURRENT_TIMESTAMP,last_error=NULL WHERE lead_id=?',(row['lead_id'],))
    return True

def main():
    try: token,chat = settings()
    except ValueError as e: raise SystemExit(str(e))
    print('MAX: обработчик очереди запущен (доставка ещё не подтверждена)',flush=True)
    while True:
        try: worked=tick(token,chat)
        except Exception:
            # No exception text: third-party errors can contain credentials or payloads.
            print('MAX: ошибка очереди; повтор через 10 секунд',flush=True)
            time.sleep(10);continue
        time.sleep(0.6 if worked else 3)
if __name__ == '__main__': main()
