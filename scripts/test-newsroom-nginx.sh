#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NAME="dthl-newsroom-ci-$$"
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run --rm -d --name "$NAME" -p 127.0.0.1::80 \
  -v "$ROOT/deploy/nginx/newsroom-archive.inc:/etc/nginx/newsroom-archive.inc:ro" \
  -v "$ROOT/scripts/fixtures/newsroom-nginx.conf:/etc/nginx/conf.d/default.conf:ro" \
  nginx:1.28-alpine >/dev/null
docker exec "$NAME" nginx -t
ADDRESS="$(docker port "$NAME" 80/tcp | head -n 1)"
for i in $(seq 1 15); do
  if curl --silent --fail --max-time 2 "http://$ADDRESS/" >/dev/null; then break; fi
  sleep 1
done
node "$ROOT/scripts/check-newsroom-origin.mjs" "http://$ADDRESS/" --origin-only
