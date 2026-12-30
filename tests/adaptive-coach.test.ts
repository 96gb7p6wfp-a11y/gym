import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, ProfileSchema, SessionSchema, createSession, stopSessionTimers } from '../src/domain.js';
import { upgradeToV10, restorePreviousMasterProgram } from '../src/master-program-upgrade.ts';
import { createV9VolleyballMasterPlan, masterJumpContacts, resolveMasterProgramPlan } from '../src/volleyball-master-plan.ts';
import { saveCalendarMatch } from '../src/coach-schedule.ts';
import { coachSession, type Coaching } from '../src/adaptive-coach.ts';
import { v10Readiness } from '../src/volleyball-v10-plan.ts';
import { adaptStrengthDose } from '../src/pre-workout.ts';
import { v10RecoveryAdvice } from '../src/v10-recovery.ts';
import { PreviousPerformanceIndex } from '../src/history-cache.ts';
import { markSetInput } from '../src/set-autofill.ts';
import { createLocalClient, STORAGE_KEY } from '../src/storage.ts';
import { defaultReminderState } from '../src/reminders.ts';
import type { ReportSession } from '../src/weekly-report';

const date = '2026-11-18';
const clearance = { impact: 'cleared', heavyLifting: 'cleared' };
const v9 = ProfileSchema.parse({ ...DEFAULT_PROFILE, plan: createV9VolleyballMasterPlan(), trainingGuidance: clearance });
const previous = upgradeToV10(v9, '2026-11-02');
const profile = upgradeToV10(previous, date, Date.now(), true);
const settings = profile.masterProgram!;
const lower = profile.plan[2];
const hack = (s: ReportSession) => s.exercises.find(exercise => exercise.exerciseId === 'hack-squat')!;
function past(day: string, kg = 60, reps = 6, rir: number | null = 2, plan = previous.plan[2]) {
  const session = SessionSchema.parse(stopSessionTimers(createSession(plan, 2, day, previous, []), 'completed'));
  hack(session).logs.forEach(log => Object.assign(log, { done: true, kg, reps, rir }));
  return session;
}
function start(history: ReportSession[] = [], dose: Coaching['dose'] = 'build', plan = lower) {
  const session = SessionSchema.parse({ ...createSession(plan, 2, date, profile, history), coaching: { dose } });
  return coachSession(session, history);
}
const loads = (session: ReportSession) => hack(session).logs.map(log => [log.kg, log.reps]);

test('V11 retains the block, removes gym throws and reactive volume and honours match priority', () => {
  assert.equal(settings.adaptiveV11, true);
  assert.equal(settings.startDate, previous.masterProgram!.startDate);
  const week = resolveMasterProgramPlan(profile.plan, settings, date);
  assert.deepEqual([0,2,3,6].map(i => week[i].exercises.reduce((n, ex) => n + (ex.optionalWork ? 0 : ex.sets), 0)), [19,20,20,13]);
  assert.equal(masterJumpContacts(week[2]).planned, 6);
  assert.ok(!week.some(day => day.exercises.some(ex => /slam|throw|sprint|pogo|deadlift|acceleration/i.test(ex.name))));
  const match = saveCalendarMatch(settings, { date: '2026-11-22', scheduled: true });
  const calendar = resolveMasterProgramPlan(profile.plan, match, date, profile.masterMatchWeekend);
  assert.deepEqual(calendar.slice(5).map(day => day.kind), ['recovery','sport']);
  assert.ok(resolveMasterProgramPlan(profile.plan, settings, '2026-11-30')[2].exercises.filter(ex => ex.sets === 3).length === 0);
  assert.deepEqual(restorePreviousMasterProgram(profile).plan, previous.plan);
});

