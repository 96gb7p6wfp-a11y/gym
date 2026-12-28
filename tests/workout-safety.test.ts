import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retargetedTap, unusualEntry } from '../src/workout-safety.ts';
const row = { kg: 60, reps: 5, done: false, id: 'one' };
const lift = { mode: 'weight', name: 'Hack Squat', target: '4–6 reps', logs: [row] };
test('loaded first sets, implausible reps and tenfold changes require review, ordinary progression does not', () => {
  assert.match(unusualEntry(lift, {...row, kg: 600}), /600 kg/);
  assert.match(unusualEntry(lift, {...row, reps: 50}), /50 reps/);
  assert.ok(unusualEntry(lift, {...row, kg: 6}, row));
  assert.ok(unusualEntry(lift, {...row, kg: 200, coach: row}));
  assert.equal(unusualEntry(lift, {...row, kg: 62.5}, row), '');
  assert.equal(unusualEntry(lift, {...row, kg: 0}, row), '');
  assert.equal(unusualEntry({...lift, quantityUnit: 'm'}, {...row, reps: 150}), '');
  assert.equal(unusualEntry(lift, {...row, kg: 320}, {...row, kg: 317.5}), '');
});
test('a different control sliding under a finger is not a new intention', () => {
  const first = { x: 155, y: 590, at: 100, action: '1/complete' };
  for (const action of ['2/form', '2/complete', '1/increase reps', 'skip rest']) {
    assert.equal(retargetedTap(first, {...first, action, x: 164, at: 190}), true);
    assert.equal(retargetedTap(first, {...first, action, y: 500, at: 192}), false);
    assert.equal(retargetedTap(first, {...first, action, at: 900}), false);
  }
  assert.equal(retargetedTap(first, {...first, at: 180}), false);
});
