import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalClient, PRE_RESTORE_KEY, STORAGE_KEY } from '../src/storage.ts';

function storage() {
  const values = new Map([[PRE_RESTORE_KEY, 'prior checkpoint']]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

const sample = {
  jumps: { type: 'approach', measurement: 'height', cm: 50, notes: '' },
  readiness: { energy: 'normal', soreness: 'low', joints: {} },
  sprints: { distanceM: 10, seconds: 2, timingMethod: 'manual', protocol: 'Standing start' },
};

for (const field of ['jumps', 'readiness', 'sprints'] as const) {
  test(field + ' admits 9,999 and 10,000 entries across fresh clients and rejects 10,001 atomically', () => {
    const port = storage();
    const rows = Array.from({ length: 10_001 }, (_, index) => ({
      ...sample[field],
      id: '00000000-0000-4000-8000-' + String(index).padStart(12, '0'),
      date: new Date(Date.UTC(2000, 0, index + 1)).toISOString().slice(0, 10),
    }));
    const save = (length: number, version: number) => createLocalClient(port).requestSync('/api/performance', {
      action: 'save', expectedVersion: version, jumps: [], readiness: [], sprints: [], [field]: rows.slice(0, length),
    });
    let version = 0;
    for (const length of [9_999, 10_000]) {
      assert.deepEqual(save(length, version), { version: ++version });
      assert.deepEqual(createLocalClient(port).requestSync('/api/performance')[field], rows.slice(0, length));
    }
    const before = port.getItem(STORAGE_KEY);
    assert.throws(() => save(10_001, version), /valid jump or sprint measurements/);
    assert.equal(port.getItem(STORAGE_KEY), before);
    assert.equal(port.getItem(PRE_RESTORE_KEY), 'prior checkpoint');
    assert.equal(createLocalClient(port).requestSync('/api/performance').version, version);
  });
}

test('a bulk activity save at the overall limit survives reopening without partially importing overflow', () => {
  const port = storage();
  const client = createLocalClient(port);
  const backup = JSON.parse(client.exportBackup());
  const activity = (i: number) => ({
    id: 'walk-' + i, date: '2026-10-07', type: 'walk', name: 'Walk', durationMinutes: 10,
    distanceKm: null, intensity: 'easy', bodyWeightKg: 70, watchCalories: null, notes: '', createdAt: 1, deletedAt: null,
  });
  const existing = Array.from({ length: 4999 }, (_, i) => ({ activity: activity(i), version: 1 }));
  backup.data.activities = existing;
  client.importBackup(JSON.stringify(backup));
  const read = () => createLocalClient(port).requestSync('/api/tracker').activities;
  assert.deepEqual(read(), existing);
  const before = port.getItem(STORAGE_KEY);
  const batch = (indices: number[]) => createLocalClient(port).requestSync('/api/tracker', {
    action: 'activity-batch', activities: indices.map(activity),
  });
  assert.throws(() => batch([4999, 5000]), /Too many extra activities/);
  assert.equal(port.getItem(STORAGE_KEY), before);
  batch([4999]);
  const full = [{ activity: activity(4999), version: 1 }, ...existing];
  assert.deepEqual(read(), full);
  const atLimit = port.getItem(STORAGE_KEY);
  assert.throws(() => batch([5000]), /Too many extra activities/);
  assert.equal(port.getItem(STORAGE_KEY), atLimit);
  assert.deepEqual(read(), full);
  assert.equal(port.getItem(PRE_RESTORE_KEY), 'prior checkpoint');
});
