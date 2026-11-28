#!/usr/bin/env bash
# Установка КлючРемонт на чистый Ubuntu 22.04 / 24.04 (VPS).
# Запускать из корня репозитория на сервере:
#   sudo DOMAIN=klyuchremont-samara.ru EMAIL=you@example.com bash klyuchremont/deploy/install.sh
#
# Скрипт идемпотентен: повторный запуск обновляет код и перезапускает сервис,
# не трогая базу заявок и токен администратора.
set -euo pipefail

DOMAIN="${DOMAIN:-}"
EMAIL="${EMAIL:-}"
APP_DIR="${APP_DIR:-/srv/klyuchremont}"
DATA_DIR="${DATA_DIR:-/var/lib/klyuchremont}"
ENV_FILE="${ENV_FILE:-/etc/klyuchremont/env}"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if [[ $EUID -ne 0 ]]; then
  echo "Запустите через sudo" >&2
  exit 1
fi
# При повторном запуске (обновление) DOMAIN можно не указывать: возьмём из конфига nginx.
if [[ -z "$DOMAIN" && -f /etc/nginx/sites-available/klyuchremont ]]; then
  DOMAIN="$(awk '/server_name/ {print $2; exit}' /etc/nginx/sites-available/klyuchremont | sed 's/www\.//')"
fi
if [[ -z "$DOMAIN" ]]; then
  echo "Укажите DOMAIN=ваш-домен.ru" >&2
  exit 1
fi

echo "== 1/8 Пакеты =="
apt-get update -qq
apt-get install -y -qq python3 nginx certbot python3-certbot-nginx sqlite3 ufw curl

echo "== 2/8 Пользователь и каталоги =="
id -u klyuchremont >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin klyuchremont
install -d -o klyuchremont -g klyuchremont -m 750 "$APP_DIR"
install -d -o klyuchremont -g klyuchremont -m 750 "$DATA_DIR"
install -d -m 755 /var/backups/klyuchremont
chown klyuchremont:klyuchremont /var/backups/klyuchremont
chmod 700 /var/backups/klyuchremont

echo "== 2.1/8 Файл подкачки (для серверов с 1 ГБ RAM) =="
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
  echo "Создан /swapfile 1 ГБ (RAM было ${MEM_MB} МБ)"
else
  echo "Подкачка не требуется (RAM ${MEM_MB} МБ)"
fi

echo "== 3/8 Код =="
# Копируем только то, что нужно на сервере: без базы, без локальных заметок.
install -d -o klyuchremont -g klyuchremont -m 750 "$APP_DIR/klyuchremont"
for item in klyuchremont/server.py klyuchremont/max_worker.py klyuchremont/static klyuchremont/deploy klyuchremont/README.md klyuchremont/MAX.md klyuchremont/LAUNCH.md; do
  cp -a "$SRC_DIR/$item" "$APP_DIR/klyuchremont/"
done
chown -R klyuchremont:klyuchremont "$APP_DIR"
find "$APP_DIR" -name '__pycache__' -type d -prune -exec rm -rf {} +

echo "== 4/8 Секреты =="
install -d -m 750 -o root -g klyuchremont /etc/klyuchremont
if [[ ! -f "$ENV_FILE" ]]; then
  ADMIN_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
  cat > "$ENV_FILE" <<EOF
# Секреты КлючРемонт. Не коммитить, не пересылать в мессенджерах.
KR_ADMIN_TOKEN=$ADMIN_TOKEN
KR_DATA_DIR=$DATA_DIR
# Для уведомлений в MAX (после создания бота):
# KR_MAX_TOKEN=
# KR_MAX_CHAT_ID=
EOF
  chown root:klyuchremont "$ENV_FILE"
  chmod 640 "$ENV_FILE"
  echo "Токен администратора создан. Посмотреть: sudo cat $ENV_FILE"
else
  echo "Файл секретов уже есть — не трогаю."
fi

