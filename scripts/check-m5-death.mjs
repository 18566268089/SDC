// C3-M5.0–2. Isolated gameplay fixtures, never a player save. Run from SDC-pages.
import assert from 'node:assert/strict';
import {m5Test,beforeM5Test} from './m5-fixture.mjs';

async function exercise(page){
 // A price preview and a blocked departure must leave no phantom expedition.
 const forecast=await page.evaluate(()=>{
  empty();safe.level=2;
  const sword=loot('sword'),spare=loot('knife'),ring=loot('ring');
  check(insert(sword)&&equip(sword)&&insert(spare)&&insert(ring,safe.items,3,2),'preview inventory');
  const before=serial,total=price(sword)+price(spare),formatted=Econ.format(total);
  panel('gate');
  const text=el('panel').querySelector('.exRiskQuote')?.textContent;
  check(text?.includes(formatted)&&exDepartureQuote().rows.length===2&&serial===before,'gate amount or preview side effect');
  leavePanel();exMapPrepare({size:'small',form:'river',seed:340629});
  const raw=localStorage.getItem(SAVE_KEY),put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('quota');return put.call(this,k,v)};
  try{startExpedition()}finally{Storage.prototype.setItem=put}
  check(home&&!trip.ex&&serial===before&&localStorage.getItem(SAVE_KEY)===raw,'failed departure committed');
  check(p.gear[0]?.id===sword.id&&p.bag[0]?.id===spare.id&&safe.items[0]?.id===ring.id&&!exProfile.priest.length,'departure rollback');
  return total
 });
 // T01. Six worn items and two spare weapons. Neither a ninth item in the
 // safe at departure nor a lookalike picked up in the field may be registered.
 const start=await page.evaluate(()=>{
  empty();safe.level=2;
  for(const key of ['sword','mail','ring','helm','boots','gloves']){
   const o=loot(key);
   check(insert(o)&&equip(o),'equip '+key)
  }
  const twins=[loot('knife',2),loot('knife',2)];
  twins[0].locked=true;twins[0].runes=[Object.keys(runeDefs)[0]];
  check(twins.every(o=>insert(o))&&twins[0].birthQuality!==twins[1].birthQuality,'two distinct twins');
  const initialSafe=loot('ring'),wallet=loot('coin',0,120000);
  check(insert(initialSafe,safe.items,3,2)&&insert(wallet),'seed wallet and safe');
  const prices=[...p.gear,...twins].map(o=>[o.id,price(o)]);
  exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
  check(!home&&trip.ex.riskVersion===1,'M5 departure is missing');
  const found=exCargoMark(loot('knife',2),'search',1);
  check(insert(found)&&saveGame({forceDisk:true}),'save real field state');
  const expected=Object.fromEntries(prices);
  const checkList=x=>x.recoverable.length===8&&x.recoverable.every(q=>q.fee===expected[q.itemId]&&q.priceVersion!=null);
  const s=replay();
  check(s.version===31&&checkList(s.trip.ex),'registered gear or quote mismatch');
  for(const [name,mutate] of Object.entries({
   duplicate:rows=>rows.push({...rows[0]}),
   range:rows=>rows[0].itemId=s.serial,
   found:rows=>Object.assign(rows[0],{itemId:found.id,fee:price(found)}),
   initialSafe:rows=>Object.assign(rows[0],{itemId:initialSafe.id,fee:price(initialSafe)}),
   fee:rows=>rows[0].fee=-1
  })){
   const bad=structuredClone(s);mutate(bad.trip.ex.recoverable);
   let rejected=false;
   try{decodeProgress(JSON.stringify(bad))}catch{rejected=true}
   check(rejected,'accepted invalid recovery row '+name)
  }
  return {prices,twins:twins.map(o=>o.id),rune:twins[0].runes[0],initialSafe:initialSafe.id,found:found.id}
 });
 await page.reload();
 const first=await page.evaluate(({prices,twins,rune,initialSafe,found})=>{
  // T02, T10. Swap twice, two night changes, protect an original in the safe,
  // take out the initially safe ring, and die wearing a fresh weapon.
  const get=id=>exItems().find(o=>o.id===id);
  const registered=()=>trip.ex.recoverable.map(q=>q.itemId).sort((a,b)=>a-b).join();
  const ids=prices.map(([id])=>id).sort((a,b)=>a-b).join();
  check(readyToSave&&!home&&registered()===ids,'full browser reload lost IDs');
  const ring=p.gear[2],other=get(initialSafe),original=p.gear[0];
  check(exchange(other,safe.items,p.bag,BW,BH)&&equip(other),'move initial safe item into gear');
  check(exchange(ring,p.bag,safe.items,3,2),'swap worn ring to safe');
  check(equip(get(twins[0]))&&exchange(original,p.bag,safe.items,3,2),'move original weapon to safe');
  for(let n=1;n<=2;n++){
   defeat(enemies.find(e=>e.boss));dock();exAction('ex-deep');
   restoreProgress(replay());leavePanel();
   check(cycle===n+1&&trip.ex.spent===n&&registered()===ids,'eligibility changed on night '+n);
   if(n===1)check(exchange(get(original.id),safe.items,p.bag,BW,BH)&&equip(get(twins[1])),'restore from safe')
  }
  check(equip(get(found)),'equip field weapon');
  const before=localStorage.getItem(SAVE_KEY),put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('simulated quota');return put.call(this,k,v)};
  try{p.hp=0;endRun(false)}finally{Storage.prototype.setItem=put}
  const r=exProfile.last;
  check(home&&modal==='summary'&&exRetry&&localStorage.getItem(SAVE_KEY)===before,'failure leaked uncommitted death');
  leavePanel();exAction('ex-again');check(exRetry&&home&&modal==='summary','bypassed retry');
  exAction('ex-retry');exAction('ex-retry');
  check(!exRetry&&chronicle.deaths===1&&!chronicle.extracts&&!exFinish(false,'duplicate'),'double settlement');
  const eligible=prices.filter(([id])=>id!==ring.id),held=eligible.reduce((n,[,fee])=>n+fee,0);
  check(r.riskVersion===1&&r.held.length===7&&exProfile.priest.length===7&&r.heldValue===held,'held summary');
  const report=el('panel').querySelector('.exLedger')?.textContent;
  check(report?.includes(Econ.format(held))&&report.includes(Econ.format(r.gold))&&
   report.includes(Econ.format(r.loss))&&!report.includes('保住原装'),'wrong receipt header');
  for(const [id,fee] of eligible){
   const q=exProfile.priest.find(q=>q.item.id===id),row=r.held.find(q=>q.itemId===id);
   check(q?.tripId===r.id&&q.fee===fee&&row?.fee===fee&&!q.item.exLots&&!get(id),'missing or duplicated held #'+id)
  }
  const twin=exProfile.priest.find(q=>q.item.id===twins[0]).item;
  check(twin.locked&&twin.runes[0]===rune,'lost lock or rune');
  check(safe.items.length===1&&safe.items[0].id===ring.id,'safe original charged');
  check(r.lost.length===2&&[initialSafe,found].every(id=>r.lost.some(q=>q.itemId===id)),'wrong exposure');
  check(r.gold===120000&&r.cashDelta===0&&r.net===-held-price(other)&&!r.lootVal,'double charge or loss of wallet');
  check(!p.gear.some(Boolean)&&!exProfile.pending.length,'auto-restore or free claim');
  return {registered:prices.length,night:r.cycle,held:r.held.map(q=>q.itemId),heldValue:held,net:r.net,gold:r.gold,lost:r.lost.map(o=>o.itemId)}
 },start);
 await page.reload();
 const banked=await page.evaluate(()=>{
  check(home&&readyToSave&&chronicle.deaths===1&&p.gold===120000,'camp reload');
  const ids=exProfile.priest.map(q=>q.item.id).sort((a,b)=>a-b);
  check(exProfile.last.held.length===ids.length,'receipt mismatch after retry');
  // The next run must not bill any item already left with the priest.
  exAction('ex-review');exAction('ex-again');
  check(!home&&!trip.ex.recoverable.some(q=>ids.includes(q.itemId)),'re-registered old claim');
  dock();exAction('ex-home');
  const s=replay();
  check(!exRetry&&!s.exProfile.last.held.length&&s.exProfile.last.net===0&&s.exProfile.priest.length===ids.length,'old batch wiped on success');
  return ids
 });
 assert.deepEqual(banked,first.held.slice().sort((a,b)=>a-b));
 const rest=await page.evaluate(()=>{
  const launch=(cash=0,prepare=()=>{})=>{
   empty();safe.level=2;story.ravenHalfUsed=true;
   if(cash)check(insert(loot('coin',0,cash)),'cash');
   prepare();exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
   check(!home&&trip.ex.riskVersion===1,'departure')
  };
  const fail=()=>{
   p.hp=0;endRun(false);
   check(home&&!exRetry&&chronicle.deaths===1&&!chronicle.extracts,'invalid death');
   const r=replay().exProfile.last;
   check(!r.reward&&!r.redeemed&&!r.highlight&&!exProfile.cargo.pending,'death rewards');
   return r
  };
  const listed=id=>trip.ex.recoverable.some(q=>q.itemId===id);
  const pickup=(key,n=1)=>{
   const o=exCargoMark(loot(key,0,n),'search',1);
   check(insert(o),'take '+key);return o
  };
  const shipping=id=>{
   defeat(enemies.find(e=>e.boss));dock();exAction('ex-ship');exAction('ex-pick-'+id);
   check(exQuote().items[0]?.id===id,'select shipment')
  };
  // T03. Real cross-night writes. A declined or failed shipment is still
  // eligible; only committed delivery removes it, even for a full vault.
  const shipments=[];
  for(const status of ['poor','refused','full','delivered']){
   let id;
   launch(status==='poor'?1:120000,()=>{
    const o=loot('knife');id=o.id;check(insert(o),'ship spare');
    if(status==='full')for(let gy=0;gy<vaultRows();gy++)for(let gx=0;gx<VW;gx++)vault.items.push({...loot('ring'),gx,gy})
   });
   shipping(id);
   const fee=exQuote().fee,put=Storage.prototype.setItem;
   check(fee===8000&&exQuote().valid===(status!=='poor'),'shipping fee');
   if(status==='refused')Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('quota');return put.call(this,k,v)};
   try{exAction('ex-deep')}finally{Storage.prototype.setItem=put}
   const failed=status==='poor'||status==='refused';
   check(cycle===(failed?1:2)&&listed(id)===failed&&trip.ex.seals===Number(failed),'shipping rollback '+status);
   check(trip.ex.shipped.length===Number(!failed)&&trip.ex.fees===(failed?0:fee),'shipment ledger '+status);
   const carried=exItems().some(o=>o.id===id),pending=exProfile.pending.some(o=>o.id===id);
   check(carried===failed&&pending===(status==='full')&&vault.items.some(o=>o.id===id)===(status==='delivered'),'shipment ownership '+status);
   restoreProgress(replay());leavePanel();
   const r=fail();
   check(r.held.length===Number(failed)&&r.gold===(status==='poor'?1:failed?120000:112000),'shipping settlement '+status);
   check(!p.gear[0]&&!exItems().some(Econ.mercy),'unrequested rescue weapon');
   if(status==='full'){
    check(exProfile.pending.length===1,'missing pending');
    vault.items.length=0;exClaim();exClaim();check(!exProfile.pending.length,'claim');
   }
   check(vault.items.filter(o=>o.id===id).length===Number(!failed),'duplicate delivery '+status);
   shipments.push([status,id,r.fees,r.gold,r.held.length])
  }

  // T04. The confirmation must bind the whole set, not just its first item.
  // Change the second ID at the same price, cancel, switch panels, re-confirm.
  let a,b,c;
  launch(120000,()=>{
   [a,b,c]=['ring','ring','ring'].map(k=>loot(k));
   for(const o of [a,b,c]){o.birthQuality=.5;check(insert(o),'sell gear')}
  });
  const box={items:[]};
  check(!exchange(a,p.bag,box.items,6,6,null,box)&&listed(a.id),'store-to-box bypass');
  const sold=pair=>exCargoSell(pair,pair.reduce((s,o)=>s+exPeddlerValue(o),0));
  check(!sold([a,b])&&!sold([a,c])&&[a,b,c].every(o=>listed(o.id)),'stale bulk confirmation');
  check(!exCargoSell([a,c],1)&&!sold([a,c]),'invalid offer kept a pending sale');
  restoreProgress(replay());
  [a,b,c]=[a,b,c].map(o=>p.bag.find(item=>item.id===o.id));
  check(!sold([a,c]),'restored pending sale');
  panel('inventory');leavePanel();
  check(!sold([a,c])&&sold([a,c]),'re-confirm changed sale');
  check(!listed(a.id)&&listed(b.id)&&!listed(c.id)&&p.gold===137000,'sale released wrong original');
  const offerDrop=()=>{
   panel('inventory');focusItemInCursor(b);syncCursorSelection();
   check(selected===b,'wrong ring selected');command('dropItem')
  };
  offerDrop();
  check(listed(b.id)&&p.bag.includes(b),'first click discarded item');
  const coin=p.bag.find(o=>o.kind==='currency');
  for(const item of [coin,b]){focusItemInCursor(item);syncCursorSelection()}
  command('dropItem');
  check(listed(b.id)&&p.bag.includes(b),'selection change kept pending drop');
  leavePanel();offerDrop();
  check(listed(b.id)&&p.bag.includes(b),'cancelled drop still armed');
  command('dropItem');selectedDrop=drops.find(d=>d.value===b);
  check(selectedDrop&&!listed(b.id),'confirmed drop still registered');
  command('pickGround');leavePanel();
  check(p.bag.includes(b)&&!listed(b.id)&&exCargoValue([b])===0,'pickup restored claim or created fresh loot');
  restoreProgress(replay());leavePanel();
  const drop=fail();
  check(drop.held.length===0&&drop.lost.length===1&&drop.lost[0].itemId===b.id,'sale or drop resurrected');
  check(drop.sales===17000&&drop.gold===137000&&drop.cashDelta===17000&&drop.lootVal===0&&drop.net===-13000,'old property sale marked fresh');

  // T05. Preserve source lots after a real coin pickup, split/remerge,
  // peddler sale, scroll purchase and paid shipment. Vault money is excluded.
  launch(120000,()=>check(insert(loot('coin',0,32000),vault.items,VW,vaultRows()),'vault seed'));
  check(exCargoCollectCoin(loot('coin',0,10000))&&p.gold===130000,'field coin pickup');
  const wallet=p.bag.find(o=>o.kind==='currency'),part=exCargoSlice(wallet,13000);
  exCargoDebit(wallet,part.count);
  check(insert(part)&&p.gold===130000&&exFreshCount(wallet)===10000,'wallet lots after split');
  const vendor=events.find(e=>e.kind==='peddler');
  check(vendor,'seeded vendor missing');
  pickup('chess');activeEvent=vendor;panel('event');
  eventCommand('peddlerSell');check(p.gold===215000,'sell field item');
  eventCommand('peddlerScroll');leavePanel();
  check(p.gold===191000&&p.bag.some(o=>o.key==='home'),'purchase');
  const chest=pickup('chess');shipping(chest.id);exAction('ex-deep');
  check(cycle===2&&p.gold===175000&&exFreshCount(wallet)===55000,'purchase and shipping source lots');
  restoreProgress(replay());leavePanel();
  const money=fail();
  check(vaultGold()===32000&&money.retained.some(o=>o.itemId===wallet.id&&o.fresh===55000),'wallet replaced or vault changed');
  check(money.purchases===24000&&money.sales===85000&&money.fees===16000&&money.shipped.length===1,'incomplete finance log');
  check(money.lost.length===1&&money.lost[0].key==='home'&&money.loss===6000,'currency counted as loss');
  check(money.cashDelta===55000&&money.gold===175000&&money.lootVal===155000&&money.net===155000,'duplicate fresh or sale credit');

  // Same two chests and two ore as check-economy-settlement.mjs T10.
  launch(120000,()=>{exProfile.cargo.pick='ore'});
  shipping(pickup('chess').id);exAction('ex-deep');
  check(insert(exCargoMark(loot('chess'),'search',1),safe.items,3,2),'second chess');
  pickup('ore',2);defeat(enemies.find(e=>e.boss));check(exCargoProgress().done,'order setup');
  const sample=fail();
  check(!sample.held.length&&sample.gold===104000&&sample.spent===1&&sample.earned===2,'M5 example balance');
  check(sample.retained.some(o=>o.where==='保险匣')&&sample.shipped.length===1&&!sample.orderValue,'safe or shipped cargo');

  // Delayed claim actions must not rewrite a failed settlement through the
  // free shipment queue. Test both the command router and its direct handler.
  let parcel;
  launch(0,()=>{
   parcel=loot('ring');exProfile.pending.push(parcel);
   check(insert(loot('knife')),'claim overlap setup')
  });
  const raw=localStorage.getItem(SAVE_KEY),put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('quota');return put.call(this,k,v)};
  try{p.hp=0;endRun(false)}finally{Storage.prototype.setItem=put}
  check(exRetry&&exProfile.priest.length===1,'pending receipt not staged');
  for(const action of [()=>exAction('ex-claim'),()=>exClaim()]){
   action();
   check(exRetry&&exProfile.pending[0]?.id===parcel.id&&!vault.items.some(o=>o.id===parcel.id)&&
    localStorage.getItem(SAVE_KEY)===raw,'free shipment bypassed failed settlement')
  }
  exAction('ex-retry');exAction('ex-claim');exAction('ex-claim');
  const claimed=replay();
  check(!exRetry&&claimed.exProfile.priest.length===1&&!claimed.exProfile.pending.length&&
   claimed.vault.items.filter(o=>o.id===parcel.id).length===1,'shipment not claimable exactly once after retry');

  // A successful return must not take either the spare or the fresh weapon.
  let old;
  launch(120000,()=>{old=loot('sword');check(insert(old)&&equip(old),'starting weapon')});
  const fresh=pickup('knife');check(equip(fresh),'swap before extraction');
  dock();exAction('ex-home');
  const success=replay().exProfile;
  check(!exRetry&&success.last.result==='extract'&&!success.last.held.length&&!success.priest.length,'successful trip billed');
  check(p.gear[0]?.id===fresh.id&&p.bag.includes(old)&&success.last.net===price(fresh),'successful swap lost gear');
  exAction('ex-again');
  check(home&&dialogueState?.stage.code==='S3A','repeat skipped first extraction');
  advanceDialogue(true);
  check(home&&dialogueState?.stage.code==='S4','repeat skipped rebuilding');
  advanceDialogue(true);
  check(!home&&listed(old.id)&&listed(fresh.id),'next trip missing eligible originals');
  return {shipments,drop:[drop.gold,drop.sales,drop.loss,drop.net],mixed:[money.gold,money.sales,money.cashDelta,money.net],
   sample:[sample.loss,sample.net,sample.lootVal,sample.cashDelta],claimedAfterRetry:parcel.id,successfulSwap:[old.id,fresh.id]}
 });
 assert.deepEqual(rest.sample,[1600,184000,200000,-16000]);
 const conflicts={claimedAfterRetry:rest.claimedAfterRetry,...await exerciseConflicts(page)};
 return {forecast,T01_T02_T10:first,T03:rest.shipments,T04:rest.drop,T05:rest.mixed,T06:rest.sample,extracted:rest.successfulSwap,T10:conflicts}
}

