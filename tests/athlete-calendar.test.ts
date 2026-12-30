import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, ProfileSchema } from '../src/domain.js';
import { initialCalendar, calendarMinutes, calendarProblem, arrangeAthleteWeek } from '../src/athlete-calendar.ts';
import { upgradeToV12, restorePreviousMasterProgram } from '../src/master-program-upgrade.ts';
import { createV12VolleyballMasterPlan, v10Readiness } from '../src/volleyball-v10-plan.ts';
import { masterJumpContacts, getMasterProgramWeek, masterScheduledEvents, resolveMasterProgramPlan } from '../src/volleyball-master-plan.ts';
import { eliteDose } from '../src/elite-program.ts';
import { adaptStrengthDose, estimatedMinutes, fitWorkoutWindow } from '../src/pre-workout.ts';
import { createStarterPlan, DEFAULT_TRAINING_PREFERENCES } from '../src/onboarding.ts';

test('calendar preserves each session once across practice moves and keeps jumps away from PE', () => {
  const base = createV12VolleyballMasterPlan();
  const calendar = initialCalendar();
  assert.equal(arrangeAthleteWeek(base, calendar)[2].programSessionId, 'v10-lower-a');
  calendar.peDays = [2];
  const moved = arrangeAthleteWeek(base, calendar);
  assert.notEqual(moved[2].programSessionId, 'v10-lower-a');
  for (let first = 0; first < 4; first++) for (let last = first + 1; last < 5; last++) {
    calendar.practice.days = [first, last];
    const week = arrangeAthleteWeek(moved, calendar);
    assert.deepEqual(week.map(day => day.programSessionId).sort(), base.map(day => day.programSessionId).sort());
    assert.equal(week[first].kind, 'sport');
    assert.equal(week[last].kind, 'sport');
    assert.deepEqual(week.slice(5), base.slice(5));
    assert.deepEqual(week, arrangeAthleteWeek(week, calendar));
  }
  calendar.practice.days = [1,1];
  assert.ok(calendarProblem(calendar));
});

test('V12 approval preserves old profiles, starts a complete block and restores the prior programme', () => {
  const profile = ProfileSchema.parse(DEFAULT_PROFILE);
  const old = structuredClone(profile);
  const calendar = initialCalendar();
  calendar.practice.days = [0,3];
  calendar.practice.startTime = '19:30';
  calendar.minutes = 45;
  calendar.studyDays = [1];
  calendar.peDays = [3];
  const next = upgradeToV12(profile, '2026-10-31', 1, {
    startDate: '2026-11-02', calendar, match: {date:'2026-11-08',scheduled:true,startTime:'11:00'},
  });
  const settings = next.masterProgram!;
  assert.deepEqual(profile, old);
  assert.deepEqual(next.volleyballSchedule, old.volleyballSchedule);
  assert.equal(getMasterProgramWeek(settings.startDate, '2026-11-04'), 1);
  assert.equal(calendarMinutes(settings.athleteCalendar, 1), 30);
  assert.equal(calendarMinutes(settings.athleteCalendar, 2), 45);
  const week = resolveMasterProgramPlan(next.plan, settings,'2026-11-04',next.masterMatchWeekend);
  assert.equal(week[0].startTime, '19:30');
  assert.equal(week[0].minutes, 150);
  assert.equal(week[6].startTime, '11:00');
  assert.equal(masterScheduledEvents(settings, '2026-11-03')[0].name, 'Study day');
  assert.equal(masterScheduledEvents(settings, '2026-11-05')[0].name, 'School PE');
  assert.deepEqual(masterScheduledEvents(settings, '2026-11-06'), []);
  assert.deepEqual(restorePreviousMasterProgram(next).plan, old.plan);
  assert.deepEqual(ProfileSchema.parse(JSON.parse(JSON.stringify(next))), JSON.parse(JSON.stringify(next)));
});

test('timed deload preserves rest, restrictions, key lifts and selected recovery dose', () => {
  const base = createV12VolleyballMasterPlan()[2];
  const deload = eliteDose(base, 4);
  const tired = adaptStrengthDose(v10Readiness(deload, 'yellow'), true, true, 4);
  const limited = fitWorkoutWindow(tired, 30);
  assert.equal(limited.exercises.reduce((total,row) => total + row.sets,0), 6);
  assert.equal(masterJumpContacts(limited).planned,0);
  assert.ok(estimatedMinutes(limited) <= 30);
  for (const window of [30,45,60]) {
    const plan = fitWorkoutWindow(base, window);
    assert.ok(estimatedMinutes(plan) <= window);
    assert.ok(plan.exercises.some(item => item.name === 'Hack Squat'));
    assert.ok(plan.exercises.some(item => item.name === 'Countermovement Jump'));
    for (const movement of plan.exercises) {
      const prior = base.exercises.find(item => item.key === movement.key)!;
      assert.equal(movement.rest, prior.rest);
      assert.equal(movement.targetRir, prior.targetRir);
      assert.ok(movement.sets <= prior.sets);
    }
  }
});

