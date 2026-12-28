import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewLifts } from '../src/lift-transfer.ts';
import { effortRecap, coachNote } from '../src/training-recap.ts';
import { emptyPerformance } from '../src/performance-data.ts';
import { getCoachStrengthTrends } from '../src/coach-progress.ts';

function session() {
  const csv = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2025-12-01 15:00:00,Upper,45m,Bench Press (Barbell),1,60,5,0,0,,,10
2025-12-01 15:00:00,Upper,45m,Bench Press (Barbell),2,55,4,0,0,,,7`;
  const workout = previewLifts(csv, []).sessions[0];
  workout.exercises[0].targetRir = 3;
  return workout;
}

test('effort review distinguishes a missed reserve and successful correction from the heaviest set', () => {
  const workout = session();
  const review = effortRecap(workout)!;
  assert.equal(review.result, 'Back on target');
  assert.match(review.reason, /60 kg × 5 · 0 reps left/);
  assert.match(review.next, /55 kg × 4/);
  const [trend] = getCoachStrengthTrends([workout], workout.date, '4w');
  assert.equal(trend.latest.kg, 55);
  assert.equal(trend.latest.rir, 3);
  workout.exercises[0].logs[1].formBreak = true;
  assert.equal(effortRecap(workout)?.result, 'Ease the effort');
  workout.exercises[0].stoppedForPain = true;
  assert.equal(effortRecap(workout)?.result, 'Pain flagged');
  workout.exercises[0].stoppedForPain = false;
  workout.exercises[0].preparationOnly = true;
  assert.equal(effortRecap(workout), undefined);
});

test('seven-day coach notes are selective, omit private fields, unfinished workouts and old measurements', () => {
  const workout = session();
  workout.notes = 'confidential';
  workout.name = 'confidential';
  workout.exercises[0].equipmentLabel = 'confidential';
  workout.exercises[0].rampSets = [{ id: 'a', kg: 22, reps: 6 }];
  const performance = emptyPerformance();
  performance.readiness.push({ id: crypto.randomUUID(), date: workout.date, energy: 'low', soreness: 'high' });
  performance.jumps.push({ id: crypto.randomUUID(), date: workout.date, type: 'approach', measurement: 'height', cm: 62, notes: 'confidential' },
    { id: crypto.randomUUID(), date: '2025-10-10', type: 'standing', measurement: 'touch', cm: 301, notes: '' });
  const input = { sessions: [workout, { ...workout, id: crypto.randomUUID(), status: 'active' as const }], activities: [], performance, startDate: '2025-11-29', endDate: '2025-12-05' };
  const full = coachNote(input);
  assert.match(full, /2 completed sets/);
  assert.match(full, /approach height 62 cm/);
  assert.match(full, /60 kg × 5/);
  assert.doesNotMatch(full, /301|confidential|low energy|22 kg/);
  const filtered = coachNote({ ...input, includeReadiness: true, includeLifts: false });
  assert.match(filtered, /low energy/);
  assert.doesNotMatch(filtered, /kg|Bench/);
});
