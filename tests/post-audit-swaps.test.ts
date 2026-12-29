import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, SessionSchema, createSession } from '../src/domain.js';
import { findLibraryExercise, matchesGym, rankAlternatives, searchExercises, toPlanExercise } from '../src/exercise-library.ts';
import { areComparableExercises } from '../src/exercise-identity.ts';
import { getExerciseGuide } from '../src/exercise-guides.ts';
import { estimateWorkoutMinutes, reviewSwap } from '../src/exercise-swap.ts';
import { removeSessionExercise, replaceSessionExercise, replacePlanExercise } from '../src/workout-customization.ts';

const row = (name: string) => toPlanExercise(findLibraryExercise(name)!);
const prescription = () => ({ ...row('hip-thrust-machine'), target: '6–8 reps', sets: 2, targetRir: 3,
  targetRpe: 7, rest: 180, defaultKg: 80, equipmentLabel: 'QA machine' });
const plan = () => ({ ...DEFAULT_PROFILE.plan[2], exercises: [prescription(), row('leg-press')] });
const session = () => SessionSchema.parse({ ...createSession(plan(), 2, '2026-11-04', DEFAULT_PROFILE, []),
  coaching: { dose: 'lighter', eliteWeek: 3, flags: ['practice', 'short'] } });

test('gym abbreviations and named presses rank before incidental equipment', () => {
  for (const [query, name] of [['db bench', 'Dumbbell Bench Press'], ['bench', 'Barbell Bench Press'],
    ['bench press', 'Barbell Bench Press'], ['BB bench', 'Barbell Bench Press'], ['db rdl','Dumbbell Romanian Deadlift'],
    ['Dumb-bell Bench', 'Dumbbell Bench Press'], ['pushups', 'Push-up']]) {
    assert.equal(searchExercises(query)[0]?.name, name);
  }
  assert.equal(row('Dumbbell Bench Press').loadBasis, 'per-hand');
  assert.equal(row('Barbell Bench Press').loadBasis, undefined);
  const known = row('Dumbbell Bench Press');
  assert.equal(areComparableExercises(known, { ...known, loadBasis: undefined }), false);
});

test('equipment-aware ranking keeps unmatched tools discoverable', () => {
  const available = ['machines', 'bodyweight'];
  const options = rankAlternatives('Machine Chest Press', 6, available);
  assert.equal(options[0].exercise.name, 'Push-up');
  assert.equal(matchesGym(options[0].exercise, available), true);
  assert.equal(matchesGym(options.find(option => option.exercise.name === 'Dumbbell Bench Press')!.exercise, available), false);
});

test('same dose appears in preview and persisted active and plan replacements', () => {
  const active = session();
  const original = active.exercises[0];
  const next = row('hip-thrust');
  const review = reviewSwap(original, next, 2, true);
  const updated = replaceSessionExercise(active, original.key, next);
  const saved = SessionSchema.parse(updated);
  assert.equal(review.blocked, '');
  assert.equal(saved.exercises[0].logs.length, review.count);
  assert.deepEqual(saved.exercises[0].logs.map(log => log.kg), [null, null]);
  const template = plan();
  const replaced = replacePlanExercise(template, template.exercises[0].key, next);
  for (const item of [saved.exercises[0], review.next, replaced.exercises[0]]) {
    assert.equal(item.target, '6–8 reps');
    assert.equal(item.targetRir, 3);
    assert.equal(item.targetRpe, 7);
    assert.equal(item.rest, 180);
    assert.equal(item.sets, 2);
    assert.equal(item.defaultKg, null);
    assert.equal(item.equipmentLabel, undefined);
  }
  assert.deepEqual(saved.exercises[1], active.exercises[1]);
  assert.equal(original.defaultKg, 80);
});

