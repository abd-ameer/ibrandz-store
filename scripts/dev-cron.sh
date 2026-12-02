#!/usr/bin/env bash
# Local stand-in for the host's scheduler: calls every cron route once a minute.
# Keep CRON_ROUTES in step with the cron table in docs/dev/codebase-map.md.
set -uo pipefail
cd "$(dirname "$0")/.."
set -a; [ -f .env.local ] && . ./.env.local; set +a
APP_URL="${APP_URL:-http://localhost:3000}"
CRON_ROUTES=(
  # "/api/cron/release-holds"
)
[ ${#CRON_ROUTES[@]} -gt 0 ] || { echo "No cron routes listed yet. Add them to CRON_ROUTES in $0"; exit 0; }
while true; do
  for r in "${CRON_ROUTES[@]}"; do
    code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${CRON_SECRET:-}" "$APP_URL$r")
    echo "$(date +%T) $r $code"
  done
  sleep 60
done
