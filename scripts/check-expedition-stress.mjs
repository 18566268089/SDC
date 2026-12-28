// G15/G16. Run with node scripts/check-expedition-stress.mjs from SDC-pages.
// Every cold boot starts a new browser process with its own in-memory profile.
// Only an explicitly returned local save crosses the process boundary.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const source='1bf1ada',origin='https://sdc-save-stress.invalid',cache=new Map();
const channel=process.env.SDC_BROWSER||'chrome';
const evidence={source,channel,boots:[],stress:[],negative:[],performance:[]};
function asset(version,path,enabled){
 const key=version+' '+path;
 if(!cache.has(key)){
  const body=version===source?execFileSync('git',['show',source+':docs/'+path],{maxBuffer:16e6}):readFileSync('docs/'+path);
  cache.set(key,body)
 }
 const file=cache.get(key);
 if(path!=='data/bundle.js'||enabled)return file;
 // Override just the generation flag in the served test data before boot.
 const needle='"code":"world","settings":{"enabled":true,"generation":3';
 const text=file.toString();assert.equal(text.split(needle).length,2);
 return Buffer.from(text.replace(needle,needle.replace('true','false')))
}
async function boot(version,enabled,fixture,test){
 const browser=await chromium.launch({channel});
 try{
  const before=performance.now(),errors=[];
  const localStorage=[{name:'emberWatch.camp.v22',value:'stable-canary'},{name:'emberWatch.gm.v22.beta',value:'gm-canary'}];
  if(fixture)localStorage.push({name:fixture.key,value:fixture.raw});
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:720},
   storageState:{cookies:[],origins:[{origin,localStorage}]}});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.stack));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),name=url.pathname.slice(1);
   if(url.origin!==origin||!(/^(index\.html|platform\.js|data\/bundle\.js|assets\/b35\/frames\.js|expedition\/[a-z]+\.js)$/.test(name)))return r.abort();
   return r.fulfill({body:asset(version,name,enabled),contentType:name.endsWith('.js')?'application/javascript':'text/html'})
  });
  await page.addInitScript(()=>{
   let seed=340610;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   window.ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
   window.verifyWrite=()=>{
    ensure(saveGame({forceDisk:true,verify:true}),'save failed '+saveError);
    return localStorage.getItem(SAVE_KEY)
   }
  });
  await page.goto(origin+'/index.html');
  assert.deepEqual(errors,[]);
  const settings=await page.evaluate(()=>({schema:SAVE_VERSION,beta:BETA_SAVES,enabled:exCfg('map').world.enabled,
   offline:!navigator.onLine,ready:readyToSave,active:exActive(),map:route?.exMap?.version}));
  assert(settings.beta&&settings.enabled===enabled&&settings.offline);
  evidence.browser=browser.version();
  evidence.boots.push({version,enabled,ms:Math.round(performance.now()-before),...settings});
  const value=await test(page,settings);
  assert.deepEqual(errors,[]);
  assert(await page.evaluate(()=>localStorage.getItem('emberWatch.camp.v22')==='stable-canary'&&localStorage.getItem(GM_SAVE_KEY)==='gm-canary'));
  return value
 }finally{await browser.close()}
}

