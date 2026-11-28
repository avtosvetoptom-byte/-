#!/usr/bin/env python3
"""Резервная копия всех сайтов на сервере — одним запуском.

Находит все сервисы, установленные `deploy/install.sh` (unit-файлы со
`server.py` в ExecStart), и делает согласованный снимок базы каждого
через онлайн-бэкап SQLite. Не требует остановки сервисов.

Запуск вручную:   sudo python3 /srv/klyuchremont/klyuchremont/deploy/backup_all.py
Расписание:       deploy/backup-all.timer (ежедневно 04:30)
Проверить:        sudo systemctl list-timers backup-all.timer

Пути берутся из Environment=KR_DATA_DIR / KR_BACKUP_DIR соответствующего
unit-файла, поэтому сторонние настройки не нужны.
"""

from __future__ import annotations

import os
import re
import sqlite3
import sys
import time
from pathlib import Path

UNIT_DIR = Path("/etc/systemd/system")
DEFAULT_DATA = "/var/lib/klyuchremont"
DEFAULT_BACKUP = "/var/backups/klyuchremont"
KEEP_DAYS = int(os.environ.get("KR_BACKUP_KEEP_DAYS", "30"))


def env_of(unit: Path, key: str) -> str | None:
    """Достать значение Environment=KEY=... или Environment KEY=... из unit."""
    try:
        text = unit.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None
    for line in text.splitlines():
        line = line.strip()
        if not line.startswith("Environment"):
            continue
        body = line.split("=", 1)[1] if "=" in line else ""
        for token in body.split():
            k, _, v = token.partition("=")
            if k == key and v:
                return v.strip('"')
    return None


def is_site_unit(unit: Path) -> bool:
    if unit.name.endswith("-backup.service") or unit.name.endswith(".timer"):
        return False
    try:
        text = unit.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return False
    return "klyuchremont/server.py" in text and "ExecStart" in text


def discover() -> list[dict]:
    sites = []
    for unit in sorted(UNIT_DIR.glob("*.service")):
        if not is_site_unit(unit):
            continue
        name = unit.name.removesuffix(".service")
        data = env_of(unit, "KR_DATA_DIR") or DEFAULT_DATA
        backup = env_of(unit, "KR_BACKUP_DIR") or DEFAULT_BACKUP
        sites.append({
            "service": name,
            "data": Path(data),
            "backup": Path(backup),
            "db": Path(data) / "leads.sqlite3",
        })
    return sites


def prune(backup_dir: Path, keep_days: int) -> int:
    removed = 0
    cutoff = time.time() - keep_days * 86400
    for f in backup_dir.glob("leads-*.sqlite3"):
        try:
            if f.stat().st_mtime < cutoff:
                f.unlink()
                removed += 1
        except OSError:
            pass
    return removed


def backup_site(site: dict) -> tuple[bool, str]:
    db, backup_dir = site["db"], site["backup"]
    if not db.exists():
        return True, "нет базы — пропущен"

    backup_dir.mkdir(parents=True, exist_ok=True)
    backup_dir.chmod(0o700)
    stamp = time.strftime("%Y%m%d-%H%M%S", time.gmtime())
    target = backup_dir / f"leads-{stamp}.sqlite3"

    try:
        src = sqlite3.connect(f"file:{db}?mode=ro", uri=True, timeout=30)
        dst = sqlite3.connect(str(target))
        try:
            src.backup(dst)      # согласованный снимок при активной записи
            dst.commit()
            ok = dst.execute("PRAGMA integrity_check").fetchone()[0]
        finally:
            src.close()
            dst.close()
    except sqlite3.Error as exc:
        return False, f"ОШИБКА: {exc}"

    if ok != "ok":
        return False, f"битая копия ({ok})"

    size = target.stat().st_size
    removed = prune(backup_dir, KEEP_DAYS)
    note = f", удалено старых: {removed}" if removed else ""
    return True, f"{target.name} ({size} байт){note}"


def main() -> int:
    if os.geteuid() != 0:
        print("Запускайте через sudo: нужен доступ к базам всех сайтов", file=sys.stderr)
        return 2

    sites = discover()
    if not sites:
        print("Сайтов не найдено: ни одного unit-файла со server.py", file=sys.stderr)
        print("Если ставили старым install.sh — сервис мог называться иначе.", file=sys.stderr)
        return 1

    print(f"Бэкап {len(sites)} сайт(ов), храним {KEEP_DAYS} дней\n")
    failed = 0
    for site in sites:
        ok, msg = backup_site(site)
        mark = "ok  " if ok else "FAIL"
        print(f"  [{mark}] {site['service']:<18} {msg}")
        if not ok:
            failed += 1

    print()
    if failed:
        print(f"Не удалось: {failed}. Проверьте права на каталоги бэкапов.", file=sys.stderr)
        return 1
    print("Все копии сделаны.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
