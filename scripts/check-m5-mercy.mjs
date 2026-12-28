// M5.4 T11 / T15 and the relief side of T10. Only disposable saves.
import assert from 'node:assert/strict';
import {m5Test} from './m5-fixture.mjs';

await m5Test(async page=>{
 const matrix=await page.evaluate(()=>{
  empty();
  const all=playableWeapons(),initial=baseWeapons();
  check(all.length===14&&initial.length===5&&career.unlockedWeapons.join()===initial.join(),'unlock fixture');
  const reject=(q,key)=>{
   const before=JSON.stringify([serial,p.gear,p.bag,vault.items,localStorage.getItem(SAVE_KEY)]);
   const result=exMercyCommit(q,key);
   check(!result.ok&&result.error&&before===JSON.stringify([serial,p.gear,p.bag,vault.items,localStorage.getItem(SAVE_KEY)]),'unsafe rejection '+key)
  };
  const badKeys=[advancedWeapons[0],uniqueKeys.find(k=>catalog[k][5]===0),'mail','emberSword','unknown'];
  for(const key of badKeys)reject(exMercyQuote(),key);
  const before=serial;
  for(let n=initial.length;n<=all.length;n++){
   career.unlockedWeapons=all.slice(0,n);
   check(exMercyQuote().keys.join()===all.slice(0,n).join(),'weapon family list '+n)
  }
  check(serial===before,'preview allocated an item');
  const results=[];
  for(let t=0;t<worldTiers.length;t++){
   unlockedWorldTier=t;worldTierChoice=0;
   if(t===1)check(insert(loot('coin',0,13140000)),'cash seed');
   for(const key of all){
    // Each case begins without a weapon. The repeated-death test below
    // exercises the in-game transition rather than this matrix reset.
    p.gear[0]=null;
    const id=serial,balance=campGold(),prior=JSON.stringify(career),q=exMercyQuote();
    check(q.ok&&q.keys.includes(key)&&q.tier===t&&serial===id,'preview '+key);
    const r=exMercyCommit(q,key);
    check(r.ok,'claim '+key+' '+r.error);
    const s=decodeProgress(localStorage.getItem(SAVE_KEY)),g=s.hero.gear[0];
    check(g.key===key&&g.grade===0&&g.tier===t&&g.id===id&&g.mercy&&price(g)===0,'wrong relief item '+key);
    check(serial===id+1&&s.serial===serial&&p.gear[0].id===id&&currentWeapon()===key,'wrong identity '+key);
    check(JSON.stringify(career)===prior&&campGold()===balance,'unexpected cash, gift or mastery');
    check(exMercyHasWeapon()&&!exMercyQuote().ok&&exMercyQuote().error.includes('穿戴'),'duplicate invitation');
    reject(q,key);
    results.push([key,t,balance,id])
   }
  }
  return results
 });
 assert.equal(matrix.length,42);
 assert.equal(new Set(matrix.map(([key,t])=>key+'-'+t)).size,42);
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[p.gear[0].key,p.gear[0].tier,campGold(),p.gear[0].id]),matrix.at(-1));
 console.log('T11 14 families × 3 tiers, zero and high balance, no charge, restart',matrix.length,matrix.at(-1));

 const restrictions=await page.evaluate(()=>{
  empty();safe.level=2;
  const stale=exMercyQuote(),locked=loot('sword');
  locked.locked=true;check(insert(locked),'insert locked spare');
  check(!exMercyCommit(stale,'knife').ok&&exMercyQuote().error.includes('行囊'),'late weapon did not cancel claim');
  check(exchange(locked,p.bag,safe.items,3,2)&&exMercyQuote().error.includes('保险匣'),'safe ignored');
  check(exchange(locked,safe.items,vault.items,VW,vaultRows()),'vault move');
  check(!npcRebuilt('vault')&&exMercyQuote().ok,'inaccessible vault blocked relief');
  story.rebuilt.vault=true;
  check(exMercyQuote().error.includes('仓库'),'accessible vault ignored');
  removeItem(vault.items,locked);
  const lockedFamily=advancedWeapons[0];
  check(!weaponAvailable(lockedFamily)&&insert(loot(lockedFamily))&&exMercyQuote().ok,'unusable weapon blocked relief');
  services.salvageMail.push(loot('sword'));exProfile.pending.push(loot('knife'));
  check(exMercyQuote().ok,'mail blocked relief');
  const q=exMercyQuote();career.weaponGifts=[{key:'sword',tier:0}];deliverWeaponGifts();
  check(!exMercyCommit(q,'knife').ok&&!exMercyQuote().ok&&!career.weaponGifts.length,'gift race');
  empty();
  const before=exMercyQuote();
  unlockedWorldTier=1;
  check(!exMercyCommit(before,'knife').ok,'stale tier accepted');
  check(exMercyCommit(exMercyQuote(),'knife').ok,'initial claim');
  unlockedWorldTier=2;
  check(saveGame({forceDisk:true})&&replay().hero.gear[0].tier===1,'loan tier mutated on unlock');
  const raw=localStorage.getItem(SAVE_KEY),blocked=[];
  for(const [reason,change] of [
   ['grade',g=>g.grade=1],['tier',(g,s)=>s.unlockedWorldTier=0],
   ['plus',g=>g.plus=1],['socket',g=>g.sockets=1],['rune',g=>g.runes=[runeKeys[0]]],
   ['ascended',g=>g.ascendCount=1],['main stat',g=>g.val++],['locked family',(g,s)=>s.career.unlockedWeapons=baseWeapons().filter(k=>k!==g.key)],
   ['duplicate',(g,s)=>s.hero.bag.push({...g,id:s.serial++})],
   ['mail',(g,s)=>{s.hero.gear[0]=null;s.services.salvageMail.push(g)}]
  ]){
   const s=JSON.parse(raw);change(s.hero.gear[0],s);
   try{decodeProgress(JSON.stringify(s))}catch{blocked.push(reason);continue}
   throw Error('malformed loan accepted '+reason)
  }
  check(localStorage.getItem(SAVE_KEY)===raw,'import changed save');
  return blocked
 });
 console.log('T11 stored/locked/unavailable weapons, gifts, promotion and malformed saves',restrictions);
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[unlockedWorldTier,p.gear[0].tier,exMercyQuote().ok]),[2,1,false]);

 const blocked=await page.evaluate(()=>{
  const loan=p.gear[0],initial=JSON.stringify(loan);
  temperGear(loan);upgradeTier(loan);
  check(JSON.stringify(loan)===initial&&!canAscend(loan)&&!canRestore(loan),'modified relief weapon');
  check(unequip(loan)&&insert(loot('coin',0,500000))&&insert(loot('dust',0,3))&&insert(loot(runeKeys[0])),'prepare workshop');
  const normal=loot('knife');check(insert(normal),'normal knife');
  const funds=campGold(),bag=JSON.stringify(p.bag);
  panel('merchant');
  check(!sellItem(loan)&&!eligibleGoods().includes(loan)&&!exCargoPeddlerItems().includes(loan)&&!exCargoShip(loan),'sale or shipment');
  check(!exCargoSell([loan],0)&&!commitEconomySale([loan,normal],price(normal))&&!commitEconomySalvage([normal,loan]),'mixed sale / salvage');
  check(!economyTrade({take:[[loan,1]],make:()=>[loot('coin',0,1)]})&&!consumeCampItem('knife',2),'trade material');
  check(!workItems().equipment.includes(loan)&&!bulkSalvageList('white').includes(loan),'workshop exposed relief');
  const salvage=salvageYield(loan);
  check(!salvage.coinCount&&!salvage.matCount&&!salvage.dustCount&&!salvage.runes.length&&!salvage.coreKey,'nonzero salvage');
  check(!exCustodyDisplay(loan.key)&&!curioTradePool().some(({o})=>o===loan),'donation or payment');
  check(!joinGear(loan,normal)&&!joinGear(normal,loan),'inheritance');
  for(const tab of ['temper','salvage','reforge','ascend','socket','inherit']){
   panel(tab==='temper'||tab==='salvage'?'smith':'enchanter');
   smithTab=tab;chosenGear=loan;smithAction()
  }
  check(campGold()===funds&&JSON.stringify(p.bag)===bag,'attempting workshop changed assets');
  panel('merchant');
  check(price(normal)>0&&sellItem(normal)&&campGold()===funds+price(normal),'normal weapon cannot be sold');
  leavePanel();check(equip(loan),'loan cannot be re-equipped');
  return [loan.id,price(loan),price(normal)]
 });
 console.log('T15 sale, trade, salvage, shipment, donation, forge, runes and inheritance blocked [ID, loan, ordinary]',blocked);
 const gm=await page.evaluate(()=>{
  toggleGMMode();check(gmMode,'GM unavailable');
  empty();
  check(exMercyCommit(exMercyQuote(),'sword').ok,'GM relief');
  const loan=p.gear[0],state=JSON.stringify([p.gear,serial,p.bag]);
  check(!gmGearPool().includes(loan),'GM draft listed loan');
  gmGearDraft=gmGearRead(loan);
  const refused=[];
  for(const action of ['apply','grant','wear']){
   try{gmGearSave(action)}catch{refused.push(action);continue}
   throw Error('GM loan edit '+action)
  }
  check(state===JSON.stringify([p.gear,serial,p.bag]),'GM modified loan');
  toggleGMMode();check(!gmMode&&p.gear[0].key==='knife'&&Econ.mercy(p.gear[0]),'GM leaked to beta');
  return refused
 });
 console.log('T15 GM isolated draft rejections',gm)
});

