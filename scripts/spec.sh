#!/usr/bin/env bash
# Print only the spec blocks you ask for, so nobody loads whole spec files.
# Usage: scripts/spec.sh FR-INV-003 NFR-PERF-001 DES-022 11:5.6 DEC-158 OQ-023 CR-011
set -uo pipefail
SPEC="$(cd "$(dirname "$0")/.." && pwd)/docs/spec"
if [ $# -eq 0 ]; then
  echo "usage: $0 ID...  (FR-/NFR- IDs, DES-NNN, DEC-/OQ-/CR-NNN, or NN:x.y for module NN section x.y)"; exit 1
fi
for id in "$@"; do
  case "$id" in
    FR-*|NFR-*)
      f=$(grep -l -E "^### ${id}([: ]|$)" "$SPEC"/*.md 2>/dev/null | head -1)
      if [ -z "$f" ]; then echo "!! $id not found"; continue; fi
      echo "=== $id ($(basename "$f"))"
      awk -v id="$id" '
        !p && index($0, "### " id)==1 { p=1; print; next }
        p && (/^### / || /^## / || /^---$/) { exit }
        p { print }' "$f" ;;
    DES-*)
      f="$SPEC/11-design-system.md"
      out=$(awk -v id="$id" '
        !p && (index($0, "**" id " ")==1 || index($0, "**" id ":")==1) { p=1; print; next }
        p && (/^\*\*DES-[0-9]/ || /^#/) { exit }
        p { print }' "$f")
      echo "=== $id (11-design-system.md)"
      if [ -n "$out" ]; then echo "$out"; else grep -n -- "$id" "$f" | head -5 | cut -c1-300; fi ;;
    DEC-*|OQ-*|CR-*)
      echo "=== $id"
      grep -h -E "^\| ${id} \|" "$SPEC"/decision-log.md "$SPEC"/open-questions.md "$SPEC"/change-log.md || echo "!! $id not found" ;;
    [0-9][0-9]:*)
      mod="${id%%:*}"; sec="${id#*:}"
      f=$(ls "$SPEC"/"$mod"-*.md 2>/dev/null | head -1)
      if [ -z "$f" ]; then echo "!! module $mod not found"; continue; fi
      echo "=== $(basename "$f") section $sec"
      awk -v s="$sec" '
        !p && /^##+ / { h=$0; sub(/^#+ /, "", h); if (index(h, s ".")==1 || index(h, s " ")==1) { match($0, /^#+/); lvl=RLENGTH; p=1; print; next } }
        p && /^#+ / { match($0, /^#+/); if (RLENGTH <= lvl) exit }
        p { print }' "$f" ;;
    *) echo "!! don't know how to read $id" ;;
  esac
done
