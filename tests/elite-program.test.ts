import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, ProfileSchema, SessionSchema, createSession, stopSessionTimers } from '../src/domain.js';
import { upgradeToV10, upgradeToV12, restorePreviousMasterProgram } from '../src/master-program-upgrade.ts';
import { createRecommendedMasterPlan, masterJumpContacts, resolveMasterProgramPlan } from '../src/volleyball-master-plan.ts';
import { saveCalendarMatch, getCoachPhase } from '../src/coach-schedule.ts';
import { eliteDose, selectEliteWork } from '../src/elite-program.ts';
import { coachSession, easeRemainingWork, type Coaching } from '../src/adaptive-coach.ts';
import { v10Readiness } from '../src/volleyball-v10-plan.ts';
import { selectV10Work } from '../src/v10-recovery.ts';
import { mobilityInfo, stabilityRoutine } from '../src/v10-mobility.ts';
import { getExerciseGuide } from '../src/exercise-guides.ts';
import { adaptStrengthDose } from '../src/pre-workout.ts';
import { createLocalClient, STORAGE_KEY } from '../src/storage.ts';
import { defaultReminderState } from '../src/reminders.ts';
import { trainingPlanVersion } from '../src/training-plan-status.ts';

const today = '2026-11-02';
const clearance = { impact: 'cleared', heavyLifting: 'cleared' } as const;
const previous = upgradeToV10(ProfileSchema.parse({ ...DEFAULT_PROFILE, trainingGuidance: clearance }), '2026-08-03', 1234, true);
const profile = upgradeToV12(previous, today, 4567);
const settings = profile.masterProgram!;
const resolve = (date: string, variant = settings) => resolveMasterProgramPlan(profile.plan, variant, date, profile.masterMatchWeekend);
const day = (week: number, index: number) => new Date(Date.parse(today) + ((week - 1) * 7 + index) * 86400000).toISOString().slice(0, 10);
const count = (week: number, index: number) => resolve(day(week,index))[index].exercises.reduce((n, item) => n + (item.optionalWork ? 0 : item.sets), 0);
const lower = profile.plan[2];

test('new block is isolated from V10/V11 and uses the library with correct targets and timers', () => {
  assert.equal(settings.startDate,today);
  assert.equal(trainingPlanVersion(settings),'V12');
  assert.equal(settings.adaptiveV11,undefined);
  assert.deepEqual(createRecommendedMasterPlan(settings), profile.plan);
  assert.deepEqual(profile.plan.map(item => item.kind), ['strength','sport','strength','strength','sport','recovery','recovery']);
  assert.deepEqual(profile.plan.filter(item => item.kind === 'strength').map(item => item.exercises.map(ex => ex.rest)),
    [[180,120,120,120,60,60,60],[120,120,180,150,120,90,90,60],[120,120,90,60,60,60,60,45]]);
  for (const plan of profile.plan.filter(item => item.kind === 'strength')) {
    assert.equal(new Set(plan.exercises.map(ex => ex.key)).size, plan.exercises.length);
    for (const ex of plan.exercises) {
      assert.ok(ex.exerciseId);
      assert.equal(getExerciseGuide(ex).isGeneric, false, ex.name);
      assert.doesNotMatch(ex.name, /sprint|throw|deadlift|pogo|approach/i);
    }
  }
  assert.equal(profile.plan[3].exercises.at(-1)?.mode,'timed');
  assert.equal(profile.plan[3].exercises.at(-1)?.perSide,true);
  assert.equal(profile.plan[3].exercises.at(-1)?.target,'30 sec');
  assert.deepEqual(restorePreviousMasterProgram(profile).plan,previous.plan);
  assert.equal(restorePreviousMasterProgram(profile).masterProgram?.adaptiveV11,true);
});

test('eight distinct phases deload week four and retest in week eight without changing the saved week', () => {
  const snapshot = structuredClone(profile.plan);
  for (const index of [0,2,3]) {
    const fraction = count(4,index) / count(3,index);
    assert.ok(fraction >= 0.6 && fraction <= 0.7);
    assert.equal(count(5,index),count(3,index));
    assert.ok(count(8,index) < count(3,index));
  }
  assert.equal(getCoachPhase(settings,day(4,2)).phase,'deload');
  assert.equal(getCoachPhase(settings,day(5,2)).phase,'normal');
  assert.equal(getCoachPhase(previous.masterProgram!, '2026-08-31').phase,'deload');
  assert.equal(resolve(today)[0].exercises[0].targetRir,3);
  assert.equal(resolve(day(2,0))[0].exercises[0].targetRir,2);
  assert.equal(resolve(day(4,0))[0].exercises[0].targetRir,3);
  assert.ok(count(7,2) < count(6,2));
  assert.equal(masterJumpContacts(resolve(day(8,2))[2]).planned,3);
  const court = resolve(day(8,1))[1].extraSession!;
  assert.equal(masterJumpContacts(selectV10Work(court,{'master-v10-touch':2},true,8,4).plan).planned,2);
  assert.deepEqual(profile.plan,snapshot);
});

