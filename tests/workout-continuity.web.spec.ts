import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { DEFAULT_PROFILE, ExerciseSchema, ProfileSchema, SessionSchema, createSession } from '../src/domain.js';
import { WORKOUT_CONTINUITY_KEY } from '../src/workout-continuity';
import { settleWithFrozenClock } from './helpers/frozen-clock';

const STORE = 'setline.gym.v1';
const NOW = new Date('2026-11-16T10:00:00Z');
const NAME = 'Machine Chest Press';
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), STORE);
const record = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), WORKOUT_CONTINUITY_KEY);
const state = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), STORE);

async function train(page: Page) {
  await page.getByRole('tab', { name: 'Train', exact: true }).click();
  await settleWithFrozenClock(page, () => expect(page.getByRole('region', { name: 'Current exercise', exact: true })).toBeVisible());
}

async function seed(page: Page, appearance: 'light' | 'dark' = 'light', sound = true) {
  await page.clock.install({ time: NOW });
  await page.clock.pauseAt(new Date(NOW.getTime() + 1000));
  await page.goto('/');
  const movement = ExerciseSchema.parse({ key: 'continuity-press', exerciseId: 'chest-press', name: NAME,
    group: 'Strength', mode: 'weight', sets: 3, target: '8 reps', rest: 120, perSide: false,
    equipmentLabel: 'QA machine', defaultKg: 60 });
  const plan = { ...DEFAULT_PROFILE.plan[0], name: 'Continuity QA workout', exercises: [movement], warmup: [], cooldown: [] };
  const profile = ProfileSchema.parse({ ...structuredClone(DEFAULT_PROFILE), restSeconds: 120,
    appearance, presentationMode: 'athlete', timerSoundEnabled: sound,
    plan: DEFAULT_PROFILE.plan.map((day, i) => i === 0 ? plan : day) });
  const session = SessionSchema.parse(createSession(plan, 0, '2026-11-16', profile, []));
  session.startedAt = NOW.getTime();
  session.runningSince = null;
  Object.assign(session.exercises[0].logs[0], { kg: 60, reps: 8, rir: 2,
    inputSources: { kg: 'manual', reps: 'manual' } });
  await page.evaluate(({ key, profile, session }) => {
    sessionStorage.clear();
    localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, profile, profileVersion: 7,
      sessions: [{ session, version: 1 }], nutrition: [], activities: [], reminders: { items: [], entries: [] } }));
  }, { key: STORE, profile, session });
  await page.reload();
  await train(page);
  await page.getByRole('button', { name: `Complete ${NAME} set 1`, exact: true }).click();
  await expect(page.locator('.rest-floating')).toBeVisible();
  await expect.poll(async () => (await record(page))?.receipt?.setId).toBe(session.exercises[0].logs[0].id);
  return session;
}

async function freshPage(context: BrowserContext, elapsedMs = 0) {
  // Same origin store, genuinely independent tab storage; no opener copy.
  const page = await context.newPage();
  const time = new Date(NOW.getTime() + 1000 + elapsedMs);
  await page.clock.install({ time });
  await page.clock.pauseAt(time);
  await page.goto('/');
  await train(page);
  return page;
}

const complete = (page: Page, set: number) => page.getByRole('button', { name: `Complete ${NAME} set ${set}`, exact: true });

async function verifyReady(page: Page, before: string | null) {
  await expect(page.locator('.rest-floating')).toHaveCount(0);
  await expect(complete(page, 2)).toBeEnabled();
  await expect(complete(page, 2)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(complete(page, 2)).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: `Ready for ${NAME} set 2` })).toHaveCount(0);
  expect(await raw(page), 'ending a rest must never log or edit a set').toBe(before);
  await complete(page, 2).tap();
  await expect(complete(page, 3)).toBeDisabled();
  await expect(page.locator('.rest-floating')).toHaveCount(1);
  const saved = await record(page);
  for (let attempt = 0; attempt < 9; attempt++) await complete(page, 3).dispatchEvent('click');
  const { sessions } = await state(page);
  expect(sessions).toHaveLength(1);
  expect(sessions[0].version).toBe(JSON.parse(before!).sessions[0].version + 1);
  expect(sessions[0].session.exercises[0].logs.map((log: { done: boolean }) => log.done)).toEqual([true, true, false]);
  expect(await record(page)).toEqual(saved);
}

