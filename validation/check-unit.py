import re
import sys
from pathlib import Path

text = re.sub(r'\x1b\[[0-9;]*m', '', Path(sys.argv[1]).read_text())
counts = {}
for key in ('tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
    found = re.findall(r'^.*?\b' + key + r' (\d+)\s*$', text, re.M)
    if not found:
        raise SystemExit(f'Missing final count: {key}')
    counts[key] = int(found[-1])
print(counts)
if not (counts['tests'] > 0 and counts['tests'] == counts['pass'] and
        all(counts[k] == 0 for k in ('fail', 'cancelled', 'skipped', 'todo'))):
    raise SystemExit('Unit execution was incomplete or failed.')
