import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_PROFILE, ProfileSchema, createSession, SessionSchema, stopSessionTimers } from '../src/domain.js';
import { upgradeToV10, upgradeToV12 } from '../src/master-program-upgrade';
import { defaultReminderState } from '../src/reminders';
import { saveCalendarMatch } from '../src/coach-schedule';

const key = 'setline.gym.v1';
const read = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const check = (page: Page) => page.getByRole('dialog', { name: 'Ready to Train?' });
async function seed(page: Page, date = '2026-11-18', apply = true, match = false) {
  const prior = upgradeToV10(ProfileSchema.parse({ ...DEFAULT_PROFILE, presentationMode:'athlete',
    trainingGuidance:{ impact:'cleared', heavyLifting:'cleared' }, timerSoundEnabled:false }), '2026-09-07', 1, true);
  const profile = apply ? upgradeToV12(prior, '2026-11-02') : prior;
  if (match) profile.masterProgram = saveCalendarMatch(profile.masterProgram!,{ date:'2026-11-22',scheduled:true });
  const sessions = ['2026-11-04','2026-11-11'].map(date => {
    const session = SessionSchema.parse(stopSessionTimers(createSession(prior.plan[2],2,date,prior,[]),'completed'));
    session.exercises.find(item => item.exerciseId === 'hack-squat')!.logs.forEach(log =>
      Object.assign(log, { done:true,kg:60,reps:6,rir:2 }));
    return { session, version:1 };
  });
  const saved = { schemaVersion:1,profileVersion:1,profile,sessions,activities:[],nutrition:[],reminders:defaultReminderState() };
  await page.clock.install({ time:new Date(date + 'T09:00:00Z') });
  await page.goto('/');
  await page.evaluate(({ key, saved }) => localStorage.setItem(key,JSON.stringify(saved)), { key,saved });
  await page.reload();
  await expect(page.getByRole('tab', { name:'Train' })).toBeVisible();
  return saved;
}
async function ready(page: Page) {
  await button(page,'Start workout').click();
  await button(page,'Yes — fit to train').click();
}
async function start(page: Page) {
  await button(page,'Yes — already warmed up').click();
  await check(page).getByRole('button',{name:'Start workout',exact:true}).click();
  await expect(page.getByRole('region',{ name:'Current exercise' })).toBeVisible();
}

test('small phone preview selects V12 then restores the previous block and history', async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  const before = await seed(page,'2026-11-18',false);
  await page.getByRole('tab',{name:'You'}).click();
  await button(page,'Training plan').click();
  const switchPlan = button(page,'Review volleyball strength & jump plan');
  await expect(switchPlan).toBeInViewport();
  expect(await switchPlan.evaluate(el => el.scrollWidth <= el.clientWidth && el.clientHeight >= 44)).toBe(true);
  await switchPlan.click();
  const dialog = page.getByRole('dialog',{ name:'Volleyball strength & jump' });
  await dialog.getByText('Wednesday',{exact:true}).click();
  await expect(dialog.getByText('Low Box Jump',{exact:true})).toBeVisible();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await button(page,'Apply volleyball programme').click();
  await expect.poll(async () => (await read(page)).profile.masterProgram.eliteV12).toBe(true);
  await expect(switchPlan).toHaveCount(0);
  await expect(page.getByLabel('Active training plan')).toContainText('Plan · V12');
  const week = page.getByRole('region',{name:'Weekly training schedule'});
  await expect(week).toContainText('Sunday recovery');
  await expect(week).not.toContainText('Match · time not set');
  expect((await read(page)).sessions).toEqual(before.sessions);
  await page.locator('summary').filter({ hasText:'Programme & customization' }).click();
  await button(page,'Restore previous program').click();
  await page.getByRole('alertdialog').getByRole('button',{name:'Restore previous program'}).click();
  await expect.poll(async () => (await read(page)).profile.masterProgram.adaptiveV11).toBe(true);
  expect((await read(page)).profile.plan).toEqual(before.profile.plan);
  expect((await read(page)).sessions).toEqual(before.sessions);
});

