#!/usr/bin/env bash
# Предполётная проверка перед установкой: домен, DNS, порты, доступность сервера.
# Запуск на сервере: bash klyuchremont/deploy/preflight.sh klyuchremont-samara.ru
set -uo pipefail

DOMAIN="${1:-klyuchremont-samara.ru}"
fail=0

echo "== 1. Домен =="
for name in "$DOMAIN" "www.$DOMAIN"; do
  ip="$(getent ahostsv4 "$name" 2>/dev/null | awk 'NR==1{print $1}')"
  if [[ -n "$ip" ]]; then
    printf '  ok    %-32s -> %s\n' "$name" "$ip"
  else
    printf '  ЖДЁТ  %-32s нет A-записи\n' "$name"; fail=1
  fi
done

MY_IP="$(curl -s -4 --max-time 10 https://api.ipify.org || true)"
echo "  IP этого сервера: ${MY_IP:-не определился (проверьте сеть)}"

if [[ -n "$MY_IP" ]]; then
  dns_ip="$(getent ahostsv4 "$DOMAIN" 2>/dev/null | awk 'NR==1{print $1}')"
  if [[ "$dns_ip" == "$MY_IP" ]]; then
    echo "  ok    домен указывает на этот сервер"
  elif [[ -n "$dns_ip" ]]; then
    echo "  ВНИМАНИЕ домен указывает на $dns_ip, а сервер — $MY_IP"
    echo "          Сертификат не выпустится, пока DNS не совпадёт."
    fail=1
  fi
fi

echo "== 2. Порты =="
for port in 80 443; do
  if ss -ltn "sport = :$port" 2>/dev/null | grep -q LISTEN; then
    printf '  занят  %s — возможно, уже запущен nginx (это нормально при обновлении)\n' "$port"
  else
    printf '  свободен %s\n' "$port"
  fi
done

echo "== 3. Окружение =="
if command -v python3 >/dev/null; then echo "  ok  python3: $(python3 --version)"; else echo "  НЕТ python3"; fail=1; fi
if command -v nginx >/dev/null; then echo "  ok  nginx: $(nginx -v 2>&1 | awk '{print $3}')"; else echo "  nginx не установлен (поставит install.sh)"; fi
if [[ -f /etc/os-release ]]; then
  echo "  ok  ОС: $(grep -m1 '^PRETTY_NAME=' /etc/os-release | cut -d= -f2- | tr -d '\"')"
fi
echo "  RAM: $(free -h | awk '/^Mem:/{print $2}')  диск: $(df -h / | awk 'NR==2{print $4" свободно"}')"

echo "== 4. Доступ в интернет =="
if curl -s --max-time 10 -o /dev/null -w '%{http_code}' https://api.ipify.org | grep -q 200; then
  echo "  ok  интернет есть"
else
  echo "  ВНИМАНИЕ нет доступа в интернет — certbot не сможет выпустить сертификат"; fail=1
fi

if [[ "$fail" == "0" ]]; then
  echo "Итог: можно ставить. Команда: sudo DOMAIN=$DOMAIN EMAIL=ваша@почта.ru bash klyuchremont/deploy/install.sh"
else
  echo "Итог: есть незакрытые пункты — смотрите пометки выше"
fi
exit "$fail"
