// T12 · boundary routes. Uses the actual beta client in an isolated browser.
// These outcomes are directed cases, never input to an incidence estimate.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {economyTest} from './economy-fixture.mjs';

import {beforeM5Test} from './m5-fixture.mjs';
const report={};
const run=(fn,input)=>economyTest(page=>page.evaluate(fn,input));
// The threshold and automatic knife belong to the 3501 client. The new selectable relief is covered in check-m5-mercy.
report.mercy=await beforeM5Test(page=>page.evaluate(()=>{
 const giftAt=n=>{
  empty();p.gear[0]=null;check(insert(loot('coin',0,n)),'mercy funds');
  return applyBankruptcyMercy()
 };
 check(!giftAt(30000)&&giftAt(29999),'mercy threshold');
 empty();p.gear[0]=null;
 const regular=loot('knife');check(insert(regular)&&!applyBankruptcyMercy(),'mercy despite spare weapon');
 panel('merchant');check(price(regular)>0&&sellItem(regular),'ordinary knife became bound');
 empty();p.gear[0]=null;story.stage='S7';story.rebuilt.merchant=story.rebuilt.smith=true;
 const cycles=[];
 for(let i=0;i<3;i++){
  exMapPrepare({size:'small',form:'river',seed:340629+i});startExpedition();
  check(!home,'departure');
  p.hp=0;endRun(false);pendingStoryQueue=[];dialogueState=null;leavePanel();
  restoreProgress(replay());leavePanel();
  const knife=p.gear[0];
  check(knife?.key==='knife'&&!applyBankruptcyMercy()&&unequip(knife),'emergency weapon');
  panel('merchant');
  check(!sellItem(knife)&&!eligibleGoods().includes(knife)&&!exCargoPeddlerItems().includes(knife)&&!exCargoShip(knife),'mercy sold');
  check(price(knife)===0&&!Econ.quoteItem(knife).sellable&&!commitEconomySalvage([knife]),'mercy liquidation');
  check(!workItems().equipment.includes(knife)&&!workItems().salvageable.includes(knife)&&
    !bulkSalvageList('white').includes(knife),'mercy accepted at workshop');
  const normal=loot('knife');check(insert(normal),'regular knife');
  check(!commitEconomySale([normal,knife],price(normal))&&!commitEconomySalvage([normal,knife])&&p.bag.includes(normal),'partial batch');
  removeItem(p.bag,normal);leavePanel();
  cycles.push({death:chronicle.deaths,gold:campGold(),materials:campResourceCounts().mats});
  // Simulate discarding the emergency weapon. A later genuine death can
  // replace a lost blade but must not generate saleable goods.
  removeItem(p.bag,knife)
 }
 return cycles
}));
assert.deepEqual(report.mercy,[1,2,3].map(death=>({death,gold:0,materials:0})));
console.log('T12 mercy',report.mercy);

report.slots=await run(()=>{
 const out=[];
 for(const keys of [['exDaylightTree'],['exGildedArk','exRoyalFalconStaff'],['exGildedArk','exGuildScale']]){
  empty();
  for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)if(y>=4||x>=4){
   const occupied=loot('ring');check(occupied.w===1&&occupied.h===1,'blocker dimensions');
   check(insert(occupied,p.bag,BW,BH,{gx:x,gy:y}),'blocker')
  }
  const goods=keys.map(k=>loot(k));
  for(const item of goods)check(insert(item),'4x4 packing '+item.key);
  check(!locate(p.bag,loot('ring'))&&goods.every(o=>o.gx+o.w<=4&&o.gy+o.h<=4),'not packed into 4x4');
  const estimate=exValue(goods);replay();
  panel('merchant');for(const o of goods)check(sellItem(o),'liquidation '+o.key);
  out.push({keys,estimate,cash:campGold()})
 }
 return out
});
assert.deepEqual(report.slots.map(o=>[o.estimate,o.cash]),[4800000,4880000,4338000].map(v=>[v,v]));
console.log('T12 slots',report.slots.map(o=>o.cash));

