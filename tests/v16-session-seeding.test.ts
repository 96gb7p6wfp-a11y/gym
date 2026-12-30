import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, ExerciseSchema, SessionSchema, createSession, stopSessionTimers } from '../src/domain.js';

import { previousPerformance } from '../src/previous-performance.ts';
import { PreviousPerformanceIndex } from '../src/history-cache.ts';
import { changeDraftEquipment, previousSetReuse } from '../src/workout-reuse.ts';
import { carryForwardAfterCompletion, markSetInput } from '../src/set-autofill.ts';
import { createV9VolleyballMasterPlan } from '../src/volleyball-v9-plan.ts';
import { createV10VolleyballMasterPlan } from '../src/volleyball-v10-plan.ts';
import { createLocalClient } from '../src/storage.ts';
import { adjustSessionSets, removeSessionExercise } from '../src/workout-customization.ts';

const DATE = '2026-11-02';
const BASE = ExerciseSchema.parse({
  ...DEFAULT_PROFILE.plan[0].exercises[0], key: 'press', exerciseId: 'chest-press', name: 'Machine Chest Press',
  group: 'Strength', mode: 'weight', target: '8 reps', perSide: false, sets: 3,
});
const plan = (exercise = BASE) => ({ ...DEFAULT_PROFILE.plan[0], exercises: [exercise] });
function history(date: string, exercise = BASE, kg = 62.5) {
  const session = SessionSchema.parse(stopSessionTimers(createSession(plan(exercise), 0, date, DEFAULT_PROFILE, []), 'completed'));
  session.startedAt = Date.parse(`${date}T10:00:00Z`);
  session.exercises[0].logs = session.exercises[0].logs.map(log => ({ ...log, kg, reps: 8, rir: 2, done: true }));
  return session;
}
const draft = (exercise = BASE, sessions: ReturnType<typeof history>[] = []) => SessionSchema.parse(createSession(plan(exercise), 0, DATE, DEFAULT_PROFILE, sessions));
const values = (session: ReturnType<typeof draft>) => session.exercises[0].logs.map(log => ({ kg: log.kg, reps: log.reps, seconds: log.seconds, rir: log.rir, done: log.done }));

test('initial session suggestions respect normalized equipment and never label legacy history', () => {
  const technogym = history('2026-10-26', { ...BASE, equipmentLabel: 'Technogym Chest Press' });
  const same = draft({ ...BASE, equipmentLabel: '  TECHNOGYM   Chest Press ' }, [technogym]);
  assert.deepEqual(same.exercises[0].logs.map(log => [log.kg, log.reps]), [[62.5, 8], [62.5, 8], [62.5, 8]]);
  const before = structuredClone(technogym);
  for (const equipmentLabel of ['Matrix Chest Press', undefined]) {
    const incompatible = draft({ ...BASE, equipmentLabel, defaultKg: 10 }, [technogym]);
    assert.deepEqual(incompatible.exercises[0].logs.map(log => [log.kg, log.reps]), [[10, 8], [10, 8], [10, 8]]);
    assert.equal(incompatible.exercises[0].logs[0].inputSources?.reps, 'default');
  }
  const unlabeled = history('2026-10-26');
  const known = draft({ ...BASE, equipmentLabel: 'Technogym Chest Press' }, [unlabeled]);
  assert.equal(known.exercises[0].logs[0].kg, null);
  assert.equal(unlabeled.exercises[0].equipmentLabel, undefined);
  assert.deepEqual(technogym, before);
});

test('initial suggestions exclude incompatible movement configurations and preparation-only history', () => {
  const previous = history('2026-10-26');
  for (const patch of [{ perSide: true }, { quantityUnit: 'm' as const }, { measurement: 'height' as const }, { mode: 'bodyweight' as const }, { name: 'Renamed press' }, { preparationOnly: true }]) {
    const session = draft({ ...BASE, ...patch }, [previous]);
    assert.equal(session.exercises[0].logs[0].kg, patch.preparationOnly ? 0 : null);
    assert.equal(session.exercises[0].logs[0].reps, 'quantityUnit' in patch || 'measurement' in patch ? null : 8);
    assert.equal(session.exercises[0].logs[0].done, false);
  }
  assert.equal(draft(BASE, [history('2026-10-26', { ...BASE, preparationOnly: true })]).exercises[0].logs[0].kg, null);
  const bodyweight = { ...BASE, name: 'Push-up', mode: 'bodyweight' as const };
  const withoutAddedLoad = draft({ ...bodyweight, defaultKg: 0 }, [history('2026-10-26', bodyweight, 20)]);
  assert.equal(withoutAddedLoad.exercises[0].logs[0].kg, 0);
  assert.equal(withoutAddedLoad.exercises[0].logs[0].reps, 8);
  assert.equal(withoutAddedLoad.exercises[0].logs[0].inputSources?.reps, 'default');
});

