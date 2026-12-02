#!/usr/bin/env bash
# Local stand-in for the host's scheduler: calls every cron route once a minute.
# Cron routes live in the customer site app (apps/shop, port 3000), never in the admin app.
# Keep CRON_ROUTES in step with the cron table in docs/dev/codebase-map.md.
set -uo pipefail
cd "$(dirname "$0")/.."
set -a; [ -f .env.local ] && . ./.env.local; set +a
APP_URL="${APP_URL:-http://localhost:3000}"
CRON_ROUTES=(
  "/api/cron/release-holds"   # every minute: expire unpaid orders, release stock and credit holds (FR-PAY-006, FR-CRD-005). Built in P1/P5
  "/api/cron/retry-emails"    # resend queued emails (FR-ORD-008). Built in P1
  # P9 only (CR-011), uncomment when built:
  # "/api/cron/send-alerts"   # back-in-stock grouping and sending (FR-MKT-002)
  # "/api/cron/expire-alerts" # 90-day alert expiry (FR-MKT-003)
)
[ ${#CRON_ROUTES[@]} -gt 0 ] || { echo "No cron routes listed yet. Add them to CRON_ROUTES in $0"; exit 0; }
while true; do
  for r in "${CRON_ROUTES[@]}"; do
    code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "Authorization: Bearer ${CRON_SECRET:-}" "$APP_URL$r")
    echo "$(date +%T) $r $code"
  done
  sleep 60
done