report.silhouette=await economyTest(async page=>{
 const interrupted=await page.evaluate(()=>{
  empty();worldTierChoice=unlockedWorldTier=1;
  const seed=350202,m=exMapPrepare({seed,size:'medium',form:'river',prefer:7});
  startExpeditionNow();
  const site=m.sites.find(q=>q.tag==='plot-7'),b=chests.find(q=>q.exPlace===site.tag);
  check(site.z===7&&!site.rich&&site.size===4&&m.lootState.luck===0,'court seed');
  visit(b);p.foot={x:p.x,y:p.y};uncover();useNearby();
  check(exSearchState===b,'court interaction');
  exSearchTick(.17);
  check(!b.searched&&!b.revealed&&b.items.length===1,'premature identification');
  const item=b.items[0];
  check(item.w===4&&item.h===4&&!item.known&&!el('exScan').innerText.includes(item.name),'redacted outline');
  exSearchStop();check(saveGame({verify:true}),'partial save');
  return {seed,site:site.tag,id:item.id,elapsed:item.progress}
 });
 await page.reload();
 return page.evaluate(before=>{
  const b=chests.find(q=>q.exPlace===before.site),item=b.items[0];
  check(item.id===before.id&&item.progress===before.elapsed&&!item.known,'interrupted search changed');
  leavePanel();visit(b);uncover();useNearby();exSearchTick(12);
  check(item.known&&item.key==='exLastKingsThrone'&&b.searched,'throne was rerolled');
  const byZone=Array.from({length:9},(_,zone)=>{
   const {rare,large}=exTreasurePlan({source:'normal',zone,kind:'treasure',size:4,tier:1,luck:0,credit:0});
   const silhouette=[...rare,...large].filter(o=>o.w===4&&o.h===4);
   const shape=silhouette.reduce((n,o)=>n+o.prob,0),throne=silhouette.find(o=>o.key==='exLastKingsThrone')?.prob||0;
   return {zone,shape,throne,conditional:shape?throne/shape:0}
  });
  exSearchStop();dock();exAction('ex-home');
  check(exProfile.last.treasures.passed===1&&!exProfile.returned.includes(item.key),'left item credited');
  return {...before,byZone,interruptedByScript:1,resumedByScript:1,leftAtSite:1}
 },interrupted)
});
assert.equal(report.silhouette.elapsed,.17);
assert.equal(report.silhouette.byZone.filter(q=>q.throne>0).length,1);
const court=report.silhouette.byZone[7];
assert.ok(Math.abs(court.throne-.00451511)<1e-8);
assert.ok(Math.abs(court.conditional-.9139)<.00005);
console.log('T12 4x4',court);

// A selected *ordinary* live-site seed, no change to drops or the vault switch.
// Take the ultimate item only. Spare bottle stays in the clinic.
for(const secure of [false,true])report[secure?'safeDeath':'wealth']=await economyTest(async page=>{
 const start=await page.evaluate(secure=>{
  empty();worldTierChoice=unlockedWorldTier=1;
  const seed=350511,m=exMapPrepare({seed,size:'medium',form:'river',prefer:7});
  startExpeditionNow();
  const box=chests.find(b=>b.exPlace==='plot-6');
  check(box.exSearch.purpose==='medical'&&m.lootState.vaults.length===0,'ordinary clinic');
  visit(box);p.foot={x:p.x,y:p.y};uncover();useNearby();
  for(let i=0;i<box.total&&!box.searched;i++)exSearchTick(12);
  const o=box.items.find(q=>q.key==='exUltimateCurio');
  check(o?.known&&o.count===1&&price(o)===13140000&&exCargoSafe(o),'ultimate site');
  const [bag,w,h]=secure?[safe.items,exCargoSafeWidth(),safeRows()]:[p.bag,BW,BH];
  check(exchange(o,box.items,bag,w,h,null,box),'claim');
  exSearchStop();
  if(secure){p.hp=0;endRun(false)}else{dock();exAction('ex-home')}
  const r=exProfile.last;
  check(home&&!exRetry&&r.result===(secure?'death':'extract')&&r.lootVal===13140000&&
    r.net===13140000&&!r.cashDelta&&!campGold()&&!r.loss&&exProfile.returned.includes(o.key),'retention');
  check(saveGame({verify:true}),'ultimate save');
  return {seed,receipt:r.result,net:r.net,available:campGold(),id:o.id}
 },secure);
 await page.reload();
 const state=await page.evaluate(({start,secure})=>{
  check(home&&!campGold()&&exProfile.last.net===start.net,'ultimate reload');
  const held=(secure?safe.items:p.bag).find(q=>q.id===start.id&&q.key==='exUltimateCurio');
  check(held,'ultimate missing');
  if(secure)return {retained:held.key};
  pendingStoryQueue=[];dialogueState=null;leavePanel();
  panel('merchant');
  check(!eligibleGoods().includes(held)&&!sellItem(held)&&!campGold(),'no separate confirmation');
  check(sellItem(held)&&!sellItem(held)&&campGold()===13140000,'wrong ultimate sale');
  leavePanel();
  const afterSale=campGold();
  const totals={mats:0,dust:0,erodeCore:0,nightCore:0},give=(k,n)=>{
   if(!n)return;
   check(giveCampItem(loot(k,0,n)),'resource fixture '+k);
  };
  // Only the materials are supplied by this directed fixture. Do not grant
  // free gold, turn in any gifts, or bypass either transaction's debit logic.
  const gates=(mats,dust,core,coreN)=>{
   totals.mats+=mats;totals.dust+=dust;
   give('ingot',mats);give('dust',dust);
   if(core){totals[core]+=coreN;give(core,coreN)}
  };
  const npc=[];
  for(const k of REBUILD_KEYS){
   const req=DB.get('npc_rebuild',DB.byCode('npc_base',k).id),before=campGold();
   rebuildTarget=k;contributeRebuild(k,'gold');
   check(!story.rebuilt[k]&&before-campGold()===req.gold*1000,'paid gold did not leave material gate '+k);
   gates(req.mats,req.dust);
   contributeRebuild(k);
   check(story.rebuilt[k]&&before-campGold()===req.gold*1000,'rebuild '+k);
   npc.push([k,before-campGold()]);
   pendingStoryQueue=[];dialogueState=null;leavePanel()
  }
  const afterNpcs=campGold();
  check(afterNpcs===12220000&&rebuiltCount()===10,'ten NPC costs');
  // A free gift from the smith is not a gold discount.
  const facilities=[];
  for(const k of Object.keys(camp)){
   const fees=[];
   for(let i=0;i<5;i++){
    const before=campGold(),req=campCosts[i];
    upgradeCampFacility(k);
    check(campGold()===before&&camp[k]===i,'material gate bypass '+k);
    gates(req.mats,req.dust,req.core,req.coreN);
    upgradeCampFacility(k);
    check(camp[k]===i+1&&before-campGold()===[88000,198000,374000,616000,990000][i],'upgrade '+k);
    fees.push(before-campGold())
   }
   facilities.push([k,fees])
  }
  check(campTotalLevel()===25&&campGold()===890000&&exProfile.returned.includes(held.key),'extreme buying power');
  check(saveGame({verify:true}),'final save');
  return {afterSale,npc,afterNpcs,facilities,remaining:campGold(),grossMaterials:totals}
 },{start,secure});
 if(!secure){
  await page.reload();
  await page.evaluate(()=>{
   check(campTotalLevel()===25&&campGold()===890000&&rebuiltCount()===10&&
    !p.bag.some(o=>o.key==='exUltimateCurio')&&exProfile.returned.includes('exUltimateCurio'),'final reload')
  })
 }
 console.log('T12',start.receipt,start.net,state.remaining??state.retained);
 return {...start,...state}
});

