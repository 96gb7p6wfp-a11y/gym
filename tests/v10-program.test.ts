import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, ProfileSchema, SessionSchema, createSession, stopSessionTimers } from '../src/domain.js';
import { createV9VolleyballMasterPlan, createV10VolleyballMasterPlan, masterJumpContacts, programmePhase, resolveMasterProgramPlan } from '../src/volleyball-master-plan.ts';
import { restorePreviousMasterProgram, upgradeToV10 } from '../src/master-program-upgrade.ts';
import { saveCalendarMatch } from '../src/coach-schedule.ts';
import { getJumpSummaries, getProgressionRecommendation } from '../src/performance-insights.ts';
import { selectV10Work, v10RecoveryAdvice } from '../src/v10-recovery.ts';
import { createLocalClient, STORAGE_KEY } from '../src/storage.ts';
import { getExerciseGuide } from '../src/exercise-guides.ts';
import { coachPeriodStart } from '../src/coach-progress.ts';
import { defaultReminderState } from '../src/reminders.ts';

const today = '2026-11-02';
const clearance = { impact: 'cleared', heavyLifting: 'cleared' } as const;
const profile = ProfileSchema.parse({ ...DEFAULT_PROFILE, trainingGuidance: clearance,
  plan: createV9VolleyballMasterPlan(), masterMatchWeekend: createV9VolleyballMasterPlan(true).slice(5),
  masterProgram: { version: 1, revision: '9', startDate: '2026-09-07', matchWeeks: [], clearance } });
const next = upgradeToV10(profile, today);
const settings = next.masterProgram!;
const resolve = (date: string, changes = {}) => resolveMasterProgramPlan(next.plan, { ...settings, ...changes }, date, next.masterMatchWeekend);

test('V10 uses stationary gym work and four precise strength days, with optional court-only approaches and speed', () => {
  const week = createV10VolleyballMasterPlan();
  for (const day of week) for (const exercise of [...day.exercises, ...day.extraSession?.exercises ?? []])
    assert.equal(getExerciseGuide(exercise).isGeneric, false, exercise.name);
  assert.deepEqual(week.map(day => day.kind), ['strength', 'sport', 'strength', 'strength', 'sport', 'recovery', 'strength']);
  const required = week.map(day => day.exercises.filter(ex => !ex.optionalWork));
  assert.deepEqual(required.map(items => items.map(ex => ex.sets)), [
    [3,3,3,3,2,3,2,2,2], [1], [2,4,3,3,3,2,2,2], [3,3,3,3,2,2,3,2,2,2,2], [1], [], [3,2,3,2,2,2,2,2],
  ]);
  assert.deepEqual(required[2].map(ex => ex.target), ['5 reps','2 reps','4–6 reps','6–8 reps','8–12 reps','8–10 reps','10–15 reps','6–8 reps']);
  for (const day of week.filter(day => day.kind === 'strength')) for (const ex of day.exercises) {
    assert.ok(ex.exerciseId);
    assert.doesNotMatch(ex.name, /sprint|acceleration|deadlift|approach|shuffle/i);
    assert.ok(ex.rest >= 60 && ex.rest <= 180);
    if (['Jump','Power','Speed'].includes(ex.group)) assert.ok(ex.rest >= 120);
  }
  assert.ok(week[1].extraSession?.exercises.find(ex => ex.measurement === 'touch')?.optionalWork);
  assert.ok(week[1].extraSession?.exercises.find(ex => ex.prescribedDistanceM)?.optionalWork);
  assert.deepEqual([week[1].startTime, week[4].startTime], ['20:00', '20:00']);
  assert.equal(required[2][1].measurement, 'height');
  assert.equal(required[6][6].mode, 'timed');
});

test('existing V10 weeks gain V10.1 options without overwriting prior prescriptions or duplicating movements', () => {
  const prior = structuredClone(next.plan);
  for (const day of prior) day.exercises = day.exercises.filter(item => !item.optionalWork);
  const court = prior[1].extraSession!;
  court.exercises[2].sets = court.exercises[3].sets = 2;
  court.exercises[2].target = '1 reps';
  prior[2].exercises[2].equipmentLabel = 'Sled B';
  const snapshot = structuredClone(prior);
  const week = resolveMasterProgramPlan(prior, settings, today);
  assert.deepEqual(prior, snapshot);
  assert.equal(week[2].exercises.find(item => item.exerciseId === 'hack-squat')?.equipmentLabel, 'Sled B');
  assert.deepEqual(week[1].extraSession!.exercises.filter(x => x.optionalWork).map(x => [x.sets, x.target]), [[3, '2 reps'], [3, '5 m']]);
  assert.deepEqual(week[2].exercises.slice(0,4).map(x => x.exerciseId), ['wall-drive', 'pogo', 'cmj', 'hack-squat']);
  assert.deepEqual(week[6].exercises.filter(x => x.optionalWork).map(x => [x.exerciseId, x.mode, x.sets, x.target, x.perSide]), [
    ['standing-calf-isometric', 'timed', 2, '30 sec', false], ['split-squat-isometric', 'timed', 2, '20 sec', true],
  ]);
  const fresh = resolve(today);
  fresh[2].exercises.find(item => item.exerciseId === 'hack-squat')!.equipmentLabel = 'Sled B';
  assert.deepEqual(week, fresh);
  prior[2].customizedForProgram = '10';
  court.exercises[2].target = '3 reps';
  const custom = resolveMasterProgramPlan(prior, settings, today);
  assert.equal(custom[2].exercises.some(x => x.exerciseId === 'pogo'), false);
  assert.equal(custom[1].extraSession!.exercises[2].target, '3 reps');
});

