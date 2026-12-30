// Run in SDC-pages. The v2 save is created by the previous deployed scripts,
// inside a separate disposable context. No persistent player save is touched.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';

const source='8c5b984';
async function historicalSave(browser,origin){
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.stack));
 const allowed=new Set(['index.html','platform.js','data/bundle.js','assets/b35/frames.js',
  ...['core','mine','river','trial','map','cargo','search'].map(name=>'expedition/'+name+'.js')]);
 try{
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname.slice(1);
   if(url.origin!==origin||!allowed.has(path))return r.abort();
   const body=execFileSync('git',['show',source+':docs/'+path],{maxBuffer:16e6});
   return r.fulfill({body,contentType:path.endsWith('.js')?'application/javascript':'text/html'})
  });
  await page.goto(origin+'/index.html');
  const fixture=await page.evaluate(()=>{
   let seed=340602;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   init();leavePanel();pendingStoryQueue=[];dialogueState=null;
   exMapPrepare({river:true,seed:340602,entryIndex:2});
   startExpedition();
   const m=route.exMap,site=m.mine.sites.find(q=>q.tag==='warehouse');
   const box=chests.find(o=>o.x===site.x&&o.y===site.y);
   Object.assign(p,{x:box.x,y:box.y,foot:{x:box.x,y:box.y}});
   uncover();updateRadar();useNearby();
   if(exSearchState!==box)throw Error('legacy warehouse did not open');
   exSearchTick(.1);exSearchStop();
   if(!saveGame({forceDisk:true,verify:true}))throw Error('cannot write historical save '+saveError);
   return {raw:localStorage.getItem(SAVE_KEY),free:Array.from(nav.free),id:box.id,progress:exSearchNext(box).progress}
  });
  assert.deepEqual(errors,[]);
  assert(fixture.progress>0);
  assert.equal(JSON.parse(fixture.raw).level.route.exMap.version,2);
  return fixture
 }finally{await page.close()}
}

await isolated(async(page,origin)=>{
 const old=await historicalSave(page.context().browser(),origin);
 const result=await page.evaluate(f=>{
  init();leavePanel();pendingStoryQueue=[];dialogueState=null;
  const cfg=exCfg('map'),json=JSON.stringify,loaded=[];
  const before=JSON.parse(f.raw);
  for(const enabled of [false,true]){
   cfg.world.enabled=enabled;cfg.layout.enabled=enabled;
   readyToSave=false;localStorage.setItem(SAVE_KEY,f.raw);loadGame();
   ensure(readyToSave&&exActive()&&!home,'old field load failed '+saveError);
   ensure(trip.id===before.trip.id&&json(route.exMap)===json(before.level.route.exMap),'regenerated historical river');
   ensure(nav.free.length===f.free.length&&nav.free.every((v,i)=>v===f.free[i]),'v2 terrain changed');
   const box=chests.find(b=>b.id===f.id);
   ensure(exMineInside(route.exMap.mine,p.x,p.y)==='warehouse'&&exSearchNear(box),'v2 lost indoor access');
   ensure(json(box.items)===json(before.level.chests.find(q=>q.id===f.id).items),'v2 contents changed');
   ensure(exSearchNext(box).progress===f.progress,'v2 lost search progress');
   leavePanel();updateRadar();useNearby();
   ensure(exSearchState===box,'v2 cannot resume warehouse search');
   exSearchTick(.04);exSearchStop();
   const progress=exSearchNext(box).progress;
   ensure(progress>f.progress&&saveGame({forceDisk:true,verify:true}),'v2 failed to resave progress');
   restoreProgress(decodeProgress(localStorage.getItem(SAVE_KEY)));
   ensure(exSearchNext(chests.find(o=>o.id===f.id)).progress===progress,'v2 progress after second load');
   loaded.push({enabled,progress})
  }
  return loaded
 },old);
 console.log('v2 warehouse',source,old.progress,result);
 if(!process.argv.includes('--legacy-only'))await currentSave(page)
});