test('full body replaces Monday only when recovered and match-free, with separate pulling history', () => {
  const upper = resolve(today)[0];
  const choices = { fullBody: 1, pulldown: 1 };
  const full = selectEliteWork(upper, settings, today, 1, choices, true).plan;
  assert.deepEqual(full.exercises.map(ex => ex.name), ['Leg Press','Hip Thrust Machine','Barbell Bench Press','Lat Pulldown','Cable Lateral Raise']);
  assert.equal(full.exercises[2].target,'6–8 reps');
  assert.equal(full.exercises[0].targetRir,3);
  assert.equal(upper.exercises.length,7);
  const match = saveCalendarMatch(settings, { date:day(1,6), scheduled:true });
  assert.equal(selectEliteWork(upper,match,today,1,choices,true).plan.exercises.length,7);
  assert.equal(selectEliteWork(upper,settings,today,1,choices,false).plan.exercises.length,7);
  assert.equal(resolve(today,match)[6].kind,'sport');
  assert.equal(resolve(today,match)[5].kind,'recovery');
  assert.ok(resolve(day(2,0),match)[0].name.startsWith('Modified'));
});

test('box and hinge require explicit selection, readiness and individual clearance', () => {
  const choices = { box:1, hinge:1 };
  const ready = selectEliteWork(lower,settings,day(3,2),3,choices,true).plan;
  assert.equal(masterJumpContacts(ready).planned,15);
  assert.equal(ready.exercises[3].exerciseId,'dumbbell-rdl');
  assert.equal(ready.exercises[3].rest,150);
  assert.equal(masterJumpContacts(lower).planned,9);
  assert.equal(lower.exercises[3].exerciseId,'hip-thrust-machine');
  assert.equal(selectEliteWork(lower,settings,day(3,2),3,choices,false).plan,lower);
  assert.equal(selectEliteWork(lower,{ ...settings,clearance:undefined },day(3,2),3,choices,true).choices.length,0);
  const easy = adaptStrengthDose(v10Readiness(lower,'yellow'), true,false);
  assert.equal(masterJumpContacts(easy).planned,0);
  assert.equal(easy.exercises[0].sets,2);
  assert.equal(easy.exercises[0].rest,210);
  assert.ok(!resolve(today,{ ...settings,clearance:undefined })[2].exercises.some(item => item.jumpContactsPerRep || !item.preparationOnly));
});

function past(date: string, reps = 6, rir: number | null = 3) {
  const session = SessionSchema.parse(stopSessionTimers(createSession(lower,2,date,profile,[]),'completed'));
  session.exercises[1].logs.forEach(log => Object.assign(log,{ done:true, kg:60, reps, rir }));
  return session;
}
const recent = [past('2026-11-04'),past('2026-11-11')];
function coached(coaching: Partial<Coaching>, history = recent) {
  const session = SessionSchema.parse({ ...createSession(eliteDose(lower,coaching.eliteWeek ?? 3),2,'2026-11-18',profile,history),
    coaching: { dose:'build',eliteWeek:3,...coaching } });
  return coachSession(session,history);
}
test('load, repetitions and reasons respond to consistency, schedule, effort and block week', () => {
  const first = (context: Partial<Coaching>, history = recent) => coached(context,history).exercises.find(item => item.exerciseId === 'hack-squat')!.logs[0];
  assert.deepEqual(first({}).coach,{ kg:62.5,reps:4,reason:'load' });
  assert.equal(first({eliteWeek:1}).kg,60);
  assert.equal(first({eliteWeek:2}).kg,60);
  assert.equal(first({eliteWeek:2},[past('2026-11-11',5)]).reps,6);
  assert.equal(first({eliteWeek:4}).coach?.reason,'deload');
  assert.equal(first({eliteWeek:8}).coach?.reason,'test');
  assert.equal(first({matchSoon:true}).coach?.reason,'sport');
  assert.equal(first({volleyballSoon:true}).kg,60);
  assert.equal(first({dose:'lighter'}).kg,57.5);
  assert.equal(first({},[past('2026-08-22'),recent[1]]).coach?.reason,'gap');
  assert.equal(first({},[past('2026-09-10')]).kg,57.5);
  assert.equal(first({},[past('2026-11-11',6,null)]).kg,60);
  assert.equal(first({},[past('2026-11-11',3,0)]).kg,57.5);
  assert.equal(first({},[]).kg,null);
  const bigStep = structuredClone(recent);
  bigStep[1].exercises[1].loadIncrementKg = 5;
  assert.equal(first({},bigStep).coach?.reason,'increment');
});

