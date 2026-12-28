import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewLifts, exportLifts } from '../src/lift-transfer.ts';
import { createLocalClient, STORAGE_KEY } from '../src/storage.ts';
import { emptyPerformance } from '../src/performance-data.ts';
import { csvRows } from '../src/csv.ts';

const strong = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2025-12-01 15:00:00,Upper,45m,Bench Press (Barbell),1,50,8,0,0,,,8`;
const hevy = `title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe
"Upper, day one","1 Dec 2025, 15:00","1 Dec 2025, 15:45",,Bench Press (Barbell),,,0,warmup,25,8,,,
"Upper, day one","1 Dec 2025, 15:00","1 Dec 2025, 15:45",,Bench Press (Barbell),,,1,normal,50,8,,,8`;
function local() {
  const values = new Map<string, string>();
  const port = {
    getItem: (key:string) => values.get(key) ?? null,
    setItem: (key:string, value:string) => { values.set(key, value); },
    removeItem: (key:string) => { values.delete(key); },
  };
  return { client: createLocalClient(port), port, read: () => JSON.parse(values.get(STORAGE_KEY)!) };
}

test('Strong and Hevy produce one comparable working lift, preserving numeric zero reserve and explicit units', () => {
  for (const [source, csv] of [['Strong', strong], ['Hevy', hevy]]) {
    const preview = previewLifts(csv, []);
    assert.equal(preview.source, source);
    assert.equal(preview.skipped, source === 'Hevy' ? 1 : 0);
    const [session] = preview.sessions;
    assert.equal(session.elapsedMs, 45 * 60000);
    assert.equal(session.exercises[0].exerciseId, 'bench-press');
    assert.equal(session.exercises[0].logs.length, 1);
    assert.equal(session.exercises[0].logs[0].rir, 2);
    assert.equal(previewLifts(csv, [session]).duplicates, 1);
    assert.equal(previewLifts(csv, [session]).sessions.length, 0);
  }
  assert.equal(previewLifts(strong, [], 'lb').sessions[0].exercises[0].logs[0].kg, 22.68);
  assert.equal(previewLifts(hevy, [], 'lb').sessions[0].exercises[0].logs[0].kg, 50);
  assert.equal(previewLifts(strong.replace(/,8$/, ',10'), []).sessions[0].exercises[0].logs[0].rir, 0);
  assert.equal(previewLifts(strong.replaceAll(',', ';').replace(';50;', ';50,5;'), []).sessions[0].exercises[0].logs[0].kg, 50.5);
});

test('rejects suspicious inputs, malformed rows and duplicate sets before writing', () => {
  for (const bad of [strong.replace(',50,', ',5000,'), strong.replace(',8,', ',800,'), strong.replace('12-01', '02-30'),
    strong.replace(',50,', ',,'), strong.replace(',50,', ',5x,'), strong + '\n' + strong.split('\n')[1], hevy + '"']) {
    assert.throws(() => previewLifts(bad, []));
  }
  const unseen = previewLifts(strong.replace('Bench Press (Barbell)', 'One-off press'), []);
  assert.equal(unseen.sessions[0].exercises[0].exerciseId, undefined);
});

test('batch append preserves existing records and backup extensions and only undoes an untouched batch', () => {
  const {client, read, port} = local();
  const prior = previewLifts(strong.replace('12-01','11-01'), []).sessions[0];
  const sessions = previewLifts(hevy, [prior]).sessions;
  client.requestSync('/api/tracker', { action: 'session', session: prior, expectedVersion: 0 });
  const original = read();
  original.sessions[0].legacyField = 'preserve';
  port.setItem(STORAGE_KEY, JSON.stringify(original));
  const result = client.requestSync('/api/tracker', { action: 'history-import', sessions });
  assert.equal(read().sessions.length, 2);
  assert.deepEqual(read().sessions[1], original.sessions[0]);
  assert.deepEqual(read().profile, original.profile);
  const bytes = port.getItem(STORAGE_KEY);
  assert.throws(() => client.requestSync('/api/tracker', { action: 'history-import', sessions: [...previewLifts(strong.replace('12-01','10-01'), []).sessions, ...sessions] }));
  assert.equal(port.getItem(STORAGE_KEY), bytes);
  const other = local();
  other.client.importBackup(client.exportBackup());
  assert.deepEqual(other.read().sessions, read().sessions);
  client.requestSync('/api/tracker', { action: 'undo-history-import', token: result.token });
  assert.deepEqual(read(), original);
  const second = client.requestSync('/api/tracker', { action: 'history-import', sessions });
  client.requestSync('/api/tracker', { action: 'session', session: { ...sessions[0], notes: 'Edited' }, expectedVersion: 1 });
  assert.throws(() => client.requestSync('/api/tracker', { action: 'undo-history-import', token: second.token }));
  assert.equal(read().sessions[0].session.notes, 'Edited');
});

test('active workouts and stale cross-tab preview conflicts never get replaced', () => {
  const {client, port} = local();
  const prior = previewLifts(strong.replace('12-01','11-01'), []).sessions[0];
  const sessions = previewLifts(hevy, []).sessions;
  client.requestSync('/api/tracker', { action: 'session', session: { ...prior, status: 'active', finishedAt: null }, expectedVersion: 0 });
  const bytes = port.getItem(STORAGE_KEY);
  assert.throws(() => client.requestSync('/api/tracker', { action: 'history-import', sessions }), /active/);
  assert.equal(port.getItem(STORAGE_KEY), bytes);
  client.requestSync('/api/tracker', { action: 'session', session: prior, expectedVersion: 1 });
  createLocalClient(port).requestSync('/api/tracker', { action: 'session', session: sessions[0], expectedVersion: 0 });
  assert.throws(() => client.requestSync('/api/tracker', { action: 'history-import', sessions }), /already saved/);
});

test('CSV export filters by date, labels warm-ups separately, excludes notes and protects spreadsheet cells', () => {
  const first = previewLifts(strong, []).sessions[0];
  const second = previewLifts(hevy, []).sessions[0];
  second.date = '2025-11-30';
  first.name = '=1+2';
  first.exercises[0].rampSets = [{ id: 'a', kg: 20, reps: 6 }];
  first.exercises[0].equipmentLabel = 'bar, red';
  const perf = emptyPerformance();
  perf.jumps.push({id: crypto.randomUUID(), date: first.date, type: 'standing', measurement: 'height', cm: 60, notes: 'confidential'});
  const csv = exportLifts([first,second], perf, first.date, first.date);
  assert.doesNotMatch(csv, /confidential|Upper|Imported/);
  const rows = csvRows(csv, 6);
  assert.equal(rows.length, 4);
  assert.equal(rows[1][1], "'=1+2");
  assert.equal(rows[1][5], 'warmup');
  assert.equal(rows[2][3], 'bar, red');
  assert.equal(rows[2][8], '2');
  assert.equal(rows[3][11], '60');
});

test('file verification ignores export time only and detects different lifts or unreadable files', async () => {
  const { backupMatches } = await import('../src/storage.ts');
  const {client, port} = local();
  const original = client.exportBackup();
  const later = { ...JSON.parse(original), exportedAt: '2025-02-02T10:30:00Z' };
  assert.equal(backupMatches(JSON.stringify(later), original), true);
  assert.throws(() => backupMatches('{', original));
  client.requestSync('/api/tracker', { action: 'history-import', sessions: previewLifts(strong, []).sessions });
  const bytes = port.getItem(STORAGE_KEY);
  assert.equal(backupMatches(client.exportBackup(), original), false);
  assert.equal(port.getItem(STORAGE_KEY), bytes);
});

test('dumbbell units require opt-in and convert every working set exactly once', () => {
  const text = strong.replace('Barbell','Dumbbell') + '\n' + strong.split('\n')[1].replace('Barbell','Dumbbell').replace(',1,50,',',2,45,');
  for (const basis of ['unknown','each','pair'] as const) {
    const lift = previewLifts(text, [], 'kg', basis).sessions[0].exercises[0];
    assert.equal(lift.loadBasis,basis === 'unknown' ? undefined : 'per-hand');
    assert.deepEqual(lift.logs.map(log=>log.kg),basis === 'pair' ? [25,22.5] : [50,45]);
  }
});