test('Complete Set rearms at the rest deadline without a tap and consumes only one new intent', async ({ page }) => {
  await seed(page, 'dark');
  const before = await raw(page);
  await expect(complete(page, 2)).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.clock.fastForward(119_999);
  await expect(page.locator('.rest-floating')).toContainText('00:01');
  await expect(complete(page, 2)).toBeDisabled();
  await page.clock.runFor(1);
  await expect(page.getByRole('status', { name: 'Rest complete' })).toBeVisible();
  await verifyReady(page, before);
});

test('Complete Set stays reachable above the rest result on a short touch screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(page);
  const before = await raw(page);
  await page.clock.runFor(64);
  await page.clock.fastForward(120_000);
  await expect(complete(page, 2)).toBeEnabled();
  await page.clock.runFor(64);
  // A locator tap could auto-scroll a covered button. Check and hit the real
  // on-screen coordinates before any gesture has moved the app.
  const button = complete(page, 2);
  const box = (await button.boundingBox())!;
  const notice = (await page.getByRole('status', { name: 'Rest complete' }).boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(notice.y);
  expect(await raw(page)).toBe(before);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(complete(page, 3)).toBeDisabled();
  expect((await state(page)).sessions[0].session.exercises[0].logs
    .map((log: { done: boolean }) => log.done)).toEqual([true, true, false]);
});

test('Complete Set rearms on Skip without an obsolete alarm during the next rest', async ({ page }) => {
  await seed(page);
  const before = await raw(page);
  await page.clock.fastForward(90_000);
  await expect(complete(page, 2)).toBeDisabled();
  await page.locator('.rest-floating').getByRole('button', { name: 'Skip rest' }).tap();
  await verifyReady(page, before);
  await page.clock.fastForward(30_000);
  await expect(page.getByRole('status', { name: 'Rest complete' })).toHaveCount(0);
  await expect(complete(page, 3)).toBeDisabled();
});

test('Complete Set follows the adjusted deadline, including an immediate reduction to zero', async ({ page }) => {
  await seed(page);
  const before = await raw(page);
  await page.locator('.rest-floating').getByRole('button', { name: 'Add 15 seconds rest' }).tap();
  await page.clock.fastForward(121_000);
  await expect(complete(page, 2)).toBeDisabled();
  await page.locator('.rest-floating').getByRole('button', { name: 'Reduce rest by 15 seconds' }).tap();
  await page.clock.runFor(1);
  await verifyReady(page, before);
});

test('Complete Set resolves a suspended rest on pageshow without another gesture', async ({ page }) => {
  await seed(page);
  const before = await raw(page);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await page.clock.fastForward(180_000);
  await expect(complete(page, 2)).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(page.getByRole('status', { name: 'Rest complete' })).toContainText('Finished while you were away');
  await verifyReady(page, before);
});

test('Complete Set rearms offline and a restored session resolves the following rest', async ({ page, context }) => {
  // Finish first installation before the fixture reloads the document. An
  // interrupted initial worker download is covered separately by native-offline.
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await seed(page);
  const before = await raw(page);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state)).toBe('activated');
  await context.setOffline(true);
  await page.clock.fastForward(120_000);
  await verifyReady(page, before);
  const saved = await raw(page);
  await page.reload();
  await train(page);
  await expect(page.locator('.rest-floating')).toHaveCount(1);
  await page.clock.fastForward(120_000);
  await expect(page.getByRole('status', { name: 'Rest complete' })).toBeVisible();
  await expect(complete(page, 3)).toBeEnabled();
  expect(await raw(page)).toBe(saved);
  await complete(page, 3).tap();
  await expect.poll(async () => (await state(page)).sessions[0].session.exercises[0].logs
    .map((log: { done: boolean }) => log.done)).toEqual([true, true, true]);
});