// Make the historical field using its own configuration, terrain, loot,
// movement, search and save writer. Do not fabricate a JSON version number.
async function generate(page){
 return page.evaluate(()=>{
  init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
  modeChoice=1;unlockedWorldTier=worldTierChoice=0;
  const fill=(w,h)=>Array.from({length:w*h},(_,i)=>({...loot('ring',3),gx:i%w,gy:Math.floor(i/w)}));
  BH=BAG_MAX_ROWS;bagReq=null;p.bag=fill(BW,BH);
  vault.level=VAULT_MAX_LEVEL;vault.req=null;vault.items=fill(VW,vaultRows());
  safe.level=2;safe.items=fill(3,2);
  exMapPrepare({form:'canyon',size:'large',seed:340610,prefer:7,bonus:true,entryIndex:0});
  startExpedition();
  const m=route.exMap;
  ensure(m.version===3&&m.zones.length===9&&m.outpost&&m.bonus?.kind==='tunnel','missing optional content');
  exMapTick(exCfg('map').sizes.large.stages.at(-1)+1);
  ensure(m.stage===3&&m.moon&&events.some(e=>e.exMapMoon)&&enemies.some(e=>e.exMapMoon),'blood moon missing');
  const spots=m.sites.filter(o=>range(p,o)>200);
  for(let i=0;i<4000;i++){
   const at=spots[i%spots.length];
   if(i%4===0)drop(at,'gear',loot('ring',3));
   else drop(at,'coin',1)
  }
  const pack=()=>({key:SAVE_KEY,raw:verifyWrite(),room:exPlotInside(m.plots,p.x,p.y)});
  const outside=pack();
  ensure(!outside.room,'unexpected indoor spawn');
  const box=chests.find(b=>b.exPlace==='plot-2');
  // Walk the collision mesh without progressing combat. Keep all 4,000
  // drops untouched. Separate frame timings below use the real game tick.
  const from=navCell(p),to=navCell(box),{free,cols}=nav,prev=new Int32Array(free.length).fill(-1);
  const queue=[from];prev[from]=from;
  for(let k=0;k<queue.length&&prev[to]===-1;k++){
   const i=queue[k];
   for(const j of [i-1,i+1,i-cols,i+cols]){
    if(!free[j]||prev[j]!==-1||Math.abs(i-j)===1&&Math.floor(i/cols)!==Math.floor(j/cols))continue;
    prev[j]=i;queue.push(j)
   }
  }
  ensure(from>=0&&to>=0&&prev[to]!==-1,'indoor route missing');
  const path=[];
  for(let i=to;i!==from;i=prev[i])path.push(navPoint(i));
  for(const q of path.reverse()){
   ensure(range(p,q)<25,'bad path step');
   move(p,dir(p,q),range(p,q));ensure(range(p,q)<1,'blocked warehouse entrance')
  }
  uncover();updateRadar();useNearby();
  ensure(exSearchState===box,'incorrect indoor interaction');
  exSearchTick(.1);exSearchStop();
  const progress=exSearchNext(box).progress,inside=pack();
  ensure(inside.room&&progress>0,'missing interrupted search');
  return {outside,inside,progress,steps:path.length}
 })
}

async function verify(page,fixture,version,enabled){
 const stat=await page.evaluate(room=>{
  ensure(readyToSave&&!home&&exActive()&&modal==='pause','cold boot failed '+saveError);
  const original=JSON.parse(localStorage.getItem(SAVE_KEY)),m=route.exMap;
  const same=(a,b,msg)=>ensure(JSON.stringify(a)===JSON.stringify(b),msg);
  const check=()=>{
   ensure(m.version===3&&m.moon&&m.stage===3&&m.outpost&&m.bonus.kind==='tunnel','regenerated map');
   ensure(p.bag.length===BW*BH&&vault.items.length===VW*vaultRows()&&safe.items.length===6&&drops.length===4000,'lost objects');
   ensure(exPlotInside(route.exMap.plots,p.x,p.y)===room&&range(p,original.level.position)<.01,'moved hero');
   // The newer build samples shorelines more finely. Verify the physical
   // start and reachable exits, not identity of the derived navigation grid.
   const here=navCell(p),{free,cols}=nav,seen=new Uint8Array(free.length),queue=[here];
   ensure(here>=0&&safeFoot(p.x,p.y,Math.min(p.r||8,11)),'invalid restored footing');
   seen[here]=1;
   for(let k=0;k<queue.length;k++){
    const i=queue[k];
    for(const j of [i-1,i+1,i-cols,i+cols]){
     if(!free[j]||seen[j]||Math.abs(i-j)===1&&Math.floor(i/cols)!==Math.floor(j/cols))continue;
     seen[j]=1;queue.push(j)
    }
   }
   ensure(route.exMap.exits.every(q=>seen[navCell(q)]),'lost exit route');
   const copy=snapshot();
   for(const field of ['route','chests','events','drops'])same(copy.level[field],original.level[field],'changed '+field);
   for(const field of ['bag','gear'])same(copy.hero[field],original.hero[field],'changed '+field);
   for(const field of ['vault','safe','chartedTiles','exSearchLuck'])same(copy[field],original[field],'changed '+field);
   same(copy.level.enemies.map(e=>[e.id,e.hp,e.exPatrol,e.exMapMoon]),original.level.enemies.map(e=>[e.id,e.hp,e.exPatrol,e.exMapMoon]),'changed guards');
   ensure(trip.id===original.trip.id,'changed trip')
  };
  check();
  const writes=[],reads=[];
  let raw;
  for(let i=0;i<3;i++){
   const before=performance.now();raw=verifyWrite();
   const saved=performance.now();restoreProgress(decodeProgress(raw));
   writes.push(Math.round(saved-before));reads.push(Math.round(performance.now()-saved));check()
  }
  if(room){
   leavePanel();updateRadar();useNearby();
   const box=chests.find(b=>b.exPlace==='plot-2');
   ensure(exSearchState===box&&exSearchNext(box).progress===.1,'lost interrupted search');
   exSearchTick(.04);exSearchStop();ensure(exSearchNext(box).progress>.1,'cannot continue indoor search');
   restoreProgress(decodeProgress(raw))
  }
  return {raw,room:room||'outside',writes,reads,maxBytes:MAX_SAVE_BYTES,bytes:new TextEncoder().encode(raw).length,
   bag:p.bag.length,safe:safe.items.length,vault:vault.items.length,events:events.length,chests:chests.length,enemies:enemies.length,
   drops:drops.length,gear:drops.filter(o=>o.k==='gear').length}
 },fixture.room);
 const {raw,...record}=stat;
 const old=JSON.parse(fixture.raw),now=JSON.parse(raw);
 assert.deepEqual(now.level.route,old.level.route);
 assert.deepEqual(now.level.drops,old.level.drops);
 assert.deepEqual(now.level.chests,old.level.chests);
 assert.equal(now.trip.id,old.trip.id);
 evidence.stress.push({version,enabled,...record});
 return {...fixture,raw}
}

