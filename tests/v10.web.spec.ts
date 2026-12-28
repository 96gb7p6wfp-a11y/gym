import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_PROFILE, ProfileSchema, createSession, SessionSchema, stopSessionTimers } from '../src/domain.js';
import { upgradeToV10 } from '../src/master-program-upgrade';
import { createV9VolleyballMasterPlan } from '../src/volleyball-master-plan';
import { defaultReminderState } from '../src/reminders';
import { openQuickWarmup, startAlreadyWarmed } from './helpers/navigation';

const key = 'setline.gym.v1';
const read = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const monday = '2026-11-02';
async function seed(page: Page, revision = '10', date = monday) {
  const v9 = ProfileSchema.parse({ ...DEFAULT_PROFILE, plan: createV9VolleyballMasterPlan(), presentationMode: 'athlete',
    trainingGuidance: { impact: 'cleared', heavyLifting: 'cleared' }, timerSoundEnabled: false,
    masterProgram: { version: 1, revision: '9', startDate: '2026-09-07', matchWeeks: [] } });
  const profile = revision === '9' ? v9 : upgradeToV10(v9, monday);
  await page.clock.install({ time: new Date(date + 'T09:00:00Z') });
  await page.goto('/');
  const saved = { schemaVersion: 1, profileVersion: 1, profile, sessions: [], activities: [], nutrition: [], reminders: defaultReminderState() };
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key, saved });
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Train' })).toBeVisible();
  return profile;
}

test('small phone preview is optional and a V9 profile is restorable', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const before = await seed(page, '9');
  await page.getByRole('tab', { name: 'You' }).click();
  await button(page, 'Training plan').click();
  await page.getByText('Other volleyball programmes', { exact: true }).click();
  const preview = page.getByRole('button', { name: /Preview V10/ });
  await preview.click();
  const dialog = page.getByRole('dialog', { name: /V10 Volleyball/ });
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('v10-preview-320.png') });
  await dialog.getByText('Wednesday', { exact: true }).click();
  await expect(dialog.getByText('Hack Squat', { exact: true })).toBeVisible();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await button(page, 'Keep current programme').click();
  expect((await read(page)).profile).toEqual(before);
  await preview.click();
  await button(page, 'Apply V10 programme').click();
  await expect.poll(async () => (await read(page)).profile.masterProgram.revision).toBe('10');
  await page.locator('summary').filter({ hasText: 'Programme & customization' }).click();
  await button(page, 'Restore previous program').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restore previous program' }).click();
  await expect.poll(async () => (await read(page)).profile.masterProgram.revision).toBe('9');
  expect((await read(page)).profile.plan).toEqual(before.plan);
});

test('V10 mobile workout flows from dynamic prep to working sets, timed rests and optional cooldown', async ({ page }, testInfo) => {
  test.setTimeout(110_000);
  const errors: string[] = [];
  page.on('pageerror', err => errors.push(err.message));
  const before = await seed(page);
  await button(page, 'Start workout').click();
  await openQuickWarmup(page);
  const warmup = page.getByRole('dialog', { name: 'Warm-up', exact: true });
  await page.screenshot({ path: testInfo.outputPath('v10-warmup-390.png') });
  await button(page, 'Timer for Arm Circles').click();
  await button(page, 'Start timer for Arm Circles').click();
  await expect(button(page, 'Pause timer for Arm Circles')).toBeVisible();
  await warmup.getByLabel('Complete Arm Circles in warmup', { exact: true }).click();
  await button(page, 'Skip Wall Slide').click();
  await expect(button(page, 'Undo skip Wall Slide')).toBeVisible();
  await warmup.getByRole('button', { name: 'Start workout', exact: true }).click();
  const focus = page.getByRole('region', { name: 'Current exercise' });
  await expect(focus).toBeVisible();
  const first = before.plan[0].exercises[0];
  await focus.getByRole('textbox', { name: first.name + ' set 1 weight in kilograms' }).fill('2');
  await focus.getByRole('spinbutton', { name: first.name + ' set 1 reps' }).fill('3');
  await button(page, 'Complete ' + first.name + ' set 1').click();
  const rest = page.locator('.rest-floating');
  await expect(rest).toBeVisible();
  await button(page, 'Add 15 seconds rest').click();
  await rest.getByRole('button', { name: 'Skip rest' }).click();
  await button(page, 'Quick Log').click();
  for (const ex of before.plan[0].exercises) {
    for (let i = ex === first ? 2 : 1; i <= ex.sets; i++) {
      const rowName = ex.name + ' set ' + i;
      const row = page.getByRole('group', { name: 'Quick log ' + rowName, exact: true });
      if (ex.mode === 'weight') await row.getByRole('textbox', { name: rowName + ' weight in kilograms' }).fill(ex === first ? '2' : '10');
      await row.getByRole('spinbutton', { name: rowName + ' reps' }).fill(ex.target.match(/\d+/)![0]);
      await row.getByRole('button', { name: 'Complete ' + rowName }).click();
    }
  }
  await button(page, 'Finish workout').click();
  const finish = page.getByRole('dialog', { name: 'Finish your workout' });
  await finish.getByLabel('Workout duration · minutes').fill('69');
  await button(page, 'Save completed workout').click();
  await expect(page.getByLabel('Cooldown preview')).toBeVisible();
  await button(page, 'Optional cooldown').click();
  const routine = page.getByRole('dialog', { name: 'Stretch routine', exact: true });
  await routine.getByLabel('Complete Pec Stretch in cooldown').click();
  await page.screenshot({ path: testInfo.outputPath('v10-cooldown-390.png') });
  await button(page, 'Skip Cross-Body Shoulder Stretch').click();
  await expect(button(page, 'Undo skip Cross-Body Shoulder Stretch')).toBeVisible();
  await routine.getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload();
  const state = await read(page);
  const session = state.sessions[0].session;
  expect(session).toMatchObject({ status: 'completed', programRevision: '10', elapsedMs: 69 * 60000 });
  expect(session.warmup).toContainEqual(expect.objectContaining({ name: 'Arm Circles', done: true }));
  expect(session.warmup).toContainEqual(expect.objectContaining({ name: 'Wall Slide', done: false, skipped: true }));
  expect(session.cooldown[0].done).toBe(true);
  expect(session.cooldown[1]).toMatchObject({ done: false, skipped: true });
  expect(session.exercises.flatMap((ex: { logs: unknown[] }) => ex.logs).filter((log: { done: boolean }) => log.done)).toHaveLength(23);
  expect(state.profile.plan).toEqual(before.plan);
  expect(errors).toEqual([]);
});