test('source ordinals remain stable and unsuitable reps do not replace the planned target', () => {
  const older = history('2026-10-19', BASE, 55);
  const latest = history('2026-10-26', BASE, 60);
  latest.exercises[0].logs[0] = { ...latest.exercises[0].logs[0], done: false, kg: null, reps: null };
  latest.exercises[0].logs[1].reps = 7;
  const before = structuredClone([older, latest]);
  const session = draft(BASE, [older, latest]);
  assert.deepEqual(values(session), [
    { kg: 55, reps: 8, seconds: null, rir: null, done: false },
    { kg: 60, reps: 8, seconds: null, rir: null, done: false },
    { kg: 60, reps: 8, seconds: null, rir: null, done: false },
  ]);
  assert.deepEqual([older, latest], before);
});

test('only nondeleted, completed, nonfuture history can seed a new session', () => {
  const valid = history('2026-10-19', BASE, 50);
  const deleted = { ...history('2026-10-26', BASE, 60), deletedAt: Date.now() };
  const future = history('2026-11-03', BASE, 65);
  const active = { ...history('2026-10-30', BASE, 70), status: 'active' as const, finishedAt: null };
  const session = draft(BASE, [valid, deleted, future, active]);
  assert.equal(session.exercises[0].logs[0].kg, 50);
});

test('duplicate comparable movements require an exact instance or remain an empty baseline', () => {
  const first = history('2026-10-26', { ...BASE, key: 'first' }, 50);
  const second = history('2026-10-26', { ...BASE, key: 'second' }, 75);
  const combined = { ...first, exercises: [first.exercises[0], second.exercises[0]] };
  assert.equal(draft(BASE, [combined]).exercises[0].logs[0].kg, null);
  assert.equal(draft({ ...BASE, key: 'second' }, [combined]).exercises[0].logs[0].kg, 75);
});

test('missed weeks and skipped exercises leave each valid load intact across display, reuse and seeding', () => {
  const valid = history('2026-08-03', BASE, 60.25);
  valid.exercises[0].logs[1].kg = 0;
  const skipped = history('2026-10-19', BASE, 90);
  skipped.exercises[0].logs.forEach(log => { log.done = false; });
  const unrelated = history('2026-10-26', { ...BASE, exerciseId: 'hack-squat' });
  const machine = history('2026-10-30', { ...BASE, equipmentLabel: 'Other machine' });
  const future = history('2026-11-09');
  const deleted = { ...history('2026-10-28'), deletedAt: Date.now() };
  const active = { ...history('2026-10-21'), status: 'active' as const };
  for (const sessions of [[valid], [active, machine, valid, skipped, unrelated, future, deleted]]) {
    const current = draft({ ...BASE, target: '4–6 reps' }, sessions);
    const movement = current.exercises[0];
    assert.deepEqual(movement.logs.map(row => [row.kg, row.reps, row.done]), [[60.25, 4, false], [0, 4, false], [60.25, 4, false]]);
    assert.equal(previousPerformance(movement, sessions, DATE, current.id, 0)?.date, valid.date);
    assert.deepEqual(previousSetReuse(movement, 1, sessions, DATE, current.id), { date: valid.date, patch: { kg: 0 } });
    movement.logs[0].done = true;
    const target = { sessionId: current.id, exerciseKey: movement.key, setId: movement.logs[0].id };
    assert.equal(carryForwardAfterCompletion(current, target).exercises[0].logs[1].kg, 0);
    movement.logs[1] = markSetInput(movement.logs[1], { kg: null });
    assert.equal(previousSetReuse(movement, 1, sessions, DATE, current.id), null);
    assert.equal(carryForwardAfterCompletion(current, target).exercises[0].logs[1].kg, null);
  }
});

