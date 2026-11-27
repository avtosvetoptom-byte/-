import unittest, tempfile, os, sys, importlib
from unittest.mock import patch
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
class MaxTests(unittest.TestCase):
    def test_queue(self):
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ,{'KR_DATA_DIR':tmp}):
            import server
            import max_worker as worker
            old=server.DB;server.DB=Path(tmp)/'test.sqlite3'
            try:
                with server.connect() as c:
                    c.execute('CREATE TABLE notifications (lead_id TEXT PRIMARY KEY,attempts INTEGER DEFAULT 0,next_try REAL DEFAULT 0,sent_at TEXT,last_error TEXT)')
                    c.execute('INSERT INTO notifications (lead_id) VALUES (?)',('test-id',))
                with patch.object(worker,'send',side_effect=OSError('secret must not be logged')):
                    self.assertTrue(worker.tick('secret','123'))
                with server.connect() as c:
                    row=c.execute('SELECT * FROM notifications').fetchone()
                    self.assertEqual(row['last_error'],'network_or_tls');self.assertIsNone(row['sent_at'])
                    c.execute('UPDATE notifications SET next_try=0')
                with patch.object(worker,'send') as send:
                    self.assertTrue(worker.tick('secret','123'))
                    self.assertNotIn('телефон',send.call_args.args[2])
                with server.connect() as c:self.assertIsNotNone(c.execute('SELECT sent_at FROM notifications').fetchone()[0])
                self.assertFalse(worker.tick('secret','123'))
            finally:server.DB=old
if __name__=='__main__':unittest.main()
