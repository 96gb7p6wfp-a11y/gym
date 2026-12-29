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

test('first set reference is consistent on Today, Progress and the coached lift',async ({page}) => {
  await seed(page);
  await expect(page.getByLabel('Set recommendation')).toContainText('57.5 kg × 4');
  await expect(page.getByLabel('Set recommendation')).toContainText('Lighter day');
  for (const tab of ['Today','Progress']) {
    await page.getByRole('tab',{name:tab,exact:true}).tap();
    await expect(page.getByText(/Set 1 · 2026-11-02 · 57.5 kg × 4/).first()).toBeVisible();
  }
});

test.describe('new gym user', () => {
  test.use({ storageState:{cookies:[],origins:[]} });
  test('fast start, repeat with rapid touches, swap and read the guide without leaving Setline', async ({page}) => {
    await page.clock.install({ time:new Date('2026-12-28T15:15:00Z') });
    await page.goto('/');
    const tap = (label:string) => button(page,label).tap();
    for (const action of ['Continue','Continue','Start training','Start workout','Fit and warmed up · Start']) await tap(action);
    await page.getByRole('textbox',{name:'Leg Press set 1 weight in kilograms'}).fill('35');
    for (const name of ['Complete Leg Press set 1','Repeat Leg Press set 2 at 35 kg for 8 reps']) {
      const current = button(page,name);
      await expect(current).toBeInViewport({ratio:1});
      const box = (await current.boundingBox())!;
      for(let i=0;i<2;i++) await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      const session = await read(page);
      expect(session.exercises[0].logs.filter(row=>row.done)).toHaveLength(name.startsWith('Repeat')?2:1);
      expect(session.exercises[1].logs.every(row=>!row.done && !row.formBreak && row.reps===8)).toBe(true);
      await page.waitForTimeout(500);
    }
    await tap('Replace Machine Chest Press');
    await page.getByPlaceholder('Search exercises').fill('db bench');
    await tap('Select Dumbbell Bench Press');
    await tap('Replace exercise');
    await expect(page.getByRole('heading',{name:'Dumbbell Bench Press',exact:true}).first()).toBeVisible();
    await page.locator('.exercise-guide__trigger').first().tap();
    await expect(page.getByRole('img',{name:/shoulders supported/})).toBeVisible();
    await expect(page.getByRole('link',{name:/Search YouTube/})).toHaveAttribute('href',/results/);
  });
});

test('skip and restore have separate hit areas and restoring immediately allows completion', async ({page}) => {
  await seed(page);
  await button(page,'Quick Log').tap();
  await button(page,'Complete Hack Squat set 1').tap();
  await button(page,'Skip rest').tap();
  const skip = button(page,'Skip set 2');
  await skip.scrollIntoViewIfNeeded();
  const from = (await skip.boundingBox())!;
  await skip.tap();
  const restore = button(page,'Restore set 2');
  const to = (await restore.boundingBox())!;
  expect(Math.hypot(to.x-from.x,to.y-from.y)).toBeGreaterThan(30);
  await restore.tap();
  await expect(button(page,'Complete Hack Squat set 2')).toBeEnabled();
  await button(page,'Complete Hack Squat set 2').tap();
  expect((await read(page)).exercises[0].logs.every(log => log.done)).toBe(true);
});

test('one deliberate target tap accepts a coached back-off without carrying the preceding touch',async({page})=>{
  await seed(page);
  await button(page,'Complete Hack Squat set 1').tap();
  const next=button(page,'Log target Hack Squat set 2 at 52.5 kg for 4 reps');
  await expect(next).toBeVisible();
  expect((await read(page)).exercises[0].logs[1].done).toBe(false);
  await next.scrollIntoViewIfNeeded();
  if(process.env.PILOT_SHOTS) await page.screenshot({path:process.env.PILOT_SHOTS+'/target.png',scale:'css'});
  await next.tap();
  await expect.poll(async()=>(await read(page)).exercises[0].logs[1]).toMatchObject({done:true,kg:52.5,reps:4,rir:null});
  await expect(page.locator('.rest-floating')).toHaveCount(0);
});

test('direct replacement previews only unskipped sets and retains the reviewed dose after reload',async({page})=>{
  await seed(page);
  await button(page,'Skip set 1').tap();
  await button(page,'Replace Hack Squat').tap();
  await page.getByPlaceholder('Search exercises').fill('leg press');
  await button(page,'Select Leg Press').tap();
  const review=page.getByRole('region',{name:'Review replacement'});
  await expect(review.locator('strong')).toContainText('1 × 4–6 reps · RIR 3 · 210s rest');
  if(process.env.PILOT_SHOTS) await page.screenshot({path:process.env.PILOT_SHOTS+'/swap.png',scale:'css'});
  await button(page,'Replace exercise').tap();
  await expect.poll(async()=>(await read(page)).exercises[0].name).toBe('Leg Press');
  await page.reload();
  const lift=(await read(page)).exercises[0];
  expect(lift).toMatchObject({sets:1,targetRir:3,rest:210});
  expect(lift.logs).toHaveLength(1);
});

test('Quick Log reuses an explicitly chosen setup and directly corrects reserve',async({page})=>{
  await seed(page);
  await page.evaluate(key=>{
    const data=JSON.parse(localStorage[key]);
    data.sessions[1].session.exercises[0].equipmentLabel='School sled';
    localStorage[key]=JSON.stringify(data);
  },store);
  await page.reload();
  await openSection(page,'Train');
  await button(page,'Quick Log').tap();
  await button(page,'Choose machine').tap();
  await button(page,'School sled').tap();
  await button(page,'Save equipment label').tap();
  await expect(page.getByLabel('Set recommendation')).toContainText('School sled');
  await page.locator('.row-effort summary').first().tap();
  await button(page,'0 reps left for Hack Squat set 1').tap();
  await button(page,'3 reps left for Hack Squat set 1').tap();
  await expect.poll(async()=>(await read(page)).exercises[0].logs[0].rir).toBe(3);
  await page.reload();
  expect((await read(page)).exercises[0].equipmentLabel).toBe('School sled');
});
