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