test('optional sets are session-only, count real contacts, and never leak into another workout', () => {
  const week = resolve(today);
  const snapshot = structuredClone(week);
  const lower = week[2];
  const options = { 'master-v10-pogo': 2, 'master-v10-touch': 3, 'master-v10-split-hold': 2 };
  assert.equal(masterJumpContacts(lower).planned, 8);
  assert.equal(masterJumpContacts(selectV10Work(lower, { 'master-v10-pogo': 1 }, true).plan).planned, 18);
  const full = selectV10Work(lower, options, true).plan;
  const session = SessionSchema.parse(createSession(full, 2, '2026-11-04', next, []));
  assert.equal(session.exercises[1].rest, 120);
  assert.deepEqual(masterJumpContacts(full, session), { planned: 28, completed: 0 });
  Object.assign(session.exercises[1].logs[0], { done: true, reps: 7 });
  assert.equal(masterJumpContacts(full, session).completed, 7);
  assert.equal(masterJumpContacts(selectV10Work(full, options, false).plan).planned, 8);
  assert.equal(masterJumpContacts(selectV10Work(week[1].extraSession!, options, true).plan).planned, 6);
  const holds = selectV10Work(week[6], options, true).plan;
  const logged = SessionSchema.parse(createSession(holds, 6, '2026-11-08', next, []));
  assert.equal(logged.exercises.some(item => item.exerciseId === 'standing-calf-isometric'), false);
  assert.equal(logged.exercises.find(item => item.exerciseId === 'split-squat-isometric')?.logs.length, 2);
  assert.deepEqual(week, snapshot);
});

test('extra work respects reduced weeks, daily readiness, reported symptoms, effort and clearance', () => {
  const extras = (date: string) => resolve(date).flatMap(day => [...day.exercises, ...day.extraSession?.exercises ?? []])
    .filter(x => x.optionalWork).map(x => [x.exerciseId, x.sets, x.target]);
  assert.deepEqual(extras('2026-11-30'), []);
  assert.deepEqual(extras('2026-12-21'), [['approach-jump', 2, '1 rep']]);
  const day = '2026-11-04';
  const lower = resolve(day)[2];
  for (const row of [{ sessionRpe: 9 }, { achillesSoreness: 'mild' as const }, { kneeSoreness: 'moderate' as const }]) {
    const recent = { date: '2026-11-03', status: 'completed', trainingExposure: row };
    assert.ok(v10RecoveryAdvice(day, lower, [], [recent], [])?.skipExtras);
    assert.equal(v10RecoveryAdvice(day, lower, [], [{ ...recent, deletedAt: 1 }], [])?.skipExtras, false);
  }
  assert.equal(selectV10Work(lower, {}, false).options.length, 0);
  assert.equal(selectV10Work(lower, {}, true, 5).options.length, 0);
  assert.equal(selectV10Work(resolve(day, { clearance: undefined })[6], {}, true).options.length, 0);
  for (const modified of [{ clearance: { ...clearance, impact: 'restricted' } }, { dailyReadiness: [{ date: day, feeling: 'tired' }] }]) {
    assert.equal(resolve(day, modified)[2].exercises.some(x => x.jumpContactsPerRep), false);
  }
});

test('V10 calendar takes priority on Sunday, keeps Saturday easy and never moves Lower B', () => {
  const scheduled = saveCalendarMatch(settings, { date: '2026-11-08', scheduled: true, startTime: '15:30' });
  const week = resolve(today, scheduled);
  assert.equal(week[5].kind, 'recovery');
  assert.equal(week[6].programSessionId, 'v10-match');
  assert.equal(week[6].startTime, '15:30');
  assert.ok(!week.some(day => day.programSessionId === 'v10-lower-b'));
  const following = resolve('2026-11-09', scheduled);
  assert.equal(following[6].programSessionId, 'v10-lower-b');
  assert.ok(!following[0].exercises.some(ex => ex.group === 'Power'));
  assert.equal(resolve(today)[6].kind, 'strength');
  assert.equal(resolve(today, { dailyReadiness: [{ date: '2026-11-08', feeling: 'tired' }] })[6].kind, 'recovery');
  assert.equal(resolve(today, { dailyReadiness: [{ date: '2026-11-04', feeling: 'poor' }] })[2].kind, 'recovery');
  assert.equal(resolve(today, { dailyReadiness: [{ date: '2026-11-04', feeling: 'tired' }] })[2].exercises.some(ex => ex.measurement), false);
  assert.equal(resolve(today, { clearance: undefined })[2].exercises.every(ex => ex.preparationOnly), true);
  assert.equal(v10RecoveryAdvice('2026-11-08', next.plan[6], [], [{ date: '2026-11-06', status: 'completed', trainingExposure: { sessionRpe: 9 } }], [])?.caution, true);
});

