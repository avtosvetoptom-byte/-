#!/usr/bin/env bash
# Автотест многосайтовой установки (без root и без реального systemd).
# Гоняет install.sh в изолированном каталоге с заглушками системных команд.
# Запуск: bash klyuchremont/deploy/test_install.sh
set -uo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
FAIL=0

ok()   { echo "  ok   $*"; }
bad()  { echo "  FAIL $*"; FAIL=$((FAIL + 1)); }

# check "что искать" "вывод" "сообщение при успехе" ["сообщение при провале"]
check() {
  local needle="$1" haystack="$2" good="$3" badmsg="${4:-нет совпадения: $1}"
  if grep -q -- "$needle" <<< "$haystack"; then ok "$good"; else bad "$badmsg"; fi
}


mkdir -p "$WORK/stub" "$WORK/fs"/{nginx/sites-available,nginx/sites-enabled,systemd,etc-kr,letsencrypt,log,certbot}

# --- заглушки системных команд ---
cat > "$WORK/stub/apt-get" <<'S'
#!/bin/sh
exit 0
S
for c in ufw systemctl certbot chown useradd id; do
  printf '#!/bin/sh\nexit 0\n' > "$WORK/stub/$c"
done
cat > "$WORK/stub/nginx" <<'S'
#!/bin/sh
case "$1" in
  -t) exit 0 ;;
  -v) echo "nginx version: nginx/1.24.0" >&2; exit 0 ;;
esac
exit 0
S
cat > "$WORK/stub/curl" <<'S'
#!/bin/sh
case "$*" in
  *ipify*) echo "5.42.104.141" ;;
  *) echo "200" ;;
esac
exit 0
S
cat > "$WORK/stub/install" <<'S'
#!/bin/bash
args=()
while [ $# -gt 0 ]; do
  case "$1" in
    -d) shift ;; -o|-g|-m) shift 2 ;; *) args+=("$1"); shift ;;
  esac
done
for a in "${args[@]}"; do mkdir -p "$a" 2>/dev/null; done
exit 0
S
chmod +x "$WORK/stub"/*

# --- копия скрипта с перенаправленными путями ---
python3 - "$SRC/klyuchremont/deploy/install.sh" "$WORK" <<'PY'
import sys
src, work = sys.argv[1], sys.argv[2]
text = open(src, encoding="utf-8").read()
for a, b in [("/etc/nginx", f"{work}/fs/nginx"),
             ("/etc/systemd/system", f"{work}/fs/systemd"),
             ("/etc/letsencrypt", f"{work}/fs/letsencrypt"),
             ("/var/www/certbot", f"{work}/fs/certbot"),
             ("/var/log/nginx", f"{work}/fs/log")]:
    text = text.replace(a, b)
text = text.replace('if [[ $EUID -ne 0 ]]; then\n  die "Запустите через sudo"\nfi',
                    'if false; then :; fi')
open(f"{work}/install.sh", "w", encoding="utf-8").write(text)
PY
mkdir -p "$WORK/src/klyuchremont"
cp -a "$SRC/klyuchremont/deploy" "$WORK/src/klyuchremont/"
cp "$WORK/install.sh" "$WORK/src/klyuchremont/deploy/install.sh"

# Аргументы: имя домен [доп. KEY=VALUE …]. Дополнительные переменные можно
# задать и в окружении вызова: SERVICE=… run_site — они имеют приоритет.
run_site() {
  local name="$1" domain="$2"
  shift 2
  env PATH="$WORK/stub:$PATH" \
      ENV_FILE="$WORK/fs/etc-kr/$name" DOMAIN="$domain" \
      SERVICE="${SERVICE:-$name}" \
      APP_DIR="$WORK/fs/srv/$name" DATA_DIR="$WORK/fs/lib/$name" \
      BACKUP_DIR="$WORK/fs/bk/$name" "$@" \
      bash "$WORK/src/klyuchremont/deploy/install.sh" 2>&1
}

echo "1. Первый сайт"
out="$(run_site one onepage.ru)"
check "порт:      8001" "$out" "порт 8001" "ожидался порт 8001: $out"
check "03:30" "$out" "бэкап 03:30" "ожидалось время 03:30"
check "Готово" "$out" "установка завершена" "нет «Готово»"

echo "2. Второй сайт — порт и время подбираются сами"
out="$(run_site two twopage.ru)"
check "порт:      8002" "$out" "порт 8002 (не пересекается)" "порт не подобран: $out"
check "03:35" "$out" "бэкап 03:35" "время бэкапа не сдвинуто"

echo "3. Третий сайт"
out="$(run_site three threepage.ru)"
check "порт:      8003" "$out" "порт 8003" "порт не подобран"
check "03:40" "$out" "бэкап 03:40" "время не сдвинуто"

echo "4. Повторный запуск не меняет порт"
out="$(run_site two twopage.ru)"
check "порт:      8002" "$out" "порт сохранён" "порт изменился при обновлении"

echo "5. Чужой порт вручную — понятная ошибка"
out="$(run_site four fourpage.ru PORT=8001)"
check "уже занят сайтом 'one'" "$out" "конфликт портов перехвачен" "конфликт не обнаружен: $out"

echo "6. Изоляция"
check_units() {
  if [[ -f "$WORK/fs/systemd/two.service" && -f "$WORK/fs/systemd/two-backup.timer" ]]; then
    ok "свои unit-файлы"
  else
    bad "unit-файлы второго сайта не созданы"
  fi
}
check_units
if [[ -f "$WORK/fs/nginx/sites-available/two" && -f "$WORK/fs/etc-kr/two" ]]; then
  ok "свой nginx-конфиг и секреты"
else
  bad "нет конфига или секретов"
fi
check "Environment=KR_DATA_DIR=$WORK/fs/lib/two" "$(cat "$WORK/fs/systemd/two.service")" "своя база" "неверный KR_DATA_DIR"
check "proxy_pass http://127.0.0.1:8002" "$(cat "$WORK/fs/nginx/sites-available/two")" "nginx смотрит на свой порт" "неверный upstream"

echo "7. Валидация ввода"
out="$(SERVICE='bad name' DOMAIN=ok.ru run_site x ok.ru)"
check "допустимы строчные" "$out" "имя сервиса проверяется" "плохое имя принято"
out="$(run_site five 'не домен')"
check "не похож на домен" "$out" "домен проверяется" "плохой домен принят"
out="$(run_site six six.ru BACKUP_TIME=25:99)"
check "формате ЧЧ:ММ" "$out" "время проверяется" "плохое время принято"

echo "8. --list"
out="$(PATH="$WORK/stub:$PATH" bash "$WORK/src/klyuchremont/deploy/install.sh" --list 2>&1)"
check "Всего сайтов: 3" "$out" "видит три сайта" "неверный подсчёт: $out"
check "twopage.ru" "$out" "показывает домены" "нет доменов"

echo
if [[ "$FAIL" -eq 0 ]]; then
  echo "Все проверки пройдены."
  exit 0
fi
echo "Провалено проверок: $FAIL"
exit 1