await m5Test(async page=>{
 const held=await page.evaluate(()=>{
  empty();safe.level=2;story.stage='S7';story.deathStorySeen=true;
  check(!applyBankruptcyMercy()&&!p.gear[0],'v31 auto-granted a knife');
  check(exMercyCommit(exMercyQuote(),'knife').ok,'zero cash claim');
  const g=p.gear[0];
  check(unequip(g)&&exchange(g,p.bag,safe.items,3,2),'put knife in safe');
  exMapPrepare({size:'small',form:'river',seed:340670});check(startExpedition(),'safe departure');
  p.hp=0;endRun(false);leavePanel();
  const r=exProfile.last;
  check(!exRetry&&!r.mercyLost&&!r.loss&&!r.held.length&&safe.items[0]?.id===g.id,'billed or lost safe loan');
  check(!exMercyQuote().ok&&exMercyQuote().error.includes('保险匣'),'safe loan did not block duplicate');
  return g.id
 });
 await page.reload();
 const lost=await page.evaluate(id=>{
  const g=safe.items[0];
  check(g?.id===id&&exchange(g,safe.items,p.bag,BW,BH)&&equip(g),'cannot reuse safe loan');
  exMapPrepare({size:'small',form:'river',seed:340671});check(startExpedition(),'zero cash departure');
  p.hp=0;endRun(false);leavePanel();
  check(!exRetry&&exProfile.last.mercyLost===1&&!p.gear[0]&&!p.gold&&exMercyQuote().ok,'low balance auto-grant');
  check(exMercyCommit(exMercyQuote(),'axe').ok,'cannot change weapon');
  return p.gear[0].key
 },held);
 assert.equal(lost,'axe');
 console.log('T11 zero balance protected knife, exposed loss and fresh choice',held,lost);
 const repeat=await page.evaluate(()=>{
  empty();story.stage='S7';story.deathStorySeen=true;
  const original=loot('sword'),cash=200000;
  check(insert(original)&&equip(original)&&insert(loot('coin',0,cash)),'starter');
  const death=seed=>{
   exMapPrepare({size:'small',form:'river',seed});
   check(startExpedition()&&!home&&!exMercyQuote().ok,'departure');
   p.hp=0;endRun(false);leavePanel();
   check(home&&!exRetry&&p.gold===cash&&!p.gear[0]&&exMercyQuote().ok,'no relief after death');
   return decodeProgress(localStorage.getItem(SAVE_KEY)).exProfile.last
  };
  check(death(340629).held.length===1,'first death storage');
  const priest=JSON.stringify(exProfile.priest),rows=[];
  for(const [n,key] of ['sword','knife','axe'].entries()){
   check(exMercyCommit(exMercyQuote(),key).ok&&!exDepartureQuote().rows.length,'loan not free or quoted');
   const id=p.gear[0].id,r=death(340630+n);
   check(!r.held.length&&r.mercyLost===1&&!r.loss&&!r.net&&!r.cashDelta,'loan loss accounted as real value');
   check(priest===JSON.stringify(exProfile.priest)&&!campResourceCounts().mats,'duplicated goods or altered old bill');
   rows.push([id,r.mercyLost,r.gold])
  }
  check(exMercyCommit(exMercyQuote(),'knife').ok,'new relief');
  const id=p.gear[0].id,bill=exRedeemQuote(original.id);
  check(exRedeemCommit(bill).ok&&p.gear[0].id===id&&p.bag.some(o=>o.id===original.id)&&!exMercyQuote().ok,'recovery overwrote relief');
  return rows
 });
 console.log('T11 three deaths with only paid storage, then redeem alongside relief [ID, lost count, gold]',repeat);
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[!!p.gear[0].mercy,exProfile.priest.length,p.bag.some(o=>o.key==='sword')]),[true,0,true]);
 const failed=await page.evaluate(()=>{
  empty();
  const key=activeSaveKey(),q=exMercyQuote(),id=serial,raw=localStorage.getItem(key),put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===key)throw Error('quota');return put.call(this,k,v)};
  let denied;
  try{denied=exMercyCommit(q,'knife')}finally{Storage.prototype.setItem=put}
  check(!denied.ok&&readyToSave&&serial===id&&!p.gear[0]&&localStorage.getItem(key)===raw,'failed write published loan');
  check(!exMercyCommit(q,'knife').ok,'old confirmation replay');
  const retry=exMercyQuote(),get=Storage.prototype.getItem;
  let written=false,conflict;
  Storage.prototype.setItem=function(k,v){put.call(this,k,v);if(k===key)written=true};
  Storage.prototype.getItem=function(k){if(k===key&&written)throw Error('unreadable');return get.call(this,k)};
  try{conflict=exMercyCommit(retry,'knife')}finally{Storage.prototype.getItem=get;Storage.prototype.setItem=put}
  check(written&&!conflict.ok&&!readyToSave&&!exMercyQuote().ok&&!p.gear[0]&&serial===id,'write conflict retried or published');
  const disk=decodeProgress(localStorage.getItem(key));
  check(disk.hero.gear[0].id===id&&disk.serial===id+1,'write conflict lost item');
  return {id,denied:denied.error,conflict:conflict.error}
 });
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[p.gear[0].id,serial,exMercyQuote().ok]),[failed.id,failed.id+1,false]);
 console.log('T10 relief refused write, post-write read failure and restart',failed)
});
