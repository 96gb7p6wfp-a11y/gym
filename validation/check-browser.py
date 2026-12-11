import json
import sys
from collections import Counter
from pathlib import Path

out = Path(sys.argv[1])

def cases(report):
    def visit(suite):
        for spec in suite.get('specs', []):
            for test in spec['tests']:
                yield (spec['id'], test['projectName']), test
        for child in suite.get('suites', []):
            yield from visit(child)
    return list(visit(report))

expected = Counter(identity for identity, _ in cases(json.loads((out/'discovery.json').read_text())))
report = json.loads((out/'results.json').read_text())
actual = cases(report)
if not expected or expected != Counter(identity for identity, _ in actual):
    raise SystemExit('Missing or duplicated executions relative to Playwright discovery.')
for identity, test in actual:
    results = test['results']
    if (test['status'] != 'expected' or test['expectedStatus'] != 'passed' or len(results) != 1
            or results[0]['status'] != 'passed' or results[0]['retry'] != 0):
        raise SystemExit(f'Expected exactly one successful attempt for {identity}.')
stats = report['stats']
if (report['errors'] or len(actual) != stats['expected'] or
        any(stats[field] for field in ('unexpected', 'flaky', 'skipped'))):
    raise SystemExit(f'Incomplete browser suite: {stats}')
if sys.argv[2] == 'targeted-repeated' and len(actual) != 60:
    raise SystemExit(f'Expected 60 repeated executions, saw {len(actual)}.')
print(f'{len(actual)} passed; zero skipped, retries or unexpected failures.')
