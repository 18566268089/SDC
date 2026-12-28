// Compare the same seeds in a single Chromium process. Run alone, without parallel test jobs.
import {isolated} from './expedition-fixture.mjs';
import {cpus,platform} from 'node:os';
import assert from 'node:assert/strict';

await isolated(async page=>{
 const rows=await page.evaluate(()=>{
  const rows=[],world=exCfg('map').world,original=world.enabled;
  const start=(version,i,warm)=>{
   const form=exForms[i%4],seed=340800+i;
   const row={version,seed,form:version===1?'legacy':form};
   function measure(key,fn,count=1){
    const before=performance.now();let result;
    for(let j=0;j<count;j++)result=fn();
    row[key]=(performance.now()-before)/count;return result
   }
   world.enabled=version===3;
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();
   const plan=measure('plan',()=>exMapPrepare({size:'large',prefer:7,form,seed,bonus:true}));
   ensure(plan.version===version,'plan version');
   measure('preview',()=>{panel('gate');el('panel').getBoundingClientRect();leavePanel()});
   measure('depart',()=>startExpedition());
   ensure(!home&&route.exMap.version===version,'depart '+seed);
   const m=route.exMap;
   Object.assign(row,{zones:m.zones.length,attempt:m.input?.attempt||0,boxes:chests.length,events:events.length,walls:walls.length,enemies:enemies.length});
   const copy=nav.free.slice();measure('lanes',()=>buildLanes());
   ensure(nav.free.every((v,i)=>copy[i]===v),'unstable grid');
   measure('path',()=>findDetour(p,m.exits[0]),16);
   ensure(measure('save',()=>saveGame({forceDisk:true,verify:true})),'save failed '+saveError);
   const raw=localStorage.getItem(SAVE_KEY);row.bytes=new TextEncoder().encode(raw).length;
   const saved=measure('decode',()=>decodeProgress(raw));
   measure('restore',()=>restoreProgress(saved));leavePanel();
   const target=enemies.find(e=>e.alive&&!e.boss);ensure(target,'battle target');
   visit(target);confine(p);p.inv=5;begin();uncover();updateZone();updateRadar();
   const frames=[];
   for(let j=-6;j<36;j++){
    ensure(!modal&&!home&&phase==='play','frame paused '+modal);
    if(j%20===0)press('light',false);
    const t0=performance.now();step(1/60);render();
    if(j>=0)frames.push(performance.now()-t0)
   }
   if(!warm)rows.push({...row,frames})
  };
  try{
   for(let i=-1;i<12;i++)for(const v of i%2?[3,1]:[1,3])start(v,i<0?3:i,i<0)
  }finally{world.enabled=original}
  return rows
 });
 const report={os:platform(),cpu:cpus()[0]?.model,chrome:page.context().browser().version(),unit:'ms except counts and UTF-8 bytes. Frames = JS step + render, no display wait.',stats:{}};
 for(const v of [1,3]){
  const list=rows.filter(o=>o.version===v),stats=report.stats['v'+v]={};
  assert.equal(list.length,12);
  for(const field of Object.keys(list[0]).slice(3)){
   const a=list.flatMap(o=>[o[field]].flat().map(x=>({x,seed:o.seed}))).sort((a,b)=>a.x-b.x);
   const pick=q=>+a[Math.ceil(q*a.length)-1].x.toFixed(3);
   stats[field]={median:pick(.5),p95:pick(.95),max:pick(1),seed:a.at(-1).seed};
   if(field==='frames')Object.assign(stats[field],{n:a.length,over16ms:a.filter(o=>o.x>1000/60).length,over50ms:a.filter(o=>o.x>50).length})
  }
 }
 // Sample separate browser animation frames with the game's normal frame loop,
 // including drawing, input polling, AI and autosave. Do not treat rAF as GPU timing.
 report.animation=await page.evaluate(async()=>{
  const result=[],world=exCfg('map').world,original=world.enabled;
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  try{
   for(let i=0;i<4;i++)for(const v of i%2?[1,3]:[3,1]){
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();world.enabled=v===3;
    const seed=340800+i,form=exForms[i];
    exMapPrepare({size:'large',prefer:7,form,seed,bonus:true});
    startExpedition();ensure(!home&&route.exMap.version===v,'live departure');
    const foe=enemies.find(o=>o.alive&&!o.boss);visit(foe);confine(p);p.inv=10;
    begin();uncover();updateZone();updateRadar();
    for(let j=0;j<10;j++)await next();
    const intervals=[],start=route.exMap.clock;
    press('light',false);
    for(let prev=_lastRenderAt;intervals.length<120;){
     await next();ensure(!modal&&!home&&phase==='play','inactive rAF '+modal);
     if(_lastRenderAt<=prev)continue;
     intervals.push(+(_lastRenderAt-prev).toFixed(2));prev=_lastRenderAt
    }
    ensure(route.exMap.clock>start,'simulation clock stopped');
    result.push({v,seed,cap:gfxSettings.fpsCap,intervals})
   }
  }finally{world.enabled=original}
  return result
 });
 for(const v of [1,3]){
  const times=report.animation.filter(o=>o.v===v).flatMap(o=>o.intervals.map(ms=>({ms,seed:o.seed}))).sort((a,b)=>a.ms-b.ms);
  report.stats['v'+v].renderIntervals={n:times.length,median:times[times.length/2-1].ms,
   p95:times[Math.ceil(times.length*.95)-1].ms,max:times.at(-1).ms,seed:times.at(-1).seed,
   over25ms:times.filter(o=>o.ms>25).length,over50ms:times.filter(o=>o.ms>50).length}
 }
 console.log(JSON.stringify({...report,rows}))
});
