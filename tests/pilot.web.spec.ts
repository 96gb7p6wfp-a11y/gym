import { expect, test, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { openSection, settingsGroup } from './helpers/navigation';
import { liveKey, pilotKey } from '../src/pilot';

test.use({storageState:{cookies:[],origins:[]}});
test.setTimeout(150000);
const button = (page:Page,name:string) => page.getByRole('button',{name,exact:true});
const raw = (page:Page,key:string) => page.evaluate(k=>localStorage.getItem(k),key);
const snap = async (page:Page,name:string) => {
  if(process.env.PILOT_SHOTS) await page.screenshot({path:process.env.PILOT_SHOTS+'/'+name+'.png',scale:'css'});
};
async function settings(page:Page) {
  await openSection(page,'You');
  await button(page,'Settings').tap();
  await settingsGroup(page,'Data & Backup');
}
async function start(page:Page,url='/') {
  await page.clock.install({time:new Date('2026-12-28T15:15:00Z')});
  await page.goto(url);
  for (const name of ['Continue','Continue','Start training']) await button(page,name).tap();
  await button(page,'Start workout').waitFor();
  const original = await raw(page,liveKey);
  await openSection(page,'You');
  await button(page,'Private pilot').tap();
  await Promise.all([page.waitForURL(/pilot=1/),button(page,'Test a copy of my data').tap()]);
  await expect(button(page,'Pilot · Report or exit')).toBeVisible();
  expect(await raw(page,pilotKey)).toBe(original);
  return original;
}
test('isolated pilot restores offline, reports a problem and exits without modifying regular history or timer metadata',async({page,context,browserName})=>{
  // WebKit's offline emulation can abort navigations before dispatching
  // a fetch event. Stop an isolated test server and prove it is unreachable.
  const url = browserName==='webkit' ? 'http://127.0.0.1:4191/' : '/';
  const server = browserName==='webkit' ? spawn(process.execPath,['scripts/serve-web.mjs'], {
    env:{...process.env,PORT:'4191',HOST:'127.0.0.1'},stdio:['ignore','pipe','inherit'],
  }) : undefined;
  try {
    if (server) await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Pilot test server exited.');})]);
    const original=await start(page,url);
    await page.evaluate(()=>localStorage.setItem('setline.active-view','untouched'));
    await button(page,'Start workout').tap();
    await button(page,'Fit and warmed up · Start').tap();
    await page.getByLabel('Leg Press set 1 weight in kilograms',{exact:true}).fill('40');
    await button(page,'Complete Leg Press set 1').tap();
    await expect(button(page,'Repeat Leg Press set 2 at 40 kg for 8 reps')).toBeVisible();
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    if (server) {
      const stopped=once(server,'exit');
      server.kill();
      await stopped;
      await expect(fetch(url)).rejects.toThrow();
    } else await context.setOffline(true);
    await page.reload();
    await button(page,'Continue workout').tap();
    await expect(page.getByRole('heading',{name:'Leg Press',exact:true})).toBeVisible();
    expect(JSON.parse((await raw(page,pilotKey))!).sessions[0].session.exercises[0].logs[0]).toMatchObject({done:true,kg:40});
    await button(page,'Pilot · Report or exit').tap();
    await page.getByRole('textbox',{name:'What went wrong?'}).fill('Rest control covered the last row');
    await snap(page,'report');
    if (browserName==='chromium') await context.grantPermissions(['clipboard-read','clipboard-write']);
    await button(page,'Copy report').tap();
    if (browserName==='chromium') {
      await expect(page.getByText('Report copied. Nothing sent.')).toBeVisible();
      const report=await page.evaluate(()=>navigator.clipboard.readText());
      expect(report).toContain('Active workout');
      expect(report).not.toContain('Leg Press');
    } else {
      await expect(page.getByText(/Report copied|Copy unavailable/)).toBeVisible();
    }
    await Promise.all([page.waitForURL(url=>!url.search),button(page,'Exit pilot').tap()]);
    await expect(button(page,'Start workout')).toBeVisible();
    expect(await raw(page,liveKey)).toBe(original);
    expect(await raw(page,'setline.active-view')).toBe('untouched');
    expect(await raw(page,'setline.workout-continuity.v1')).toBeNull();
  } finally { server?.kill(); }
});

test('verified local recovery, stale preview rejection, file matching and pilot boundary',async({page})=>{
  const original=await start(page);
  await button(page,'Start workout').tap();
  await button(page,'Fit and warmed up · Start').tap();
  await page.getByLabel('Leg Press set 1 weight in kilograms',{exact:true}).fill('40');
  await button(page,'Complete Leg Press set 1').tap();
  await button(page,'Finish workout').tap();
  await button(page,'Save completed workout').tap();
  await expect(page.getByText('Workout complete',{exact:true}).first()).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Backup reminder')).toBeVisible();
  await page.getByLabel('Backup reminder').getByRole('button',{name:'Backup & data'}).tap();
  const download=page.waitForEvent('download');
  await button(page,'Export backup').tap();
  const buffer=await readFile(await (await download).path());
  expect(JSON.parse(buffer.toString()).pilot).toBe(true);
  const file={name:'pilot.json',mimeType:'application/json',buffer};
  await page.getByLabel('Verify backup without restoring').setInputFiles(file);
  await expect(page.getByText(/All saved data matched/)).toBeVisible();
  await page.getByText('On-device recovery points · 1',{exact:true}).tap();
  const review = page.getByRole('button',{name:/Review .*workout/});
  await review.tap();
  await expect(page.getByLabel('Backup restore preview')).toContainText('Local copy');
  await snap(page,'recovery');
  await page.evaluate(k=>{
    const d=JSON.parse(localStorage[k]); d.profile.bodyWeight=81; d.profileVersion++;
    localStorage.setItem(k,JSON.stringify(d));
  },pilotKey);
  page.once('dialog',d=>d.accept());
  await button(page,'Restore backup').tap();
  await expect(page.getByText(/saved data changed before/)).toBeVisible();
  expect(JSON.parse((await raw(page,pilotKey))!).profile.bodyWeight).toBe(81);
  await button(page,'Cancel restore').tap();
  await review.tap();
  page.once('dialog',d=>d.accept());
  await Promise.all([page.waitForNavigation(),button(page,'Restore backup').tap()]);
  await expect(button(page,'Pilot · Report or exit')).toBeVisible();
  const restored=JSON.parse((await raw(page,pilotKey))!);
  expect(restored.sessions).toEqual(JSON.parse(buffer.toString()).data.sessions);
  expect(restored.profile).toEqual(JSON.parse(buffer.toString()).data.profile);
  await button(page,'Pilot · Report or exit').tap();
  await Promise.all([page.waitForURL(url=>!url.search),button(page,'Exit pilot').tap()]);
  await settings(page);
  await page.getByLabel('Restore Setline backup').setInputFiles(file);
  await expect(page.getByText(/Pilot backup. Open/)).toBeVisible();
  await expect(page.getByText('On-device recovery points · 0',{exact:true})).toBeVisible();
  expect(await raw(page,liveKey)).toBe(original);
});

test('denied recovery storage leaves the saved workout exportable',async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:undefined}));
  const original=await start(page);
  await button(page,'Start workout').tap();
  await button(page,'Fit and warmed up · Start').tap();
  await page.getByLabel('Leg Press set 1 weight in kilograms',{exact:true}).fill('30');
  await button(page,'Complete Leg Press set 1').tap();
  await button(page,'Finish workout').tap();
  await button(page,'Save completed workout').tap();
  await expect(page.getByText(/Local recovery copy failed/).first()).toBeVisible();
  await page.reload();
  await page.getByLabel('Backup reminder').getByRole('button',{name:'Backup & data'}).tap();
  await expect(page.getByText('On-device recovery points unavailable')).toBeVisible();
  const download=page.waitForEvent('download');
  await button(page,'Export backup').tap();
  const buffer=await readFile(await (await download).path());
  const saved=JSON.parse(buffer.toString()).data.sessions[0].session;
  expect(saved.status).toBe('completed');
  expect(saved.exercises[0].logs[0].kg).toBe(30);
  expect(await raw(page,liveKey)).toBe(original);
});