// A real second same-origin tab commits a newer in-flight snapshot. The stale
// tab can only re-save its own result if that would not overwrite the peer.
async function exerciseConflicts(page){
 const nextTab=page.waitForEvent('popup');
 await page.evaluate(()=>{window.open('about:blank','_blank')});
 const tab=await nextTab;
 const key=await page.evaluate(()=>{
  check(!home&&trip.ex.recoverable.length===2&&saveGame({forceDisk:true}),'conflict baseline');
  return SAVE_KEY
 });
 const stamp=await tab.evaluate(key=>{
  const s=JSON.parse(localStorage.getItem(key));s.time+=1;
  localStorage.setItem(key,JSON.stringify(s));return s.time
 },key);
 await page.waitForFunction(()=>!readyToSave,null,{timeout:5000});
 await page.evaluate(stamp=>{
  p.hp=0;endRun(false);exAction('ex-retry');
  const stored=JSON.parse(localStorage.getItem(SAVE_KEY));
  check(exRetry&&!stored.home&&stored.time===stamp&&!stored.exProfile.priest.length,'stale writer overwrote peer')
 },stamp);
 await tab.close();
 await page.reload();
 // Interrupt only the verification read, after the complete death write.
 // No retry may publish twice or duplicate any original, even offline.
 await page.context().setOffline(true);
 try{
  await page.evaluate(()=>{
   check(readyToSave&&!home&&trip.ex.recoverable.length===2,'peer save lost');
   const get=Storage.prototype.getItem,put=Storage.prototype.setItem;
   let writes=0,interrupted=false;
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)writes++;return put.call(this,k,v)};
   Storage.prototype.getItem=function(k){
    if(k===SAVE_KEY&&writes&&!interrupted){interrupted=true;return null}
    return get.call(this,k)
   };
   try{p.hp=0;endRun(false);exAction('ex-retry');exAction('ex-retry')}
   finally{Storage.prototype.getItem=get;Storage.prototype.setItem=put}
   check(interrupted&&writes===1&&!readyToSave,'uncertain commit replayed');
   const stored=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(stored.home&&stored.exProfile.priest.length===2&&stored.chronicle.deaths===1,'partial local commit')
  })
 }finally{await page.context().setOffline(false)}
 await page.reload();
 return page.evaluate(()=>{
  check(home&&readyToSave&&chronicle.deaths===1&&exProfile.priest.length===2,'read-back recovery failed');
  return {peerPreserved:true,postWriteReload:exProfile.priest.map(q=>q.item.id),deaths:chronicle.deaths}
 })
}

// Keep the published 3501 client as a control alongside the current beta.
const baseline=await beforeM5Test(page=>page.evaluate(()=>{
 empty();safe.level=2;
 for(const key of ['sword','mail','ring','helm','boots','gloves']){
  const o=loot(key);check(insert(o)&&equip(o),key)
 }
 for(let i=0;i<2;i++)check(insert(loot('knife')),'spare');
 check(insert(loot('coin',0,120000)),'cash');
 exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
 const s=replay(),carried=exItems().filter(o=>o.kind==='gear').length;
 p.hp=0;endRun(false);
 check(!exRetry,'baseline failed to save');
 return [s.version,carried,s.trip.ex.gear.length,s.trip.ex.recoverable?.length||0,exProfile.last.gold,exProfile.last.held?.length||0]
}));
assert.deepEqual(baseline,[30,8,6,0,0,0]);
console.log('3501 default [version, carried, worn, registered, gold, held]',baseline);
for(const touch of [false,true])console.log(JSON.stringify({touch,...await m5Test(exercise,{touch})}));