async function reject(page,other){
 return page.evaluate(other=>{
  const raw=localStorage.getItem(SAVE_KEY),rejected=[],accepted=[];
  const unchanged=()=>ensure(localStorage.getItem(SAVE_KEY)===raw,'negative test overwrote valid field');
  const reject=(name,edit,base=raw)=>{
   const s=JSON.parse(base);edit(s,s.level.route.exMap);
   let failed=false;
   try{showImport(JSON.stringify(s),'file')}catch{failed=true}
   if(failed)rejected.push(name);
   else{accepted.push(name);incoming=null;panel('pause')}
   unchanged()
  };
  const place=(s,q)=>{
   for(const pos of [s.hero,s.level.position,s.hero.foot].filter(Boolean))Object.assign(pos,{x:q.x,y:q.y})
  };
  reject('missing exit',(s,m)=>m.exits.pop());
  reject('duplicate entry',(s,m)=>m.entries[1]=m.entries[0]);
  reject('missing plot door',(s,m)=>m.plots.doors.pop());
  reject('broken pass',(s,m)=>m.passes[0].x+=34);
  reject('unmapped cache',s=>s.level.chests.find(b=>b.exPlace==='plot-2').x+=20);
  reject('missing moon event',s=>s.level.events=s.level.events.filter(o=>!o.exMapMoon));
  reject('extra event',s=>s.level.events.push({...s.level.events[0],x:500}));
  reject('hero and level disagree',s=>s.level.position.x+=35);
  reject('inside solid wall',(s,m)=>place(s,m.plots.walls[0]));
  reject('overflow count',s=>s.level.drops.push({...s.level.drops[1]}));
  reject('repeated item',s=>s.hero.bag[1]={...s.hero.bag[0],gx:1});
  reject('unavailable discovery',(s,m)=>m.discoveries.push('island'));
  reject('duplicate discovery',(s,m)=>m.discoveries=['tunnel','tunnel']);
  reject('claimed seal',s=>s.trip.ex.seals++);
  // Exercise the real write function with both invalid runtime data and an
  // injected storage exception. Only the last case may attempt a commit.
  const write=Storage.prototype.setItem;
  let attempts=0;
  Storage.prototype.setItem=function(k,v){
   if(k===SAVE_KEY){attempts++;throw new DOMException('stress quota','QuotaExceededError')}
   return write.call(this,k,v)
  };
  let oversized;
  try{
   const exits=route.exMap.exits;route.exMap.exits=[];
   ensure(!saveGame({forceDisk:true})&&!attempts,'invalid map reached disk');
   route.exMap.exits=exits;unchanged();
   const original=drops;
   drops=original.map(o=>o.k==='gear'?o:{...o,k:'gear',value:loot('ring',3)});
   oversized=new TextEncoder().encode(JSON.stringify(snapshot())).length;
   ensure(oversized>MAX_SAVE_BYTES&&!saveGame({forceDisk:true})&&!attempts,'oversized write was not stopped');
   drops=original;unchanged();
   ensure(!saveGame({forceDisk:true,verify:true})&&attempts===1,'quota failure not handled');
   unchanged();
   showImport(other,'file');
   ensure(!installSave()&&attempts===2&&readyToSave,'failed import damaged state');
   unchanged();
   ensure(exPlotInside(route.exMap.plots,p.x,p.y)&&exSearchNext(chests.find(b=>b.exPlace==='plot-2')).progress===.1,
    'quota rollback lost indoor search')
  }finally{Storage.prototype.setItem=write}
  // Use a separate actual lake, so the negative sample is known to be deep
  // water. The original historical save is checked before a new departure.
  const restored=JSON.parse(verifyWrite());
  ensure(restored.level.drops.length===4000&&restored.trip.id===JSON.parse(raw).trip.id,'write recovery failed');
  init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
  exMapPrepare({form:'lake',seed:340610,size:'large',entryIndex:1,bonus:false,prefer:7});
  startExpedition();
  const lake=route.exMap,at={x:lake.land.cx,y:lake.land.cy};
  ensure(lake.form==='lake'&&!dry(tileAt(at.x,at.y)),'bad lake centre fixture');
  const sample=JSON.stringify(snapshot());
  decodeProgress(sample);
  localStorage.setItem(SAVE_KEY,raw);
  reject('inside deep lake',s=>place(s,at),sample);
  return {accepted,rejected,oversized,attempts,quotaRollback:true}
 },other.raw)
}