async function currentSave(page){
 const result=await page.evaluate(()=>{
  const json=JSON.stringify,cfg=exCfg('map'),checks={nights:[],runs:[]};
  const depart=(form,d=0,size='large')=>{
   cfg.world.enabled=true;
   init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
   modeChoice=d;unlockedWorldTier=worldTierChoice=0;
   exMapPrepare({form,size,seed:340610,entryIndex:d,prefer:7,bonus:true});
   panel('gate');commandClick('exCargo-open');commandClick('ugOrder-survey');commandClick('exCargo-order-survey');commandClick('exCargo-back');
   commandClick('depart');
   const m=route.exMap,c=trip.ex.cargo;
   ensure(exActive()&&m.version===3&&m.size===size&&m.form===form&&mode===d,'wrong deployment '+form);
   ensure(c.bound&&c.code==='survey'&&m.survey.z===c.zone&&!c.survey,'survey not bound to actual location')
  };
  const reload=enabled=>{
   ensure(saveGame({forceDisk:true,verify:true}),'field save failed '+saveError);
   const raw=localStorage.getItem(SAVE_KEY),before=JSON.parse(raw),g=nav.free.slice();
   const bytes=new TextEncoder().encode(raw).length;
   ensure(bytes<=MAX_SAVE_BYTES,'oversized field save');
   cfg.world.enabled=enabled;
   readyToSave=false;loadGame();leavePanel();resetInput();
   ensure(readyToSave&&!home&&exActive()&&trip.id===before.trip.id,'field restore failed '+saveError);
   ensure(json(before.level.route.exMap)===json(route.exMap),'v3 map changed on load');
   ensure(nav.free.length===g.length&&nav.free.every((v,i)=>v===g[i]),'v3 terrain changed');
   ensure(json(trip.ex.cargo)===json(before.trip.ex.cargo),'bound order changed on load');
   ensure(json(snapshot().level.chests)===json(before.level.chests)&&json(events)===json(before.level.events),'v3 loot/event changed');
   ensure(json(enemies.map(e=>e.exPatrol))===json(before.level.enemies.map(e=>e.exPatrol)),'patrol changed');
   ensure(saveGame({forceDisk:true,verify:true}),'cannot resave while disabled');
   return {cycle,enabled,form:route.exMap.form,bytes}
  };
  depart('canyon');
  const id=trip.id,zone=trip.ex.cargo.zone,seed=route.exMap.seed;
  checks.nights.push(reload(false));
  cfg.world.enabled=true;
  defeat(enemies.find(e=>e.boss));dock();
  ensure(trip.ex.seals===1,'missing boss seal');
  commandClick('ex-deep');
  ensure(exActive()&&cycle===2&&trip.id===id&&trip.ex.spent===1&&trip.ex.seals===0,'incorrect second night');
  ensure(route.exMap.version===3&&route.exMap.size==='large'&&route.exMap.seed!==seed,'wrong next map');
  ensure(trip.ex.cargo.zone===zone&&route.exMap.survey.z===zone&&events.some(e=>e.kind==='survey'&&e.z===zone),
   'survey district lost across nights');
  checks.nights.push(reload(true),reload(false));
  dock();commandClick('ex-home');
  ensure(home&&exProfile.last?.result==='extract'&&!exProfile.cargo.pending,'unexpected incomplete order payout');
  cfg.world.enabled=true;
  // Pick compact survey routes from the current plans and follow the final
  // navigation grid using stick input. No teleporting, skipped combat, manual
  // damage or kill credit in these runs. The separate seal fixture is above.
  const walk=target=>{
   const {cols,free}=nav,from=navCell(p),to=navCell(target);
   const queue=[from],seen=new Int32Array(free.length).fill(-1);
   seen[from]=from;
   for(let k=0;k<queue.length&&seen[to]===-1;k++){
    const i=queue[k];
    for(const j of [i-1,i+1,i-cols,i+cols]){
     if(!free[j]||seen[j]!==-1||Math.abs(i-j)===1&&Math.floor(i/cols)!==Math.floor(j/cols))continue;
     seen[j]=i;queue.push(j)
    }
   }
   ensure(from>=0&&to>=0&&seen[to]!==-1,'unreachable survey route');
   const path=[];
   for(let i=to;i!==from;i=seen[i])path.push(navPoint(i));
   let frames=0;
   while(!home&&!modal&&range(p,target)>11&&frames++<1900){
    while(path.length&&range(p,path.at(-1))<10)path.pop();
    const a=dir(p,path.at(-1)||target);
    stick.x=Math.cos(a);stick.y=Math.sin(a);
    step(1/60)
   }
   stick.x=stick.y=0;step(1/60);
   ensure(!home&&!modal&&p.hp>0&&range(p,target)<=14,'blocked walk '+json([target.x,target.y,p.x,p.y,modal,p.hp]))
  };
  for(const [d,form] of ['river','lake','wild'].entries()){
   init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
   modeChoice=d;unlockedWorldTier=worldTierChoice=0;
   let best;
   for(let seed=340620;seed<340630;seed++){
    const plan=exMapPrepare({form,size:'medium',seed,prefer:7,bonus:false});
    const supplies=plan.sites.filter(o=>['key','loose'].includes(o.kind)&&!o.secret);
    for(const [index,e] of plan.entries.entries())for(const [exit,x] of plan.exits.entries())for(const site of supplies){
     const dist=range(e,site)+range(site,plan.survey)+range(plan.survey,x);
     if(!best||dist<best.dist)best={dist,index,seed,site,exit}
    }
   }
   ensure(best,'no eligible supply and survey route');
   exMapPrepare({form,size:'medium',seed:best.seed,entryIndex:best.index,prefer:7,bonus:false});
   panel('gate');commandClick('exCargo-open');commandClick('ugOrder-survey');commandClick('exCargo-order-survey');commandClick('exCargo-back');commandClick('depart');
   begin();
   ensure(exActive()&&mode===d&&route.exMap.version===3&&trip.ex.cargo.code==='survey','missing survey departure');
   const box=chests.find(o=>o.x===best.site.x&&o.y===best.site.y);
   const n=box.items.length;
   walk(box);useNearby();
   if(exSearchState===box){
    for(let i=0;i<400&&!box.revealed&&exSearchState;i++)step(1/60);
    ensure(box.revealed&&exSearchState,'failed to reveal supply');
    el('exScanAll').click()
   }
   ensure(n>box.items.length&&!modal,'did not take supply');
   const ev=events.find(e=>e.kind==='survey');
   walk(ev);useNearby();commandClick('ev-survey');
   ensure(exCargoProgress().done&&!exProfile.cargo.pending,'survey did not complete');
   walk(route.exMap.exits[best.exit]);useNearby();
   ensure(trip.ex.exit?.kind==='fixed','wrong site at exit');
   for(let i=0;i<400&&!modal&&!home;i++)step(1/60);
   ensure(modal==='exDock'&&p.hp>0&&trip.kills===0&&kills===0,'live extraction failed '+json([modal,trip.kills,kills,p.hp]));
   checks.runs.push({mode,form,seed:best.seed,seconds:Math.round(route.exMap.clock),hp:p.hp,kills,loot:n-box.items.length});
   commandClick('ex-home');
   ensure(home&&exProfile.last?.result==='extract'&&exProfile.cargo.pending?.code==='survey','no survey award')
  }
  return checks
 });
 console.log('v3 saves',result)
}
