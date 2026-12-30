// Compare the same equipped spear on beta.33 and the local candidate. No changes to the working tree.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';
import assert from 'node:assert/strict';

const previous='bf687dd';
let snapshots=[];
async function sample(revision){
 let result;
 await isolated(async page=>{
  await page.evaluate(installWeaponFixture);
  const out=await page.evaluate(({old,saves})=>{
   init();pendingStoryQueue=[];dialogueState=null;
   const arena=startWeaponTrial();
   gmMode=true;gmFlags.god=false;phase='play';modal='';
   ensure(old===!WR.spear.finishMul,'wrong build');
   if(!career.unlockedWeapons.includes('spear'))career.unlockedWeapons.push('spear');
   const clean=n=>+(n.toFixed(3)),records=[],legacy=[];
   const setup=(b,w='spear')=>{
    p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);
    career.weaponXp.spear=mastery.kills[2];career.weaponBranches.spear=b;
    arena.reset();p.hp=stat('hp');p.wait=0
   };
   for(const hz of [60,120])for(const distance of [42,68,90])for(const scenario of ['three','thrust','tap','hold1','prime1']){
    const b=['three','thrust'].includes(scenario)?'A':'B';
    setup(b);const e=arena.foe(distance),hp=p.hp,st=p.st;
    if(scenario==='prime1')triggerWeaponEmpower('skill');
    const hold=scenario.endsWith('1'),dt=1/hz;
    let lowest=st,age=0,first=null,available=null,attempts=0;
    const tick=()=>{
     if(hold&&age+1e-8>=1)keys.delete('KeyK');
     e.stun=50;hitstop=0;step(dt);age+=dt;
     if(gmCombat.count&&!first)first=age;
     if(first&&!available&&canStart('roll')&&p.st>=dodgeCost())available=age;
     lowest=min(lowest,p.st);
     ensure(age<6&&phase==='play'&&!modal,'trial stalled')
    };
    if(hold)keys.add('KeyK');
    for(let i=0;i<(scenario==='three'?3:1);i++){
     action(scenario==='three'?'light':'heavy',false,{len:0});
     const a=p.act;ensure(a,'failed to start');
     while(p.act)tick();
     attempts+=a.spearPhase?a.spearBeat+1:a.spin?4:1
    }
    const direct=gmCombat.hits.filter(h=>h.type==='weapon');
    records.push({hz,scenario,distance,base:stat('power'),contacts:direct.length,attempts,
     first:first&&clean(first),time:clean(age),...gmCombat.totals,rate:clean(gmCombat.total/age),
     low:clean(lowest),end:clean(p.st),roll:available&&clean(available),lost:hp-p.hp,
     leech:gmCombat.hits.reduce((s,h)=>s+h.leech,0)})
   }
   if(old){
    for(const branch of ['A','B']){
     setup(branch,'spinePike');const e=arena.foe(45);
     keys.add('KeyK');action('heavy',false,{len:0});playAction(p.act,p.act.hitAt+.001);
     const sample=replay();
     legacy.push({branch,raw:JSON.stringify(sample),hp:e.hp,st:p.st,id:e.id})
    }
   }else for(const {raw,branch,hp,st,id} of saves){
    const data=decodeProgress(raw);
    init();restoreProgress(data);gmMode=true;gmFlags.god=false;modal='';phase='play';
    ensure(branch==='A'?p.act?.hit:!p.act,'restore old attack');
    ensure(p.st===st&&enemies[id].hp===hp&&!heavyHeld(),'restore paid values');
    for(let n=0;n<90;n++)heroStep(1/120);
    ensure(!p.act&&enemies[id].hp===hp,'no repeated hits');
    replay()
   }
   return {records,legacy}
  },{old:!!revision,saves:snapshots});
  if(revision)snapshots=out.legacy;
  result=out.records
 },false,revision);
 return result
}
const before=await sample(previous),after=await sample(null);
assert.equal(snapshots.length,2);
const rows=after.map((cur,i)=>{
 const old=before[i];
 for(const key of ['hz','distance','scenario','base'])assert.equal(cur[key],old[key]);
 const pair=k=>old[k]+' → '+cur[k];
 return {hz:cur.hz,move:cur.scenario,px:cur.distance,hits:old.contacts+'/'+old.attempts+' → '+cur.contacts+'/'+cur.attempts,
  start:pair('first'),time:pair('time'),damage:pair('weapon'),dps:pair('rate'),low:pair('low'),roll:pair('roll')}
});
console.table(rows);
console.log('Old A and B snapshots restored without replay. Seed 528642, no crit, unpinned target.');
if(process.argv.includes('--json'))console.log(JSON.stringify({before,after}));
