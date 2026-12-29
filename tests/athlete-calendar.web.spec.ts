import { test, expect, type Page } from '@playwright/test';
import { DEFAULT_PROFILE, ProfileSchema } from '../src/domain.js';
import { upgradeToV12 } from '../src/master-program-upgrade';
import { defaultReminderState } from '../src/reminders';

const key = 'setline.gym.v1';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const snap = async (page: Page, name: string) => {
  if (process.env.ATHLETE_SCREENSHOTS) await page.screenshot({ path: process.env.ATHLETE_SCREENSHOTS + '/' + name + '.png', scale: 'css' });
};
async function seed(page: Page) {
  const prior = ProfileSchema.parse({ ...DEFAULT_PROFILE, presentationMode:'athlete',
    trainingGuidance:{ impact:'cleared', heavyLifting:'cleared' }, timerSoundEnabled:false });
  const saved = { schemaVersion:1,profileVersion:1, profile: upgradeToV12(prior, '2026-11-02'),
    sessions:[],activities:[],nutrition:[],reminders:defaultReminderState() };
  await page.clock.install({ time:new Date('2026-11-25T09:00:00Z') });
  await page.goto('/');
  await page.evaluate(({ key, saved }) => localStorage.setItem(key,JSON.stringify(saved)), { key,saved });
  await page.reload();
  await expect(button(page,'Start adjusted workout')).toBeVisible();
}

test('deload, fatigue, short window and warm-up progress survive closing and reloading', async ({page}) => {
  await seed(page);
  await expect(page.getByLabel('Your day')).toContainText('11 planned sets');
  await snap(page, 'v12-01-deload');
  const start = Date.now();
  await button(page, 'Start adjusted workout').tap();
  await button(page, 'Poor sleep').tap();
  await button(page, 'Hard PE / practice').tap();
  await button(page, 'Short on time').tap();
  await button(page, '30').tap();
  await button(page, 'Not yet').tap();
  const summary = page.getByLabel('Starting prescription');
  await expect(summary).toContainText('6 working sets');
  await expect(summary).toContainText('0 planned jump contacts');
  await button(page,'Quick warm-up').scrollIntoViewIfNeeded();
  await snap(page, 'v12-02-budget');
  await button(page,'Quick warm-up').tap();
  const warmup = page.getByRole('dialog',{ name: 'Warm-up', exact:true });
  await expect(warmup).toBeVisible();
  console.log('Preparation elapsed ms including screenshot', Date.now() - start);
  await warmup.getByRole('checkbox').first().check();
  await warmup.locator('[data-slot="dialog-close"]').tap();
  await expect(page.getByLabel('Your day')).toContainText('6 planned sets');
  await page.reload();
  await expect(button(page, 'Resume warm-up')).toBeVisible();
  await snap(page, 'v12-03-resume');
  const resume = Date.now();
  await button(page, 'Resume warm-up').tap();
  await expect(warmup.getByRole('checkbox').first()).toBeChecked();
  await warmup.getByRole('button', {name:'Start workout', exact:true}).tap();
  const active = async () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).sessions[0]?.session, key);
  await expect.poll(active).toMatchObject({status:'active',coaching:{dose:'lighter', flags:['sleep','practice','short']}});
  console.log('Resume to active ms', Date.now() - resume);
  expect((await active()).exercises.reduce((total: number, row: {logs:unknown[]}) => total + row.logs.length, 0)).toBe(6);
  expect(await page.evaluate(() => sessionStorage.getItem('setline.preparing.v1'))).toBeNull();
});

test('time does not reset Not quite and fit does not shift the warm-up answer', async ({ page }) => {
  await seed(page);
  await button(page, 'Start adjusted workout').tap();
  await button(page, 'Not quite').tap();
  await button(page, 'Short on time').tap();
  await expect(button(page,'Not quite')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Use suggested lighter workout')).toHaveAttribute('aria-pressed','true');
  await button(page, 'Short on time').tap();
  const target = button(page, 'Yes — already warmed up');
  const before = (await target.boundingBox())!;
  await button(page, 'Yes — fit to train').tap();
  expect(await target.boundingBox()).toEqual(before);
  await page.touchscreen.tap(before.x + 30, before.y + 24);
  await expect(target).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Keep previewed workout')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Starting prescription')).toContainText('11 working sets');
});