test('home mobility customization persists without recording a workout', async ({ page }) => {
  await seed(page);
  await page.getByRole('tab', { name: 'You' }).click();
  await button(page, 'Home mobility').click();
  await button(page, 'Customize movements').click();
  const settings = page.locator('.mobility-settings');
  await settings.locator('summary').filter({ hasText: /^Wall Slide$/ }).click();
  await settings.getByLabel('Include Wall Slide').uncheck();
  await settings.locator('summary').filter({ hasText: /^Short-Foot$/ }).click();
  await settings.getByLabel('Physio instructions for Short-Foot').fill('Test instruction');
  await button(page, 'Save movements').click();
  await expect(button(page, 'Customize movements')).toBeVisible();
  await page.reload();
  const state = await read(page);
  expect(state.profile.mobilityPreferences.disabled).toContain('v10-prep-wall');
  expect(state.profile.mobilityPreferences.instructions[0].text).toBe('Test instruction');
  expect(state.sessions).toEqual([]);
});

test('V10.1 on a small phone adds a low pogo dose before CMJs through warm-up without changing the week', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const before = await seed(page, '10', '2026-11-04');
  // Simulate the saved template from before V10.1.
  before.plan[2].exercises = before.plan[2].exercises.filter(item => !item.optionalWork);
  await page.evaluate(({ key, before }) => {
    const saved = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...saved, profile: before }));
  }, { key, before });
  await page.reload();
  await button(page, 'Start workout').click();
  await button(page, 'Yes — fit to train').click();
  const dialog = page.getByRole('dialog', { name: 'Ready to Train?' });
  await expect(dialog.getByText(/8 planned jump contacts/)).toBeVisible();
  await button(page, 'Pogo Jump · 2 × 10 reps').click();
  await expect(dialog.getByText(/28 planned jump contacts/)).toBeVisible();
  await button(page, 'Pogo Jump · 1 × 10 reps').click();
  await expect(button(page, 'Pogo Jump · 2 × 10 reps')).toHaveAttribute('aria-pressed', 'false');
  await expect(dialog.getByText(/18 planned jump contacts/)).toBeVisible();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('v101-pogo.png') });
  await button(page, 'Not yet').click();
  await button(page, 'Quick warm-up').click();
  await page.getByRole('dialog', { name: 'Warm-up', exact: true }).getByRole('button', { name: 'Start workout', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Current exercise' })).toBeVisible();
  await page.reload();
  const state = await read(page);
  const [drive, pogo, cmj] = state.sessions[0].session.exercises;
  expect([drive.exerciseId, pogo.exerciseId, cmj.exerciseId]).toEqual(['wall-drive', 'pogo', 'cmj']);
  expect(pogo.logs).toHaveLength(1);
  expect(pogo.logs[0].done).toBe(false);
  expect(state.profile.plan).toEqual(before.plan);
});

