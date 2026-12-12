"""Report every planned/current result separately and reject incomplete measurements."""
from collections import Counter
import hashlib
import json
from math import ceil
from pathlib import Path
from statistics import median

folder = Path(__file__).resolve().parent
raw = folder / 'raw'
manifest = json.loads((raw / 'manifest.json').read_text())
fixture_manifest = json.loads((folder/'fixtures/manifest.json').read_text())
history_sizes = (40, 500, 1000)
builds = ('before', 'fixed')
stages = ('cold', 'warm', 'offline', 'delayed', 'complete', 'write')
cells = {(label, size): {} for label in builds for size in history_sizes}
errors = []
for m in fixture_manifest:
    b = (folder/'fixtures'/f"{m['workouts']}.json").read_bytes()
    assert hashlib.sha256(b).hexdigest() == m['sha256'] == manifest['fixtures'][str(m['workouts'])]['hash']
for f in raw.glob('*.json'):
    if f.name == 'manifest.json':
        continue
    r = json.loads(f.read_text())
    label, size, number = r['label'], r['size'], r['round']
    assert 1 <= number <= 20 and number not in cells[label,size]
    cells[label,size][number] = r
    if 'failure' in r:
        errors.append(dict(build=label, workouts=size, round=number, **r['failure']))
    else:
        verify = r['seed']
        assert verify['hash'] == manifest['fixtures'][str(size)]['hash']
        assert verify['count'] == size+1 and verify['completed']==size and len(verify['active'])==1
        assert r['complete']['sessions']==size+1 and r['complete']['n']==1
        assert r['complete']['kg']==50 and r['complete']['reps']==8

def metric(row, stage):
    if stage == 'write':
        return row.get('complete', {}).get('primaryWriteMs')
    return row.get(stage, {}).get('ms')

def distribution(values):
    seq=sorted(v for v in values if v is not None)
    if not seq:
        return {'n':0, 'median':None, 'p95':None}
    return {'n':len(seq), 'median':round(median(seq),1), 'p95':round(seq[ceil(.95*len(seq))-1],1)}

def format_value(x):
    return '—' if x is None else f'{x:,.1f}'

groups=[]
pairs=[]
for size in history_sizes:
    for label in builds:
        rows=cells[label,size]
        group=dict(workouts=size, source=label, attempts=len(rows), successes=sum('failure' not in row for row in rows.values()), missingRounds=sorted(set(range(1,21))-rows.keys()), metrics={}, documentRequests={})
        for stage in stages:
            group['metrics'][stage]=distribution(metric(row,stage) for row in rows.values())
            if stage in ('cold','warm','offline','delayed'):
                group['documentRequests'][stage]=dict(sorted(Counter(row[stage]['documentRequests'] for row in rows.values() if stage in row).items()))
        groups.append(group)
    for stage in stages:
        differences=[]
        for i in range(1,21):
            a=metric(cells['before',size].get(i,{}),stage)
            b=metric(cells['fixed',size].get(i,{}),stage)
            if a is not None and b is not None:
                differences.append(b-a)
        if differences:
            pairs.append({'workouts':size, 'stage':stage, 'n':len(differences), 'slowerPairedRounds':sum(x>0 for x in differences),'medianPairedDeltaMs':round(median(differences),1)})
finished=sum(g['successes'] for g in groups)
attempts=sum(g['attempts'] for g in groups)
summ={'comparison':'Verified PR 14 (69c29e7) vs redesign, alternating separately served builds', 'quantiles':'Median (midpoint of center pair for even counts) and nearest-rank p95, milliseconds.', 'status':'complete' if finished==120 else 'incomplete', 'planned':120, 'attempts':attempts,'successes':finished, 'environment':manifest,'groups':groups,'pairedDiagnostics':pairs,'errors':errors}
(folder/'summary.json').write_text(json.dumps(summ,indent=2)+'\n')

out=['# Setline redesign performance results',
     '',f'{finished}/{attempts} recorded contexts finished from 120 planned. Both sites used the same deterministic synthetic bytes from the previous release audit. See logs/revisions.txt for worktree and built output SHA-256, and raw/manifest.json for browser, CPU quota, asset list and fixture hashes.',
     '', 'Numbers are milliseconds. Each cell shows the median / p95. The p95 is the nearest-rank estimate (19th ordered observation when n=20). No outliers, failed contexts or retries are silently removed. Per-metric sample sizes and any failing stage are recorded in summary.json.',
     '', '| Completed workouts | Build | Finished | Cold Today | Warm Today | Cached offline | Delayed document | Complete to frame | Complete to primary write |',
     '| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
for g in groups:
    values=['{} / {}'.format(format_value(g['metrics'][s]['median']), format_value(g['metrics'][s]['p95'])) for s in stages]
    out.append('| '+' | '.join([str(g['workouts']),g['source'],f"{g['successes']}/{g['attempts']}"]+values)+' |')
out += ['', '## Bundle', '', '| Assets | Verified #14 | Redesign | Change |', '| --- | ---: | ---: | ---: |']
for key,name in [('initial','Entry HTML references, raw bytes'),('initialGzipEstimate','Entry HTML references, gzip estimate bytes'),('all','All emitted JavaScript, raw bytes'),('allCss','All emitted CSS, raw bytes'),('cssGzipEstimate','All emitted CSS, gzip estimate bytes')]:
    a=manifest['before']['sizes'][key];b=manifest['fixed']['sizes'][key]
    out.append(f'| {name} | {a:,} | {b:,} | {b-a:+,} ({(b/a-1)*100:+.2f}%) |')
out += ['', '## Interpretation', '', 'All conditions are local Linux Chromium 390×844 touch emulation with two independent origins, rotating workout counts and alternating source order within each round. Each historical workout has 20 completed working sets; each fixture includes one separate active workout. The measured page verifies the exact storage hash, count and active identity before navigating. Each trial has a fresh browser context, with the shared browser process kept running and a synthetic same-origin seed page left open. It is not a physical iPhone or fully terminated OS/browser startup.',
        '', 'Cold Today uses no installed application shell or prior app asset. Warm reload uses the installed and controlling worker. Offline opens a new document with networking disabled. Delayed startup opens a new cached document with a fixed 1,500 ms delay applied only to actual HTML responses. No CPU or throughput throttling is configured.',
        '', 'The input uses a real Playwright touch tap. Click capture starts the timer; the next animation frame observing the completed control ends the UI measurement. The installed storage wrapper measures a successful synchronous primary setItem return. The captured ID, 50 kg, eight reps and exactly one completed set must match the synthetic fixture. These proxy frame and storage timings do not establish physical display latency, disk flush time or OS crash durability. Gzip is an offline compression estimate. Twenty observations per group have limited tail precision.',
        '', 'Reproduce using the two pinned checkouts with Node 24, npm ci, npm run build and /usr/bin/chromium. From this evidence directory set BEFORE_ROOT and FIXED_ROOT, keep the same fixtures, set OUT_DIR to a fresh directory, and run ROUNDS=20 node bench.mjs while no other browser job is running. python3 summarize.py reads raw/ and computes the two quantiles, every error and the slower-paired-round counts.']
if errors or attempts!=120:
    out += ['', '## Incomplete cells', '', str(len(errors))+' contexts reported errors. See summary.json for their size, build and first failed stage.']
(folder/'RESULTS.md').write_text('\n'.join(out)+'\n')
from compare import comparison
comparison(folder)
print(f'{finished}/{attempts} observations finished, {len(errors)} errors. {folder}/RESULTS.md')
if finished != 120:
    raise SystemExit(2)
