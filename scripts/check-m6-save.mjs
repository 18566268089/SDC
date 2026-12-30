// C3-M6 G18, G20/21. Disposable browser origins only. Old clients issue their
// own receipts and run snapshots: no synthetic downgrade of a v32 document.
import assert from 'node:assert/strict';
import {economyTest,legacySnapshot} from './economy-fixture.mjs';
import {migrationSample} from './check-economy-migration.mjs';
import {interruptedField} from './check-economy-recovery.mjs';
import {beforeM5Test} from './m5-fixture.mjs';
import {beforeM6Test,m6Test} from './m6-fixture.mjs';

const old=await beforeM6Test(page=>page.evaluate(()=>{
 empty();
 const sword=loot('sword',2,1,1);
 check(insert(sword)&&equip(sword)&&insert(loot('coin',0,123456)),'v31 inventory');
 const key=sword.id,fee=price(sword);
 exMapPrepare({form:'river',size:'small',seed:340629});startExpedition();
 const field=JSON.stringify(replay());
 check(!home&&trip.ex.riskVersion===1,'v31 risk contract');
 p.hp=0;endRun(false);leavePanel();
 check(home&&exProfile.priest[0].item.id===key&&p.gold===123456,'v31 death');
 exProfile.cargo.pending={code:'ore',gold:45000,key:'dust',n:1};
 contracts[0].progress=contracts[0].target;
 services.divination=structuredClone(DB.byCode('divination_pool','star_coin'));
 const camp=JSON.stringify(replay());
 return {key,fee,field,camp}
}));
assert.equal(JSON.parse(old.camp).version,31);

const migrated=await m6Test(async page=>{
 const state=await page.evaluate(({camp,key,fee})=>{
  check(readyToSave&&!saveError&&home&&m6Active(),'v31 camp migration '+saveError);
  check(!window.sdcCloud&&SAVE_KEY==='emberWatch.camp.v22.beta.m6'&&GM_SAVE_KEY==='emberWatch.gm.v22.beta.m6','fixture isolation');
  check(localStorage.getItem(SAVE_KEY+'.beforeM6')===camp,'raw backup');
  check(!localStorage.getItem(SAVE_KEY+'.beforeM6.settled'),'duplicated already settled camp');
  check(services.divination?.code==='star_coin'&&services.divination.desc.includes('露天'),'old star description retained');
  const before=JSON.parse(camp),s=decodeProgress(localStorage.getItem(SAVE_KEY));
  check(s.version===32&&s.economyVersion===1&&campGold()===123456,'v31 amount rescaled');
  check(s.exProfile.priest.length===1&&s.exProfile.priest[0].item.id===key&&s.exProfile.priest[0].fee===fee,'locked original');
  check(JSON.stringify(s.exProfile.last)===JSON.stringify(before.exProfile.last),'historical report changed');
  check(s.contracts.every((c,i)=>c.goldRules===0&&c.rewardGold===before.contracts[i].rewardGold),'old board quote changed');
  check(s.exProfile.cargo.pending.goldRules===0&&s.exProfile.cargo.pending.gold===45000,'old pending changed');
  check(exCargoClaim()&&!exCargoClaim()&&campGold()===168456,'pending paid incorrectly');
  const due=contracts[0].rewardGold;
  claimContract(0);claimContract(0);
  check(contracts[0].claimed&&campGold()===168456+due,'old contract replay');
  check(saveGame({forceDisk:true}),'save claims '+saveError);
  return {due,raw:localStorage.getItem(SAVE_KEY)}
 },old);
 await page.reload();
 await page.evaluate(({due,camp})=>{
  check(home&&readyToSave&&m6Active()&&campGold()===168456+due,'reloaded payment');
  check(!exProfile.cargo.pending&&!exCargoClaim()&&contracts[0].claimed,'old receipt reopened');
  check(localStorage.getItem(SAVE_KEY+'.beforeM6')===camp,'backup overwritten');
  const current=campGold();
  localStorage.setItem('emberWatch.camp.v22.beta','sentinel');
  localStorage.setItem('emberWatch.gm.v22.beta','other-sentinel');
  leavePanel();toggleGMMode();
  check(gmMode&&replay().version===32&&activeSaveKey()===GM_SAVE_KEY&&campGold()===120000,'GM did not start separately');
  toggleGMMode();
  check(!gmMode&&campGold()===current&&exProfile.priest.length===1,'return from GM');
  check(localStorage.getItem('emberWatch.camp.v22.beta')==='sentinel'&&localStorage.getItem('emberWatch.gm.v22.beta')==='other-sentinel','normal slots overwritten');
  for(const mutate of [
   s=>s.economyVersion=0,s=>s.channel='stable',s=>s.version=31,
   s=>s.contracts[0].goldRules=1,s=>s.contracts[0].rewardKey='coin',s=>s.exProfile.priest[0].fee++,
   s=>s.exProfile.priest.push(s.exProfile.priest[0])
  ]){
   const s=JSON.parse(localStorage.getItem(SAVE_KEY));mutate(s);
   let rejected=false;try{decodeProgress(JSON.stringify(s))}catch{rejected=true}
   check(rejected,'bad schema or duplicate accepted')
  }
 },{due:state.due,camp:old.camp});
 console.log('G20 v31 -> v32: priest, history, old board, pending once, reload, isolated GM',state.due);
 return state.raw
},{raw:old.camp});

