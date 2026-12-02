#!/usr/bin/env bash
# After a spec change: list open issues that mention the changed IDs, so they can be updated.
# Usage: scripts/stale-issues.sh FR-INV-003 FR-PAY-006
set -euo pipefail
[ $# -gt 0 ] || { echo "usage: $0 ID [ID...]"; exit 1; }
for id in "$@"; do
  gh issue list --state open --search "\"$id\" in:body" --json number,title -q '.[] | "#\(.number) \(.title)"' | sed "s/^/$id: /"
done
