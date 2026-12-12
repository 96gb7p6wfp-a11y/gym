import http from 'node:http';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const here = path.dirname(fileURLToPath(import.meta.url));
const beforeRoot = process.env.BEFORE_ROOT || '/workspace/setline-release-candidate';
const fixedRoot = process.env.FIXED_ROOT || '/workspace/setline-blockers';
const {chromium} = createRequire(path.join(fixedRoot, 'package.json'))('@playwright/test');
const rounds = Number(process.env.ROUNDS || 20);
const delayMs = 1500;
const sizes = [40,500,1000];
const outdir = path.resolve(process.env.OUT_DIR || path.join(here, 'raw'));
await fs.mkdir(outdir,{recursive:true});
const hash = data => createHash('sha256').update(data).digest('hex');
const fixtureDir = path.resolve(process.env.FIXTURES || path.join(here, 'fixtures'));
const fixtures = Object.fromEntries(await Promise.all(sizes.map(async size=>[size, await fs.readFile(path.join(fixtureDir, size+'.json'),'utf8')])));
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
async function build(label, root, port){
  const dist=path.join(root,'dist'), files=new Map();
  async function visit(folder){
    for(const entry of await fs.readdir(folder,{withFileTypes:true})){
      const filename=path.join(folder,entry.name);
      if(entry.isDirectory())await visit(filename);
      else files.set('/'+path.relative(dist,filename),await fs.readFile(filename));
    }
  }
  await visit(dist);
  const html=files.get('/index.html'), initial=new Set([...html.toString().matchAll(/(?:src|href)="([^"]+\.js)"/g)].map(m=>m[1]));
  const js=[...files].filter(([p])=>p.endsWith('.js'));
  const sum=(arr,fn)=>arr.reduce((s,[p,b])=>s+fn(b),0);
  const sizes={initial:sum(js.filter(([p])=>initial.has(p)),b=>b.length),initialGzipEstimate:sum(js.filter(([p])=>initial.has(p)),b=>gzipSync(b).length),all:sum(js,b=>b.length),assetInitial:[...initial].sort()};
  const css = [...files].filter(([p]) => p.endsWith('.css'));
  sizes.allCss = sum(css, b => b.length);
  sizes.cssGzipEstimate = sum(css, b => gzipSync(b).length);
  const origin='http://127.0.0.1:'+port, stats={documents:0,delay:0,fixture:40};
  const listener=http.createServer(async(req,res)=>{
    const p=new URL(req.url,origin).pathname;
    const doc=(req.headers.accept||'').includes('text/html')&&p==='/';
    if(doc)stats.documents++;
    if(doc&&stats.delay)await new Promise(r=>setTimeout(r,stats.delay));
    let bytes, type;
    if(p==='/__setup'){bytes=Buffer.from('<!doctype html><title>init</title>');type='text/html';}
    else if(p==='/__fixture'){bytes=fixtures[stats.fixture];type='application/json';}
    else{bytes=files.get(p==='/'?'/index.html':p);type=types[path.extname(p==='/'?'index.html':p)]||'application/octet-stream';}
    if(!bytes){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Length':Buffer.byteLength(bytes)});res.end(bytes);
  });
  await new Promise((ok,err)=>listener.once('error',err).listen(port,'127.0.0.1',ok));
  return {label,origin,listener,stats,metadata:{htmlSha256:hash(html),cache:files.get('/service-worker.js').toString().match(/const CACHE_NAME = CACHE_PREFIX \+ "([^"]+)"/)?.[1],sizes,allScripts:js.length}};
}
const a=await build('before',beforeRoot,4341), b=await build('fixed',fixedRoot,4342);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
const ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const options={viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'en-GB',timezoneId:'Europe/Berlin',reducedMotion:'reduce',userAgent:ua};
const manifest={start:new Date().toISOString(),browser:browser.version(),node:process.version,platform:os.platform(),cpu:os.cpus()[0].model,logicalCpuCount:os.cpus().length,quota:await fs.readFile('/sys/fs/cgroup/cpu.max','utf8').catch(()=>null),options,rounds,delayMs,fixtures:Object.fromEntries(sizes.map(n=>[n,{hash:hash(fixtures[n]),chars:fixtures[n].length}])),before:a.metadata,fixed:b.metadata};
await fs.writeFile(path.join(outdir,'manifest.json'),JSON.stringify(manifest,null,2));
async function init(page){
  await page.addInitScript(()=>{
    const D=Date, start=performance.now(), fixed=D.parse('2026-11-17T10:00:00Z');
    class BenchDate extends D{constructor(...v){if(v.length)super(...v);else super(fixed+performance.now()-start);}static now(){return Math.floor(fixed+performance.now()-start);}} window.Date=BenchDate;
    const m=window.__rc={ready:null,click:null,write:null,frame:null};
    const setItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){const r=setItem.call(this,k,v);if(k==='setline.gym.v1'&&this===localStorage&&m.click!==null&&m.write===null)m.write=performance.now()-m.click;return r;};
    const observer=new MutationObserver(()=>{
      const card=document.querySelector('[aria-label="Your day"]');
      const action=card?.querySelector('button.day-cover__primary,button.btn');
      if(card?.querySelector('h2')?.textContent==='Benchmark active workout' && action && !action.disabled){
        observer.disconnect();requestAnimationFrame(()=>{m.ready=performance.now();});
      }
    });
    observer.observe(document,{subtree:true,attributes:true,childList:true});
  });
}
async function launch(page,site,reload=false){
  const prev=site.stats.documents;
  if(reload)await page.reload({waitUntil:'domcontentloaded',timeout:20000});
  else await page.goto(site.origin,{waitUntil:'domcontentloaded',timeout:20000});
  await page.waitForFunction(()=>window.__rc?.ready!=null,null,{timeout:16000});
  const ready=await page.evaluate(()=>window.__rc.ready);
  return {ms:ready,documentRequests:site.stats.documents-prev};
}
async function sample(site,size,round){
  const result={label:site.label,size,round,at:new Date().toISOString()};
  const ctx=await browser.newContext(options);
  let stage='setup', current;
  const errors=[];
  ctx.on('page',p=>{current=p;p.on('pageerror',e=>errors.push(String(e.message)));});
  try{
    site.stats.fixture=size;
    const setup=await ctx.newPage();await setup.goto(site.origin+'/__setup');
    const expected=JSON.parse(fixtures[size]), expectedId=expected.sessions[0].session.id;
    await setup.evaluate(async () => {
      const response=await fetch('/__fixture');
      if(!response.ok)throw Error('Missing local fixture');
      localStorage.setItem('setline.gym.v1',await response.text());
    });
    // Keep an origin document open so scheduling the next navigation never
    // releases the synthetic context's last localStorage connection.
    const page=await ctx.newPage();
    await page.goto(site.origin+'/__setup');
    result.seed=await page.evaluate(async () => {
      const raw=localStorage.getItem('setline.gym.v1');
      if(raw===null)throw Error('Fixture absent before application navigation');
      const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
      const digest=Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
      const records=JSON.parse(raw).sessions, active=records.filter(r=>r.session.status==='active');
      return {chars:raw.length, hash:digest,count:records.length,
        active:active.map(r=>r.session.id),completed:records.filter(r=>r.session.status==='completed').length};
    });
    if(result.seed.chars!==fixtures[size].length||result.seed.hash!==manifest.fixtures[size].hash
      ||result.seed.count!==size+1||result.seed.completed!==size||result.seed.active.length!==1
      ||result.seed.active[0]!==expectedId)throw Error('Fixture identity mismatch before application navigation');
    await init(page);
    stage='cold';result.cold=await launch(page,site);
    stage='install';await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active && !!navigator.serviceWorker.controller,null,{timeout:20000});
    stage='warm';result.warm=await launch(page,site,true);
    stage='completion';
    await page.getByRole('tab',{name:'Train',exact:true}).click();
    const complete=page.getByRole('button',{name:'Complete Machine Chest Press set 1',exact:true});
    await complete.evaluate(el=>el.addEventListener('click',()=>{
      const m=window.__rc;
      m.click=performance.now();
      const f=()=>{if(document.querySelector('button[aria-label="View Machine Chest Press set 1, complete"]'))m.frame=performance.now()-m.click;else requestAnimationFrame(f);};
      requestAnimationFrame(f);
    },{capture:true,once:true}));
    await complete.tap();
    await page.waitForFunction(()=>window.__rc?.frame!==null&&window.__rc?.write!==null,null,{timeout:20000});
    const metric=await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem('setline.gym.v1'));
      const active=state.sessions.find(s=>s.session.status==='active')?.session;
      const done=active?.exercises.flatMap(e=>e.logs).filter(l=>l.done);
      return {ms:window.__rc.frame,primaryWriteMs:window.__rc.write,id:done?.[0]?.id,kg:done?.[0]?.kg,reps:done?.[0]?.reps,n:done?.length,sessions:state.sessions.length};
    });
    const target=JSON.parse(fixtures[size]).sessions[0].session.exercises[0].logs[0];
    if(metric.n!==1||metric.id!==target.id||metric.kg!==50||metric.reps!==8||metric.sessions!==size+1)throw Error('Completion target or saved values failed '+JSON.stringify(metric));
    result.complete=metric;
    await page.close();
    stage='offline';await ctx.setOffline(true);
    const offline=await ctx.newPage();await init(offline);result.offline=await launch(offline,site);await offline.close();await ctx.setOffline(false);
    stage='delayed';site.stats.delay=delayMs;
    const slow=await ctx.newPage();await init(slow);result.delayed=await launch(slow,site);await slow.close();
  } catch(e){result.failure={stage,message:e.message?.split('\n')[0],errors,dom:await current?.locator('body').innerText({timeout:1500}).then(s=>s.slice(0,1200)).catch(()=>null)};}
  finally{site.stats.delay=0;await ctx.close();}
  return result;
}
try{
  for(let round=1;round<=rounds;round++){
    for(let i=0;i<3;i++){
      const size=sizes[(i+round-1)%3];
      const order=(round+i)%2?[a,b]:[b,a];
      for(const site of order){
        const result=await sample(site,size,round);
        await fs.writeFile(path.join(outdir,[site.label,size,round].join('-')+'.json'),JSON.stringify(result,null,2));
        console.log(result.label,size,round,result.failure||Math.round(result.complete.ms));
        if (result.failure) throw Error('Benchmark aborted after recorded failure: ' + result.failure.stage);
      }
    }
  }
}finally{await browser.close();await Promise.all([a,b].map(s=>new Promise(r=>s.listener.close(r))));}