// The same beta client without explicit fixture opt-in must still be v31.
await economyTest(page=>page.evaluate(raw=>{
 check(!M6_ENABLED&&SAVE_VERSION===31&&SAVE_KEY==='emberWatch.camp.v22.beta','unexpected v32 opt-in');
 const before=localStorage.getItem(SAVE_KEY);
 let refused=false;try{showImport(raw,'file')}catch{refused=true}
 check(refused&&localStorage.getItem(SAVE_KEY)===before,'3502 slot accepted experimental save');
},migrated));

await m6Test(async page=>{
 const end=await page.evaluate(()=>{
  check(!home&&readyToSave&&!m6Active()&&replay().version===31,'old v31 rules');
  leavePanel();defeat(enemies.find(o=>o.boss));
  check(drops.some(o=>o.k==='coin'),'legacy monster payout removed');
  dock();check(exAdvance()&&cycle===2&&!m6Active(),'legacy deeper');
  const next=decodeProgress(localStorage.getItem(SAVE_KEY));
  check(next.version===31&&next.trip.ex.spent===1&&next.trip.ex.goldRules===undefined,'legacy mixed ground rules');
  defeat(enemies.find(o=>o.boss));
  contracts[0].progress=contracts[0].target;
  const prior=contracts[0].rewardGold;
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k===SAVE_KEY&&JSON.parse(v).version===32)throw Error('injected conversion write failure');
   return write.call(this,k,v)
  };
  try{check(!exFinish(true,'撤离')&&exRetry,'conversion failure not surfaced')}
  finally{Storage.prototype.setItem=write}
  const raw=localStorage.getItem(SAVE_KEY),s=decodeProgress(raw);
  check(s.home&&s.version===31&&s.exProfile.last.credited===18000&&s.exProfile.last.redeemed===1,'old settlement lost');
  check(localStorage.getItem(SAVE_KEY+'.beforeM6.settled')===raw,'settled backup');
  return {prior,id:s.exProfile.last.id,gold:campGold()}
 });
 await page.reload();
 const final=await page.evaluate(({prior,id,gold})=>{
  check(home&&m6Active()&&readyToSave&&replay().version===32&&campGold()===gold,'old settlement repeated');
  check(exProfile.last.id===id&&exProfile.last.credited===18000,'snapshot repriced');
  check(contracts[0].rewardGold===prior&&contracts[0].goldRules===0&&contracts.slice(1).every(c=>!c.rewardGold&&c.goldRules===1),'new legacy roll');
  leavePanel();exMapPrepare({form:'river',size:'small',seed:340630});startExpedition();
  const s=replay();
  check(m6Active()&&!home&&s.version===32&&s.trip.ex.goldRules===1,'next trip not on new rules '+saveError+' '+el('toast').textContent);
  return [s.version,s.economyVersion,s.trip.ex.goldRules,campGold()]
 },end);
 console.log('G18/G20 v31 across nights, refused migration, recovery, next departure',end,final)
},{raw:old.field});