test('only two complete, clean, comparable top-range sessions earn an available increment', () => {
  const first = past('2026-11-04'), second = past('2026-11-11');
  const snapshot = structuredClone([first,second]);
  const next = start([second,first]);
  assert.deepEqual(loads(next), [[62.5,4],[62.5,4],[62.5,4]]);
  assert.ok(hack(next).logs.every(log => !log.done && log.rir === null && log.coach?.reason === 'load'));
  assert.deepEqual([first,second], snapshot);
  assert.equal(hack(start([second,first], 'steady')).logs[0].kg, 60);
  assert.equal(hack(coachSession({ ...next, coaching: { dose: 'build', volleyballSoon: true } }, [first,second])).logs[0].kg, 60);
  for (const patch of [{ done: false }, { rir: null }, { rir: 0 }, { formBreak: true }, { reps: 5 }]) {
    const row = structuredClone(second);
    Object.assign(hack(row).logs[1], patch);
    assert.ok(hack(start([first,row])).logs.every(log => log.kg! <= 60));
  }
  hack(second).loadIncrementKg = 5;
  assert.equal(hack(start([first,second])).logs[0].kg, 60);
});

test('fallback preserves ordinals and decimals across old records, partial weeks and ineligible sessions', () => {
  const old = past('2026-09-02', 60.25, 5, null, v9.plan[2]);
  const recent = past('2026-11-11', 55, 4, null);
  hack(recent).logs[0].done = false;
  hack(recent).logs[2].kg = 0;
  const skip = past('2026-11-13');
  hack(skip).logs.forEach(log => log.done = false);
  const other = past('2026-11-14',120);
  hack(other).equipmentLabel = 'Different';
  const excluded = [past('2026-12-01',90), { ...past(date,90), deletedAt: 123 }, { ...past(date,90), status: 'active' as const }];
  const history = [old, recent, skip, other, ...excluded];
  assert.deepEqual(loads(start(history)), [[60.25,5],[55,4],[0,4]]);
  assert.equal(hack(start([other, ...excluded])).logs[0].kg, null);
  assert.equal(new PreviousPerformanceIndex(history).find(hack(old), date, '', 0)?.session.date, old.date);
});

test('fatigue changes the executable dose once and hard sport protects Sunday', () => {
  const reduced = adaptStrengthDose(v10Readiness(lower,'yellow'), true, false);
  assert.equal(masterJumpContacts(reduced).planned, 0);
  assert.equal(reduced.warmup?.some(item => /jump/i.test(item.name)), false);
  const history = [past('2026-11-11')];
  const next = start(history, 'lighter', reduced);
  assert.deepEqual(loads(next), [[57.5,4],[57.5,4]]);
  assert.equal(hack(next).targetRir, 3);
  assert.equal(hack(next).rest, 210);
  assert.equal(hack(next).sets, 2);
  Object.assign(hack(next).logs[0], { done: true, rir: 3 });
  assert.equal(hack(coachSession(next, history)).logs[1].kg, 57.5);
  assert.equal(hack(start([], 'lighter', reduced)).logs[0].kg, null);
  const sunday = profile.plan[6];
  assert.equal(v10Readiness(sunday,'yellow').kind,'recovery');
  assert.equal(v10RecoveryAdvice('2026-11-22', sunday, [], [{ date:'2026-11-20', status:'completed', trainingExposure:{ sessionRpe:9 } }], [])?.caution, true);
  const sport = v10RecoveryAdvice('2026-11-22',sunday,[],[
    {date:'2026-11-20',status:'completed',trainingExposure:{sport:'volleyball',contactSource:'recorded',hardJumpContacts:32,sessionRpe:9}},
    {date:'2026-11-21',status:'completed',trainingExposure:{sport:'pe',contactSource:'estimate',hardJumpContacts:22}},
  ],[]);
  assert.match(sport!.detail,/32 recorded hard jumps/);
  assert.ok(sport?.skipExtras);
  assert.ok(adaptStrengthDose(profile.plan[0], false, true).exercises.length < profile.plan[0].exercises.length);
});

