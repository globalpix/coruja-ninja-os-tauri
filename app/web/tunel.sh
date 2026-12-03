#!/bin/bash
# Sobe a casca web + Metro (8081) + túnel, tudo pelo systemd. Um só comando de volta.
set -u
cd "$(dirname "$0")"
# Metro (Expo web) — porta 8081
if ! ss -ltn | grep -q ':8081 '; then
  cd /home/fabri/coruja-ninja-os/mobile
  EXPO_PACKAGER_HOSTNAME=192.168.0.3 setsid npx expo start --host lan --port 8081 --web >/tmp/expo.log 2>&1 &
  cd -
fi
# Casca + proxy (8082)
if ! ss -ltn | grep -q ':8082 '; then
  setsid python3 "$(dirname "$0")/proxy.py" >/tmp/proxy.log 2>&1 &
fi
sleep 8
# Túnel: reaproveita o endereço salvo se ainda estiver de pé
if ! pgrep -f "cloudflared tunnel --url http://127.0.0.1:8082" >/dev/null; then
  setsid /home/fabri/coruja-ninja-os/app/web/cloudflared tunnel --url http://127.0.0.1:8082 --no-autoupdate >/tmp/cf.log 2>&1 &
fi
