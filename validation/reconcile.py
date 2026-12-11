"""Reconcile six Playwright shards and two independently paired benchmark runs."""
from collections import Counter
from pathlib import Path
import hashlib
import json
import re
import shutil
from statistics import median
import sys

root = Path(sys.argv[1])
output = root / 'summary'
output.mkdir(parents=True, exist_ok=True)
revision = (Path(__file__).parent / 'CANDIDATE_SHA').read_text().strip()


def load(path):
    return json.loads(path.read_bytes())


def save(name, value):
    (output / name).write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def artifact(job):
    folder = root / 'artifacts' / f'{job}-{revision}'
    assert (folder / 'candidate.txt').read_text().strip() == revision, job
    return folder


def cases(suite):
    for spec in suite.get('specs', []):
        for test in spec['tests']:
            yield (spec['id'], test['projectName']), spec['title'], test
    for child in suite.get('suites', []):
        yield from cases(child)


unit = artifact('type-unit-build')
unit_text = re.sub(r'\x1b\[[0-9;]*m', '', (unit / 'unit.log').read_text())
counts = {}
for key in ('tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
    counts[key] = int(re.findall(r'^.*?\b' + key + r' (\d+)\s*$', unit_text, re.M)[-1])
assert counts['tests'] == counts['pass'] > 0 and not any(counts[k] for k in ('fail', 'cancelled', 'skipped', 'todo'))
for filename in ('build.sha256', 'environment.txt', 'candidate.txt'):
    shutil.copyfile(unit / filename, output / filename)
whole = load(unit / 'full-discovery.json')
assert not whole['errors']
expected = Counter(identity for identity, _, _ in cases(whole))
assert len(expected) == sum(expected.values()) > 0
seen = Counter()
errors = []
shards = {}
repeated = {}
for job in [f'browser-{n}' for n in range(1, 7)] + ['targeted-repeated']:
    folder = artifact(job)
    report = load(folder / 'results.json')
    discovery = load(folder / 'discovery.json')
    items = list(cases(report))
    ids = Counter(identity for identity, _, _ in items)
    assert ids == Counter(identity for identity, _, _ in cases(discovery)) and not discovery['errors'], job
    if job == 'targeted-repeated':
        repeated = Counter(title for _, title, _ in items)
        assert len(repeated) == 7 and set(repeated.values()) == {10}, repeated
    else:
        seen.update(ids)
    for _, title, test in items:
        attempts = test['results']
        if (len(attempts) != 1 or attempts[0]['retry'] != 0 or attempts[0]['status'] != 'passed'
                or test['expectedStatus'] != 'passed' or test['status'] != 'expected'):
            errors.append({'job': job, 'title': title, 'attempts': [a['status'] for a in attempts]})
    stats = report['stats']
    shards[job] = {field: stats[field] for field in ('expected', 'unexpected', 'skipped', 'flaky')}
    if report['errors'] or sum(shards[job].values()) != len(items) or int((folder / 'browser.exit').read_text()) != 0:
        errors.append({'job': job, 'status': 'Incomplete or failed suite'})
assert seen == expected, 'The six shards do not cover the unique cases in unsharded discovery.'
save('tests.json', {'candidate': revision, 'unit': counts, 'uniqueBrowserCases': len(seen), 'shards': shards,
                    'targetedRepetitions': repeated, 'failures': errors})
print(f"Unit {counts['pass']}/{counts['tests']}; {len(seen)} unique browser cases; {sum(repeated.values())} targeted executions")
for job in ('benchmark-pr14', 'benchmark-main'):
    folder = artifact(job) / 'performance'
    values = load(folder / 'summary.json')
    assert values['successes'] == values['attempts'] == values['planned'] == 120 and not values['errors'], job
    assert revision in (folder / 'logs/revisions.txt').read_text().splitlines(), job
    manifest = load(folder / 'raw/manifest.json')
    reference = Path(__file__).parent / 'performance/reference-fixtures.json'
    for fixture in load(reference):
        n = fixture['workouts']
        assert hashlib.sha256((folder / f'fixtures/{n}.json').read_bytes()).hexdigest() == fixture['sha256'] == manifest['fixtures'][str(n)]['hash']
    samples = [load(p) for p in (folder / 'raw').glob('*.json') if p.name != 'manifest.json']
    for sample in samples:
        assert sample['offline']['documentRequests'] == 0 and sample['complete']['sessions'] == sample['size'] + 1
        assert (sample['complete']['n'], sample['complete']['kg'], sample['complete']['reps']) == (1, 50, 8)
    for group in values['groups']:
        observations = [s for s in samples if s['label'] == group['source'] and s['size'] == group['workouts']]
        assert sorted(s['round'] for s in observations) == list(range(1, 21))
        for stage, stats in group['metrics'].items():
            timings = sorted(s['complete']['primaryWriteMs'] if stage == 'write' else s[stage]['ms'] for s in observations)
            assert {'n': 20, 'median': round(median(timings), 1), 'p95': round(timings[18], 1)} == stats
    save(job + '.json', values)
    shutil.copyfile(folder / 'comparison.zh.md', output / (job + '.zh.md'))
    print(f'{job}: 120/120 verified against raw samples')
observation = artifact('benchmark-main') / 'production-observation.json'
if observation.exists():
    shutil.copyfile(observation, output / observation.name)
if errors:
    raise SystemExit(f'{len(errors)} browser failures or incomplete executions; see tests.json.')