// Search the entire small map, including the locked box. Record each reveal
// before a loose pickup is removed or merged into a stack.
report.noLegend=await run(()=>{
 const seed=340833;
 let state=seed;
 Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 empty();const m=exMapPrepare({seed,size:'small',form:'river'});startExpeditionNow();
 const grades=[0,0,0,0,0],boxes=chests.slice().sort((a,b)=>Number(a.exSearch.locked)-Number(b.exSearch.locked));
 const discover=exSearchDiscover,trace=[];
 exSearchDiscover=(box,o)=>{
  grades[o.grade]++;trace.push([box.exPlace,o.key,o.grade]);return discover(box,o)
 };
 for(const b of boxes){
  visit(b);p.foot={x:p.x,y:p.y};uncover();exSearchBegin(b);
  for(let k=0;k<b.total&&!b.searched;k++)exSearchTick(10);
  check(b.searched,'unsearched site '+b.exPlace);
  exScanTake();exSearchStop();
 }
 exSearchDiscover=discover;
 check(!trip.ex.treasureLog.length&&m.sites.length===boxes.length&&trace.length===boxes.reduce((s,b)=>s+b.total,0),'missing reveal');
 check(!grades[3]&&!grades[4],'legendary or mythic item');
 dock();exAction('ex-home');
 const receipt=exProfile.last;
 return {seed,sites:m.sites.length,grades,cash:campGold(),newValue:receipt.lootVal,net:receipt.net,trace}
});
assert.deepEqual(report.noLegend.grades,[9,3,5,0,0]);
assert.equal(report.noLegend.cash,18000);
console.log('T12 no legendary drops',report.noLegend.sites,report.noLegend.grades,report.noLegend.net);

