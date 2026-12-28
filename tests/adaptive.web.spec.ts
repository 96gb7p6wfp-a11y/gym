import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_PROFILE, ProfileSchema, createSession, SessionSchema, stopSessionTimers } from '../src/domain.js';
import { upgradeToV10 } from '../src/master-program-upgrade';
import { defaultReminderState } from '../src/reminders';
import { startAlreadyWarmed } from './helpers/navigation';

const key = 'setline.gym.v1';
const read = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const check = (page: Page) => page.getByRole('dialog', { name: 'Ready to Train?' });
async function seed(page: Page, date = '2026-11-18', upgrade = true) {
  const prior = upgradeToV10(ProfileSchema.parse({ ...DEFAULT_PROFILE, presentationMode: 'athlete',
    trainingGuidance: { impact: 'cleared', heavyLifting: 'cleared' }, timerSoundEnabled: false }), '2026-11-02');
  const profile = upgrade ? upgradeToV10(prior, '2026-11-02', Date.now(), true) : prior;
  const sessions = ['2026-11-04','2026-11-11'].map(date => {
    const session = SessionSchema.parse(stopSessionTimers(createSession(prior.plan[2], 2, date, prior, []), 'completed'));
    session.exercises.find(item => item.exerciseId === 'hack-squat')!.logs.forEach(log =>
      Object.assign(log, { done: true, kg: 60, reps: 6, rir: 2 }));
    return { session, version: 1 };
  });
  const saved = { schemaVersion: 1, profileVersion: 1, profile, sessions, activities: [], nutrition: [], reminders: defaultReminderState() };
  await page.clock.install({ time: new Date(date + 'T09:00:00Z') });
  await page.goto('/');
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key, saved });
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Train' })).toBeVisible();
  return saved;
}
test('mobile V11 preview restores V10.1 without touching history', async ({ page }) => {
  const before = await seed(page, '2026-11-18', false);
  await page.getByRole('tab', { name: 'You' }).click();
  await button(page, 'Training plan').click();
  await page.getByText('Other volleyball programmes', { exact: true }).click();
  await page.getByRole('button', { name: /Preview V11/ }).click();
  await expect(page.getByRole('dialog', { name: 'V11 Adaptive Coaching' })).toBeVisible();
  await button(page, 'Apply V11 programme').click();
  await expect.poll(async () => (await read(page)).profile.masterProgram.adaptiveV11).toBe(true);
  await page.locator('summary').filter({ hasText: 'Programme & customization' }).click();
  await button(page, 'Restore previous program').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restore previous program' }).click();
  await expect.poll(async () => (await read(page)).profile.masterProgram.adaptiveV11).toBeUndefined();
  expect((await read(page)).profile.plan).toEqual(before.profile.plan);
  expect((await read(page)).sessions).toEqual(before.sessions);
});
test('earned progression, difficult set, manual clear and pain stop survive reopening', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seed(page);
  await button(page, 'Start workout').click();
  await startAlreadyWarmed(page);
  await page.getByRole('button', { name: /^Choose exercise,/ }).click();
  await button(page, 'Train Hack Squat').click();
  const coach = page.getByRole('group', { name: 'Set recommendation' });
  await expect(coach).toContainText('62.5 kg × 4 reps');
  await expect(coach).toContainText('Previous · 2026-11-11');
  await expect(coach).toContainText('60 kg × 6');
  await expect(coach).toContainText('Rest 180 s');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('coach-320.png'), scale: 'css' });
  await button(page, '0 reps in reserve').click();
  await button(page, 'Complete Hack Squat set 1').click();
  await expect(coach).toContainText('60 kg × 4 reps');
  await button(page, 'Skip rest').click();
  await page.getByRole('textbox', { name: 'Hack Squat set 2 weight in kilograms' }).fill('');
  await page.reload();
  await page.getByRole('tab', { name: 'Train' }).click();
  await button(page, 'Quick Log').click();
  const exercise = page.getByRole('region', { name: 'Quick log Hack Squat', exact: true });
  await expect(exercise.getByRole('textbox', { name: 'Hack Squat set 2 weight in kilograms' })).toHaveValue('');
  await expect(exercise.getByRole('group', { name: 'Set recommendation' })).toContainText('60 kg × 4 reps');
  await exercise.getByRole('button', { name: 'Stop for pain' }).click();
  await expect(exercise).toContainText('Movement stopped');
  await page.reload();
  const hack = (await read(page)).sessions[0].session.exercises.find((e: { exerciseId: string }) => e.exerciseId === 'hack-squat');
  expect(hack.stoppedForPain).toBe(true);
  expect(hack.logs.map((log: { done: boolean }) => log.done)).toEqual([true, false, false]);
});
test('pain prevents starting and poor sleep changes work sets, rest and impact at 390px', async ({ page }, info) => {
  const before = await seed(page);
  await button(page, 'Start workout').click();
  await button(page, 'Pain / instability').click();
  await expect(check(page).getByRole('alert')).toBeVisible();
  await button(page, 'Close without training').click();
  expect((await read(page)).sessions).toEqual(before.sessions);
  await button(page, 'Start workout').click();
  await button(page, 'Poor sleep').click();
  await button(page, 'Hard PE / practice').click();
  await button(page, 'Yes — already warmed up').click();
  await button(page, 'Start lighter workout').click();
  const coach = page.getByRole('group', { name: 'Set recommendation' });
  await expect(coach).toContainText('57.5 kg × 4 reps');
  await expect(coach).toContainText('RIR 3');
  await expect(coach).toContainText('Rest 210 s');
  await expect(coach).toContainText('Set 1 of 2');
  await coach.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('coach-390.png'), scale: 'css' });
  await button(page, 'Complete Hack Squat set 1').click();
  await expect(page.locator('.rest-floating')).toContainText(/3:2\d|3:30/);
  const state = await read(page);
  expect(state.sessions[0].session.exercises.some((ex: { measurement?: string }) => ex.measurement)).toBe(false);
  expect(state.profile.plan).toEqual(before.profile.plan);
});
test('short session flows from warm-up through all working sets, rest, finish and optional cooldown', async ({ page }) => {
  test.setTimeout(120000);
  await seed(page,'2026-11-16');
  await button(page, 'Start workout').click();
  await button(page, 'Short on time').click();
  await button(page, 'Yes — fit to train').click();
  await button(page, 'Not yet').click();
  await button(page, 'Quick warm-up').click();
  const warmup = page.getByRole('dialog', { name: 'Warm-up', exact: true });
  await warmup.getByLabel('Complete Arm Circles in warmup', { exact: true }).click();
  await button(page, 'Skip Wall Slide').click();
  await warmup.getByRole('button', { name: 'Start workout', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Current exercise' })).toBeVisible();
  const session = (await read(page)).sessions[0].session;
  expect(session.coaching.flags).toEqual(['short']);
  expect(session.exercises).toHaveLength(4);
  await button(page, 'Quick Log').click();
  for (const ex of session.exercises) {
    for (let i = 1; i <= ex.sets; i++) {
      const rowName = ex.name + ' set ' + i;
      const row = page.getByRole('group', { name: 'Quick log ' + rowName, exact: true });
      if (ex.mode === 'weight') await row.getByRole('textbox', { name: rowName + ' weight in kilograms' }).fill('10');
      await row.getByRole('spinbutton', { name: rowName + ' reps' }).fill(ex.target.match(/\d+/)![0]);
      await row.getByRole('button', { name: 'Complete ' + rowName }).click();
    }
  }
  await button(page, 'Finish workout').click();
  await page.getByRole('dialog', { name: 'Finish your workout' }).getByLabel('Workout duration · minutes').fill('32');
  await button(page, 'Save completed workout').click();
  await button(page, 'Optional cooldown').click();
  const cooldown = page.getByRole('dialog', { name: 'Stretch routine', exact: true });
  await cooldown.getByLabel('Complete Pec Stretch in cooldown').click();
  await button(page, 'Skip Cross-Body Shoulder Stretch').click();
  await cooldown.getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload();
  const saved = (await read(page)).sessions[0].session;
  expect(saved.status).toBe('completed');
  expect(saved.exercises.every((ex: { logs: { done: boolean }[] }) => ex.logs.every(log => log.done))).toBe(true);
  expect(saved.cooldown[0].done).toBe(true);
  expect(saved.cooldown[1]).toMatchObject({ done:false, skipped:true });
  expect(saved.warmup).toContainEqual(expect.objectContaining({ name:'Wall Slide', done:false, skipped:true }));
});

test('hard logged practice automatically proposes a lighter day without recoding a positive readiness answer', async ({ page }) => {
  const saved = await seed(page);
  const practice = SessionSchema.parse(stopSessionTimers(createSession(saved.profile.plan[1], 1, '2026-11-17', saved.profile, []), 'completed'));
  practice.trainingExposure = { sport:'volleyball', sessionRpe:9 };
  saved.sessions.push({ session: practice, version: 1 });
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key, saved });
  await page.reload();
  await button(page, 'Start workout').click();
  await button(page, 'Yes — fit to train').click();
  await expect(button(page, 'Yes — fit to train')).toHaveAttribute('aria-pressed','true');
  await expect(button(page, 'Use suggested lighter workout')).toHaveAttribute('aria-pressed','true');
  await button(page, 'Yes — already warmed up').click();
  await button(page, 'Start lighter workout').click();
  await expect(page.getByRole('group', { name: 'Set recommendation' })).toContainText('57.5 kg × 4 reps');
  expect((await read(page)).profile.masterProgram.dailyReadiness.at(-1).feeling).toBe('normal');
});
