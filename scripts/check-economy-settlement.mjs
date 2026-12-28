// C3 M3.4 / T10. Check immutable trip receipts against independent ledger examples.
// The river search uses a real generated drop. Other cases inject test goods.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const shots=process.argv.includes('--shots'),folder='../docs/reviews/C3-M3';
if(shots)mkdirSync(folder,{recursive:true});

import {beforeM5Test} from './m5-fixture.mjs';
for(const historical of [true,false])for(const touch of [false,true]){
 const result=await (historical?beforeM5Test:economyTest)(async page=>{
  const capture=async name=>{
   if(shots&&!historical)await page.screenshot({path:folder+'/settlement-'+name+'-'+(touch?'touch':'desktop')+'.png',animations:'disabled'})
  };
  const click=async action=>{
   const el=page.locator('#panel [data-do="'+action+'"]');
   if(touch)await el.tap();else await el.click()
  };
  const stage=async()=>page.evaluate(()=>{
   window.beginLedger=(cash=0,order='',full=false,tier=0)=>{
    empty();story.ravenHalfUsed=true;exProfile.cargo.pick=order;
    unlockedWorldTier=worldTierChoice=tier;
    if(cash)check(insert(loot('coin',0,cash)),'initial wallet');
    if(full)for(let y=0;y<vaultRows();y++)for(let x=0;x<VW;x++)vault.items.push({...loot('ring'),gx:x,gy:y});
    exMapPrepare({size:'small',form:'river',seed:340629});
    startExpedition();
    check(trip.ex?.ledgerVersion===1&&trip.ex.start===cash&&worldTier===tier,'incorrect starting value '+saveError)
   };
   window.takeLedger=(key,count=1,secure=false)=>{
    const o=exCargoMark(loot(key,0,count),'search',1);
    check(secure?insert(o,safe.items,exCargoSafeWidth(),safeRows()):insert(o),'no space '+key);
    return o
   };
   window.defeatBoss=()=>defeat(enemies.find(e=>e.boss));
   window.shipLedger=o=>{
    defeatBoss();dock();exAction('ex-ship');exAction('ex-pick-'+o.id);
    check(exQuote().fee===16000&&exQuote().value===100000,'shipment preview');
    exAction('ex-deep');
    check(cycle===2&&trip.ex.spent===1&&trip.ex.fees===16000,'night change')
   };
   window.invalidReport=change=>{
    const s=snapshot();s.exProfile=structuredClone(s.exProfile);
    change(s.exProfile.last);
    try{decodeProgress(JSON.stringify(s))}catch{return true}
    return false
   }
  });
  await stage();
  // Real site, real first-search timings and pickup. No directional override.
  const natural=await page.evaluate(()=>{
   empty();exMapPrepare({size:'medium',form:'river',seed:340635});startExpedition();
   const box=chests.find(b=>b.exPlace==='plot-6'),t=trip.ex.treasureLog.find(o=>o.tag==='plot-6');
   check(box&&t?.key==='exBogAmbergris'&&!t.seen&&!t.taken,'missing natural treasure');
   visit(box);uncover();exSearchBegin(box);
   for(let i=0;i<box.total&&!box.searched;i++)exSearchTick(12);
   check(t.seen&&!t.taken,'missing reveal');
   exScanTake();exSearchStop();check(t.taken&&p.bag.some(o=>o.id===t.id),'take');
   restoreProgress(replay());leavePanel();dock();exAction('ex-home');
   const r=exProfile.last,q=r.treasures;
   check(!exRetry&&r.searched===1&&q.kept===1&&q.keptValue===188000&&q.keptCells===4,'natural receipt');
   check(q.removedInitialValue===t.removedValue&&q.removedCells===t.removedCells&&q.placedValue===188000,'pre-search comparison');
   check(r.lootVal===194000&&r.net===194000&&!r.cashDelta&&exProfile.returned.includes('exBogAmbergris'),'physical value');
   return r.lootVal
  });
  await capture('natural');
  await page.evaluate(()=>{
   // Leaving before identification must not reveal the hidden item on the receipt.
   empty();exMapPrepare({size:'medium',form:'river',seed:340635});startExpedition();
   check(trip.ex.treasureLog.length===1,'expected an unopened special slot');
   dock();exAction('ex-home');
   const r=exProfile.last;
   check(r.treasures.unseen===1&&!r.lootVal&&!r.highlight&&!el('panel').textContent.includes(catalog.exBogAmbergris[1])&&
    !exProfile.returned.includes('exBogAmbergris'),'unopened loot leaked');
   empty();check(insert(loot('coin',0,20000))&&insert(loot('ore',0,2)),'mixed inputs');
   exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
   takeLedger('ore');const stack=p.bag.find(o=>o.key==='ore');
   check(stack.count===3,'mixed stack');defeatBoss();dock();
   exAction('ex-ship');exAction('ex-pick-'+stack.id);exAction('ex-deep');
   check(cycle===2&&p.gold===12000&&trip.ex.shipped[0].fresh===800,'fresh amount');
   dock();exAction('ex-home');
   const mixed=exProfile.last;
   check(!exRetry&&mixed.lootVal===800&&mixed.net===-7200&&mixed.cashDelta===-8000&&mixed.shipped[0].value===2400&&
    el('panel').querySelector('.exLedger').textContent.includes('800 金　·　已寄送'),'mixed shipment counted as all new')
  });
  await page.evaluate(()=>{
   beginLedger(300000);
   // Consume 44,000 before paying the actual 16,000 shipping fee.
   check(spend(44000,false),'field expense');exCargoPurchase(44000);
   shipLedger(takeLedger('chess'));
   check(p.gold===240000&&vault.items.filter(o=>o.key==='chess').length===1,'shipment duplicated');
   restoreProgress(replay());leavePanel();
   takeLedger('chess');takeLedger('chess');defeatBoss();dock()
  });
  await click('ex-home');
  const summary=await page.evaluate(()=>{
   const r=exProfile.last;
   check(home&&!exRetry&&r.ledgerVersion===1&&el('weaponUnlock').hidden,'not settled or unlock message covers headline');
   exAction('ex-home');check(!exFinish(true,'duplicate')&&chronicle.runs===1&&r.id===exProfile.last.id,'double payment');
   check(story.ravenHalfUsed&&r.purchases===44000&&r.fees===16000&&r.credited===18000&&campGold()===258000,'credits');
   check(r.shipped.length===1&&r.shipped[0].value===100000&&r.shipped[0].fresh===100000&&r.redeemed===1,'shipped goods');
   check(chronicle.bestLoot===320000&&exProfile.bestNet===260000&&r.highlight==='record','personal best');
   for(const mutate of [
    q=>q.cashDelta++,q=>q.reward++,q=>q.lootVal++,q=>q.retained[0].value++,q=>q.shipped[0].fresh--,
    q=>q.rewards[0].pending=true,q=>q.lost.push(q.retained[0]),q=>q.retained[0].itemId=q.shipped[0].itemId
   ])check(invalidReport(mutate),'malformed ledger accepted '+mutate);
   return [r.start,r.value,r.reward,r.end,r.net,r.lootVal,r.cashDelta]
  });
  assert.deepEqual(summary,[300000,440000,20000,560000,260000,320000,-42000]);
  await capture('balance');
  await page.reload();await stage();
  await page.evaluate(()=>{
   check(readyToSave&&home&&campGold()===258000&&exProfile.last?.net===260000&&chronicle.extracts===1,'reload');
   exAction('ex-review');
   check(el('panel').textContent.includes('-42,000')&&el('panel').querySelectorAll('.exHighlight').length===1,'replay display');
   gpSetFocus(el('panel').querySelector('[data-do="ex-again"]'));
   gpEnsureFocus().click();exAction('ex-again');
   check(!home&&trip.id>exProfile.last.id&&!trip.ex.shipped.length&&story.ravenHalfUsed,'gamepad restart');
   check(trip.ex.start===440000,'bank counted as carried')
  });
  const death=await page.evaluate(()=>{
   beginLedger(120000,'ore');safe.level=2;
   shipLedger(takeLedger('chess'));
   takeLedger('chess',1,true);takeLedger('ore',2);
   defeatBoss();check(exCargoProgress().done,'ore not ready');
   const put=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){if(key===SAVE_KEY)throw Error('quota');return put.call(this,key,value)};
   try{lastHit='狼王';p.hp=0;endRun(false);check(exRetry&&modal==='summary','retry not offered')}
   finally{Storage.prototype.setItem=put}
   const r=exProfile.last;
   leavePanel();exAction('ex-again');
   check(home&&exRetry&&modal==='summary','retry bypassed');
   exAction('ex-retry');exAction('ex-retry');
   check(!exRetry&&chronicle.deaths===1&&chronicle.extracts===0&&exProfile.last.id===r.id,'death duplicated');
   check(r.result==='death'&&!r.highlight&&!r.reward&&!r.redeemed&&r.earned===2&&!exProfile.cargo.pending,'death paid');
   if(r.riskVersion===1){
    check(r.retained.length===2&&r.retained.some(o=>o.where==='保险匣')&&r.shipped.length===1&&campGold()===104000,'M5 retained money');
    check(r.loss===1600&&r.lost.length===1&&r.lost[0].key==='ore'&&!r.held.length&&r.fees===16000&&!r.orderValue,'M5 lost goods')
   }else{
    check(r.retained.length===1&&r.retained[0].where==='保险匣'&&r.shipped.length===1&&!campGold(),'custody');
    check(r.loss===105600&&r.lost.length===2&&r.fees===16000&&!r.orderValue,'loss should count wallet and two ore');
   }
   check(exProfile.returned.includes('chess')&&chronicle.bestLoot===0,'death incorrectly counted as extraction');
   return [r.loss,r.net,r.lootVal,r.cashDelta]
  });
  assert.deepEqual(death,historical?[105600,80000,200000,-120000]:[1600,184000,200000,-16000]);
  const deathLayer=page.locator('#b35Death');
  if(await deathLayer.count()){
   await deathLayer.dispatchEvent('pointerdown');
   assert.equal(await deathLayer.count(),0)
  }
  await capture('death');
  const pending=await page.evaluate(()=>{
   beginLedger(0,'ore',true);takeLedger('ore',2);defeatBoss();dock();exAction('ex-home');
   const r=exProfile.last,id=r.id;
   check(!exRetry&&r.orderGold===45000&&r.orderValue===47000&&r.reward===67000&&r.lootVal===68600,'contract value');
   check(!r.cashDelta&&!campGold()&&r.rewards.every(o=>o.pending)&&exProfile.pending.length===2,'pending is not cash');
   restoreProgress(replay());leavePanel();
   check(exCargoClaim()&&!exCargoClaim()&&campGold()===45000,'duplicate contract');
   exClaim();check(exProfile.pending.length===2,'full vault');
   vault.items.length=0;exClaim();exClaim();
   check(campGold()===63000&&!exProfile.pending.length&&exProfile.last.id===id&&!exProfile.last.cashDelta,'claim rewritten');
   const restored=replay();
   check(restored.exProfile.last.lootVal===68600&&restored.story.ravenHalfUsed,'changed rewards after claim');
   return [r.orderValue,r.reward,r.lootVal,campGold()]
  });
  const low=await page.evaluate(()=>{
   beginLedger(120000);check(spend(20000,false),'spend');
   const wallet=p.bag.find(o=>o.key==='coin');
   panel('inventory');selected=wallet;command('dropItem');
   const own=drops.at(-1);leavePanel();gather(own);
   check(own.gone&&p.gold===100000&&runStats().gold===0,'own coin pickup');
   dock();exAction('ex-home');
   const r=exProfile.last,txt=el('panel').textContent;
   check(!exRetry&&r.lootVal===0&&r.net===-20000&&r.cashDelta===-20000&&!r.highlight,'low trip');
   check(txt.includes('撤离成功')&&!/白跑|惨淡|一无所获/.test(txt),'negative evaluation');
   return r.net
  });
  const high=await page.evaluate(()=>{
   beginLedger(120000,'',false,1);takeLedger('exUltimateCurio');dock();exAction('ex-home');
   const r=exProfile.last,box=el('panel'),row=box.querySelector('.exIncome');
   check(!exRetry&&r.firstSpecial==='exUltimateCurio'&&r.highlight==='first'&&!r.cashDelta&&campGold()===120000,'special not cash');
   check(r.lootVal===13140000&&box.querySelectorAll('.exHighlight').length===1&&box.textContent.includes('13,140,000'),'first highlight');
   check(row.scrollWidth<=row.clientWidth+1&&box.scrollWidth<=box.clientWidth+1,'overflow');
   check(box.textContent.includes('最高价值实物')&&box.textContent.includes(catalog.exUltimateCurio[1]),'missing best goods');
   return [r.lootVal,r.highlight,row.clientWidth]
  });
  await capture('ultimate');
  // Trigger two separate input events on the same old button, then try the
  // keyboard action again after the first event has committed the report.
  await page.evaluate(()=>{
   beginLedger(0,'',false,1);exProfile.returned=['exUltimateCurio'];takeLedger('exUltimateCurio');dock();
   window.oldButton=el('panel').querySelector('[data-do="ex-home"]')
  });
  await click('ex-home');
  await page.evaluate(()=>{
   oldButton.click();exAction('ex-home');
   check(exProfile.last.highlight==='wealth'&&chronicle.extracts===1&&el('panel').querySelectorAll('.exHighlight').length===1,'wealth highlight');
   check(!exRetry&&saveGame({verify:true}),'final save')
  });
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[exProfile.last.highlight,chronicle.extracts,campGold()]),['wealth',1,0]);
  return {natural,summary,death,pending,low,high}
 },{touch});
 console.log('T10',touch?'touch':'desktop',JSON.stringify(result))
}