test('starter plan uses explicitly selected weekdays, preserving defaults for old profiles', () => {
  const weekdays = (days?: number[]) => createStarterPlan({ ...DEFAULT_TRAINING_PREFERENCES, availableDays: days })
    .flatMap((day,i) => day.kind === 'strength' ? [i] : []);
  assert.deepEqual(weekdays(),[0,2,4]);
  assert.deepEqual(weekdays([1,3,6]),[1,3,6]);
});

test('one-off disruptions overlay just the affected dates, including exam weeks across DST', async () => {
  const { courtAt, nearMatch, schoolWeek } = await import('../src/athlete-calendar.ts');
  const calendar = initialCalendar();
  calendar.minutes = 60;
  calendar.secondPractice = { startTime: '16:00', endTime: '18:30' };
  calendar.peTime = '10:15';
  calendar.peDays = [4];
  calendar.changes = [
    { date: '2026-03-24', kind: 'cancelled' },
    { date: '2026-03-23', kind: 'missed' },
    { date: '2026-03-26', kind: 'match', startTime: '14:30' },
    { date: '2026-03-29', kind: 'exam' },
  ];
  const base = arrangeAthleteWeek(createV12VolleyballMasterPlan(), calendar);
  const settings = {version:1, revision:'10', eliteV12:true, athleteCalendar:calendar,
    startDate:'2026-03-16', matchWeeks:[], clearance:{ impact:'cleared', heavyLifting:'cleared' }} as const;
  const before = JSON.stringify(base);
  const week = resolveMasterProgramPlan(base, {...settings, matchWeeks:[]}, '2026-03-25');
  assert.equal(week[0].kind, 'recovery');
  assert.equal(week[1].kind, 'recovery');
  assert.equal(week[3].kind, 'sport');
  assert.equal(week[3].startTime, '14:30');
  assert.ok(nearMatch(calendar, '2026-03-25'));
  assert.ok(week[2].exercises.reduce((n,x)=>n+x.sets,0) < base[2].exercises.reduce((n,x)=>n+x.sets,0));
  assert.equal(week[4].extraSession, undefined);
  assert.equal(courtAt(calendar, '2026-03-24', calendar.practice), undefined);
  assert.equal(courtAt(calendar, '2026-03-27', calendar.practice)?.startTime, '16:00');
  assert.equal(courtAt(calendar, '2026-03-31', calendar.practice)?.startTime, '20:00');
  assert.equal(calendarMinutes(calendar,0,'2026-03-23'),30);
  assert.equal(calendarMinutes(calendar,0,'2026-03-30'),60);
  assert.equal(schoolWeek(calendar, '2026-03-22'),false);
  assert.equal(resolveMasterProgramPlan(base, {...settings, matchWeeks:[]}, '2026-03-30')[0].kind,'strength');
  assert.equal(JSON.stringify(base),before);
});

test('practice can move once to a Saturday or replace a gym day without duplicating volume',async()=>{
  const {courtAt}=await import('../src/athlete-calendar.ts');
  const calendar=initialCalendar();
  calendar.changes=[{kind:'cancelled',date:'2026-03-27'},
    {kind:'practice',date:'2026-03-28',startTime:'10:00',endTime:'11:15'},
    {kind:'practice',date:'2026-03-25',startTime:'16:00',endTime:'18:15'}];
  const settings={version:1 as const,revision:'10' as const,eliteV12:true as const,athleteCalendar:calendar,
    startDate:'2026-03-16',matchWeeks:[],clearance:{impact:'cleared' as const,heavyLifting:'cleared' as const}};
  const base=arrangeAthleteWeek(createV12VolleyballMasterPlan(),calendar);
  const week=resolveMasterProgramPlan(base,settings,'2026-03-25');
  assert.equal(week[4].kind,'recovery');
  assert.equal(week[5].kind,'sport');
  assert.equal(week[5].minutes,75);
  assert.equal(week[2].kind,'sport');
  assert.equal(week[2].extraSession,undefined);
  assert.equal(courtAt(calendar,'2026-03-28',calendar.practice)?.startTime,'10:00');
  const following=resolveMasterProgramPlan(base,settings,'2026-04-01');
  assert.equal(following[2].kind,'strength');
  assert.equal(following[4].kind,'sport');
  assert.equal(following[5].kind,'recovery');
});
