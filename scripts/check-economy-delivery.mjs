// T05 extended: transport, settlement, protected one-offs and deferred grants.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
const keys=await economyTest(page=>page.evaluate(()=>Object.keys(catalog)),{legacy:true});
const report=await economyTest(page=>page.evaluate(keys=>{
 const introduced=Object.keys(catalog).filter(k=>!keys.includes(k));
 check(introduced.length===37,'unexpected new items');
 empty();
 const silhouettes=new Set();
 let gold=0,confirmed=0;
 for(const k of introduced){
  const obj=loot(k,0),id=obj.id,base=price(obj);
  const icon=treasureIcon(k),pixels=icon.getContext('2d').getImageData(6,6,20,20).data;
  check(pixels.some(v=>v)&&!silhouettes.has(icon.toDataURL()),'missing or duplicated icon '+k);
  silhouettes.add(icon.toDataURL());
  check(insert(obj)&&vaultTransfer(obj),'deposit '+k);
  const s=replay();
  check(s.vault.items.some(o=>o.id===id&&o.grade===obj.grade),'vault save '+k);
  restoreProgress(s);leavePanel();
  const v=vault.items.find(o=>o.id===id);
  check(vaultTransfer(v)&&price(v)===base,'withdraw '+k);
  const g=p.bag.find(o=>o.id===id);
  panel('merchant');
  if(Econ.special(k)){
   check(!sellItem(g)&&campGold()===gold,'missing protection '+k);
   confirmed++
  }
  check(sellItem(g)&&!sellItem(g)&&campGold()===(gold+=base),'single sale '+k);
  leavePanel()
 }
 check(confirmed===3,'introduced special count');
 empty();
 check(insert(loot('coin',0,120000)),'starting cash');
 const low=loot('leaf'),sword=loot('sword',3,1,2);sword.birthQuality=0;
 check(insert(sword)&&insert(low),'starting goods');
 exMapPrepare({form:'river',size:'medium',seed:340629});startExpedition();
 check(exPeddlerValue(low)===800,'buyback exceeds unit price');
 check(insert(exCargoMark(loot('leaf'),'search',1))&&low.count===2&&low.exLots.length===2,'mixed stack');
 check(!exCargoSell([low],1361)&&low.count===2&&p.gold===120000,'stale quote');
 check(exCargoSell([low],1360)&&p.gold===121360&&trip.ex.cargo.sales===1360,'peddler proceeds');
 check(exCargoValue(p.bag.filter(o=>o.key==='coin'))===680,'fresh coin split');
 const other=exCargoMark(loot('dust'),'search',1);
 check(insert(other),'shipping item');
 defeat(enemies.find(e=>e.boss));dock();
 check(exQuote().fee===0,'empty shipping');
 exDock.ids=[other.id];check(exQuote().fee===8000,'minimum fee');
 exDock.ids.push(sword.id);exDock.shipping=true;
 const quote=exQuote();
 check(quote.value===128000&&quote.fee===20480&&quote.valid,'shipping quote');
 check(exAdvance()&&p.gold===100880&&trip.ex.fees===20480,'fee charged once');
 check(replay().trip.ex.shipped.length===2&&vault.items.some(o=>o.id===sword.id),'shipment not saved');
 empty();
 for(const [list,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
  while(locate(list,{w:1,h:1,turned:false},w,h))check(insert(loot('uGreedRing',4,1,2),list,w,h),'fill')
 }
 startBossRush();bossRush.elapsed=42;exitBossRush(true);
 const held=vault.abyssPending;
 check(held.length===3&&held[0].count===120000&&rushResult.pending===3,'lost rush reward');
 const restored=replay();restoreProgress(restored);leavePanel();
 p.bag.length=0;deliverPendingAbyss();deliverPendingAbyss();
 check(!vault.abyssPending.length&&campGold()===120000&&p.bag.length===3,'duplicate or missing pending');
 return {storedAndSold:introduced.length,icons:silhouettes.size,confirmed,coins:gold,mixedSale:1360,fresh:680,shipping:quote.fee,deferred:held.length}
},keys));
assert.equal(report.storedAndSold,37);
console.log('T05 delivery',report);
