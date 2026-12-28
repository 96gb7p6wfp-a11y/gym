import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_PROFILE, SessionSchema, createSession, stopSessionTimers } from '../src/domain.js';
import { coachSession } from '../src/adaptive-coach';
import { openSection } from './helpers/navigation';
import type { ReportSession } from '../src/weekly-report';

const store = 'setline.gym.v1';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const read = (page: Page) => page.evaluate(key =>
  JSON.parse(localStorage.getItem(key)!).sessions[0].session as ReportSession, store);

async function seed(page: Page) {
  const plan = { ...DEFAULT_PROFILE.plan[0], exercises: [{
    name:'Hack Squat', key:'audit-hack', exerciseId:'hack-squat', group:'Strength',
    sets:2, rest:210, mode:'weight' as const, target:'4–6 reps', targetRir:3, perSide:false,
  }] };
  const last = SessionSchema.parse(stopSessionTimers(createSession(plan, 0, '2026-11-02', DEFAULT_PROFILE, []), 'completed'));
  last.exercises[0].logs.forEach((row, i) => Object.assign(row, { kg: i ? 55 : 57.5, reps:4, done:true }));
  const current = coachSession(SessionSchema.parse({ ...createSession(plan, 0, '2026-11-09', DEFAULT_PROFILE, [last]),
    coaching:{ dose:'lighter', eliteWeek:4 }, runningSince:null }), [last]);
  await page.clock.install({ time:new Date('2026-11-09T15:00:00Z') });
  await page.goto('/');
  await page.evaluate(({current,last,store}) => {
    const data = JSON.parse(localStorage.getItem(store)!);
    data.sessions = [{session:current, version:1}, {session:last, version:1}];
    localStorage.setItem(store, JSON.stringify(data));
  }, {current,last,store});
  await page.reload();
  await openSection(page,'Train');
}

test('same-point touch twice never edits the next feedback, even if an action moves; last set ends rest', async ({page}) => {
  await seed(page);
  const target = button(page,'Complete Hack Squat set 1');
  await expect(target).toBeInViewport({ratio:1});
  const box = (await target.boundingBox())!;
  const tap = () => page.touchscreen.tap(box.x + 121, box.y + 24);
  await tap();
  await page.waitForTimeout(90);
  await tap();
  const logs = (await read(page)).exercises[0].logs;
  expect(logs[0].done).toBe(true);
  expect(logs[1]).toMatchObject({done:false, reps:4, rir:null, kg:52.5});
  expect(logs[1].formBreak).toBeFalsy();
  await button(page,'Skip rest').tap();
  await button(page,'Complete Hack Squat set 2').tap();
  await expect(page.locator('.rest-floating')).toHaveCount(0);
  await expect(button(page,'Review & finish')).toBeVisible();
  expect((await read(page)).exercises[0].logs.every(log => log.done)).toBe(true);
});

test('outliers never become recommendations, including edits and a tap at the old Quick Log Done point', async ({page}) => {
  await seed(page);
  await button(page,'Quick Log').tap();
  const weight = page.getByLabel('Hack Squat set 1 weight in kilograms');
  const complete = button(page,'Complete Hack Squat set 1');
  const box = (await complete.boundingBox())!;
  await weight.tap();
  await weight.fill('600');
  const warnings:string[] = [];
  page.on('dialog', async d => { warnings.push(d.message()); await d.dismiss(); });
  await page.touchscreen.tap(box.x + 22, box.y + 22);
  await expect(page.locator('.row-effort[open]')).toHaveCount(0);
  if (!warnings.length) await complete.tap();
  expect(warnings[0]).toContain('600 kg');
  const logs = (await read(page)).exercises[0].logs;
  expect(logs[0]).toMatchObject({done:false,reps:4});
  expect(logs[1].kg).toEqual(52.5);
  await weight.fill('55');
  await complete.tap();
  await weight.fill('600');
  expect((await read(page)).exercises[0].logs[0].done).toEqual(false);
  await page.reload();
  expect((await read(page)).exercises[0].logs[1].kg).toEqual(52.5);
});

test('warm-ups stay separate, feedback is correctable, original order survives skip, add, navigation and reload', async ({page}) => {
  await seed(page);
  await page.locator('.ramp-sets summary').tap();
  await page.getByLabel('Warm-up kg').fill('20');
  await page.getByLabel('Warm-up reps').fill('8');
  await button(page, 'Log warm-up').tap();
  const ex = (await read(page)).exercises[0];
  expect(ex.rampSets).toMatchObject([{kg:20,reps:8}]);
  expect(ex.logs.map(row => row.done)).toEqual([false,false]);
  await button(page,'Quick Log').tap();
  const row = page.locator('.row-effort').first();
  await row.locator('summary').tap();
  await row.locator('select').selectOption('0');
  await row.locator('input').check();
  await button(page,'Complete Hack Squat set 1').tap();
  expect((await read(page)).exercises[0].logs[0]).toMatchObject({formBreak:true,rir:0,done:true});
  await row.locator('select').selectOption('3');
  await row.locator('input').uncheck();
  await button(page,'Skip set 2').tap();
  await button(page,'+ Add set').tap();
  await openSection(page,'Today');
  await openSection(page,'Train');
  await expect(button(page,'Quick Log')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await openSection(page,'Train');
  await expect(button(page,'Quick Log')).toHaveAttribute('aria-pressed','true');
  const restored = (await read(page)).exercises[0];
  expect(restored.rampSets).toEqual(ex.rampSets);
  expect(restored.logs).toMatchObject([{formBreak:false,rir:3,done:true},{skipped:true,done:false},{done:false}]);
  await button(page,'Restore set 2').tap();
  await button(page,'Finish workout').tap();
  await expect(page.getByLabel('Unchecked sets')).toContainText('Hack Squat · Sets 2, 3');
});

test('after a rejected set, scrolling the guide to the old button position still opens help', async ({page}) => {
  await seed(page);
  await page.getByLabel('Hack Squat set 1 weight in kilograms').fill('');
  const complete = button(page, 'Complete Hack Squat set 1');
  const help = button(page, 'Exercise details for Hack Squat');
  await complete.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await complete.tap();
  await help.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await help.tap();
  await expect(page.locator('.exercise-guide-sheet')).toBeVisible();
  await expect(page.locator('[data-sonner-toast]:visible')).toHaveCount(0);
  expect((await read(page)).exercises[0].logs.every(log => !log.done)).toBe(true);
});