test('real-time coaching uses actual loading, RIR and form while retaining overrides and blanks', () => {
  const history = [past('2026-11-04'), past('2026-11-11')];
  const next = start(history);
  const logs = hack(next).logs;
  Object.assign(logs[0], { done: true, reps: 3, rir: 0 });
  assert.deepEqual(loads(coachSession(next, history)), [[62.5,3],[60,4],[60,4]]);
  Object.assign(logs[0], { reps: 4, rir: 4 });
  assert.deepEqual(loads(coachSession(next, history))[1], [62.5,5]);
  logs[0] = markSetInput(logs[0], { kg: 55 });
  assert.deepEqual(loads(coachSession(next, history))[1], [55,5]);
  logs[0].formBreak = true;
  assert.deepEqual(loads(coachSession(next, history))[1], [52.5,4]);
  logs[1] = markSetInput(logs[1], { kg: null, reps: null });
  logs[2] = markSetInput(logs[2], { kg: 52.75, reps: 5 });
  assert.deepEqual(loads(coachSession(next, history)).slice(1), [[null,null],[52.75,5]]);
  assert.deepEqual(coachSession(history[0], history), history[0]);
});

test('pain interrupts comparable history until explicit review and a new baseline', () => {
  const old = past('2026-11-04');
  const stopped = past('2026-11-11');
  hack(stopped).stoppedForPain = true;
  const history = [stopped,old];
  const next = start(history);
  assert.equal(hack(next).painReview,true);
  assert.ok(hack(next).logs.every(log => !log.done && log.kg === null));
  hack(next).painReview = false;
  const reviewed = coachSession(next, history);
  assert.equal(hack(reviewed).painReview,false);
  assert.equal(hack(reviewed).logs[0].kg, null);
});

test('session recommendations and cleared fields survive real backup export, import and programme restore', () => {
  const history = [past('2026-11-04'), past('2026-11-11')];
  const active = start(history);
  hack(active).logs[2] = markSetInput(hack(active).logs[2], { kg: null });
  const state = { schemaVersion: 1, profileVersion: 1, profile, sessions: [active, ...history].map(session => ({ session, version: 1 })), activities: [], nutrition: [], reminders: defaultReminderState() };
  const map = new Map([[STORAGE_KEY, JSON.stringify(state)]]);
  const client = createLocalClient({ getItem: key => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); }, removeItem: key => { map.delete(key); } });
  const backup = client.exportBackup();
  map.clear();
  client.importBackup(backup);
  const restored = JSON.parse(client.exportBackup()).data;
  assert.deepEqual(restored.sessions, JSON.parse(JSON.stringify(state.sessions)));
  assert.equal(restored.profile.masterProgram.adaptiveV11, true);
  assert.deepEqual(restorePreviousMasterProgram(restored.profile).plan, previous.plan);
});

test('lighter prescriptions and lost form cannot earn a load jump against a new range', () => {
  const prior = past('2026-11-04');
  const recent = past('2026-11-11');
  hack(prior).target = '6–10 reps';
  assert.equal(hack(start([prior, recent])).logs[0].kg, 60);
  hack(prior).target = '4–6 reps';
  hack(prior).targetRir = 3;
  assert.equal(hack(start([prior, recent])).logs[0].kg, 60);
});

test('a same-day override followed by an easy set never jumps back to an older, heavier load', () => {
  const history = [past('2026-11-04'), past('2026-11-11')];
  let session = start(history);
  const logs = hack(session).logs;
  logs[0] = markSetInput(logs[0], { kg: 55, reps: 4, rir: 4, done: true });
  session = coachSession(session, history);
  Object.assign(hack(session).logs[1], { done: true, rir: 2 });
  assert.equal(hack(coachSession(session, history)).logs[2].kg, 55);
});

test('editing the last weight on a lighter session cannot erase a lower comparison for the next set', () => {
  const prior = past('2026-11-11', 57.5, 4, 3);
  hack(prior).logs[1].kg = 55;
  const session = start([prior], 'lighter');
  const first = hack(session).logs[0];
  Object.assign(first, markSetInput(first, { kg: 55, reps: 4, done: true, rir: 3 }));
  assert.equal(hack(coachSession(session, [prior])).logs[1].kg, 52.5);
  first.kg = 45;
  assert.equal(hack(coachSession(session, [prior])).logs[1].kg, 45);
});