test('recovery protection rejects a different goal, budgets the unfinished block, and leaves room for rest', () => {
  const active = session();
  assert.throws(() => replaceSessionExercise(active, active.exercises[0].key, row('Dumbbell Bench Press')), /closer match/);
  const review = reviewSwap(prescription(), { ...row('hip-thrust'), rest: 240 }, 2, true);
  assert.equal(review.count, 1);
  assert.equal(review.next.rest, 240);
  assert.match(review.notes.join(' '), /Fewer sets/);
  assert.ok(estimateWorkoutMinutes([row('Dumbbell Bench Press')]) < 12);
});

test('ramp sets remain attached to partially logged originals and are preserved separately after warm-up-only changes', () => {
  const active = session();
  const item = active.exercises[0];
  item.rampSets = [{ id: 'ramp-1', kg: 20, reps: 8 }];
  const swapped = SessionSchema.parse(replaceSessionExercise(active, item.key, row('hip-thrust')));
  const removed = SessionSchema.parse(removeSessionExercise(active, item.key));
  for (const result of [swapped, removed]) {
    assert.deepEqual(result.archivedWarmups, [{ name: item.name, key: item.key, rampSets: item.rampSets }]);
    assert.ok(result.exercises.every(exercise => !exercise.rampSets));
  }
  Object.assign(item.logs[0], { kg: 65, reps: 6, done: true });
  const partial = SessionSchema.parse(replaceSessionExercise(active, item.key, row('hip-thrust')));
  assert.deepEqual(partial.exercises[0].logs, [item.logs[0]]);
  assert.deepEqual(partial.exercises[0].rampSets, item.rampSets);
  assert.equal(partial.exercises[1].logs.length, 1);
  assert.equal(partial.exercises[1].rampSets, undefined);
  assert.equal(partial.archivedWarmups, undefined);
});

test('local technique diagrams distinguish machine and barbell variations', () => {
  assert.equal(getExerciseGuide({ name: 'Barbell Hip Thrust' }).diagram, 'hip-thrust');
  assert.equal(getExerciseGuide({ name: 'Hip Thrust Machine' }).diagram, 'machine-thrust');
  assert.equal(getExerciseGuide({ name: 'Leg Press' }).diagram, 'leg-press');
});

test('linked rounds use a single rest and a station change, with separate setup for each movement', () => {
  const first = { ...row('Dumbbell Bench Press'), sets:3, target:'8 reps', rest:120 };
  const last = { ...row('Machine Chest Press'), sets:3, target:'8 reps', rest:120 };
  const pair = {id:'pair',label:'A',restAfterRound:90};
  assert.equal(estimateWorkoutMinutes([{...first,superset:{...pair,order:1}}, {...last,superset:{...pair,order:2}}]),9);
  assert.equal(estimateWorkoutMinutes([first,last]),14);
});

test('splitting a series keeps volume, separates comparison identities and never clones the top load', async () => {
  const { splitWorkingSets } = await import('../src/workout-customization.ts');
  const plan = { ...DEFAULT_PROFILE.plan[0], exercises: [{...row('Machine Chest Press'), sets:4, defaultKg:60}] };
  const changed = splitWorkingSets(plan,plan.exercises[0].key);
  assert.deepEqual(changed.exercises.map(r=>r.sets),[1,3]);
  assert.deepEqual(changed.exercises.map(r=>r.defaultKg),[60,undefined]);
  assert.equal(areComparableExercises(changed.exercises[0],changed.exercises[1]),false);
  assert.equal(plan.exercises[0].sets,4);
  const active = SessionSchema.parse(createSession(changed,0,'2026-03-23',DEFAULT_PROFILE,[]));
  assert.deepEqual(active.exercises.map(ex=>ex.logs[0].kg),[60,null]);
});

test('skipped sets cannot return as work during a swap',()=>{
  const current=session();
  current.exercises[0].logs[0].skipped=true;
  const updated=replaceSessionExercise(current,current.exercises[0].key,row('hip-thrust'));
  assert.equal(updated.exercises[0].logs.length,1);
  current.exercises[0].logs[1].skipped=true;
  assert.throws(()=>replaceSessionExercise(current,current.exercises[0].key,row('hip-thrust')),/skipped/);
});
