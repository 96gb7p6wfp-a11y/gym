import {expect, test} from '@playwright/test';
import {openSection, settingsGroup} from './helpers/navigation';

test.use({storageState:{cookies:[],origins:[]}});
test('opt-in verified copies after completion restore to a fresh profile without modifying the source', async ({page,browser}) => {
  // Exercise a real browser file handle, substituting a sandboxed origin-private
  // directory for the native picker. This never accesses the tester's folders.
  await page.addInitScript(() => {
    Object.defineProperty(window,'showDirectoryPicker',{ value: async () =>
      (await navigator.storage.getDirectory()).getDirectoryHandle('qa-only',{create:true}) });
  });
  const tap = (name:string) => page.getByRole('button',{name,exact:true}).tap();
  await page.clock.install({time:new Date('2026-12-28T15:15:00Z')});
  await page.goto('/');
  for (const name of ['Continue','Continue','Start training']) await tap(name);
  await openSection(page,'You');
  await tap('Settings');
  await settingsGroup(page,'Data & Backup');
  await page.getByText('Automatic copies after workouts',{exact:true}).tap();
  await tap('Choose backup folder');
  await expect(page.getByText('Stop saving to qa-only')).toBeVisible();
  await page.keyboard.press('Escape');
  await openSection(page,'Today');
  await tap('Start workout');
  await tap('Fit and warmed up · Start');
  await page.getByRole('textbox',{name:'Leg Press set 1 weight in kilograms'}).fill('37.5');
  await tap('Complete Leg Press set 1');
  await tap('Finish workout');
  await tap('Save completed workout');
  await expect(page.getByText('Backup written and checked.')).toBeVisible();
  const copies = await page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('qa-only');
    const data: string[] = [];
    for await (const file of (dir as unknown as {values(): AsyncIterable<FileSystemFileHandle>}).values()) {
      data.push(await (await file.getFile()).text());
    }
    return data;
  });
  expect(copies).toHaveLength(2);
  const completed = copies.find(item => JSON.parse(item).data.sessions.length)!;
  const snapshot = JSON.parse(completed).data;
  expect(snapshot.sessions[0].session.status).toBe('completed');
  const context = await browser.newContext({storageState:{cookies:[],origins:[]},viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  try {
    const restored = await context.newPage();
    await restored.goto(page.url());
    await restored.getByRole('button',{name:'Restore a backup',exact:true}).tap();
    await restored.getByLabel('Restore Setline backup',{exact:true}).setInputFiles({
      name:'qa.json',mimeType:'application/json',buffer:Buffer.from(completed)});
    await expect(restored.getByRole('region',{name:'Backup restore preview'})).toBeVisible();
    restored.once('dialog',dialog=>dialog.accept());
    await Promise.all([restored.waitForNavigation({waitUntil:'domcontentloaded'}),restored.getByRole('button',{name:'Restore backup',exact:true}).tap()]);
    for (const target of [restored,page]) {
      const current = await target.evaluate(() => JSON.parse(localStorage['setline.gym.v1']));
      expect(current.sessions).toEqual(snapshot.sessions);
      expect(current.profile).toEqual(snapshot.profile);
    }
  } finally { await context.close(); }
});

test('Strong transfer keeps mixed weights separate by default and previews pair totals before reversible import', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.clock.install({time:new Date('2026-12-28T15:15:00Z')});
  await page.goto('/');
  const tap = (name:string) => page.getByRole('button',{name,exact:true}).tap();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('setline.gym.v1')!));
  for (const name of ['Continue','Continue','Start training']) await tap(name);
  await openSection(page,'You');
  const before = await saved();
  await tap('Settings');
  await settingsGroup(page,'Data & Backup');
  await page.getByText('Import lifts from Strong or Hevy',{exact:true}).tap();
  await page.getByLabel('Strong or Hevy CSV').setInputFiles({
    name:'strong-sample.csv', mimeType:'text/csv',
    buffer:Buffer.from(`Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2025-12-01 15:00:00,Upper,45m,Bench Press (Dumbbell),1,50,8,0,0,,,8
2025-12-01 15:00:00,Upper,45m,Bench Press (Dumbbell),2,45,7,0,0,,,9`),
  });
  await page.getByLabel('Weight in this file').selectOption('kg');
  const basis = page.getByLabel('Matched dumbbell weights in this file');
  await expect(basis).toHaveValue('unknown');
  await basis.selectOption('pair');
  const preview = page.getByLabel('Lifting import preview');
  await expect(preview).toContainText('halved to get kg per hand');
  await preview.getByText('Review every set').tap();
  await expect(preview.getByText(/per hand · 25 kg × 8 reps @ 2 RIR .*22.5 kg × 7 reps @ 1 RIR/)).toBeVisible();
  expect((await saved()).sessions).toEqual(before.sessions);
  await tap('Add 1 workout');
  await expect(page.getByRole('button',{name:'Undo last lifting import'})).toBeVisible();
  expect((await saved()).sessions[0].session.exercises[0]).toMatchObject({
    loadBasis:'per-hand', logs:[{kg:25,rir:2},{kg:22.5,rir:1}],
  });
  await tap('Undo last lifting import');
  await expect(page.getByText('Import undone. Previous history preserved.')).toBeVisible();
  expect(await saved()).toMatchObject({sessions:before.sessions, profile:before.profile});
});