test.describe('fresh installation', () => {
  test.use({ storageState: {cookies: [],origins: []} });
  test('volleyball discovery leads to an eligible, editable week requiring explicit approval', async ({page}) => {
    await page.clock.install({ time:new Date('2026-10-31T08:00:00Z') });
    await page.goto('/');
    await page.locator('.onboarding-choice').filter({ hasText:'Improve athletic performance' }).tap();
    await button(page, 'Continue').tap();
    await page.locator('.onboarding-choice').filter({ hasText:'Intermediate' }).tap();
    await button(page, 'Continue').tap();
    await button(page,'Monday').tap();
    await button(page,'Saturday').tap();
    await page.getByPlaceholder('For example, volleyball').fill('Volleyball');
    await button(page, 'Review volleyball programme').scrollIntoViewIfNeeded();
    await snap(page, 'v12-04-onboarding');
    await button(page, 'Review volleyball programme').tap();
    const sheet = page.getByRole('dialog',{ name: 'Volleyball strength & jump' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText(/Only eligible exercises/)).toBeVisible();
    const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).profile,key);
    expect((await saved()).masterProgram).toBeUndefined();
    expect((await saved()).plan[5].kind).toBe('strength');
    await sheet.getByLabel('Gym time including warm-up').selectOption('45');
    const practice = sheet.getByRole('group',{ name: 'Practice · two weekdays' });
    await practice.getByRole('button',{name:'Tuesday'}).tap();
    await expect(button(page,'Apply volleyball programme')).toBeDisabled();
    await practice.getByRole('button',{name:'Monday'}).tap();
    await sheet.getByRole('group',{name:'School PE · optional'}).getByRole('button',{name:'Friday'}).tap();
    await sheet.getByRole('group',{name:/Busy study days/}).getByRole('button',{name:'Wednesday'}).tap();
    await sheet.getByRole('checkbox',{name:/Sunday match/}).check();
    await sheet.getByLabel('Match time · optional').fill('11:30');
    await sheet.locator('.dialog-scroll').evaluate(el => el.scrollTo(0,0));
    await snap(page,'v12-05-calendar');
    await button(page, 'Apply volleyball programme').tap();
    await expect.poll(saved).toMatchObject({masterProgram:{eliteV12:true,startDate:'2026-11-02',
      calendarMatches:[{date:'2026-11-08',scheduled:true,startTime:'11:30'}],
      athleteCalendar:{minutes:45,peDays:[4],studyDays:[2],practice:{days:[0,4]}}}});
    await page.reload();
    expect((await saved()).plan[0].kind).toBe('sport');
    expect((await saved()).masterProgramBackup.plan[5].kind).toBe('strength');
  });
});

test('exam week, cancellation, missed gym and surprise match apply without replacing the base plan', async ({page}) => {
  await seed(page);
  await page.getByRole('tab',{name:'You'}).tap();
  await button(page,'Training plan').tap();
  await page.getByText('Athlete calendar · practice, PE & study',{exact:true}).tap();
  const calendar = page.getByRole('region',{name:'Athlete calendar'});
  await calendar.getByText('Different practice hours or PE time').tap();
  await calendar.getByLabel('PE starts · Berlin').fill('09:30');
  await calendar.getByLabel('Different hours for the second practice').check();
  await calendar.getByLabel('Second start').fill('18:30');
  await calendar.getByLabel('Second end').fill('20:30');
  await calendar.getByLabel('Gym time including warm-up').selectOption('60');
  await calendar.locator('summary').filter({ hasText:/One-off changes/ }).tap();
  for (const [kind,date] of [['cancelled','2026-11-24'],['match','2026-11-26'],['exam','2026-11-25'],['missed','2026-11-23'],['practice','2026-11-28']]) {
    await calendar.getByRole('combobox',{name:'Change',exact:true}).selectOption(kind);
    await calendar.locator('input[type=date]').fill(date);
    if (kind==='practice') {
      await calendar.getByLabel('Practice starts · Berlin').fill('13:00');
      await calendar.getByLabel('Practice ends · Berlin').fill('15:00');
    }
    await button(page,'Add to schedule preview').tap();
  }
  await snap(page,'changes');
  await button(page,'Save athlete calendar').tap();
  await expect(calendar).toContainText('Schedule saved.');
  await page.reload();
  await expect(page.getByText('Exam week',{exact:true}).first()).toBeVisible();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).profile,key);
  expect(saved.plan[1].kind).toBe('sport');
  expect(saved.plan[3].kind).toBe('strength');
  expect(saved.masterProgram.athleteCalendar.changes).toHaveLength(5);
  expect(saved.masterProgram.athleteCalendar.changes.at(-1)).toMatchObject({kind:'practice',startTime:'13:00',endTime:'15:00'});
  expect(saved.masterProgram.athleteCalendar.secondPractice.startTime).toBe('18:30');
  await snap(page,'exam');
  await button(page,'Start adjusted workout').tap();
  await expect(button(page,'30')).toHaveAttribute('aria-pressed','true');
  await button(page,'Yes — fit to train').tap();
  await button(page,'Yes — already warmed up').tap();
  await button(page,'Start workout').tap();
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).sessions[0]?.session.coaching,key))
    .toMatchObject({dose:'lighter',matchSoon:true});
});

test('Saturday preview keeps optional recovery clear and omits empty strength and warm-up counts', async ({page}) => {
  await seed(page);
  await page.clock.fastForward(3 * 86400000);
  await page.reload();
  await button(page, 'Start recovery').waitFor();
  await button(page, 'View workout').tap();
  const preview = page.getByRole('dialog', { name: 'Workout preview' });
  await expect(preview).toContainText('Optional recovery');
  await expect(preview).toContainText('8–12 min');
  await expect(preview).not.toContainText(/0 (working sets|sets|exercises|movements)|Full V10 base/);
  await expect(preview.getByRole('button', { name: 'Start recovery' })).toBeEnabled();
});