test('stability uses five offline guides, interval timers, cues and alternatives', () => {
  const steps = stabilityRoutine();
  assert.deepEqual(steps.map(item => mobilityInfo(item)?.id),['foot','balance','trunk','thoracic','hipFlexor']);
  assert.ok(steps.every(item => !item.done && item.cue && item.target && mobilityInfo(item)?.alternative && mobilityInfo(item)?.seconds));
  assert.deepEqual(profile.plan[5].cooldown,steps);
});

test('portable backup restores the complete prior programme and keeps actuals separate from targets', () => {
  const active = coached({});
  const log = active.exercises[1].logs[0];
  log.kg = 61.25; log.inputSources = { kg:'manual' }; log.done = true;
  const state = { schemaVersion:1, profileVersion:2, profile, sessions:[active,...recent].map(session => ({session,version:1})), activities:[], nutrition:[], reminders:defaultReminderState() };
  const map = new Map([[STORAGE_KEY, JSON.stringify(state)]]);
  const client = createLocalClient({ getItem:key => map.get(key) ?? null, setItem:(key,value) => { map.set(key,value); }, removeItem:key => { map.delete(key); } });
  const backup = client.exportBackup();
  map.clear(); client.importBackup(backup);
  const data = JSON.parse(client.exportBackup()).data;
  assert.equal(data.sessions[0].session.exercises[1].logs[0].coach.kg,62.5);
  assert.equal(data.sessions[0].session.exercises[1].logs[0].kg,61.25);
  assert.deepEqual(restorePreviousMasterProgram(data.profile).plan,previous.plan);
});

test('mid-session fatigue trims unstarted work once and keeps manual, completed and pain-stopped records', () => {
  const active = coached({});
  const entry = { id: crypto.randomUUID(), date:active.date, energy:'low', soreness:'high' } as const;
  const hack = active.exercises[1];
  Object.assign(hack.logs[0],{ done:true,kg:55,reps:5,rir:3,inputSources:{kg:'manual'} });
  active.exercises[2].logs[2].kg = null;
  active.exercises[2].logs[2].inputSources = { kg:'manual' };
  active.exercises[3].stoppedForPain = true;
  const copy = structuredClone(active);
  const updated = SessionSchema.parse(coachSession(easeRemainingWork(active,entry),recent));
  assert.deepEqual(active,copy);
  assert.equal(updated.exercises[0].exerciseId,'hack-squat');
  assert.equal(updated.exercises[0].logs.length,2);
  assert.deepEqual(updated.exercises[0].logs[0],hack.logs[0]);
  assert.equal(updated.exercises[0].logs[1].kg,52.5);
  assert.equal(updated.exercises[0].rest,210);
  assert.equal(updated.exercises[1].logs[2].kg,null);
  assert.deepEqual(updated.exercises[2],active.exercises[3]);
  assert.equal(easeRemainingWork(updated,entry),updated);
  assert.equal(easeRemainingWork(active,{...entry,date:today}),active);
  assert.equal(easeRemainingWork(active,{...entry,energy:'high',soreness:'low'}),active);
  const landed = coached({});
  landed.exercises[0].logs[0].done = true;
  const trimmed = easeRemainingWork(landed,entry);
  assert.deepEqual(trimmed.exercises[0].logs,[landed.exercises[0].logs[0]]);
});

test('short V12 sessions keep each main lift and avoid mandatory extra work', () => {
  for (const [index, first] of [[0,'Barbell Bench Press'],[2,'Countermovement Jump'],[3,'Incline Dumbbell Press']] as const) {
    const plan = adaptStrengthDose(resolve(today)[index],false,true,1);
    assert.equal(plan.exercises[0].name,first);
    assert.ok(plan.exercises.every(item => !item.optionalWork && item.sets <= 2));
    assert.ok(plan.exercises.length < profile.plan[index].exercises.length);
  }
});
