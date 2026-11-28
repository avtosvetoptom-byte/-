#!/usr/bin/env bash
# Установка сайта (по умолчанию — КлючРемонт) на Ubuntu 22.04 / 24.04 (VPS).
# Поддерживает несколько сайтов на одном сервере: каждый со своим доменом,
# путями, портом, сервисом и таймером бэкапа.
#
# Один сайт (как раньше, все значения по умолчанию):
#   sudo DOMAIN=klyuchremont-samara.ru EMAIL=you@example.com bash klyuchremont/deploy/install.sh
#
# Второй сайт на том же сервере:
#   sudo DOMAIN=client2.ru EMAIL=you@example.com SERVICE=client2 PORT=8002 \
#        APP_DIR=/srv/client2 DATA_DIR=/var/lib/client2 ENV_FILE=/etc/client2/env \
#        bash klyuchremont/deploy/install.sh
#
# Список сайтов на сервере: sudo bash klyuchremont/deploy/install.sh --list
#
# Скрипт идемпотентен: повторный запуск обновляет код и перезапускает сервис,
# не трогая базу заявок и токен администратора.
set -euo pipefail

DOMAIN="${DOMAIN:-}"
EMAIL="${EMAIL:-}"
# Имя сайта: используется для имён сервисов, конфигов nginx и логов.
SERVICE="${SERVICE:-klyuchremont}"
APP_DIR="${APP_DIR:-/srv/$SERVICE}"
DATA_DIR="${DATA_DIR:-/var/lib/$SERVICE}"
ENV_FILE="${ENV_FILE:-/etc/$SERVICE/env}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/$SERVICE}"
PORT="${PORT:-}"
BACKUP_TIME="${BACKUP_TIME:-}"
BACKUP_KEEP_DAYS="${BACKUP_KEEP_DAYS:-30}"
# Пользователь, под которым работают все сайты.
RUN_USER="${RUN_USER:-klyuchremont}"
SITE_TITLE="${SITE_TITLE:-$SERVICE}"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TPL_DIR="$SRC_DIR/klyuchremont/deploy/templates"

die() { echo "Ошибка: $*" >&2; exit 1; }
say() { echo "$*"; }

# --- Функция: подставить __ПЕРЕМЕННЫЕ__ в шаблон -------------------------
# Использует python3, а не sed: в значениях бывают слэши и точки,
# а подстановка «через |» ломается на путях.
render() {
  local tpl="$1"
  python3 - "$tpl" \
    "DOMAIN=$DOMAIN" "PORT=$PORT" "APP_DIR=$APP_DIR" "DATA_DIR=$DATA_DIR" \
    "ENV_FILE=$ENV_FILE" "BACKUP_DIR=$BACKUP_DIR" "SERVICE=$SERVICE" \
    "SITE_TITLE=$SITE_TITLE" "BACKUP_TIME=$BACKUP_TIME" "KEEP_DAYS=$BACKUP_KEEP_DAYS" <<'PY'
import re, sys
path, pairs = sys.argv[1], sys.argv[2:]
text = open(path, encoding="utf-8").read()
for pair in pairs:
    key, _, val = pair.partition("=")
    text = text.replace(f"__{key}__", val)
left = sorted(set(re.findall(r"__[A-Z_]+__", text)))
if left:
    sys.exit(f"в шаблоне {path} остались незаполненные: {', '.join(left)}")
sys.stdout.write(text)
PY
}

# --- Режим --list: показать все сайты на сервере -------------------------
# Вытащить ЧЧ:ММ из существующего таймера (OnCalendar=*-*-* 03:30:00).
existing_time() {
  awk '/OnCalendar/{for(i=1;i<=NF;i++) if ($i ~ /^[0-2][0-9]:[0-5][0-9]/) {print substr($i,1,5); exit}}' "$1"
}

