// G16. Both transactions run against the local game reader and disposable
// storage, including rejected writes, malformed saves and actual page reload.
import assert from 'node:assert/strict';
import {m6Test} from './m6-fixture.mjs';

function installRejectWrite(){
 window.rejectWrite=fn=>{
  const set=Storage.prototype.setItem;
  let writes=0;
  try{
   Storage.prototype.setItem=function(key,v){
    if(key===SAVE_KEY){writes++;throw Error('Injected failure')}
    return set.call(this,key,v)
   };
   const result=fn();
   check(!result.ok&&writes===1,'expected rejected local transaction '+JSON.stringify(result))
  }finally{Storage.prototype.setItem=set}
 }
}
await m6Test(async page=>{
 await page.addInitScript(installRejectWrite);
 await page.evaluate(installRejectWrite);
 const prices=await page.evaluate(()=>{
  empty();camp.forge=0;
  const cfg=m6Config().service;
  const item=loot('sword',3),two=loot('boots',2),one=loot('ring',1);
  for(const o of [item,two,one])check(insert(o),'add gear');
  check(!m6ReforgeQuote(one,null).ok&&!m6ReforgeQuote(two,1).ok,'insufficient affixes');
  check(!m6ReforgeQuote(item,0).ok&&!m6ReforgeQuote(item,3).ok&&
   !m6ReforgeQuote(item,new Set([1,2])).ok,'invalid lock');
  const denied=m6ReforgeQuote(item,null);
  check(!denied.ok&&denied.after===-52000&&!m6ReforgeBuy(denied).ok,'insufficient cash');
  check(insert(loot('coin',0,300000)),'wallet');
  const dust=m6ReforgeQuote(item,null);
  check(!dust.ok&&dust.stones===0&&!m6ReforgeBuy(dust).ok,'missing dust');
  check(insert(loot('dust',0,1)),'single stone');
  check(!m6ReforgeQuote(item,1).ok&&m6ReforgeQuote(two,null).ok,'second stone required');
  check(insert(loot('dust',0,4)),'materials');
  item.mercy=true;check(!m6ReforgeQuote(item,null).ok,'mercy item');delete item.mercy;
  check(!m6ReforgeQuote(structuredClone(item),null).ok,'detached item');
  const free=m6ReforgeQuote(item,null),locked=m6ReforgeQuote(item,new Set([2]));
  check(free.ok&&free.gold===52000&&free.dust===1&&free.change.join()==='1,2'&&free.after===248000,'ordinary fees');
  check(locked.ok&&locked.gold===114000&&locked.dust===2&&locked.change.join()==='1'&&locked.after===186000,'locked fees');
  const forged=m6ReforgeQuote(two,null);forged.gold=1;
  check(!m6ReforgeBuy(forged).ok,'changed quote');
  cfg.reforge=false;
  check(!m6ReforgeQuote(item,null).ok&&!m6ReforgeBuy(free).ok,'disabled service');
  cfg.reforge=true;
  camp.forge=3;
  check(!m6ReforgeBuy(locked).ok,'stale discount');
  const discount=m6ReforgeQuote(item,null),discountLock=m6ReforgeQuote(item,1);
  check(discount.gold===44000&&discountLock.gold===96000,'discounted rounding');
  cfg.advancedReforgeBp=15000;
  check(!m6ReforgeBuy(discount).ok&&campGold()===300000&&countCampItem('dust')===5,'stale multiplier');
  const low=m6ReforgeQuote(two,null);
  check(low.ok&&low.gold===33000&&low.dust===1,'low tier');
  const paid=m6ReforgeBuy(low);
  check(paid.ok&&campGold()===267000&&countCampItem('dust')===4,'discounted payment '+paid.error);
  const current=exProfile.reforge;
  check(current.location==='bag'&&current.choices.every(c=>c.length===2),'bag ownership');
  check(!equip(two)&&!commitEconomySale([two],price(two))&&!commitEconomySalvage([item,two])&&
   p.bag.includes(two)&&p.bag.includes(item)&&campGold()===267000,'pending item ownership lock');
  cfg.advancedReforgeBp=20000;
  check(m6ReforgeChoose(0).ok&&JSON.stringify(two.mods)===JSON.stringify(current.choices[0]),'apply A');
  return [free.gold,locked.gold,discount.gold,discountLock.gold,low.gold]
 });
 assert.deepEqual(prices,[52000,114000,44000,96000,33000]);
 const paid=await page.evaluate(()=>{
  empty();camp.forge=0;
  const gear=loot('sword',4,1,2);
  gear.runes=['runeGreed','runeAegis'];setTemper(gear,6);
  const fourth=Object.keys(affixDefs).find(k=>!gear.mods.some(m=>m.key===k));
  gear.mods.push(makeAffixObj(fourth,gear.grade,gear.tier));
  gear.mods[2].stars=2;updateMod(gear.mods[2]);syncLegacyMods(gear);
  check(insert(gear)&&equip(gear),'equip');
  check(insert(loot('coin',0,14000))&&insert(loot('coin',0,100000),vault.items,VW,vaultRows()),'split cash');
  check(insert(loot('dust',0,1))&&insert(loot('dust',0,1),vault.items,VW,vaultRows()),'split stones');
  check(saveGame({forceDisk:true}),'fixture '+saveError);
  const disk=localStorage.getItem(SAVE_KEY),state=()=>JSON.stringify([p.bag,p.gear,vault.items,serial,p.hp,exProfile]);
  const before=state(),priceBefore=price(gear);
  const old=m6ReforgeQuote(gear,1);
  rejectWrite(()=>m6ReforgeBuy(old));
  check(state()===before&&localStorage.getItem(SAVE_KEY)===disk&&gear===p.gear[0]&&!m6ReforgeBuy(old).ok,'first rollback');
  const quote=m6ReforgeQuote(gear,1),other=m6ReforgeQuote(gear,2);
  const ok=m6ReforgeBuy(quote);
  check(ok.ok&&!m6ReforgeBuy(quote).ok&&!m6ReforgeBuy(other).ok,'pay exactly once '+ok.error);
  const r=exProfile.reforge;
  check(!campGold()&&!countCampItem('dust')&&r.gold===114000&&r.dust===2&&r.location==='gear','deducted');
  check(r.choices.length===2&&r.choices[0]!==r.choices[1]&&r.choices.every(c=>c.length===4&&
   [0,1,3].every(i=>JSON.stringify(c[i])===JSON.stringify(gear.mods[i]))&&
   new Set(c.map(m=>m.key)).size===4&&c[2].stars===2&&!c[2].native),'choice slots');
  check(JSON.stringify(r.original)===JSON.stringify(gear)&&price(gear)===priceBefore,'source changed');
  const saved=localStorage.getItem(SAVE_KEY);
  check(JSON.stringify(JSON.parse(saved).exProfile.reforge)===JSON.stringify(r),'not durable');
  let bad=0;
  for(const mutate of [
   (r,s)=>s.version=31,(r,s)=>s.home=false,r=>r.op=r.id,r=>r.location='bag',r=>r.id++,
   r=>r.gold++,r=>r.dust++,r=>{r.bp=10000;r.gold=57000},r=>r.lock=0,r=>r.lock=[1,2],r=>r.original.birthQuality=.123456789,
   (r,s)=>s.hero.gear[0]=null,(r,s)=>s.hero.gear[0].runes.pop(),r=>r.choices.length=1,
   r=>r.choices[0].pop(),r=>r.choices[1][0].value++,r=>r.choices[1][1].roll=.87,
   r=>r.choices[1][3].name='changed',r=>r.choices[0][2].key=r.choices[0][0].key,
   r=>r.choices[0][2].key='invalid',r=>r.choices[0][2].value+=.05,
   r=>r.choices[0][2].stars=1,r=>r.choices[0][2].native=true,r=>r.choices[0][2].unstarred=100
  ]){
   const sample=JSON.parse(saved);mutate(sample.exProfile.reforge,sample);
   let rejected=false;try{decodeProgress(JSON.stringify(sample))}catch{rejected=true}
   check(rejected,'invalid pending '+bad);bad++
  }
  check(!m6ReforgeChoose(-1).ok&&!m6ReforgeChoose(2).ok&&!m6ReforgeChoose([0,1]).ok&&
   !m6ReforgeChoose(0,r.op+1).ok&&!m6ReforgeQuote(gear,null).ok,'invalid choice or replaced pending');
  check(localStorage.getItem(SAVE_KEY)===saved,'bad saves touched disk');
  return {r,priceBefore,bad}
 });
 await page.reload();
 const chosen=await page.evaluate(({r,priceBefore})=>{
  // Restoring a removed property may change its enumeration order.
  const gear=p.gear[0],state=()=>JSON.stringify([p.bag,p.gear,vault.items,serial,p.hp,Object.entries(exProfile).sort()]);
  check(JSON.stringify(r)===JSON.stringify(exProfile.reforge)&&!campGold()&&!countCampItem('dust'),'paid reload');
  check(!unequip(gear)&&!startExpedition()&&!startBossRush()&&!startAbyss(1)&&home&&
   JSON.stringify(exProfile.reforge)===JSON.stringify(r)&&modal==='m6Forge','pending equipment or departure lock');
  const saved=localStorage.getItem(SAVE_KEY),before=state();
  rejectWrite(()=>m6ReforgeChoose(1,r.op));
  check(state()===before&&localStorage.getItem(SAVE_KEY)===saved&&gear===p.gear[0],'second rollback');
  const cfg=m6Config().service;
  cfg.reforge=false;cfg.advancedReforgeBp=15000;
  const result=m6ReforgeChoose(1,r.op);
  check(result.ok&&!m6ReforgeChoose(0).ok&&!exProfile.reforge,'disabled resume '+result.error);
  check(gear.mod===gear.mods[0]&&gear.mod2===gear.mods[1],'legacy fields');
  const expected=structuredClone(r.original);expected.mods=r.choices[1];syncLegacyMods(expected);
  check(JSON.stringify(gear)===JSON.stringify(expected)&&price(gear)===priceBefore,'modified outside chosen slots');
  check(!campGold()&&!countCampItem('dust')&&!JSON.parse(localStorage.getItem(SAVE_KEY)).exProfile.reforge,'choice charged again');
  return gear
 },paid);
 await page.reload();
 await page.evaluate(chosen=>{
  check(!exProfile.reforge&&JSON.stringify(p.gear[0])===JSON.stringify(chosen)&&!m6ReforgeChoose(1).ok,'double commit on reload')
 },chosen);
 const more=await page.evaluate(()=>{
  empty();camp.forge=0;
  const item=loot('mail',3);
  check(insert(item,vault.items,VW,vaultRows())&&insert(loot('coin',0,200000))&&insert(loot('dust',0,3)),'vault case');
  const quote=m6ReforgeQuote(item,2),rand=Math.random;
  try{Math.random=()=>.2;check(m6ReforgeBuy(quote).ok,'vault purchase')}finally{Math.random=rand}
  const r=exProfile.reforge;
  check(r.location==='vault'&&JSON.stringify(r.choices[0])===JSON.stringify(r.choices[1]),'identical options allowed');
  check(m6ReforgeChoose(0).ok&&campGold()===86000&&countCampItem('dust')===1,'vault choice');
  const blade=loot('sword',2);
  if(blade.mods[0].key==='maxHpPct')blade.mods[0]={...makeAffixObj(Object.keys(affixDefs).find(k=>k!=='maxHpPct'),2,0),native:true};
  blade.mods[1]=makeAffixObj('maxHpPct',2,0);syncLegacyMods(blade);
  check(insert(blade)&&equip(blade),'equip hp case');
  p.hp=stat('hp');const hp=p.hp;
  check(m6ReforgeBuy(m6ReforgeQuote(blade,null)).ok,'hp purchase '+saveError);
  const choice=exProfile.reforge.choices.findIndex(c=>c[1].key!=='maxHpPct');
  check(choice>=0&&m6ReforgeChoose(choice).ok&&p.hp===stat('hp')&&p.hp<hp,'recalculate equipped hp');
  return {hp,after:p.hp,remaining:campGold()}
 });
 console.log('M6 G16 prices, invalid saves, choice B retained value, HP clamp',JSON.stringify({prices,invalid:paid.bad,value:paid.priceBefore,...more}))
});