test('removing unfinished rows preserves original set positions even when set one was skipped', () => {
  const source = history('2026-10-26', BASE, 30);
  Object.assign(source.exercises[0].logs[0], { done: false });
  Object.assign(source.exercises[0].logs[1], { kg: 40 });
  const trimmed = SessionSchema.parse(removeSessionExercise(source, BASE.key));
  assert.deepEqual(values(draft(BASE, [trimmed])).map(log => log.kg), [null, 40, 30]);
  assert.equal(previousPerformance(BASE, [trimmed], DATE, '', 1)?.label, '40 kg × 8');
  const added = adjustSessionSets(trimmed, BASE.key, 3);
  assert.deepEqual(added.exercises[0].logs.map(log => log.originalSetIndex), [1, 2, 3]);
});

test('V9 Hack Squat remains comparable to V10 after backup restoration and a partially logged intervening week', async () => {
  const v9 = createV9VolleyballMasterPlan()[2], v10 = createV10VolleyballMasterPlan()[2];
  const hack = (day: typeof v9) => ({ ...day, exercises: day.exercises.filter(row => row.name === 'Hack Squat') });
  const old = SessionSchema.parse(stopSessionTimers(createSession(hack(v9), 2, '2026-10-07', DEFAULT_PROFILE, []), 'completed'));
  old.exercises[0].logs.forEach((row, i) => Object.assign(row, { kg: 60 + i, reps: 5, done: true }));
  const partial = SessionSchema.parse(stopSessionTimers(createSession(hack(v10), 2, '2026-10-14', DEFAULT_PROFILE, []), 'completed'));
  Object.assign(partial.exercises[0].logs[1], { kg: 62.5, reps: 6, done: true });
  function client() {
    const store = new Map<string, string>();
    return createLocalClient({ getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, value); }, removeItem: key => { store.delete(key); } });
  }
  const original = client(), restored = client();
  for (const session of [old, partial]) await original.request('/api/tracker', { action: 'session', session, expectedVersion: 0 });
  restored.importBackup(original.exportBackup());
  const payload = await restored.request('/api/tracker') as { sessions: { session: typeof old }[] };
  const sessions = payload.sessions.map(entry => entry.session);
  const next = SessionSchema.parse(createSession(hack(v10), 2, '2026-10-28', DEFAULT_PROFILE, sessions));
  const exercise = next.exercises[0];
  assert.deepEqual(exercise.logs.map(log => [log.kg, log.reps, log.done]), [[60, 5, false], [62.5, 6, false], [62, 5, false]]);
  for (const [i, source] of [old, partial, old].entries()) {
    assert.equal(previousPerformance(exercise, sessions, next.date, next.id, i)?.date, source.date);
    assert.equal(previousSetReuse(exercise, i, sessions, next.date, next.id)?.date, source.date);
  }
  assert.deepEqual(sessions.find(session => session.id === old.id), old);
});

test('changing machines replaces generated loads only and respects manual entries and deliberate clears', () => {
  const a = history('2026-09-01', BASE, 60), b = history('2026-09-02', { ...BASE, equipmentLabel: 'B' }, 45);
  const current = draft(BASE, [a, b]);
  const exercise = current.exercises[0];
  exercise.logs[1] = markSetInput(exercise.logs[1], { kg: 22.75 });
  exercise.logs[2] = markSetInput(exercise.logs[2], { kg: null });
  const index = new PreviousPerformanceIndex([a, b]);
  const updated = changeDraftEquipment(exercise, 'B', (target, i) => index.find(target, DATE, current.id, i));
  assert.deepEqual(updated.logs.map(log => log.kg), [45, 22.75, null]);
  const unknown = changeDraftEquipment({...updated,defaultKg:85}, 'C', (target, i) => index.find(target, DATE, current.id, i));
  assert.deepEqual(unknown.logs.map(log => log.kg), [null, 22.75, null]);
  assert.deepEqual(exercise.logs.map(log => log.kg), [60, 22.75, null]);
});