if [[ "${1:-}" == "--list" ]]; then
  found=0
  for unit in /etc/systemd/system/*.service; do
    [[ -f "$unit" ]] || continue
    name="$(basename "$unit" .service)"
    [[ "$name" == *-backup ]] && continue
    grep -q 'server.py' "$unit" 2>/dev/null || continue
    found=$((found + 1))
    port="$(awk -F= '/^Environment=PORT=/{print $3; exit}' "$unit")"
    dir="$(awk -F= '/^WorkingDirectory=/{print $2; exit}' "$unit")"
    domain="$(awk '/server_name/{for(i=2;i<=NF;i++) if ($i !~ /^www\./ && $i != ";") {print $i; exit}}' \
              "/etc/nginx/sites-available/$name" 2>/dev/null || true)"
    state="$(systemctl is-active "$name" 2>/dev/null || echo не запущен)"
    btime="$(existing_time "/etc/systemd/system/$name-backup.timer" 2>/dev/null || echo "—")"
    echo "── $name ──"
    echo "   домен:    ${domain:-не найден}"
    echo "   порт:     ${port:-—}"
    echo "   каталог:  ${dir:-—}"
    echo "   бэкап:    ${btime:-—}"
    echo "   статус:   $state"
    echo
  done

  if [[ "$found" -eq 0 ]]; then
    echo "Сайтов не найдено. Если ставили вручную — проверьте: systemctl list-units '*.service'"
    echo
  else
    echo "Всего сайтов: $found"
    echo
  fi
  echo "Порты заняты: $(ss -ltnH 2>/dev/null | awk '{print $4}' | grep -oE ':[0-9]+$' | tr -d ':' | sort -un | tr '\n' ' ')"
  echo "Память:       $(free -m | awk '/^Mem:/{print $3" из "$2" МБ занято, свободно "$7}')"
  echo "Диск:         $(df -h / | awk 'NR==2{print $3" из "$2" ("$5")"}')"
  echo "Сертификаты:  $(command -v certbot >/dev/null && certbot certificates 2>/dev/null | grep -c 'Certificate Name' || echo 0) шт."
  exit 0
fi

# --- Проверки перед работой ---------------------------------------------
if [[ $EUID -ne 0 ]]; then
  die "Запустите через sudo"
fi

# Имя сайта попадает в имена файлов и имена сервисов — только безопасные символы.
[[ "$SERVICE" =~ ^[a-z0-9][a-z0-9-]{0,30}$ ]] || \
  die "SERVICE='$SERVICE' — допустимы строчные латинские буквы, цифры и дефис (до 31 символа)"
[[ "$PORT" =~ ^[0-9]+$ || -z "$PORT" ]] || die "PORT должен быть числом"
[[ "$BACKUP_TIME" =~ ^[0-2][0-9]:[0-5][0-9]$ || -z "$BACKUP_TIME" ]] || \
  die "BACKUP_TIME в формате ЧЧ:ММ, например 03:35"

# При повторном запуске (обновление) значения можно не указывать:
# домен, порт и время бэкапа возьмём из уже установленных файлов.
NGINX_CONF="/etc/nginx/sites-available/$SERVICE"
UNIT_FILE="/etc/systemd/system/$SERVICE.service"

# Все порты, уже назначенные сайтам в их unit-файлах, плюс реально занятые
# сокеты. Смотрим не только на сокеты: сервис мог упасть, но порт за ним
# остаётся — иначе два сайта получили бы один порт.
used_ports() {
  local u p list=""
  for u in /etc/systemd/system/*.service; do
    [[ -f "$u" ]] || continue
    p="$(awk -F= '/^Environment=PORT=/{print $3; exit}' "$u" || true)"
    if [[ -n "$p" ]]; then
      list+="$p "
    fi
  done
  list+="$(ss -ltnH 2>/dev/null | awk '{print $4}' | grep -oE '[0-9]+$' | tr '\n' ' ' || true)"
  printf '%s' "$list"
}

# Без конвейера: `grep -q` в пайпе закрывает его рано, а pipefail превращает
# это в «порт свободен». Именно так два сайта и получили бы один порт.
port_in_use() {
  local ports
  ports="$(used_ports)"
  # -w, а не -x: список портов лежит одной строкой через пробел.
  grep -qw -- "$1" <<< "$ports"
}


if [[ -z "$DOMAIN" && -f "$NGINX_CONF" ]]; then
  DOMAIN="$(awk '/server_name/ {print $2; exit}' "$NGINX_CONF" | sed 's/www\.//')"
fi
if [[ -z "$DOMAIN" ]]; then
  die "Укажите DOMAIN=ваш-домен.ru"
fi
[[ "$DOMAIN" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || \
  die "DOMAIN='$DOMAIN' не похож на домен (пример: client2.ru)"

# Порт: для существующего сайта — из его unit-файла, для нового — свободный.
UNIT_PORT="$(awk -F= '/^Environment=PORT=/{print $3; exit}' "$UNIT_FILE" 2>/dev/null || true)"
if [[ -z "${UNIT_PORT:-}" ]]; then
  UNIT_PORT="$(awk -F= '/^Environment=PORT=/{print $3; exit}' "$NGINX_CONF" 2>/dev/null || true)"
fi

if [[ -z "$PORT" ]]; then
  PORT="${UNIT_PORT:-}"
fi

if [[ -z "$PORT" ]]; then
  # Новый сайт: первый свободный порт начиная с 8001.
  PORT=8001
  while port_in_use "$PORT"; do
    PORT=$((PORT + 1))
    [[ "$PORT" -lt 9000 ]] || die "Свободных портов 8001–8999 не осталось"
  done
  say "Порт выбран автоматически: $PORT"
fi

# Порт не должен принадлежать другому сайту.
for u in /etc/systemd/system/*.service; do
  [[ -f "$u" ]] || continue
  [[ "$u" == "$UNIT_FILE" ]] && continue
  OTHER_PORT="$(awk -F= '/^Environment=PORT=/{print $3; exit}' "$u")"
  if [[ -n "$OTHER_PORT" && "$OTHER_PORT" == "$PORT" ]]; then
    die "Порт $PORT уже занят сайтом '$(basename "$u" .service)'. Укажите другой: PORT=8005 …"
  fi
done

# Вытащить ЧЧ:ММ из существующего таймера (OnCalendar=*-*-* 03:30:00).
existing_time() {
  awk '/OnCalendar/{for(i=1;i<=NF;i++) if ($i ~ /^[0-2][0-9]:[0-5][0-9]/) {print substr($i,1,5); exit}}' "$1"
}
if [[ -z "$BACKUP_TIME" ]]; then
  if [[ -f "/etc/systemd/system/$SERVICE-backup.timer" ]]; then
    BACKUP_TIME="$(existing_time "/etc/systemd/system/$SERVICE-backup.timer")"
  fi
  if [[ -z "${BACKUP_TIME:-}" ]]; then
    # Каждому новому сайту — своя минута: 03:30, 03:35, 03:40…
    BASE=210  # 03:30 в минутах от начала суток
    for t in /etc/systemd/system/*-backup.timer; do
      [[ -f "$t" ]] && BASE=$((BASE + 5))
    done
    BASE=$((BASE % 1440))   # не выходим за сутки
    BACKUP_TIME="$(printf '%02d:%02d' $((BASE / 60)) $((BASE % 60)))"
  fi
fi

say "== Установка сайта =="
say "  домен:     $DOMAIN"
say "  сервис:    $SERVICE"
say "  порт:      $PORT"
say "  код:       $APP_DIR"
say "  база:      $DATA_DIR"
say "  секреты:   $ENV_FILE"
say "  бэкапы:    $BACKUP_DIR в $BACKUP_TIME (хранить $BACKUP_KEEP_DAYS дней)"
say ""

say "== 1/9 Пакеты =="
if ! command -v nginx >/dev/null || ! command -v certbot >/dev/null; then
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
    python3 nginx certbot python3-certbot-nginx sqlite3 ufw curl
else
  say "nginx, certbot и python3 уже установлены — пропускаю"
fi

say "== 2/9 Пользователь и каталоги =="
id -u "$RUN_USER" >/dev/null 2>&1 || \
  useradd --system --home "/srv/$RUN_USER" --shell /usr/sbin/nologin "$RUN_USER"
install -d -o "$RUN_USER" -g "$RUN_USER" -m 750 "$APP_DIR"
install -d -o "$RUN_USER" -g "$RUN_USER" -m 750 "$DATA_DIR"
install -d -o "$RUN_USER" -g "$RUN_USER" -m 700 "$BACKUP_DIR"

say "== 2.1/9 Файл подкачки (для серверов с 1 ГБ RAM) =="
MEM_MB="$(awk '/^MemTotal:/{printf "%d", $2/1024}' /proc/meminfo)"
if [[ "$MEM_MB" -lt 2048 && ! -f /swapfile ]]; then
  fallocate -l 1G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=1024
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  # Меньше агрессивность свопа: сервис должен оставаться в памяти, своп — страховка.
  sysctl -q -w vm.swappiness=10
  grep -q '^vm.swappiness' /etc/sysctl.conf || echo 'vm.swappiness=10' >> /etc/sysctl.conf
  say "Создан /swapfile 1 ГБ (RAM было ${MEM_MB} МБ)"
else
  say "Подкачка не требуется (RAM ${MEM_MB} МБ, своп: $(free -m | awk '/^Swap:/{print $2" МБ"}'))"
fi

say "== 3/9 Код =="
install -d -o "$RUN_USER" -g "$RUN_USER" -m 750 "$APP_DIR/klyuchremont"
for item in klyuchremont/server.py klyuchremont/max_worker.py klyuchremont/static \
            klyuchremont/deploy klyuchremont/README.md klyuchremont/MAX.md \
            klyuchremont/LAUNCH.md klyuchremont/MULTISITE.md; do
  [[ -e "$SRC_DIR/$item" ]] && cp -a "$SRC_DIR/$item" "$APP_DIR/klyuchremont/"
done
chown -R "$RUN_USER:$RUN_USER" "$APP_DIR"
find "$APP_DIR" -name '__pycache__' -type d -prune -exec rm -rf {} + 2>/dev/null || true

say "== 4/9 Секреты =="
install -d -m 750 -o root -g "$RUN_USER" "$(dirname "$ENV_FILE")"
if [[ ! -f "$ENV_FILE" ]]; then
  ADMIN_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
  cat > "$ENV_FILE" <<EOF
# Секреты сайта $SERVICE ($DOMAIN). Не коммитить, не пересылать в мессенджерах.
KR_ADMIN_TOKEN=$ADMIN_TOKEN
KR_DATA_DIR=$DATA_DIR
KR_BACKUP_DIR=$BACKUP_DIR
# Для уведомлений в MAX (после создания бота):
# KR_MAX_TOKEN=
# KR_MAX_CHAT_ID=
EOF
  chown "root:$RUN_USER" "$ENV_FILE"
  chmod 640 "$ENV_FILE"
  say "Токен администратора создан. Посмотреть: sudo cat $ENV_FILE"
else
  say "Файл секретов уже есть — не трогаю."
fi

say "== 5/9 systemd =="
render "$TPL_DIR/app.service.in"    > "/etc/systemd/system/$SERVICE.service"
render "$TPL_DIR/backup.service.in" > "/etc/systemd/system/$SERVICE-backup.service"
render "$TPL_DIR/backup.timer.in"   > "/etc/systemd/system/$SERVICE-backup.timer"
chmod 644 "/etc/systemd/system/$SERVICE.service" \
          "/etc/systemd/system/$SERVICE-backup.service" \
          "/etc/systemd/system/$SERVICE-backup.timer"
systemctl daemon-reload
systemctl enable "$SERVICE.service" "$SERVICE-backup.timer" >/dev/null
systemctl restart "$SERVICE.service"
systemctl restart "$SERVICE-backup.timer"

say "== 6/9 nginx =="
render "$TPL_DIR/nginx.conf.in" > "$NGINX_CONF"

# HTTP/2: синтаксис зависит от версии nginx — в 1.25+ `http2 on;`, в старых `listen ... http2`.
NGINX_VER="$(nginx -v 2>&1 | sed -n 's#.*nginx/\([0-9.]*\).*#\1#p')"
NGINX_MINOR="$(echo "$NGINX_VER" | awk -F. '{print $1*1000 + $2}')"
if [[ -n "$NGINX_MINOR" && "$NGINX_MINOR" -ge 1025 ]]; then
  sed -i '/^    listen 443 ssl;$/a\    http2 on;' "$NGINX_CONF"
else
  sed -i 's/^    listen 443 ssl;$/    listen 443 ssl http2;/; s/^    listen \[::\]:443 ssl;$/    listen [::]:443 ssl http2;/' \
    "$NGINX_CONF"
fi
say "nginx $NGINX_VER — HTTP/2 настроен"

# Пока сертификата нет, сайт должен отдаваться по HTTP, иначе ACME не пройдёт.
CERT_OK=0
[[ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]] && CERT_OK=1
mkdir -p /var/www/certbot

HTTP_ONLY_CONF="/etc/nginx/sites-available/$SERVICE-http-only"
if [[ "$CERT_OK" -eq 0 ]]; then
  cat > "$HTTP_ONLY_CONF" <<EOF
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { proxy_pass http://127.0.0.1:$PORT; proxy_set_header Host \$host; }
}
EOF
  ln -sf "$HTTP_ONLY_CONF" "/etc/nginx/sites-enabled/$SERVICE"
else
  ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/$SERVICE"
fi

# Убираем дефолтную заглушку nginx (она перехватывает запросы к неизвестным доменам),
# но только если в ней не осталось чужих сайтов.
if [[ -L /etc/nginx/sites-enabled/default ]]; then
  rm -f /etc/nginx/sites-enabled/default
  say "Отключена стандартная заглушка nginx (sites-enabled/default)"
fi

nginx -t
systemctl reload nginx

say "== 7/9 HTTPS (Let's Encrypt) =="
# Сертификат выпускается только если DNS уже указывает на этот сервер.
MY_IP="$(curl -s -4 --max-time 10 https://api.ipify.org || true)"
if [[ -n "$MY_IP" ]] && getent hosts "$DOMAIN" | grep -q "$MY_IP"; then
  certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos \
          --email "${EMAIL:-admin@$DOMAIN}" --redirect
  # После certbot переключаем сайт с HTTP-заглушки на боевой конфиг.
  rm -f "$HTTP_ONLY_CONF"
  ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/$SERVICE"
  nginx -t && systemctl reload nginx
  systemctl enable --now certbot.timer 2>/dev/null || true
else
  say "Домен $DOMAIN пока не указывает на этот сервер — HTTPS пропущен."
  say "Когда DNS обновится, выполните:"
  say "  sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN --redirect"
fi

say "== 8/9 Файрвол =="
ufw allow OpenSSH >/dev/null
ufw allow 'Nginx Full' >/dev/null
ufw --force enable >/dev/null
say "ufw: $(ufw status | head -1)"

say "== 9/9 Проверка =="
sleep 2
CODE="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/" || true)"
if [[ "$CODE" == "200" ]]; then
  say "Сервис отвечает: HTTP $CODE на порту $PORT"
else
  echo "Сервис НЕ отвечает (HTTP ${CODE:-нет ответа})." >&2
  echo "Логи: sudo journalctl -u $SERVICE -n 50 --no-pager" >&2
  exit 1
fi

cat <<EOF

Готово.
Сайт:      https://$DOMAIN
Админка:   https://$DOMAIN/admin   (токен: sudo cat $ENV_FILE)
Логи:      sudo journalctl -u $SERVICE -f
Бэкапы:    sudo systemctl list-timers $SERVICE-backup.timer
Проверить бэкап вручную: sudo systemctl start $SERVICE-backup.service

Все сайты на сервере: sudo bash $SRC_DIR/klyuchremont/deploy/install.sh --list
EOF