async function malformedColdBoot(page,settings){
 assert(!settings.ready&&!settings.active);
 return page.evaluate(()=>{
  const before=localStorage.getItem(SAVE_KEY);
  ensure(JSON.parse(before).level.route.exMap.exits.length===0,'incorrect damaged fixture');
  ensure(!saveGame({forceDisk:true})&&localStorage.getItem(SAVE_KEY)===before,'failed load overwrote damaged save');
  return true
 })
}

async function benchmark(page){
 return page.evaluate(()=>{
  const samples=[];
  // Alternate order on the same machine. Combat timings cover game logic
  // and HUD updates via step(), not GPU rendering or browser paints.
  for(const generation of [1,3,3,1,1,3]){
   let state=340610;
   Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
   modeChoice=1;unlockedWorldTier=worldTierChoice=0;
   exCfg('map').world.enabled=generation===3;
   const fill=(w,h)=>Array.from({length:w*h},(_,i)=>({...loot('ring',3),gx:i%w,gy:Math.floor(i/w)}));
   BH=BAG_MAX_ROWS;bagReq=null;p.bag=fill(BW,BH);
   vault.level=VAULT_MAX_LEVEL;vault.req=null;vault.items=fill(VW,vaultRows());
   safe.level=2;safe.items=fill(3,2);
   const t=performance.now();
   exMapPrepare({form:'canyon',seed:340610,size:'large',prefer:7,bonus:true,entryIndex:0});
   const planned=performance.now();
   startExpedition();
   const deployed=performance.now(),m=route.exMap;
   ensure(m.version===generation&&m.zones.length===9,'unexpected benchmark layout');
   exMapTick(exCfg('map').sizes.large.stages.at(-1)+1);
   const target=enemies.filter(e=>e.alive&&!e.boss).sort((a,b)=>range(p,a)-range(p,b))[0];
   const places=m.areas.filter(q=>range(p,q)>850&&range(target,q)>600);
   for(let i=0;i<4000;i++){
    const q=places[i%places.length];
    if(i%4===0)drop(q,'gear',loot('ring',3));
    else drop(q,'coin',1)
   }
   const save=performance.now(),raw=verifyWrite(),written=performance.now();
   restoreProgress(decodeProgress(raw));
   const loaded=performance.now();
   leavePanel();begin();
   const foe=enemies[target.id];
   let frames=0;
   while(!modal&&range(p,foe)>105&&frames++<360){
    const a=dir(p,foe);stick.x=Math.cos(a);stick.y=Math.sin(a);step(1/60)
   }
   stick.x=stick.y=0;
   const start=performance.now();
   let active=0;
   for(let i=0;i<90;i++){
    if(i%25===0)press('light');
    step(1/60);
    if(enemies.some(e=>e.alive&&(e.aggro||e.cast)))active++
   }
   const end=performance.now();
   ensure(!home&&!modal&&active>0,'combat benchmark inactive '+[generation,range(p,foe),modal,p.hp]);
   samples.push({generation,planMs:planned-t,deployMs:deployed-planned,writeMs:written-save,readMs:loaded-written,
    bytes:new TextEncoder().encode(raw).length,combat90StepsMs:end-start,activeFrames:active})
  }
  return samples
 })
}

const old=await boot(source,true,null,generate);
evidence.indoor={progress:old.progress,steps:old.steps};
for(const input of [old.inside,old.outside]){
 const newer=await boot('candidate',false,input,page=>verify(page,input,'candidate',false));
 const back=await boot(source,true,newer,page=>verify(page,newer,source,true));
 await boot('candidate',true,back,page=>verify(page,back,'candidate',true))
}
evidence.negative=await boot('candidate',true,old.inside,page=>reject(page,old.outside));
const corrupt=JSON.parse(old.outside.raw);
corrupt.level.route.exMap.exits=[];
evidence.pausedOnCorruption=await boot('candidate',true,{key:old.outside.key,raw:JSON.stringify(corrupt)},malformedColdBoot);
evidence.performance=await boot('candidate',true,null,benchmark);
console.log(JSON.stringify(evidence,null,2));
assert.deepEqual(evidence.negative.accepted,[],'accepted damaged snapshots');
