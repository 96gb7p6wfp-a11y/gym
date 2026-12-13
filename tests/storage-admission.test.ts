import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../src/domain.js';
import { createLocalClient, PRE_RESTORE_KEY, STORAGE_KEY } from '../src/storage.ts';

function stored(data: unknown) {
  const values = new Map([[STORAGE_KEY, JSON.stringify(data)], [PRE_RESTORE_KEY, 'prior checkpoint bytes']]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

const empty = { schemaVersion: 1, profile: DEFAULT_PROFILE, profileVersion: 1, sessions: [], activities: [], nutrition: [],
  reminders: { items: [], entries: [] } };
const id = (i: number) => '00000000-0000-4000-8000-' + String(i).padStart(12, '0');
const day = (i: number) => new Date(Date.UTC(2000, 0, i + 1)).toISOString().slice(0, 10);
const rows = <T>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
const session = (i: number) => ({ id: id(i), date: '2020-01-01', day: 2, name: 'Recovery', kind: 'recovery',
  status: 'completed', startedAt: 1, finishedAt: 2, elapsedMs: 1, runningSince: null, bodyWeight: null,
  met: 2, watchCalories: null, notes: '', exercises: [] });
const nutrition = (i: number) => ({ id: id(i), date: '2020-01-01', payload: { kind: 'weight', kg: 70 } });
const activity = (i: number) => ({ id: id(i), date: '2020-01-01', type: 'walk', name: 'Walk', durationMinutes: 10,
  distanceKm: null, intensity: 'easy', bodyWeightKg: 70, watchCalories: null, notes: '', createdAt: 1, deletedAt: null });
const reminder = (i: number) => ({ id: id(i), name: 'Lunch', kind: 'meal', instructions: 'Lunch',
  schedule: 'once-daily', timing: 'meal', time: null, confirmed: true, enabled: true });
const entry = (i: number) => ({ id: id(0) + ':' + day(i), reminderId: id(0), date: day(i),
  status: 'pending', takenAt: null, updatedAt: 1 });

interface Collection {
  name: string;
  limit: number;
  endpoint: string;
  field: string;
  seed: (count: number) => unknown;
  payload: (i: number) => Record<string, unknown>;
}
const collections: Collection[] = [
  { name: 'workouts', limit: 5000, endpoint: '/api/tracker', field: 'sessions',
    seed: count => ({ ...empty, sessions: rows(count, i => ({ session: session(i), version: 1 })) }),
    payload: i => ({ action: 'session', session: session(i) }) },
  { name: 'nutrition records', limit: 10000, endpoint: '/api/nutrition', field: 'records',
    seed: count => ({ ...empty, nutrition: rows(count, i => ({ ...nutrition(i), version: 1 })) }),
    payload: nutrition },
  { name: 'extra activities', limit: 5000, endpoint: '/api/tracker', field: 'activities',
    seed: count => ({ ...empty, activities: rows(count, i => ({ activity: activity(i), version: 1 })) }),
    payload: i => ({ action: 'activity', activity: activity(i) }) },
  { name: 'reminders', limit: 200, endpoint: '/api/reminders', field: 'items',
    seed: count => ({ ...empty, reminders: { items: rows(count, i => ({ reminder: reminder(i), version: 1 })), entries: [] } }),
    payload: i => ({ action: 'reminder', reminder: reminder(i) }) },
  { name: 'reminder entries', limit: 20000, endpoint: '/api/reminders', field: 'entries',
    seed: count => ({ ...empty, reminders: { items: [{ reminder: reminder(0), version: 1 }], entries: rows(count, i => ({ entry: entry(i), version: 1 })) } }),
    payload: i => ({ action: 'entry', entry: entry(i) }) },
];

for (const c of collections) {
  test(c.name + ': inserts stop exactly at the readable limit; existing rows remain editable', () => {
    const store = stored(c.seed(c.limit - 1));
    function freshCount() {
      const field = createLocalClient(store).requestSync(c.endpoint)[c.field];
      assert.ok(Array.isArray(field)); return field.length;
    }
    assert.equal(freshCount(), c.limit - 1);
    const client = createLocalClient(store);
    assert.deepEqual(client.requestSync(c.endpoint, { ...c.payload(c.limit - 1), expectedVersion: 0 }), { version: 1 });
    assert.equal(freshCount(), c.limit);
    assert.deepEqual(client.requestSync(c.endpoint, { ...c.payload(0), expectedVersion: 1 }), { version: 2 });
    const before = store.getItem(STORAGE_KEY);
    assert.throws(() => client.requestSync(c.endpoint, { ...c.payload(c.limit), expectedVersion: 0 }), new RegExp('Too many ' + c.name));
    assert.equal(store.getItem(STORAGE_KEY), before);
    assert.equal(freshCount(), c.limit);
    assert.equal(store.getItem(PRE_RESTORE_KEY), 'prior checkpoint bytes');
  });

  test(c.name + ': an existing over-limit store remains available for exact recovery', () => {
    const store = stored(c.seed(c.limit + 1)), raw = store.getItem(STORAGE_KEY);
    const client = createLocalClient(store);
    const diagnostic = new RegExp('Too many ' + c.name + '.*Export recovery copy');
    assert.throws(() => client.requestSync(c.endpoint), diagnostic);
    assert.throws(() => client.requestSync(c.endpoint, { ...c.payload(0), expectedVersion: 1 }), diagnostic);
    assert.equal(JSON.parse(client.exportRecovery()).raw, raw);
    assert.equal(store.getItem(STORAGE_KEY), raw);
    assert.equal(store.getItem(PRE_RESTORE_KEY), 'prior checkpoint bytes');
  });
}

test('the last safe record version remains readable, and cannot be incremented into an unreadable one', () => {
  const store = stored({ ...empty, sessions: [{ session: session(0), version: Number.MAX_SAFE_INTEGER - 1 }] });
  const payload = { action: 'session', session: session(0) };
  assert.deepEqual(createLocalClient(store).requestSync('/api/tracker', { ...payload, expectedVersion: Number.MAX_SAFE_INTEGER - 1 }), { version: Number.MAX_SAFE_INTEGER });
  const before = store.getItem(STORAGE_KEY);
  assert.throws(() => createLocalClient(store).requestSync('/api/tracker', { ...payload, expectedVersion: Number.MAX_SAFE_INTEGER }), /version limit/);
  assert.equal(store.getItem(STORAGE_KEY), before);
});

test('session timestamps must survive JSON serialization before a write is acknowledged', () => {
  const store = stored(empty), before = store.getItem(STORAGE_KEY);
  for (const field of ['startedAt', 'finishedAt', 'runningSince']) {
    assert.throws(() => createLocalClient(store).requestSync('/api/tracker', { action: 'session', expectedVersion: 0,
      session: { ...session(0), [field]: Infinity } }), /valid workout/);
    assert.equal(store.getItem(STORAGE_KEY), before);
  }
  assert.deepEqual(createLocalClient(store).requestSync('/api/tracker').sessions, []);
});