test('adaptive Wednesday flows through warm-up, set completion, rest, manual change and offline resume',async ({page},info) => {
  await seed(page);
  await ready(page);
  await expect(check(page)).toContainText('9 planned jump contacts');
  await page.getByRole('button',{name:/Low box jump ·/}).click();
  await expect(check(page)).toContainText('15 planned jump contacts');
  await button(page,'Not yet').click();
  await button(page,'Quick warm-up').click();
  const warmup = page.getByRole('dialog',{name:'Warm-up',exact:true});
  await warmup.getByLabel('Complete Short-Foot in warmup',{ exact:true }).click();
  await warmup.getByRole('button',{name:'Start workout',exact:true}).click();
  const coach = page.getByRole('group',{name:'Set recommendation'});
  await expect(coach).toContainText('3 sets × 3 reps');
  await page.getByRole('button',{ name:/^Choose exercise,/ }).click();
  await button(page,'Train Hack Squat').click();
  await expect(coach).toContainText('62.5 kg × 4 reps');
  await expect(coach).toContainText('3 sets × 4–6 reps');
  await expect(coach).toContainText('RIR 2');
  await expect(coach).toContainText('Rest 180 s');
  await expect(coach).toContainText('60 kg × 6 · RIR 2');
  await expect(coach).toContainText('+2.5 kg · -2 reps');
  await expect(coach).toContainText('Two full sessions');
  await page.screenshot({path:info.outputPath('elite-workout.png'),scale:'css'});
  await button(page,'0 reps in reserve').click();
  await button(page,'Complete Hack Squat set 1').click();
  await expect(page.locator('.rest-floating')).toContainText(/2:5\d|3:00/);
  await expect(coach).toContainText('60 kg × 4 reps');
  await button(page,'Skip rest').click();
  await page.getByRole('textbox',{name:'Hack Squat set 2 weight in kilograms'}).fill('57.5');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.context().setOffline(true);
  await page.reload();
  await page.getByRole('tab',{name:'Train'}).click();
  await button(page,'Quick Log').click();
  await expect(page.getByRole('textbox',{name:'Hack Squat set 2 weight in kilograms'})).toHaveValue('57.5');
  const current = (await read(page)).sessions[0].session;
  expect(current.coaching.eliteWeek).toBe(3);
  expect(current.exercises[2].logs[1].coach.kg).toBe(60);
  expect(current.exercises[2].logs[1].done).toBe(false);
  expect(current.warmup.some((item:{done:boolean})=>item.done)).toBe(true);
});

test('off-week Monday replaces upper work, while a scheduled Sunday removes the choice', async ({page}) => {
  await seed(page,'2026-11-16',true,true);
  await ready(page);
  await expect(check(page).getByText(/Replace upper day/)).toHaveCount(0);
  await page.evaluate(key=>{ const data = JSON.parse(localStorage.getItem(key)!); data.profile.masterProgram.calendarMatches=[]; localStorage.setItem(key,JSON.stringify(data)); },key);
  await page.reload();
  await ready(page);
  await button(page,'Replace upper day with full body').click();
  await expect(check(page)).toContainText('5 exercises · 13 working sets');
  await start(page);
  const active = (await read(page)).sessions[0].session;
  expect(active.exercises.map((ex:{name:string})=>ex.name)).toEqual(['Leg Press','Hip Thrust Machine','Barbell Bench Press','Pull-up','Cable Lateral Raise']);
});

test('fatigue removes gym contacts and the optional hinge, with a lighter actual working draft',async ({page}) => {
  await seed(page);
  await ready(page);
  await page.getByRole('button',{name:/Use dumbbell RDL/}).click();
  await button(page,'Hard PE / practice').click();
  await expect(check(page)).toContainText('0 planned jump contacts');
  await expect(check(page).getByText(/Use dumbbell RDL/)).toHaveCount(0);
  await button(page,'Yes — already warmed up').click();
  await button(page,'Start lighter workout').click();
  const coach = page.getByRole('group',{name:'Set recommendation'});
  await expect(coach).toContainText('57.5 kg × 4 reps');
  await expect(coach).toContainText('2 sets × 4–6 reps');
  await expect(coach).toContainText('Rest 210 s');
  expect((await read(page)).sessions[0].session.exercises[1].exerciseId).toBe('hip-thrust-machine');
});

test('stability guide and two-week comparisons fit a 320px phone',async ({page},info) => {
  await page.setViewportSize({width:320,height:640});
  await seed(page,'2026-11-16');
  await page.getByRole('tab',{name:'You'}).click();
  await button(page,'Stability routine').click();
  await button(page,'Timer for Short-Foot').click();
  await button(page,'Start timer for Short-Foot').click();
  await expect(button(page,'Pause timer for Short-Foot')).toBeVisible();
  await button(page,'Skip Single-Leg Balance').click();
  await expect(button(page,'Undo skip Single-Leg Balance')).toBeVisible();
  await button(page,'Done').click();
  await page.getByRole('tab',{name:'Progress'}).click();
  const periods = page.getByRole('group',{name:'Chart period'});
  await periods.getByRole('button',{name:'2 weeks',exact:true}).click();
  const table = page.getByRole('region',{name:'Training comparison'});
  await expect(table).toContainText('Gym sets');
  await expect(table).toContainText('Est. 1RM');
  expect(await table.evaluate(el=>el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await table.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('elite-progress.png'),scale:'css'});
  await periods.getByRole('button',{name:'8 weeks',exact:true}).click();
  await expect(table).toBeVisible();
});

