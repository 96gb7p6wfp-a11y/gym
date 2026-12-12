#!/usr/bin/env bash
set -euo pipefail

case "$CHECK" in
  browser-[1-6]) args=(--shard="${CHECK#browser-}/6");;
  targeted-repeated)
    args=(tests/workout-continuity.web.spec.ts tests/v14-backup.web.spec.ts tests/jump-measurement.web.spec.ts tests/exercise-media.web.spec.ts tests/focus-shell.web.spec.ts tests/progression.web.spec.ts --grep 'Complete Set|native share contains the full backup|reach entry and measurement guide remain usable|an actually visited approved image remains available|touch navigation stays quiet while keyboard navigation retains a visible focus ring|strength history groups canonical copies' --repeat-each=3)
    ;;
  *) exit 2;;
esac

evidence="$(cd ../evidence && pwd)"
npm run --silent test:web -- "${args[@]}" --list --reporter=json > "$evidence/discovery.json"
status=0
PLAYWRIGHT_JSON_OUTPUT_NAME="$evidence/results.json" npm run test:web -- "${args[@]}" --retries=0 --output "$evidence/test-results" --reporter=list,json |& tee "$evidence/browser.log" || status=$?
echo "$status" > "$evidence/browser.exit"
if [[ "$status" != 0 ]]; then exit "$status"; fi
python3 ../qa/validation/check-browser.py "$evidence" "$CHECK"
