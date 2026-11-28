#!/usr/bin/env bash
# Проверка живого сайта после деплоя.
# Запуск: bash klyuchremont/deploy/smoke.sh https://klyuchremont-samara.ru
set -uo pipefail

BASE="${1:-http://127.0.0.1:8001}"
BASE="${BASE%/}"
fail=0

check() {
  local path="$1" expect="$2" code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$BASE$path")"
  if [[ "$code" == "$expect" ]]; then
    printf '  ok   %-28s %s\n' "$path" "$code"
  else
    printf '  FAIL %-28s %s (ожидали %s)\n' "$path" "$code" "$expect"
    fail=1
  fi
}

echo "Проверяю $BASE"
check / 200
check /healthz 200
check /privacy.html 200
check /admin 200
check /robots.txt 200
check /sitemap.xml 200
check /style.css 200
check /images/hero-1200.webp 200
check /favicon.ico 200
check /data/leads.sqlite3 404
check /api/leads 401

echo -n "  healthz: "; curl -s --max-time 10 "$BASE/healthz"; echo

if curl -s --max-time 15 "$BASE/" | grep -q 'og:image" content="https\?://'; then
  echo "  ok   og:image абсолютный"
else
  echo "  FAIL og:image относительный или отсутствует"; fail=1
fi

if [[ "$fail" == "0" ]]; then
  echo "Итог: все проверки пройдены"
else
  echo "Итог: есть проблемы — смотрите выше"
fi
exit "$fail"