test('V10 reduces week 5 and reassesses in week 8 without mutating templates or restarting a cycle', () => {
  const original = structuredClone(next);
  const sets = (i: number) => resolve(new Date(Date.parse(today) + (i-1)*604800000).toISOString().slice(0,10))[2].exercises.reduce((total,x) => total + x.sets, 0);
  assert.equal(coachPeriodStart('2026-12-27', '8w'), today);
  assert.equal(sets(1), sets(4));
  assert.ok(sets(5) < sets(4));
  assert.equal(sets(6), sets(7));
  assert.ok(sets(8) < sets(7));
  assert.equal(sets(9), sets(1));
  assert.equal(programmePhase(5, '10'), 'Recovery');
  assert.equal(resolve('2026-12-21')[2].exercises.find(ex => ex.measurement)?.target, '1 rep');
  assert.deepEqual(next, original);
});

test('V9 weekly edits, notes, settings and date edits survive V10, backup and restore', () => {
  const before = structuredClone(profile);
  const hack = before.plan[2].exercises.find(ex => ex.exerciseId === 'hack-squat')!;
  hack.equipmentLabel = 'Sled B';
  before.plan[0].note = 'Original weekly note';
  before.sessionDrafts = [{ date: '2026-11-04', slot: 'main', plan: before.plan[2], customized: true }];
  before.mobilityPreferences = { disabled: ['v10-prep-ankle'], instructions: [{ key: 'v10-prep-wall', text: 'Example cue' }] };
  const migrated = upgradeToV10(before, today);
  assert.equal(migrated.plan[2].exercises.find(ex => ex.exerciseId === 'hack-squat')?.equipmentLabel, 'Sled B');
  assert.deepEqual(migrated.masterProgramBackup?.plan, before.plan);
  assert.deepEqual(migrated.sessionDrafts, []);
  const state = { schemaVersion: 1, profileVersion: 1, profile: migrated, sessions: [], activities: [], nutrition: [], reminders: defaultReminderState() };
  const map = new Map([[STORAGE_KEY, JSON.stringify(state)]]);
  const client = createLocalClient({ getItem: key => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); }, removeItem: key => { map.delete(key); } });
  const backup = client.exportBackup();
  map.clear();
  client.importBackup(backup);
  const restored = restorePreviousMasterProgram(JSON.parse(client.exportBackup()).data.profile);
  assert.deepEqual(restored.plan, before.plan);
  assert.deepEqual(restored.sessionDrafts, before.sessionDrafts);
  assert.deepEqual(restored.mobilityPreferences, before.mobilityPreferences);
  assert.deepEqual(restored.nutrition, before.nutrition);
  assert.equal(restored.masterProgram?.revision, '9');
});

test('measured jump changes and strict strength progression use only performed work', () => {
  const sessions = ['2026-11-04','2026-11-11'].map((date, index) => {
    const session = SessionSchema.parse(stopSessionTimers(createSession(next.plan[2], 2, date, next, []), 'completed'));
    session.exercises[2].logs.forEach(log => Object.assign(log, { done: true, kg: 60, reps: 6, rir: 2 }));
    Object.assign(session.exercises[1].logs[0], { done: true, reps: 2, measurementCm: 52 + index });
    return session;
  });
  const asOf = '2026-11-18';
  const jump = getJumpSummaries(sessions, [], asOf);
  const optional = next.plan[1].extraSession!;
  const approach = optional.exercises.find(ex => ex.measurement === 'touch')!;
  const court = { ...optional, exercises: [{ ...approach, optionalWork: false }] };
  const practice = SessionSchema.parse(stopSessionTimers(createSession(court, 1, '2026-11-10', next, []), 'completed'));
  assert.deepEqual(getJumpSummaries([practice], [], asOf), []);
  Object.assign(practice.exercises[0].logs[0], { done: true, reps: 1, measurementCm: 295 });
  const result = getJumpSummaries([practice], [], asOf);
  assert.equal(result[0].measurement, 'touch');
  assert.equal(result[0].current, 295);
  assert.equal(result[0].change30Days, null);
  assert.equal(jump.length, 1);
  assert.equal(jump[0].change30Days, 1);
  const advice = () => getProgressionRecommendation(next.plan[2].exercises.find(ex => ex.exerciseId === 'hack-squat')!, sessions, asOf, { loadIncrementKg: 2.5 });
  assert.equal(advice().kind, 'load');
  sessions[1].exercises[2].logs[0].done = false;
  assert.notEqual(advice().kind, 'load');
  Object.assign(sessions[1].exercises[2].logs[0], { done: true, rir: null });
  assert.notEqual(advice().kind, 'load');
});