test('Tuesday technique allows court accelerations separately from additional jumps', async ({ page }) => {
  await seed(page, '10', '2026-11-03');
  await page.getByRole('tab', { name: 'Train' }).click();
  await page.getByRole('button', { name: /^Technique ·/ }).click();
  await button(page, 'Start workout').click();
  await button(page, 'Yes — fit to train').click();
  await button(page, 'Approach Jump · 3 × 2 reps').click();
  await expect(page.getByText(/6 planned jump contacts/)).toBeVisible();
  await button(page, 'Approach Jump · 3 × 2 reps').click();
  await button(page, '5 m Acceleration · 3 × 5 m').click();
  await button(page, 'Yes — already warmed up').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start workout', exact: true }).click();
  await expect.poll(async () => (await read(page)).sessions.length).toBe(1);
  const session = (await read(page)).sessions[0].session;
  expect(session.programSessionId).toBe('v10-approach-technique');
  expect(session.exercises.map((x: { exerciseId: string }) => x.exerciseId)).toEqual(['slow-approach-rhythm', 'penultimate-step', 'acceleration-sprint-5m']);
  expect(session.exercises[2].logs).toHaveLength(3);
});

test('Sunday supports either hold and clears selections when readiness changes', async ({ page }) => {
  await seed(page, '10', '2026-11-08');
  await button(page, 'Start workout').click();
  await button(page, 'Yes — fit to train').click();
  const split = button(page, 'Split-Squat Isometric · 2 × 20 sec per side');
  await split.click();
  await button(page, 'Not quite').click();
  await expect(split).toHaveCount(0);
  await button(page, 'Yes — fit to train').click();
  await expect(split).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Standing Calf Isometric Hold · 2 × 30 sec').click();
  await button(page, 'Yes — already warmed up').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start workout', exact: true }).click();
  await expect.poll(async () => (await read(page)).sessions.length).toBe(1);
  const exercises = (await read(page)).sessions[0].session.exercises;
  expect(exercises).toContainEqual(expect.objectContaining({ exerciseId: 'standing-calf-isometric', mode: 'timed', target: '30 sec' }));
  expect(exercises).not.toContainEqual(expect.objectContaining({ exerciseId: 'split-squat-isometric' }));
});

test('Sunday match replaces Lower B and an unrecovered athlete can rest without recording sets', async ({ page }) => {
  await seed(page, '10', '2026-11-08');
  await page.getByRole('tab', { name: 'Train' }).click();
  const match = page.getByRole('switch', { name: 'Match scheduled' });
  await match.click();
  await expect(page.getByText('The match replaces Lower B. Saturday stays easy.')).toBeVisible();
  await expect.poll(async () => (await read(page)).profile.masterProgram.calendarMatches[0]?.scheduled).toBe(true);
  await page.reload();
  await page.getByRole('tab', { name: 'Train' }).click();
  await expect(match).toHaveAttribute('aria-checked', 'true');
  await match.click();
  await expect(match).toHaveAttribute('aria-checked', 'false');
  await button(page, 'Start workout').click();
  await button(page, 'Not quite').click();
  await expect(button(page, 'Continue original workout')).toHaveCount(0);
  await button(page, 'Rest today').click();
  await button(page, 'Confirm rest day').click();
  expect((await read(page)).sessions).toEqual([]);
});

test('Friday saves actual practice time and perceived intensity without auto-logging PE', async ({ page }) => {
  await seed(page, '10', '2026-11-06');
  await page.getByRole('tab', { name: 'Train' }).click();
  await button(page, 'Start workout').click();
  await startAlreadyWarmed(page);
  await page.getByLabel('Session RPE · 0–10').fill('8');
  await button(page, 'Finish workout').click();
  await page.getByLabel('Workout duration · minutes').fill('95');
  await button(page, 'Save completed workout').click();
  await expect(button(page, 'Optional cooldown')).toBeVisible();
  const state = await read(page);
  expect(state.sessions).toHaveLength(1);
  expect(state.sessions[0].session).toMatchObject({ status: 'completed', kind: 'sport', elapsedMs: 95 * 60000,
    trainingExposure: { sessionRpe: 8, sport: 'volleyball' } });
  expect(state.activities).toEqual([]);
});

test('Progress shows a measured court touch separately from standing height over eight weeks', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const profile = await seed(page, '10', '2026-11-06');
  const extra = profile.plan[1].extraSession!;
  const approach = extra.exercises.find(ex => ex.measurement === 'touch')!;
  const court = { ...extra, exercises: [{ ...approach, optionalWork: false }] };
  const practice = SessionSchema.parse(stopSessionTimers(createSession(court, 1, '2026-11-03', profile, []), 'completed'));
  const gym = SessionSchema.parse(stopSessionTimers(createSession(profile.plan[2], 2, '2026-11-04', profile, []), 'completed'));
  Object.assign(practice.exercises[0].logs[0], { done: true, reps: 1, measurementCm: 295 });
  Object.assign(gym.exercises[1].logs[0], { done: true, reps: 2, measurementCm: 52 });
  const saved = await read(page);
  saved.sessions = [practice, gym].map(session => ({ session, version: 1 }));
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key, saved });
  await page.reload();
  await page.getByRole('tab', { name: 'Progress' }).click();
  await button(page, 'View standing vertical jump').click();
  await expect(button(page, '8 weeks')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /Approach touch/ })).toContainText('295 cm');
  await expect(button(page, 'View standing vertical jump')).toContainText('52');
  await expect(button(page, 'View approach vertical jump')).toContainText('—');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
