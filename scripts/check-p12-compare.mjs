// Optional argument: directory containing P0's index.html, bundle.js, u2-hud.js.
// The other P0 frontend modules come from the unchanged beta.32 source.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

async function sample(p0){
 let result;
 await isolated(async (page,origin)=>{
  if(p0){
   const cache=new Map();
   await page.route(origin+'/**',route=>{
    const path=new URL(route.request().url()).pathname.slice(1);
    if(!/^[\w./-]+\.(js|html|css|json)$/.test(path)||path.includes('..'))return route.fallback();
    const contentType={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json'}[path.split('.').pop()]+'; charset=utf-8';
    if(!cache.has(path)){
     const local={'index.html':'index.html','data/bundle.js':'bundle.js','u2-hud.js':'u2-hud.js'}[path];
     cache.set(path,local?readFileSync(join(p0,local)):execFileSync('git',['show','142f560:docs/'+path],{maxBuffer:16e6}))
    }
    return route.fulfill({body:cache.get(path),contentType})
   });
   await page.reload()
  }
  await page.evaluate(installWeaponFixture);
  await page.waitForFunction(()=>d3Active(),null,{timeout:12000});
  result=await page.evaluate(legacy=>{
   init();pendingStoryQueue=[];dialogueState=null;
   const arena=startWeaponTrial(),dt=1/120;
   gmMode=true;gmFlags.god=false;phase='play';modal='';
   ensure(legacy===!WR.sword.powerCap,'incorrect revision');
   const records=[];
   if(!career.unlockedWeapons.includes('katana'))career.unlockedWeapons.push('katana');
   const round2=n=>Math.round(n*100)/100;
   for(const w of ['sword','katana'])for(const b of ['A','B'])for(const special of [false,true]){
    p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);
    career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]=b;
    arena.reset();p.hp=stat('hp');p.wait=0;
    const initial=p.hp,targets=[arena.foe(special&&w==='katana'?105:50)];
    let age=0,ready=null,first=null,low=p.st;
    // Pin one enemy and use fixed noncritical hits for both builds.
    const tick=()=>{
     for(const e of targets){e.vx=e.vy=0;e.stun=50}
     hitstop=0;step(dt);age+=dt;
     if(gmCombat.count&&first===null)first=age;
     if(first!==null&&ready===null&&p.st>=dodgeCost()&&canStart('roll'))ready=age;
     low=min(low,p.st);
     ensure(age<12&&phase==='play'&&!modal,'trial stalled')
    };
    const start=k=>{
     action(k,false,{len:1,angle:0});
     ensure(p.act?.k===k,k+' start');low=min(low,p.st)
    };
    if(!special){
     for(let j=0;j<6;j++){start('light');while(p.act)tick()}
    }else if(w==='sword'){
     guardStance(trip.flags,true,targets[0]);start('heavy');
     while(p.act)tick()
    }else{
     trip.flags.katanaIntent=KR.cap;keys.add('KeyK');start('heavy');
     while(!p.act.chargeFull)tick();
     keys.delete('KeyK');tick();hurt(90,0,targets[0]);
     ensure(p.act?.iaiCounter,'missed counter');
     while(age<6)tick()
    }
    const hits=gmCombat.hits;
    ensure(hits.length&&hits.every(h=>h.targetId===targets[0].id),'target');
    const main=hits.filter(h=>h.type==='weapon'&&!['见切补差','绯月回斩'].includes(h.label));
    records.push({build:legacy?'P0':'P12',w,b,move:special?w==='sword'?'parry-heavy':'iai-counter':'6 lights',
     power:stat('power'),hits:main.length,first:round2(first),time:round2(age),...gmCombat.totals,total:gmCombat.total,
     low:round2(low),roll:round2(ready),lost:initial-p.hp,leech:hits.reduce((s,h)=>s+h.leech,0)})
   }
   // Same number of 60 Hz frames per scene. Browser CPU timings include canvas
   // command submission, not display, GPU completion or real-device frame pacing.
   const timings=[];
   for(const kind of ['single','crowd','swap']){
    p.gear[0]=arena.rollWeapon('sword');career.weaponBranches.sword='B';
    arena.reset();const bodies=Array.from({length:kind==='single'?1:8},(_,i)=>arena.foe(46+i*3));
    const gear=['sword','katana'].map(k=>arena.rollWeapon(k));
    const times=[];let maxFx=0;
    for(let j=0;j<210;j++){
     const begin=performance.now();
     if(kind==='swap'&&j%18===0){resetWeaponState();p.gear[0]=gear[(j/18)%2]}
     if(!p.act){
      p.x=arena.start.x;p.y=arena.start.y;
      action('light',false,{len:1,angle:0})
     }
     bodies.forEach((e,i)=>Object.assign(e,{x:arena.start.x+46+i*3,y:arena.start.y,vx:0,vy:0,stun:50}));
     for(let k=0;k<2;k++){hitstop=0;step(dt)}
     render();hud();
     if(j>=30)times.push(performance.now()-begin);
     maxFx=max(maxFx,fx.length)
    }
    times.sort((a,b)=>a-b);
    ensure(times.length===180&&gmCombat.count>=bodies.length&&phase==='play'&&!modal,'performance sample '+kind);
    timings.push({build:legacy?'P0':'P12',scene:kind,median:round2(times[89]),p95:round2(times[170]),
     over16ms:times.filter(t=>t>1000/60).length,maxFx})
   }
   return {records,timings}
  },!!p0)
 });
 return result
}
const old=process.argv[2]?await sample(process.argv[2]):null,current=await sample();
if(old)assert.deepEqual(old.records.map(r=>r.power),current.records.map(r=>r.power));
console.table([...(old?.records||[]),...current.records]);
console.table([...(old?.timings||[]),...current.timings])