test('low energy during an active workout changes remaining work and persists',async ({page}) => {
  await seed(page);
  await ready(page);
  await start(page);
  await button(page,'Workout options').click();
  await button(page,'Low energy').click();
  await button(page,'high leg soreness').click();
  await button(page,'Save check-in').click();
  await expect(page.getByRole('group',{name:'Set recommendation'})).toContainText('57.5 kg × 4 reps');
  const current = (await read(page)).sessions[0].session;
  expect(current.coaching.dose).toBe('lighter');
  expect(current.exercises[0].exerciseId).toBe('hack-squat');
  expect(current.exercises[0].logs).toHaveLength(2);
  expect(current.exercises[0].rest).toBe(210);
});

test('moving practice to Wednesday defaults to a shorter lift with no added impacts', async ({page}) => {
  await seed(page);
  await page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key)!);
    saved.profile.volleyballSchedule.days = [2,4];
    localStorage.setItem(key,JSON.stringify(saved));
  },key);
  await page.reload();
  await ready(page);
  await expect(check(page)).toContainText('Volleyball is within 24 hours');
  await expect(check(page)).toContainText('0 planned jump contacts');
  await button(page,'Yes — already warmed up').click();
  await button(page,'Start lighter workout').click();
  const coach = page.getByRole('group',{name:'Set recommendation'});
  await expect(coach).toContainText('57.5 kg × 4 reps');
  await expect(coach).toContainText('2 sets × 4–6 reps');
  await expect(coach).toContainText('Rest 210 s');
});

test('short V12 Monday keeps bench, saves the complete workout and respects skipped cooldown steps', async ({page}) => {
  test.setTimeout(110_000);
  await seed(page,'2026-11-16');
  await button(page,'Start workout').click();
  await button(page,'Short on time').click();
  await button(page,'Yes — fit to train').click();
  await button(page,'Not yet').click();
  await button(page,'Quick warm-up').click();
  const warmup = page.getByRole('dialog',{name:'Warm-up',exact:true});
  await warmup.getByLabel('Complete Arm Circles in warmup', {exact:true}).click();
  await warmup.getByRole('button',{name:'Start workout',exact:true}).click();
  await expect(page.getByRole('group',{name:'Set recommendation'})).toContainText('Find load');
  const current = (await read(page)).sessions[0].session;
  expect(current.exercises[0].name).toBe('Barbell Bench Press');
  await button(page,'Quick Log').click();
  for (const ex of current.exercises) {
    for (let i = 1; i <= ex.sets; i++) {
      const rowName = ex.name + ' set ' + i;
      const row = page.getByRole('group',{name:'Quick log ' + rowName,exact:true});
      if (ex.mode === 'weight') await row.getByRole('textbox',{name:rowName + ' weight in kilograms'}).fill(ex.name === 'Barbell Bench Press' ? '40' : '5');
      await row.getByRole('spinbutton',{name:rowName + ' reps'}).fill(ex.target.match(/\d+/)![0]);
      await row.getByRole('button',{name:'Complete ' + rowName}).click();
    }
  }
  await button(page,'Finish workout').click();
  await page.getByRole('dialog',{name:'Finish your workout'}).getByLabel('Workout duration · minutes').fill('32');
  await button(page,'Save completed workout').click();
  await button(page,'Optional cooldown').click();
  const routine = page.getByRole('dialog',{name:'Stretch routine',exact:true});
  await routine.getByLabel('Complete Pec Stretch in cooldown').click();
  await button(page,'Skip Cross-Body Shoulder Stretch').click();
  await routine.getByRole('button',{name:'Done',exact:true}).click();
  await page.reload();
  const saved = (await read(page)).sessions[0].session;
  expect(saved.status).toBe('completed');
  expect(saved.coaching.eliteWeek).toBe(3);
  expect(saved.exercises.every((ex: { logs: { done: boolean }[] }) => ex.logs.every(log => log.done))).toBe(true);
  expect(saved.cooldown[0].done).toBe(true);
  expect(saved.cooldown[1]).toMatchObject({done:false,skipped:true});
});
