// H01–H12, gameplay and ledger portions. Input and art are checked separately.
import {audit,m7Test} from './m7-fixture.mjs';
import assert from 'node:assert/strict';

const result=await m7Test(async page=>{
 const report=await page.evaluate(()=>{
  const {start,enter,reveal,take,finish,key,value,rejectWrite,ship}=m7;
  const out={};
  const shown=()=>document.querySelectorAll('#emberHeartShow').length;
  const blank=()=>!exProfile.emberHeart&&!exProfile.returned?.includes(key)&&!shown();
  const today=()=>new Date().toLocaleDateString('sv-SE');
  function verify(where,count=1,auto=true){
   const r=exProfile.last,h=exProfile.emberHeart;
   check(!exRetry&&h?.v===1&&!h.legacy&&h.returnTrips===count&&h.lastTripId===r.id&&
    h.firstZone===where&&h.firstDay===today(),'archive '+JSON.stringify({h,where,count,saveError}));
   check(exProfile.returned.filter(k=>k===key).length===1&&shown()===Number(auto),'history or ceremony count');
   const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
   check(saved.version===(M6_ENABLED?32:33)&&JSON.stringify(saved.exProfile.emberHeart)===JSON.stringify(h),'not committed');
   check(replay().exProfile.emberHeart.returnTrips===count,'receipt did not survive decoding');
   if(auto)exHeartDismiss();
   return {...h}
  }
  empty();
  const base=DB.all('item_base'),relics=DB.all('relic_rule'),row=base.find(o=>o.id===310114),rule=relics.find(o=>o.itemId===310114);
  check(base.length===272&&relics.length===114&&base.filter(o=>o.kind==='relic'&&o.grade===4).length===20&&
   relicSetFor.size===75,'changed catalogue counts');
  check(row.code===key&&row.name==='烬月之心'&&row.w===1&&row.h===1&&row.grade===4&&catalog[key][1]===row.name&&
   rule.unitGold===value&&!rule.large&&rule.pool==='终极收藏品'&&rule.uses.join()==='出售'&&!exCustodyDisplay(key),'item identity');
  const cfg=exCfg('treasure');
  check(!cfg.treasureVaultEnabled,'opened vault');
  const probs=[];
  for(const tier of [0,1,2])for(const [source,k] of [['normal',1],['rich',1.5],['vault',3]]){
   const ctx={tier,source,zone:2,kind:source==='vault'?'vault':'treasure',size:4,seed:305,tag:'test'};
   const plan=exTreasurePlan(ctx),expected=tier?0.0002389870908250935*k:0;
   check(plan.u===expected&&exTreasurePlan({...ctx,luck:500,credit:1000}).u===expected,'rate changed '+source);
   check(!exTreasurePlan({...ctx,kind:'medical',size:3,occupied:[{gx:0,gy:0,w:3,h:3}]}).u,'protected slot');
   probs.push(plan.u)
  }
  out.catalogue={name:row.name,id:row.id,price:rule.unitGold,probs};
  // One generated chest with a protected medical slot. Inspect the search UI only.
  let b=start(),o=b.items.find(i=>i.key===key);
  const initial=JSON.stringify(exSearchLuck);
  check(!o.known&&!el('exScan').innerText.includes(row.name)&&!el('exScan').innerText.includes('13,140,000'),'leak');
  check(b.items.some(i=>i.key==='bottle')&&o.w===1&&o.h===1,'displaced required bottle');
  exSearchStop();const hidden=JSON.stringify(replay());
  restoreProgress(decodeProgress(hidden));leavePanel();
  b=enter('plot-6');check(b.items.some(i=>i.id===o.id&&!i.known),'reroll');
  o=reveal(b);check(blank()&&trip.ex.emberHeartOrder.join()===String(o.id),'discovery triggered return');
  const passed=finish();
  check(blank()&&!passed.lootVal&&passed.treasures.passed===1,'passed item credited');
  out.search={passed:passed.treasures.passed,retained:passed.retained.length,initial:JSON.parse(initial).credit};
  // Real discard and a full safe. Death after a failed attempt loses the bag copy.
  o=take(start({seed:6004}));
  panel('inventory');selected=o;command('dropItem');
  check(!p.bag.includes(o)&&drops.some(d=>d.value===o),'not dropped');leavePanel();
  check(finish().treasures.abandoned===1&&blank(),'discard credited');
  b=start();o=reveal(b);
  for(let i=0;i<safeRows()*exCargoSafeWidth();i++)check(insert(loot('ring'),safe.items,exCargoSafeWidth(),safeRows()),'safe filling');
  check(!exCargoSafe(o)&&!exchange(o,b.items,safe.items,exCargoSafeWidth(),safeRows(),null,b),'full safe');
  take(b);
  const loss=finish('death');
  check(loss.treasures.lost===1&&loss.loss===value&&blank()&&!loss.held.some(q=>q.key===key),'ordinary loss');
  out.loss={value:loss.loss,held:loss.held.length,history:exProfile.returned.slice()};
  take(start({seed:10744,fresh:false}));finish();
  const recovered=verify(2);
  check(chronicle.deaths===1&&chronicle.extracts===1,'loss followed by first success');
  out.loss.nextReturn=recovered.returnTrips;
  // A copy that existed before departure must not create a return history.
  empty();check(insert(loot(key)),'old copy');start({fresh:false});
  check(finish().retained.some(q=>q.key===key&&q.fresh===0)&&blank(),'old carry credited');
  // A single generated find, not a special drop or coin payout.
  b=start({seed:10744});o=take(b);
  check(!exCargoPeddlerItems().includes(o)&&!exCargoSell([o],exPeddlerValue(o))&&p.bag.includes(o),'peddler');
  const first=finish();verify(2);
  check(first.zone!==2&&first.net===value&&first.lootVal===value&&first.cashDelta===0&&!campGold()&&
   first.firstSpecial===key&&first.treasures.kept===1&&!pendingRelics.includes(key),'initial extraction');
  out.extract={discovery:exProfile.emberHeart.firstZone,exit:first.zone,net:first.net,cash:first.cashDelta};
  // Viewing the report and playing the decoration repeatedly cannot mutate the ledger.
  const immutable=()=>JSON.stringify([exProfile.returned,exProfile.emberHeart,exProfile.last,campGold(),p.bag.map(i=>i.id)]);
  const before=immutable();exAction('ex-review');
  check(!shown(),'auto-play on review');
  for(let i=0;i<3;i++){check(exHeartPlay()&&!exHeartPlay()&&shown()===1,'replay nesting');exHeartDismiss()}
  check(immutable()===before,'replay wrote ledger');
  start({fresh:false});finish();
  check(exProfile.emberHeart.returnTrips===1&&exProfile.emberHeart.lastTripId===first.id&&!shown(),'old item counted twice');
  take(start({fresh:false}));const again=finish();
  verify(2,2,false);
  check(again.lootVal===value&&again.id>first.id&&again.retained.filter(q=>q.key===key).length===2,'repeat result');
  out.repeat={count:exProfile.emberHeart.returnTrips,zone:exProfile.emberHeart.firstZone,originalTrip:first.id,lastTrip:again.id};
  // Force a real write refusal during the death settlement, then retry twice.
  take(start({seed:10744}),'safe');
  check(saveGame({verify:true}),'prior save');const previous=localStorage.getItem(SAVE_KEY);
  rejectWrite(()=>finish('death'));
  check(exRetry&&!shown()&&!exHeartPlay()&&localStorage.getItem(SAVE_KEY)===previous,'premature first award');
  exAction('ex-again');check(home&&exRetry,'retry bypass');
  exAction('ex-retry');exAction('ex-retry');
  verify(2);const protectedRun=exProfile.last;
  check(protectedRun.result==='death'&&!protectedRun.highlight&&protectedRun.treasures.kept===1&&
   !protectedRun.loss&&!protectedRun.reward&&chronicle.deaths===1&&safe.items.some(i=>i.key===key),'protected death');
  out.retry={death:chronicle.deaths,returns:exProfile.emberHeart.returnTrips,loss:protectedRun.loss};
  // Deliberately reveal the two real items in the reverse of generation order.
  for(const lost of [false,true]){
   const early=take(start({seed:926624}));
   check(trip.ex.treasureLog[0].zone===3,'map order changed');
   const late=take(enter('plot-3'),'safe');
   check(trip.ex.emberHeartOrder.join()===early.id+','+late.id,'seen order');
   restoreProgress(replay());leavePanel();
   const r=finish(lost?'death':'extract');
   verify(lost?3:2);
   check(r.lootVal===(lost?1:2)*value&&r.treasures.kept===(lost?1:2)&&r.treasures.lost===Number(lost),'per-object values');
   out[lost?'lostFirst':'dual']={zone:exProfile.emberHeart.firstZone,returns:exProfile.emberHeart.returnTrips,loot:r.lootVal,loss:r.loss};
  }
  take(start({seed:300888,tag:'plot-4'}),'bag','voidEye');
  take(enter('plot-2'));check(pendingRelics.includes('voidEye')&&!pendingRelics.includes(key),'mixed queue');
  const mixed=finish();verify(2);
  check(mixed.firstSpecial==='voidEye'&&mixed.lootVal===18140000&&!mixed.cashDelta,'non-leading special');
  out.mixed={first:mixed.firstSpecial,loot:mixed.lootVal,history:exProfile.returned.slice()};
  // The first generated piece ships, the second survives in the safe.
  const cargo=take(start({seed:926624,cash:3000000,full:true}));
  take(enter('plot-3'),'safe');
  const fee=ship(cargo);
  check(fee===2102400,'fee');
  rejectWrite(()=>exAction('ex-deep'));
  check(cycle===1&&modal==='exDock'&&p.gold===3000000&&!trip.ex.shipped.length&&!exProfile.pending.length&&
   p.bag.some(i=>i.id===cargo.id)&&blank(),'ship rollback '+saveError);
  exAction('ex-deep');
  check(cycle===2&&trip.ex.shipped.length===1&&trip.ex.shipped[0].freshCount===1&&p.gold===897600&&blank()&&
   exProfile.pending.some(i=>i.id===cargo.id),'paid shipment '+saveError);
  out.inFlight={fee,afterFee:p.gold,version:snapshot().version};
  return out
 });
 await page.reload();
 report.shipped=await page.evaluate(()=>{
  check(!home&&cycle===2&&trip.ex.shipped.length===1&&!exProfile.emberHeart,'shipment lost or awarded before settlement');
  leavePanel();const r=m7.finish('death'),h=exProfile.emberHeart;
  check(!exRetry&&h.firstZone===2&&h.returnTrips===1&&exHeartPlaying()&&r.lootVal===26280000&&r.fees===2102400&&
   r.shipped.length===1&&r.treasures.kept===2&&r.cashDelta===-2102400,'cross-night result '+saveError);
  exHeartDismiss();const id=r.shipped[0].itemId;
  exClaim();check(exProfile.pending.some(i=>i.id===id),'overfilled vault');
  vault.items.length=0;exClaim();exClaim();
  check(!exProfile.pending.length&&vault.items.filter(i=>i.id===id).length===1&&exProfile.emberHeart.returnTrips===1&&!exHeartPlaying(),'duplicate claim');
  return {firstZone:h.firstZone,returns:h.returnTrips,kept:r.treasures.kept,loot:r.lootVal,cash:r.cashDelta}
 });
 report.trade=await page.evaluate(()=>{
  const o=m7.take(m7.start({seed:6004,cash:1}));m7.finish();
  check(exHeartPlaying(),'sale prior ceremony');exHeartDismiss();leavePanel();panel('merchant');
  const coin=p.bag.find(i=>i.key==='coin'),ore=loot('ore');
  check(insert(ore)&&eligibleGoods().includes(ore),'ordinary sale control');
  check(!eligibleGoods().includes(o)&&!commitEconomySale([o,ore],13140000+price(ore))&&
   p.bag.includes(o)&&p.bag.includes(ore)&&campGold()===1,'bulk sale');
  o.locked=true;check(!sellItem(o),'lock');o.locked=false;
  check(!sellItem(o),'first confirmation');Econ.cancelSale();check(!sellItem(o),'cancel');Econ.cancelSale();
  coin.count=ECO_GOLD_LIMIT;
  check(!sellItem(o)&&!sellItem(o)&&p.bag.includes(o)&&campGold()===ECO_GOLD_LIMIT,'overflow sale removed item');
  coin.count=1;Econ.cancelSale();
  check(!sellItem(o)&&sellItem(o)&&!sellItem(o)&&campGold()===13140001&&!p.bag.includes(o),'wrong sale');
  check(saveGame({verify:true}),'sale save '+saveError);
  return {after:campGold(),history:exProfile.returned.slice()}
 });
 await page.reload();
 report.afterSale=await page.evaluate(()=>{
  check(home&&campGold()===13140001&&exProfile.emberHeart?.returnTrips===1&&!exHeartPlaying()&&!findRelicCopies(m7.key).length,'post-sale reload');
  check(exHeartPlay()&&exHeartPlaying(),'cannot replay after sale');exHeartDismiss();
  return {balance:campGold(),version:snapshot().version,returns:exProfile.emberHeart.returnTrips}
 });
 return report
},{m6:process.argv.includes('--m6')});
assert.equal(result.afterSale.balance,13140001);
assert.equal(result.dual.returns,1);
audit('m7-heart'+(process.argv.includes('--m6')?'-m6':'')+'.json',result);
console.log('M7 H01–H12 ledger',JSON.stringify(result))
