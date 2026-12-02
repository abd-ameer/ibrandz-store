#!/usr/bin/env bash
# Create GitHub issues from docs/dev/backlog/<PHASE>/*.md. Safe to re-run: skips titles that already exist.
# Usage: scripts/seed-issues.sh P1
set -euo pipefail
phase="${1:?usage: scripts/seed-issues.sh P1}"
dir="$(cd "$(dirname "$0")/.." && pwd)/docs/dev/backlog/$phase"
[ -d "$dir" ] || { echo "no folder $dir"; exit 1; }

for l in "phase:$phase|ededed" "schema|fbca04" "risk:high|d93f0b" "needs-human|0e8a16" "agent:blocked|b60205" "post-launch|c5def5"; do
  gh label create "${l%%|*}" --color "${l##*|}" --force >/dev/null
done

for f in "$dir"/*.md; do
  title=$(sed -n 's/^title: //p' "$f" | head -1)
  labels=$(sed -n 's/^labels: //p' "$f" | head -1)
  if [ -z "$title" ]; then echo "skip $(basename "$f"): no title line"; continue; fi
  key="${title%% *}"   # for example P1-03
  if gh issue list --state all --search "$key in:title" --json title -q '.[].title' | grep -q "^$key "; then
    echo "exists:  $title"; continue
  fi
  body=$(awk 'f { print } /^---$/ && !f { f=1 }' "$f")
  url=$(gh issue create --title "$title" --label "$labels" --body "$body")
  echo "created: $title -> $url"
done