test('fresh pilot rolls three verified snapshots and recovers after loss of the primary record',async({page})=>{
  test.setTimeout(150000);
  await page.clock.install({time:new Date('2026-12-28T15:15:00Z')});
  await page.goto('/?pilot=1');
  for (const name of ['Continue','Continue','Start training']) await button(page,name).tap();
  for(let week=0;week<4;week++){
    if(week){
      await page.clock.setSystemTime(new Date(Date.parse('2026-12-28T15:15:00Z')+week*7*86400000));
      await page.reload();
    }
    await button(page,'Start workout').tap();
    await button(page,'Fit and warmed up · Start').tap();
    await page.getByLabel('Leg Press set 1 weight in kilograms',{exact:true}).fill(String(40+week));
    await button(page,'Complete Leg Press set 1').tap();
    await button(page,'Finish workout').tap();
    await button(page,'Save completed workout').tap();
    await expect(page.getByText('Workout complete',{exact:true}).first()).toBeVisible();
  }
  const before=JSON.parse((await raw(page,pilotKey))!).sessions;
  expect(before).toHaveLength(4);
  await page.evaluate(k=>localStorage.removeItem(k),pilotKey);
  await page.reload();
  await button(page,'Restore a backup').tap();
  await page.getByText('On-device recovery points · 3',{exact:true}).tap();
  const copies=page.getByRole('button',{name:/Review .*workouts?/});
  await expect(copies).toHaveCount(3);
  for (const i of [0,1,2]) await expect(copies.nth(i)).toContainText((4-i)+' workouts');
  await copies.first().tap();
  page.once('dialog',d=>d.accept());
  await Promise.all([page.waitForNavigation(),button(page,'Restore backup').tap()]);
  await expect(button(page,'Pilot · Report or exit')).toBeVisible();
  expect(JSON.parse((await raw(page,pilotKey))!).sessions).toEqual(before);
  expect(await raw(page,liveKey)).toBeNull();
});