const v29=await legacySnapshot(migrationSample);
const interrupted=await legacySnapshot(interruptedField);
const bridge=await beforeM5Test(page=>page.evaluate(()=>{
 const s=replay();check(s.version===30&&s.economyVersion===0&&!s.home,'v30/0 bridge');
 return JSON.stringify(s)
}),{raw:interrupted.raw});
const field30=await beforeM5Test(page=>page.evaluate(()=>{
 empty();const sword=loot('sword');
 check(insert(sword)&&equip(sword)&&insert(loot('coin',0,123456)),'v30 inventory');
 exMapPrepare({form:'river',size:'small',seed:340629});startExpedition();
 const s=replay();check(s.version===30&&s.economyVersion===1&&!s.trip.ex.riskVersion,'v30/1 input');
 return JSON.stringify(s)
}));
await m6Test(async page=>{
 const summary=await page.evaluate(({v29,interrupted,bridge,field30})=>{
  check(readyToSave&&home&&m6Active()&&sdcPlatform.m6Enabled,'legacy start '+saveError);
  const start=replay(),claim=start.exProfile.cargo.pending;
  check(start.version===32&&start.economyVersion===1&&p.gold===123000&&start.exProfile.last.net===-35000,'v29 rescale');
  check(claim.gold===31000&&claim.n===2&&claim.goldRules===0,'historical custom claim');
  const forged=structuredClone(start);forged.exProfile.cargo.pending.key='sword';
  let refused=false;try{decodeProgress(JSON.stringify(forged))}catch{refused=true}
  check(refused,'historical cargo item substitution');
  check(localStorage.getItem(SAVE_KEY+'.beforeM6')===v29,'v29 backup');
  check(!localStorage.getItem(SAVE_KEY+'.beforeEconomy')&&!localStorage.getItem(SAVE_KEY+'.beforeM6.settled'),'v29 copied more than once');
  const noBoard=JSON.parse(v29);noBoard.contracts=[];
  showImport(JSON.stringify(noBoard),'file');
  check(installSave()&&contracts.length===3&&contracts.every(c=>c.goldRules===1&&!c.rewardGold),'legacy empty board created cash');
  const result=[];
  for(const raw of [interrupted.raw,bridge,field30]){
   leavePanel();showImport(raw,'file');check(installSave()&&!home&&!m6Active(),'import '+JSON.parse(raw).version+' '+saveError);
   const s=replay();
   check(s.version===30&&!s.trip.ex.riskVersion&&!s.trip.ex.goldRules,'retroactive rules');
   leavePanel();
   if(raw!==field30){
    check(s.economyVersion===0&&p.gold===120,'legacy gold');
    check(exSearchNext(chests.find(o=>o.id===interrupted.id)).progress===interrupted.progress,'old search restarted');
    check(exFinish(true,'撤离')&&p.gold===120000,'v29/30/0 settlement '+saveError)
   }else{
    check(s.economyVersion===1&&p.gold===123456,'old v30 gold');
    p.hp=0;endRun(false);
    check(!p.gold&&p.gear[0]?.id===s.hero.gear[0].id,'old death safeguards')
   }
   const settled=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(home&&m6Active()&&settled.version===32&&settled.economyVersion===1&&!exProfile.priest.length,'return upgrade '+saveError);
   result.push([JSON.parse(raw).version,s.economyVersion,settled.version,p.gold])
  }
  return result
 },{v29,interrupted,bridge,field30});
 assert.deepEqual(summary,[[29,0,32,120000],[30,0,32,120000],[30,1,32,0]]);
 console.log('G20 historical camps, interrupted searches, fields [version, units, settled version, gold]',summary)
},{raw:v29});
console.log('G21 isolated v32 local profile; ordinary v31 reader refused experimental progress');