echo "== 5/8 systemd =="
install -m 644 "$APP_DIR/klyuchremont/deploy/klyuchremont.service" /etc/systemd/system/klyuchremont.service
install -m 644 "$APP_DIR/klyuchremont/deploy/klyuchremont-backup.service" /etc/systemd/system/klyuchremont-backup.service
install -m 644 "$APP_DIR/klyuchremont/deploy/klyuchremont-backup.timer" /etc/systemd/system/klyuchremont-backup.timer
systemctl daemon-reload
systemctl enable --now klyuchremont.service
systemctl enable --now klyuchremont-backup.timer

echo "== 6/8 nginx =="
sed "s/klyuchremont-samara.ru/$DOMAIN/g" "$APP_DIR/klyuchremont/deploy/nginx-klyuchremont.conf" \
  > /etc/nginx/sites-available/klyuchremont

# HTTP/2: синтаксис зависит от версии nginx — в 1.25+ `http2 on;`, в старых `listen ... http2`.
NGINX_VER="$(nginx -v 2>&1 | sed -n 's#.*nginx/\([0-9.]*\).*#\1#p')"
NGINX_MINOR="$(echo "$NGINX_VER" | awk -F. '{print $1*1000 + $2}')"
if [[ -n "$NGINX_MINOR" && "$NGINX_MINOR" -ge 1025 ]]; then
  sed -i '/^    listen 443 ssl;$/a\    http2 on;' /etc/nginx/sites-available/klyuchremont
else
  sed -i 's/^    listen 443 ssl;$/    listen 443 ssl http2;/; s/^    listen \[::\]:443 ssl;$/    listen [::]:443 ssl http2;/' \
    /etc/nginx/sites-available/klyuchremont
fi
echo "nginx $NGINX_VER — HTTP/2 настроен"
ln -sf /etc/nginx/sites-available/klyuchremont /etc/nginx/sites-enabled/klyuchremont
rm -f /etc/nginx/sites-enabled/default
mkdir -p /var/www/certbot

# Первый запуск без сертификата: временно отдаём HTTP-заглушку, чтобы прошёл ACME.
cat > /etc/nginx/sites-available/klyuchremont-http-only <<EOF
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { proxy_pass http://127.0.0.1:8001; proxy_set_header Host \$host; }
}
EOF
ln -sf /etc/nginx/sites-available/klyuchremont-http-only /etc/nginx/sites-enabled/klyuchremont
nginx -t
systemctl reload nginx

echo "== 7/8 HTTPS (Let's Encrypt) =="
# Сертификат выпускается только если DNS уже указывает на этот сервер.
if getent hosts "$DOMAIN" | grep -q "$(curl -s -4 --max-time 10 https://api.ipify.org || echo 'x.x.x.x')"; then
  certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos \
          --email "${EMAIL:-admin@$DOMAIN}" --redirect
  ln -sf /etc/nginx/sites-available/klyuchremont /etc/nginx/sites-enabled/klyuchremont
  rm -f /etc/nginx/sites-enabled/klyuchremont-http-only
  nginx -t && systemctl reload nginx
  systemctl enable --now certbot.timer 2>/dev/null || true
else
  echo "Домен $DOMAIN пока не указывает на этот сервер — HTTPS пропущен."
  echo "Когда DNS обновится, выполните: sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN --redirect"
fi

echo "== 8/8 Файрвол и проверка =="
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
sleep 2
curl -fsS -o /dev/null -w "Локальная проверка: HTTP %{http_code}\n" http://127.0.0.1:8001/ || \
  { echo "Сервис не отвечает. Логи: journalctl -u klyuchremont -n 50"; exit 1; }

cat <<EOF

Готово.
Сайт:      https://$DOMAIN
Админка:   https://$DOMAIN/admin   (токен: sudo cat $ENV_FILE)
Логи:      journalctl -u klyuchremont -f
Бэкапы:    sudo systemctl list-timers klyuchremont-backup.timer
Проверить бэкап вручную: sudo systemctl start klyuchremont-backup.service

Не забудьте: politikа обработки данных, ФИО/ИНН, подтверждение цен.
EOF
