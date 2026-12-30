// Cross-service lifecycle and storage boundaries. No network or customer saves.
import {m6Test} from './m6-fixture.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const results=await m6Test(async page=>{
 const combined=await page.evaluate(()=>{
  empty();camp.forge=0;story.ravenPresent=true;story.ravenHalfUsed=false;
  const sword=loot('sword',3);
  check(insert(sword)&&insert(loot('dust',0,4))&&insert(loot('coin',0,500000)),'seed');
  modeChoice=2;
  const m=exMapPrepare({form:'lake',size:'large',seed:340727});
  const zone=m.order.at(-1);
  check(!exMapIntelligence(m,zone).known&&saveGame({forceDisk:true}),'seed camp '+saveError);
  const original=localStorage.getItem(SAVE_KEY),stock=JSON.stringify(exProfile.cargo),last=serial;
  const write=Storage.prototype.setItem;
  panel('raven');
  try{
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('disk full');return write.call(this,k,v)};
   for(const id of [32301,32302,32303,32304,32305]){
    buyRavenOffer(id);
    check(campGold()===500000&&!story.ravenHalfUsed&&serial===last&&!services.tabooRun&&
     JSON.stringify(exProfile.cargo)===stock&&localStorage.getItem(SAVE_KEY)===original,'normal purchase rollback '+id)
   }
  }finally{Storage.prototype.setItem=write}
  const buttons=Array.from({length:18},()=>({pressed:false}));
  const gp={connected:true,index:0,axes:[0,0],buttons};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[gp],configurable:true});
  gpState.connected=true;
  const tap=i=>{buttons[i].pressed=true;pollGamepad(performance.now());buttons[i].pressed=false;pollGamepad(performance.now())};
  const rightConfirm=()=>{tap(15);tap(0)};
  buyRavenOffer(32301);check(campGold()===432000&&story.ravenHalfUsed,'ordinary half price');
  m6RavenPreview(32301);tap(1);
  check(!m6RavenPending&&campGold()===432000,'pad cancel refill');
  m6RavenPreview(32301);rightConfirm();
  check(campGold()===257000&&exProfile.cargo.ravenExtra===32301,'pad pay refill');
  panel('gate');exMapCommand('exmap-open');exMapCommand('exmap-intel-'+zone);tap(1);
  check(!m.paid.length&&campGold()===257000,'pad cancel intel');
  exMapCommand('exmap-intel-'+zone);rightConfirm();
  check(exMapIntelligence(m,zone).known&&campGold()===245000,'pad pay intel');
  chosenGear=sword;smithTab='reforge';panel('enchanter');m6ForgeOpen();tap(1);
  check(modal==='enchanter'&&campGold()===245000,'pad cancel reforge');
  const saveFile=sdcPlatform.saveFile;
  let attempts=0;
  try{
   sdcPlatform.saveFile=()=>{attempts++;throw Error('offline platform')};
   m6ForgeOpen();rightConfirm()
  }finally{sdcPlatform.saveFile=saveFile;delete navigator.getGamepads}
  const r=exProfile.reforge;
  check(attempts===1&&r&&campGold()===193000&&countCampItem('dust')===3,'platform retry charged');
  const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
  check(saved.exProfile.reforge.op===r.op&&saved.exProfile.map.paid.includes(zone)&&saved.exProfile.cargo.ravenExtra===32301,'missing entitlement');
  toggleGMMode();check(gmMode&&!exProfile.reforge&&!exProfile.cargo.ravenExtra&&!exProfile.map.paid?.length,'GM leak');
  toggleGMMode();check(!gmMode&&m6ReforgeEqual(exProfile.reforge,r)&&modal==='m6Forge','return to ordinary');
  return {zone,op:r.op,id:r.id,first:500000,ordinary:68000,extra:175000,intel:12000,reforge:52000,left:campGold(),attempts}
 });
 await page.reload();
 const after=await page.evaluate(({zone,op,id})=>{
  check(readyToSave&&exProfile.reforge.op===op&&campGold()===193000,'reload');
  const cfg=m6Config().service;
  cfg.intel=cfg.raven=cfg.reforge=false;
  check(!m6ServiceEnabled('intel')&&!m6ServiceEnabled('raven')&&!m6ServiceEnabled('reforge'),'switches');
  const kept=exProfile.reforge.choices[0];
  check(m6ReforgeChoose(0,op).ok&&!m6ReforgeChoose(1,op).ok,'retired choice');
  const item=p.bag.find(o=>o.id===id);
  check(m6ReforgeEqual(item.mods,kept)&&exMapIntelligence(exMapPreview(),zone).known&&exProfile.cargo.ravenExtra===32301,'benefits lost');
  cfg.reforge=true;
  const stale=m6ReforgeQuote(item,null),next={...replay(),time:Date.now()+55};
  const other=JSON.stringify(next);
  localStorage.setItem(SAVE_KEY,other);
  const failed=m6ReforgeBuy(stale);
  check(!failed.ok&&!readyToSave&&campGold()===193000&&!exProfile.reforge&&localStorage.getItem(SAVE_KEY)===other,'stale writer');
  return {balance:campGold(),conflict:failed.error}
 },combined);
 await page.reload();
 const readback=await page.evaluate(({id})=>{
  const offer=m6ReforgeQuote(p.bag.find(o=>o.id===id),null);
  const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
  let written=false,fault=false;
  try{
   Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(k===SAVE_KEY)written=true};
   Storage.prototype.getItem=function(k){if(k===SAVE_KEY&&written&&!fault){fault=true;throw Error('readback interrupted')}return get.call(this,k)};
   const result=m6ReforgeBuy(offer);
   check(!result.ok&&written&&fault&&!readyToSave&&!saveGame()&&!m6ReforgeBuy(offer).ok,'unverified local write');
  }finally{Storage.prototype.setItem=set;Storage.prototype.getItem=get}
  return JSON.parse(localStorage.getItem(SAVE_KEY)).exProfile.reforge.op
 },combined);
 await page.reload();
 const settled=await page.evaluate(op=>{
  check(readyToSave&&modal==='m6Forge'&&exProfile.reforge.op===op&&campGold()===141000,'unverified reload');
  check(m6ReforgeChoose(1,op).ok&&countCampItem('dust')===2,'recovered order');
  return {balance:campGold(),stones:countCampItem('dust')}
 },readback);
 return {combined,after,settled}
});
assert.equal(results.combined.left,193000);
assert.equal(results.settled.balance,141000);
const out=(process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part2')+'/services';
mkdirSync(out,{recursive:true});
writeFileSync(out+'/transactions.json',JSON.stringify(results,null,2)+'\n');
console.log('M6 transactions, simulated gamepad, GM, disabled services, stale page and readback',JSON.stringify(results));
