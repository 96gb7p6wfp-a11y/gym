#!/usr/bin/env bash
set -euo pipefail
export BEFORE_ROOT="$PWD/baseline"
export FIXED_ROOT="$PWD/product"
out="$PWD/evidence/performance"
mkdir -p "$out/logs"
cp qa/validation/performance/{bench.mjs,fixtures.mjs,summarize.py,compare.py} "$out/"
(cd baseline && npm ci && npm run build) > "$out/logs/before-build.log"
(cd product && npm run build) > "$out/logs/fixed-build.log"
for root in "$BEFORE_ROOT" "$FIXED_ROOT"; do
  (cd "$root" && git rev-parse HEAD && sha256sum package-lock.json dist/index.html dist/service-worker.js)
done > "$out/logs/revisions.txt"
node "$out/fixtures.mjs" "$FIXED_ROOT" > "$out/logs/fixtures.log"
cmp qa/validation/performance/reference-fixtures.json "$out/fixtures/manifest.json"
cd "$out"
ROUNDS=20 node bench.mjs |& tee logs/run.log
python3 summarize.py
python3 - <<'PY'
import json
from pathlib import Path
r = json.loads(Path('summary.json').read_text())
assert not r['errors'] and r['attempts'] == r['successes'] == 120
assert all(m['n'] == 20 for row in r['groups'] for m in row['metrics'].values())
assert all(row['documentRequests']['offline'] == {'0': 20} for row in r['groups'])
PY