test('a fresh context explicitly restores the same rest deadline and Undo without duplicating sets or changing the plan', async ({ page, context }) => {
  const session = await seed(page);
  const before = await state(page), saved = await record(page);
  const resumed = await freshPage(context);
  await expect(resumed.locator('.rest-floating')).toHaveCount(0);
  await expect(resumed.getByRole('button', { name: 'Resume saved rest', exact: true })).toBeVisible();
  expect(await state(resumed)).toEqual(before);
  expect((await record(resumed)).ownerId, 'inspecting an independent tab does not claim its timer').toBe(saved.ownerId);
  await resumed.getByRole('button', { name: 'Resume saved rest', exact: true }).click();
  await expect(resumed.locator('.rest-floating')).toBeVisible();
  await expect(page.locator('.rest-floating')).toHaveCount(0);
  expect(await resumed.evaluate(() => Number(sessionStorage.getItem('setline.rest-deadline.v1')))).toBe(saved.deadline);
  expect((await record(resumed)).ownerId).not.toBe(saved.ownerId);
  await resumed.getByRole('button', { name: 'Undo last set', exact: true }).click();
  await expect(resumed.locator('.rest-floating')).toHaveCount(0);
  await expect.poll(async () => (await state(resumed)).sessions[0].session.exercises[0].logs[0].done).toBe(false);
  const after = await state(resumed);
  expect(after.profile).toEqual(before.profile);
  expect(after.profileVersion).toBe(before.profileVersion);
  expect(after.sessions).toHaveLength(1);
  expect(after.sessions[0].session.id).toBe(session.id);
  expect(after.sessions[0].session.exercises[0].logs[0]).toMatchObject({ kg: 60, reps: 8, rir: 2, done: false });
  await resumed.close();
});

test('rest controls remain recoverable after tab termination and an expired deadline resolves without restarting the countdown', async ({ page, context }) => {
  await seed(page);
  const before = await raw(page), saved = await record(page);
  await page.close();
  const resumed = await freshPage(context, 180_000);
  await expect(resumed.getByRole('button', { name: 'Resume saved rest', exact: true })).toBeVisible();
  await resumed.getByRole('button', { name: 'Resume saved rest', exact: true }).click();
  await resumed.clock.runFor(100);
  await expect(resumed.locator('.rest-floating')).toHaveCount(0);
  await expect(resumed.getByRole('status', { name: 'Rest complete', exact: true })).toBeVisible();
  expect(await raw(resumed)).toBe(before);
  const recovered = await record(resumed);
  expect(recovered.deadline).toBeNull();
  expect(recovered.receipt).toEqual(saved.receipt);
  await expect(resumed.getByRole('button', { name: 'Undo last set', exact: true })).toBeEnabled();
  await resumed.close();
});

test('an interrupted workout restored from a different generation does not offer obsolete timer or Undo metadata', async ({ page, context }) => {
  await seed(page);
  await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key)!);
    data.restoreGeneration = crypto.randomUUID();
    localStorage.setItem(key, JSON.stringify(data));
  }, STORE);
  await page.close();
  const resumed = await freshPage(context);
  await expect(resumed.getByRole('button', { name: 'Resume saved rest', exact: true })).toHaveCount(0);
  await expect(resumed.getByRole('button', { name: 'Restore workout controls', exact: true })).toHaveCount(0);
  await expect(resumed.locator('.rest-floating')).toHaveCount(0);
  await expect(resumed.getByRole('button', { name: 'Undo last set', exact: true })).toBeDisabled();
  expect((await state(resumed)).sessions[0].session.exercises[0].logs.filter((log: { done: boolean }) => log.done)).toHaveLength(1);
  await resumed.close();
});

