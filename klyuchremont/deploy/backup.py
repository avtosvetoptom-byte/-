#!/usr/bin/env python3
"""Резервная копия базы заявок КлючРемонт.

Использует онлайн-бэкап SQLite (Connection.backup), поэтому не зависит от
утилиты sqlite3 и не рвёт копию при активной записи.

Запуск вручную:  sudo systemctl start klyuchremont-backup.service
Проверка таймера: sudo systemctl list-timers klyuchremont-backup.timer
"""

import os
import sqlite3
import sys
import time
from pathlib import Path

DATA_DIR = Path(os.environ.get("KR_DATA_DIR", "/var/lib/klyuchremont"))
BACKUP_DIR = Path(os.environ.get("KR_BACKUP_DIR", "/var/backups/klyuchremont"))
KEEP_DAYS = int(os.environ.get("KR_BACKUP_KEEP_DAYS", "30"))

DB = DATA_DIR / "leads.sqlite3"


def main() -> int:
    if not DB.exists():
        print(f"Нет базы {DB} — пропускаю", file=sys.stderr)
        return 0

    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    BACKUP_DIR.chmod(0o700)

    stamp = time.strftime("%Y%m%d-%H%M%S", time.gmtime())
    target = BACKUP_DIR / f"leads-{stamp}.sqlite3"

    src = sqlite3.connect(f"file:{DB}?mode=ro", uri=True, timeout=30)
    dst = sqlite3.connect(str(target))
    try:
        src.backup(dst)          # согласованный снимок при активной записи
        dst.commit()
    finally:
        dst.close()
        src.close()

    target.chmod(0o600)

    # Проверка целостности: битый бэкап хуже отсутствующего.
    check = sqlite3.connect(f"file:{target}?mode=ro", uri=True)
    try:
        integrity = check.execute("PRAGMA integrity_check;").fetchone()[0]
        count = check.execute("SELECT COUNT(*) FROM leads;").fetchone()[0]
    finally:
        check.close()

    if integrity != "ok":
        print(f"Копия повреждена: {target} ({integrity})", file=sys.stderr)
        target.unlink(missing_ok=True)
        return 1

    print(f"OK {target} (заявок: {count}, проверка: {integrity})")

    # Ротация: удаляем копии старше KEEP_DAYS дней.
    cutoff = time.time() - KEEP_DAYS * 86400
    for old in BACKUP_DIR.glob("leads-*.sqlite3"):
        if old.stat().st_mtime < cutoff:
            old.unlink(missing_ok=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
