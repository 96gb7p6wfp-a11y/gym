import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, SessionSchema, createSession, stopSessionTimers } from '../src/domain.js';
import { createV10VolleyballMasterPlan } from '../src/volleyball-master-plan.ts';
import { compareTraining } from '../src/training-comparison.ts';
import { getCoachJumpSeries } from '../src/coach-progress.ts';
import { getPerformanceSummary, exercisePerformanceIdentity } from '../src/performance-insights.ts';
import type { JumpEntry } from '../src/performance-data.ts';
import type { ActivityRecord } from '../src/activities.ts';

const today = '2026-11-15';
const plan = createV10VolleyballMasterPlan();
const workout = (date: string, day = 2) => SessionSchema.parse(stopSessionTimers(createSession(plan[day], day, date, DEFAULT_PROFILE, []), 'completed'));
const jump = (date: string, cm: number, patch: Partial<JumpEntry> = {}): JumpEntry =>
  ({ id: crypto.randomUUID(), date, cm, measurement: 'height', type: 'standing', notes: '', ...patch });

test('two weeks compare adjacent recorded weeks and keep unsupported estimates and totals absent', () => {
  const before = workout('2026-11-02'), now = workout('2026-11-09');
  const unrelated = workout('2026-11-13'), future = workout('2026-11-16'), deleted = workout(today), active = workout(today);
  const sessions = [before, now, unrelated, future, deleted, active];
  for (const session of sessions) {
    const hack = session.exercises.find(item => item.exerciseId === 'hack-squat')!;
    hack.equipmentLabel = session === unrelated ? 'B' : 'A';
    Object.assign(hack.logs[0], { done: true, kg: session === before ? 60 : session === now ? 65 : 100, reps: 6 });
    Object.assign(hack.logs[1], { done: false, kg: 200, reps: 10 });
    Object.assign(session.exercises.find(ex => ex.measurement === 'height')!.logs[0], { done: true, reps: 2 });
  }
  deleted.deletedAt = 1;
  active.status = 'active';
  const court = workout(today);
  court.programSessionId = 'v10-approach-technique';
  Object.assign(court.exercises.find(item => item.measurement)!.logs[0], { done: true, reps: 3 });
  sessions.push(court);
  now.coaching = { dose: 'lighter', flags: ['sleep', 'energy'] };
  now.exercises[0].stoppedForPain = true;
  const performance = { jumps: [], readiness: [{ date: now.date, id: crypto.randomUUID(), energy: 'low' as const,
    soreness: 'high' as const, joints: { knee: 'pain' as const } }] };
  const summary = getPerformanceSummary({ sessions, today, performance, bodyWeight: 70 });
  const liftId = exercisePerformanceIdentity(before.exercises.find(item => item.exerciseId === 'hack-squat')!);
  const [a, b] = compareTraining({ sessions, today, summary, liftId, performance, heights: [], period:'2w', activities:[] });
  assert.deepEqual([a.from, a.through, b.from, b.through], ['2026-11-02','2026-11-08','2026-11-09',today]);
  assert.deepEqual([a.estimatedMax, b.estimatedMax], [72, 78]);
  assert.deepEqual([a.gymSets, b.gymSets, a.volume, b.volume], [2, 4, 360, 990]);
  assert.deepEqual([a.gymContacts, b.gymContacts, b.standing, b.weight], [2, 4, null, null]);
  assert.deepEqual([a.fatigue, b.fatigue, b.checkIns, a.pain, b.pain], [null, 1, 1, null, 1]);
  assert.equal(b.records, 1);
});

test('eight weeks separate touch, height, incompatible setups and video estimates', () => {
  const jumps = [jump('2026-09-20', 99), jump('2026-09-21', 51), jump('2026-10-19', 53),
    jump('2026-11-05', 72, { source: 'video-estimate' }), jump('2026-10-12', 60, { type: 'approach', conditions: 'other' }),
    jump('2026-11-07', 62, { type: 'approach', conditions: 'court', standingReachCm: 235, touchCm: 297 })];
  const heights = getCoachJumpSeries([], jumps, today, '8w');
  const nutritionRecords = ['2026-09-24', '2026-10-20', '2026-10-21', '2026-10-23'].map(date =>
    ({ date, payload: { kind: 'weight', kg: 64, notes: '' } }));
  const performance = { jumps, readiness: [] };
  const summary = getPerformanceSummary({ sessions: [], today, performance, nutritionRecords });
  const [touch] = getCoachJumpSeries([], jumps, today, '8w', 'touch');
  const [a, b] = compareTraining({ sessions: [], today, summary, performance, heights, touch, period:'8w', activities:[] });
  assert.deepEqual([a.from, a.through, b.from], ['2026-09-21','2026-10-18','2026-10-19']);
  assert.deepEqual([a.standing, b.standing, a.approach, b.approach, b.touch], [51, 53, null, 62, 297]);
  assert.deepEqual([a.weight, b.weight, b.gymContacts], [null, 64, null]);
});

test('volleyball duration and perceived effort stay separate from unknown effort and estimated contacts', () => {
  const practice = workout('2026-11-06', 4);
  practice.elapsedMs = 90 * 60000;
  practice.trainingExposure = { sport:'volleyball', sessionRpe:7, hardJumpContacts:0, contactSource:'recorded' };
  const extra: ActivityRecord = { version:1, activity: {
    id:'court', date:today, type:'other', name:'Court', durationMinutes:120, distanceKm:null, intensity:'hard',
    trainingExposure: { sport:'volleyball', hardJumpContacts:30, contactSource:'estimate' },
    bodyWeightKg:65, watchCalories:null, notes:'', createdAt:1, deletedAt:null } };
  const sessions = [practice, practice];
  const activities = [extra, extra, { ...extra, activity: { ...extra.activity, id:practice.id } }];
  const summary = getPerformanceSummary({ sessions, activities, today });
  const [a, b] = compareTraining({ sessions, today, summary, heights:[], period:'2w', activities });
  assert.deepEqual([a.minutes, b.minutes, a.load, b.load], [90, 120, 630, null]);
  assert.deepEqual([a.recorded, a.estimated, b.recorded, b.estimated], [0, null, null, 30]);
});
