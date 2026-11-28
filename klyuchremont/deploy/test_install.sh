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
grep -q "порт:      8001" <<<"$out" && ok "порт 8001" || bad "ожидался порт 8001: $out"
grep -q "03:30" <<<"$out" && ok "бэкап 03:30" || bad "ожидалось время 03:30"
grep -q "Готово" <<<"$out" && ok "установка завершена" || bad "нет «Готово»"

echo "2. Второй сайт — порт и время подбираются сами"
out="$(run_site two twopage.ru)"
grep -q "порт:      8002" <<<"$out" && ok "порт 8002 (не пересекается)" || bad "порт не подобран: $out"
grep -q "03:35" <<<"$out" && ok "бэкап 03:35" || bad "время бэкапа не сдвинуто"

echo "3. Третий сайт"
out="$(run_site three threepage.ru)"
grep -q "порт:      8003" <<<"$out" && ok "порт 8003" || bad "порт не подобран"
grep -q "03:40" <<<"$out" && ok "бэкап 03:40" || bad "время не сдвинуто"

echo "4. Повторный запуск не меняет порт"
out="$(run_site two twopage.ru)"
grep -q "порт:      8002" <<<"$out" && ok "порт сохранён" || bad "порт изменился при обновлении"

echo "5. Чужой порт вручную — понятная ошибка"
out="$(run_site four fourpage.ru PORT=8001)"
grep -q "уже занят сайтом 'one'" <<<"$out" && ok "конфликт портов перехвачен" || bad "конфликт не обнаружен: $out"

echo "6. Изоляция"
[[ -f "$WORK/fs/systemd/two.service" && -f "$WORK/fs/systemd/two-backup.timer" ]] \
  && ok "свои unit-файлы" || bad "unit-файлы второго сайта не созданы"
[[ -f "$WORK/fs/nginx/sites-available/two" && -f "$WORK/fs/etc-kr/two" ]] \
  && ok "свой nginx-конфиг и секреты" || bad "нет конфига или секретов"
grep -q "Environment=KR_DATA_DIR=$WORK/fs/lib/two" "$WORK/fs/systemd/two.service" \
  && ok "своя база" || bad "неверный KR_DATA_DIR"
grep -q "proxy_pass http://127.0.0.1:8002" "$WORK/fs/nginx/sites-available/two" \
  && ok "nginx смотрит на свой порт" || bad "неверный upstream"

echo "7. Валидация ввода"
out="$(SERVICE='bad name' DOMAIN=ok.ru run_site x ok.ru)"
grep -q "допустимы строчные" <<<"$out" && ok "имя сервиса проверяется" || bad "плохое имя принято"
out="$(run_site five 'не домен')"
grep -q "не похож на домен" <<<"$out" && ok "домен проверяется" || bad "плохой домен принят"
out="$(run_site six six.ru BACKUP_TIME=25:99)"
grep -q "формате ЧЧ:ММ" <<<"$out" && ok "время проверяется" || bad "плохое время принято"

echo "8. --list"
out="$(PATH="$WORK/stub:$PATH" bash "$WORK/src/klyuchremont/deploy/install.sh" --list 2>&1)"
grep -q "Всего сайтов: 3" <<<"$out" && ok "видит три сайта" || bad "неверный подсчёт: $out"
grep -q "twopage.ru" <<<"$out" && ok "показывает домены" || bad "нет доменов"

echo
if [[ "$FAIL" -eq 0 ]]; then
  echo "Все проверки пройдены."
  exit 0
fi
echo "Провалено проверок: $FAIL"
exit 1