test('a reopened tab with its old tab storage rejects controls from before a restore even when workout IDs match', async ({ page, context }) => {
  await seed(page);
  const tabEntries = await page.evaluate(() => Object.entries(sessionStorage));
  await page.close();
  const reopened = await context.newPage();
  await reopened.clock.install({ time: new Date(NOW.getTime() + 1000) });
  await reopened.clock.pauseAt(new Date(NOW.getTime() + 1000));
  await reopened.goto('/');
  await reopened.evaluate(({ key, tabEntries }) => {
    const data = JSON.parse(localStorage.getItem(key)!);
    data.restoreGeneration = crypto.randomUUID();
    localStorage.setItem(key, JSON.stringify(data));
    sessionStorage.clear();
    for (const [key, value] of tabEntries) sessionStorage.setItem(key, value);
  }, { key: STORE, tabEntries });
  const restored = await raw(reopened);
  await reopened.reload();
  await train(reopened);
  await expect(reopened.locator('.rest-floating')).toHaveCount(0);
  await expect(reopened.getByRole('button', { name: 'Resume saved rest', exact: true })).toHaveCount(0);
  await expect(reopened.getByRole('button', { name: 'Restore workout controls', exact: true })).toHaveCount(0);
  await expect(reopened.getByRole('button', { name: 'Undo last set', exact: true })).toBeDisabled();
  expect(await raw(reopened)).toBe(restored);
  expect((await state(reopened)).sessions[0].session.exercises[0].logs[0].done).toBe(true);
  await reopened.close();
});

for (const change of ['completed', 'undone', 'removed'] as const) {
  test(`another window ${change === 'completed' ? 'finishing the workout' : change === 'undone' ? 'undoing the owned set' : 'removing the local record'} cancels obsolete tab controls`, async ({ page, context }) => {
    await seed(page);
    const other = await context.newPage();
    await other.goto('/');
    await other.evaluate(({ key, change }) => {
      if (change === 'removed') { localStorage.removeItem(key); return; }
      const data = JSON.parse(localStorage.getItem(key)!);
      const record = data.sessions[0];
      record.version++;
      if (change === 'completed') Object.assign(record.session, {
        status: 'completed', finishedAt: Date.now(), runningSince: null, elapsedMs: 60_000,
      });
      else record.session.exercises[0].logs[0].done = false;
      localStorage.setItem(key, JSON.stringify(data));
    }, { key: STORE, change });
    await expect(page.locator('.rest-floating')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Undo last set', exact: true })).toBeDisabled();
    expect(await page.evaluate(() => sessionStorage.getItem('setline.rest-deadline.v1'))).toBeNull();
    expect(await page.evaluate(() => sessionStorage.getItem('setline.last-completed-set.v16'))).toBeNull();
    await other.close();
  });
}

test('Today offers a live countdown and a single explicit takeover, then hides a normal rest receipt', async ({page,context})=>{
  await seed(page,'light',false);
  const resumed=await freshPage(context,30000);
  await resumed.getByRole('tab',{name:'Today',exact:true}).tap();
  const resume=resumed.getByRole('button',{name:/Resume rest · .*01:[23]\d/});
  await expect(resume).toBeVisible();
  const prior=await resume.textContent();
  await resumed.clock.fastForward(1000);
  await expect(resume).not.toHaveText(prior!);
  await resume.tap();
  await expect(resumed.locator('.rest-floating')).toBeVisible();
  const remaining=(await record(resumed)).deadline - await resumed.evaluate(()=>Date.now());
  await resumed.clock.fastForward(remaining);
  const receipt=resumed.getByRole('status',{name:'Rest complete'});
  await expect(receipt).toBeVisible();
  await resumed.clock.fastForward(8000);
  await expect(receipt).toBeHidden();
  await expect(complete(resumed,2)).toBeEnabled();
  expect((await state(resumed)).sessions[0].session.exercises[0].logs[1].done).toBe(false);
});