report.workshop=await run(()=>{
 const provide=(k,n=1,g=0,t=0)=>{
  const obj=loot(k,g,n,t);check(insert(obj),'workshop fixture '+k);return obj
 };
 const study=[];
 for(const forge of [0,5]){
  empty();unlockedWorldTier=2;camp.forge=forge;
  const spent=[];
  provide('coin',3000000);
  const weapon=provide('sword',1,4,1),initial=price(weapon);
  const choose=mode=>{
   smithTab=mode;chosenGear=weapon;forgeResult=null;
   modal=mode==='temper'?'smith':'enchanter'
  };
  choose('ascend');smithAction();check(campGold()===3000000&&weapon.tier===1,'ascend without materials');
  provide('nightCore',2);
  const pay=(title,expect,fn=smithAction)=>{
   const before=campGold();fn();
   const actual=before-campGold();check(actual===expect,title+' '+actual+' != '+expect);spent.push([title,actual])
  };
  pay('ascend',forge?215000:286000);
  check(weapon.tier===2&&!countCampItem('nightCore'),'ascend debit');
  const advanced=price(weapon);
  provide('dust',48);provide('nightCore',3);provide('erodeCore',2);
  const steps=forge?[15000,30000,45000,60000,75000,111000,147000,183000,219000]:
    [20000,40000,60000,80000,100000,148000,196000,244000,292000];
  for(const [i,fee] of steps.entries()){
   choose('temper');pay('temper+'+(i+1),fee);check(weapon.plus===i+1,'missed tempering step')
  }
  check(countCampItem('dust')===3&&countCampItem('erodeCore')===0&&countCampItem('nightCore')===1,'temper materials');
  choose('reforge');reforgeLocks.clear();pay('reroll',forge?20000:26000);
  choose('reforge');reforgeLocks.add(1);pay('locked reroll',forge?43000:57000);
  reforgeLocks.clear();check(!countCampItem('dust'),'reforge materials');
  const before=weapon.mythicMod;
  choose('reforge');panel('enchanter');chosenGear=weapon;renderSmith();
  pay('mythic reroll',72000,()=>{
   el('panel').querySelector('[data-work="rerollMythic"]').click();
   el('panel').querySelector('[data-work="uw-confirm"]').click()
  });
  check(before!==weapon.mythicMod&&!countCampItem('nightCore'),'mythic reroll');
  check(price(weapon)===advanced&&advanced-initial<spent[0][1],'post-upgrade arbitrage');
  study.push({forge,spent,total:3000000-campGold(),materials:{dust:48,erodeCore:2,nightCore:5},initial,advanced})
 }
 return study
});
console.log('T12 workshop',report.workshop.map(q=>q.total));

report.market=await run(()=>{
 const summary=[];
 for(const wt of [0,1,2])for(const full of [false,true]){
  empty();unlockedWorldTier=wt;
  discoveredRelics=full?Object.keys(relicInfo):[];
  const off=DB.byCode('raven_offer','box_relic'),cost=off.gold*1000;
  const rows=exCargoRavenChoices(off),sum=rows.reduce((s,o)=>s+o.weight,0);
  const raw=[48,36,16].slice(0,rows.length),rawSum=raw.reduce((a,b)=>a+b,0);
  let expected=0,unadjusted=0,gainChance=0,draws=[];
  for(const [i,c] of rows.entries()){
   const odds=c.weight/sum;
   for(const key of c.keys){
    const item=loot(key),proceeds=price(item),prob=odds/c.keys.length;
    check(!Econ.special(key)&&item.kind==='relic'&&item.grade===c.grade,'forbidden pool');
    expected+=prob*proceeds;unadjusted+=proceeds*raw[i]/rawSum/c.keys.length;
    if(proceeds>cost)gainChance+=prob;
    draws.push({proceeds,prob})
   }
  }
  draws.sort((a,b)=>a.proceeds-b.proceeds);
  let share=0;const median=draws.find(x=>(share+=x.prob)>=.5).proceeds;
  check(cost===150000&&expected<=cost/1.1+1e-6&&unadjusted>cost,'regular box has positive EV');
  summary.push({tier:wt+1,full,fullPrice:cost,median,unadjusted,expected,firstNet:expected-75000,repeatNet:expected-cost,
   gainChance,keepRawMinPrice:Math.ceil(unadjusted*1.1-1e-7),gradePct:rows.map(o=>+(o.weight*100/sum).toFixed(2))})
 }
 // A positive EV intro offer may only be used once even after a reload.
 empty();unlockedWorldTier=2;story.ravenPresent=true;story.ravenHalfUsed=false;
 check(insert(loot('coin',0,500000)),'test funds');
 const off=DB.byCode('raven_offer','box_relic');
 panel('raven');buyRavenOffer(off.id);
 check(story.ravenHalfUsed&&exCargoRavenSold(off)&&campGold()===425000,'first discount');
 restoreProgress(replay());leavePanel();panel('raven');buyRavenOffer(off.id);
 check(exCargoRavenSold(off)&&campGold()===425000,'reload refreshed sold stock');
 return summary
});
assert.deepEqual(report.market.filter(q=>q.full).map(q=>q.keepRawMinPrice),[248353,391891,391891]);
console.log('T12 black market',report.market.map(q=>[q.tier,q.full,q.median,Math.round(q.repeatNet)]));
if(process.argv.includes('--report')){
 const out='../docs/reviews/C3-M4';
 mkdirSync(out,{recursive:true});
 writeFileSync(out+'/choices.json',JSON.stringify(report,null,2)+'\n')
}
