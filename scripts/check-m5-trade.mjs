// C3-M5.3, T07–T10. Every receipt is produced by a real expedition death.
// No player profile, cloud credentials, live endpoints or release switches.
import assert from 'node:assert/strict';
import {m5Test} from './m5-fixture.mjs';

function fixtures(){
 const held=()=>exProfile.priest;
 const bag=()=>[...p.bag,...vault.items];
 const state=()=>JSON.stringify([serial,p.bag,p.gear,vault.items,held(),exProfile.pending,exProfile.last,loadouts,localStorage.getItem(SAVE_KEY)]);
 const quote=id=>{
  const before=state(),q=exRedeemQuote(id);
  check(q&&typeof q.ok==='boolean'&&state()===before,'preview modified assets');
  return q
 };
 const refuse=(q,reason)=>{
  const before=state(),result=exRedeemCommit(q);
  check(!result.ok&&!!result.error&&state()===before,'unsafe rejection: '+reason);
  return result.error
 };
 const commit=q=>{
  const start=serial,history=JSON.stringify(exProfile.last),gear=JSON.stringify(p.gear);
  const previous=campGold(),count=held().length;
  check(q.ok&&q.placements.length===q.count&&previous===q.balance,'invalid preview '+q.error);
  const result=exRedeemCommit(q);
  check(result.ok,'could not redeem: '+result.error);
  const disk=decodeProgress(localStorage.getItem(SAVE_KEY));
  check(q.after===previous-q.total&&campGold()===q.after&&result.total===q.total,'wrong total');
  check(held().length===count-q.count&&serial===start&&disk.serial===start,'wrong quantity or allocated new ID');
  check(history===JSON.stringify(exProfile.last)&&gear===JSON.stringify(p.gear),'changed history or equipped over an existing item');
  for(const [live,saved] of [[p.bag,disk.hero.bag],[vault.items,disk.vault.items],[held(),disk.exProfile.priest],[exProfile.last,disk.exProfile.last]]){
   check(JSON.stringify(live)===JSON.stringify(saved),'disk and live inventory diverged')
  }
  for(const loc of q.placements){
   const match=bag().filter(o=>o.id===loc.itemId);
   check(match.length===1&&!held().some(x=>x.item.id===loc.itemId),'missing or duplicated original');
   check((loc.where==='bag'?p.bag:vault.items).includes(match[0])&&
    ['gx','gy','w','h','turned'].every(k=>match[0][k]===loc[k]),'placement differed from quote')
  }
  return result
 };
 const death=(seed=340629)=>{
  leavePanel();exMapPrepare({size:'small',form:'river',seed});
  check(startExpedition()&&!home&&!exRetry,'departure: '+saveError);
  check(!quote('all').ok,'priest available outside camp');
  p.hp=0;endRun(false);
  check(home&&!exRetry&&modal==='summary'&&exProfile.last.result==='death','death: '+saveError);
  pendingStoryQueue=[];leavePanel();
  return exProfile.last.id
 };
 const save=()=>check(saveGame({forceDisk:true}),'invalid camp fixture: '+saveError);
 const fund=n=>check(insert(loot('coin',0,n)),'bag money');
 const bank=n=>check(insert(loot('coin',0,n),vault.items,VW,vaultRows()),'vault money');
 window.tradeTest={held,bag,state,quote,refuse,commit,death,save,fund,bank}
}

await m5Test(async page=>{
 await page.addInitScript(fixtures);
 await page.evaluate(fixtures);
 const first=await page.evaluate(()=>{
  const {death,fund,held,quote,refuse,save}=tradeTest;
  empty();story.rebuilt.master=story.rebuilt.vault=true;
  const original=loot('sword',3);
  upgradeTier(original);
  for(let i=0;i<6;i++)temperGear(original);
  original.mods=rollGearMods(original,[1]);syncLegacyMods(original);
  original.locked=true;original.runes=[runeKeys[0],runeKeys[1]];
  check(insert(original)&&equip(original)&&saveLoadout(0),'preset setup');
  const saved=structuredClone(original),fee=price(original);
  fund(1500000);
  const trip1=death();
  check(held().length===1&&held()[0].fee===fee&&!resolveLoadoutGear(loadouts[0]).desired[0],'preset bypassed priest');
  const old=quote('all');
  check(old.ok&&old.count===1,'first preview');
  // A second, same-name weapon is held on another trip.
  const twin=loot('sword',3,1,1);
  check(twin.name===original.name&&insert(twin)&&equip(twin),'same name');
  const trip2=death(340630);
  check(held().length===2&&held()[0].tripId===trip1&&held()[1].tripId===trip2,'overwritten batch');
  refuse(old,'old all-selection');
  const current=quote(original.id);
  check(current.ok&&current.total===fee&&current.count===1,'single item');
  refuse({...current},'forged preview');
  const tampered=quote(original.id);
  tampered.total--;tampered.after++;
  refuse(tampered,'tampered price');
  // Move the available bag space without changing the gold balance.
  const coin=p.bag.find(o=>o.kind==='currency');
  const cell=current.placements[0];
  coin.gx=cell.gx;coin.gy=cell.gy;
  refuse(current,'changed layout');
  save();
  const q=quote(original.id);
  const seen=JSON.stringify(exProfile.last);
  tradeTest.commit(q);refuse(q,'double click');
  check(held().length===1&&held()[0].item.id===twin.id&&p.gold===1500000-fee,'wrong item or cash');
  check(!quote(original.id).ok&&seen===JSON.stringify(exProfile.last),'redeemed item offered twice');
  return {saved,fee,twin:twin.id,trip1,trip2}
 });
 await page.reload();
 const second=await page.evaluate(({saved,twin,fee})=>{
  const {death,held,quote,commit,refuse,bank,save}=tradeTest;
  check(home&&readyToSave&&held().length===1&&held()[0].item.id===twin,'partial recovery on reload');
  check(resolveLoadoutGear(loadouts[0]).desired[0]?.id===saved.id&&applyLoadout(0),'preset could not find original');
  const restored=structuredClone(p.gear[0]);
  check(insert(loot('ring')),'third item');
  const trip3=death(340631);
  const ids=held().map(r=>r.item.id);
  check(ids.length===3&&new Set(ids).size===3&&ids.includes(twin),'third death duplicated item');
  const again=held().find(x=>x.item.id===saved.id);
  check(again?.tripId===trip3&&again.fee===fee,'same ID was not re-quoted on its new trip');
  const raw=JSON.stringify(held());
  // Inject corrupt live rows into the disposable copy and restore immediately.
  const all=quote('all');
  held().push(held()[0]);
  refuse(all,'duplicate original');
  held().pop();
  const recheck=quote('all');
  again.fee++;
  refuse(recheck,'changed stored price');
  again.fee--;
  check(raw===JSON.stringify(held()),'row setup');
  const wallet=p.bag.find(o=>o.kind==='currency');
  const staleBalance=quote(saved.id);
  wallet.count--;
  refuse(staleBalance,'balance changed but still affordable');
  wallet.count=fee-1;save();
  const short=quote(saved.id);
  check(!short.ok&&short.error.includes('1'),'short by 1 for single');
  refuse(short,'short single');
  bank(1);save();
  const exact=quote(saved.id);
  check(exact.ok&&exact.after===0,'exact single');
  commit(exact);
  check(!p.gold&&!vaultGold()&&held().length===2,'exact payment');
  const total=held().reduce((v,x)=>v+x.fee,0);
  tradeTest.fund(111);bank(total-112);save();
  const missing=quote('all');
  check(!missing.ok&&missing.error.includes('1'),'short by 1 for all');
  refuse(missing,'short all');
  vault.items.find(o=>o.kind==='currency').count++;save();
  const full=quote('all');
  check(full.ok&&full.count===2&&full.total===total&&full.after===0,'cross-trip total');
  commit(full);refuse(full,'old all after complete payment');
  check(!held().length&&!campGold()&&!quote('all').ok&&!p.gear.some(Boolean),'zero balance');
  return {restored,trip3,ids,total,short:short.error,missing:missing.error}
 },first);
 const persistent=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!['gx','gy','w','h','turned'].includes(k)));
 assert.deepEqual(persistent(second.restored),persistent(first.saved));
 await page.reload();
 const recovered=await page.evaluate(()=>[home,readyToSave,chronicle.deaths,campGold(),exProfile.priest.length,p.bag.map(o=>o.id).sort((a,b)=>a-b)]);
 assert.deepEqual(recovered,[true,true,3,0,0,second.ids.slice().sort((a,b)=>a-b)]);
 console.log('T07–08 [trips, original ID, fee, other batch total, reload, shortfalls]',
  [[first.trip1,first.trip2,second.trip3],first.saved.id,first.fee,second.total,recovered,second.short,second.missing]);
});

await m5Test(async page=>{
 await page.evaluate(fixtures);
 const space=await page.evaluate(()=>{
  const {death,quote,refuse,commit,held,save,fund,bank}=tradeTest;
  const fill=(list,w,h,gaps=[])=>{
   for(let i=0;i<w*h;i++){
    const gx=i%w,gy=Math.floor(i/w);
    if(!gaps.includes(i)&&!itemAtCell(list,gx,gy))list.push({...loot('ore'),gx,gy})
   }
  };
  const reject=reason=>{
   const q=quote('all');
   check(!q.ok&&!!q.error,'impossible layout accepted: '+reason);
   refuse(q,reason)
  };
  const unaltered=()=>JSON.stringify([...p.bag,...vault.items].filter(o=>o.key==='ore'));
  empty();fund(120000);
  const sword=loot('sword'),ring=loot('ring');
  check(insert(sword)&&insert(ring),'space setup');
  death();
  // The locked store is empty. Three separate holes cannot hold a 1x3 sword.
  check(!story.rebuilt.vault&&p.bag[0].key==='coin','storage should be locked');
  fill(p.bag,BW,BH,[2,4,6]);save();
  reject('closed storage and fragmented bag');
  check(!quote(sword.id).ok,'fragmented single');
  const before=unaltered(),one=quote(ring.id);
  commit(one);
  check(unaltered()===before&&held().length===1&&p.bag.some(o=>o.id===ring.id),'failed to fall back to single');
  // Open a third hole adjacent to x=4 and x=6. No vertical span is free.
  const hole=p.bag.find(o=>o.key==='ore'&&o.gx===5&&o.gy===0);
  removeItem(p.bag,hole);save();
  const rotate=quote(sword.id),fixed=unaltered();
  check(rotate.ok&&rotate.bagCount===1&&rotate.vaultCount===0&&rotate.placements[0].turned,'sword rotation not found');
  commit(rotate);
  check(unaltered()===fixed,'moved unrelated inventory');

  empty();story.rebuilt.vault=true;
  const blade=loot('sword'),jewel=loot('ring');
  check(insert(blade)&&insert(jewel),'payment setup');
  const amount=price(blade)+price(jewel);
  fund(11);bank(amount+25);
  death(340633);
  fill(p.bag,BW,BH);fill(vault.items,VW,vaultRows());save();
  reject('full bag and full vault');
  // The bag's only opening comes from spending its last 11 coins.
  // The vault keeps its coin stack, and only a rotated sword fits beside it.
  for(let x=2;x<=4;x++)removeItem(vault.items,itemAtCell(vault.items,x,0));
  save();
  const full=quote('all'),blocked=unaltered();
  check(full.ok&&full.count===2&&full.total===amount&&full.bagCount===1&&full.vaultCount===1,'post-payment layout');
  commit(full);
  check(p.gold===0&&vaultGold()===36&&unaltered()===blocked,'wrong spending order or moved blockers');
  check(p.bag.some(o=>o.id===jewel.id)&&vault.items.some(o=>o.id===blade.id&&o.turned),'wrong destinations');
  check(!exProfile.pending.length&&!held().length&&!p.gear.some(Boolean),'silent delivery fallback');
  const targets=full.placements.map(o=>[o.itemId,o.where,o.gx,o.gy,o.turned]);
  return {rotation:rotate.placements[0],targets,balance:campGold(),fee:amount}
 });
 await page.reload();
 const stored=await page.evaluate(ids=>[campGold(),...ids.map(id=>{
  const item=[...p.bag,...vault.items].find(o=>o.id===id);
  return [item.id,p.bag.includes(item)?'bag':'vault',item.gx,item.gy,item.turned]
 })],space.targets.map(row=>row[0]));
 assert.deepEqual(stored,[space.balance,...space.targets]);
 console.log('T09 receipt and physical locations after reload',space);
});

await m5Test(async page=>{
 await page.addInitScript(fixtures);
 await page.evaluate(fixtures);
 const sample=await page.evaluate(()=>{
  const {death,fund,quote,refuse}=tradeTest;
  empty();fund(120000);
  const sword=loot('sword'),ring=loot('ring');
  check(insert(sword)&&insert(ring),'failure setup');
  death();
  const q=quote('all'),put=Storage.prototype.setItem;
  check(q.ok,'missing preview');
  let denied=0;
  Storage.prototype.setItem=function(k,v){
   if(k===SAVE_KEY){denied++;throw Error('simulated quota')}
   return put.call(this,k,v)
  };
  try{refuse(q,'quota')}finally{Storage.prototype.setItem=put}
  check(denied===1&&readyToSave,'no attempt or permanent lock after refused write');
  refuse(q,'expired confirmation after refused write');
  // Preserve the pending offer while a second same-origin tab changes the slot.
  window.staleOffer=quote('all');
  return {key:SAVE_KEY,ids:[sword.id,ring.id],amount:q.total}
 });
 const opened=page.waitForEvent('popup');
 await page.evaluate(()=>{window.open('about:blank','_blank')});
 const other=await opened;
 const latest=await other.evaluate(key=>{
  const s=JSON.parse(localStorage.getItem(key));s.time++;
  s.hero.bag.find(o=>o.key==='coin').count++;
  const raw=JSON.stringify(s);localStorage.setItem(key,raw);
  return raw
 },sample.key);
 await page.waitForFunction(()=>!readyToSave,null,{timeout:5000});
 await page.evaluate(raw=>{
  tradeTest.refuse(window.staleOffer,'peer already committed');
  check(localStorage.getItem(SAVE_KEY)===raw,'overwrote other tab')
 },latest);
 await other.close();
 await page.reload();
 await page.context().setOffline(true);
 let results;
 try{
  results=await page.evaluate(({ids,amount})=>{
   const {quote,commit,refuse,held}=tradeTest;
   check(campGold()===120001&&held().length===2&&readyToSave,'peer change not restored');
   const first=quote(ids[0]),second=quote('all'),nested=quote(ids[1]);
   // Interrupt both secondary sync paths after the verified local write.
   // A second confirmation while the first is publishing must be refused.
   const bridge=window.sdcPlatform,cloud=window.sdcCloud;
   let sync=0,cloudWrites=0,reentered;
   window.sdcPlatform={...bridge,saveFile(){sync++;throw Error('simulated offline bridge')}};
   window.sdcCloud={...cloud,saved(){
    cloudWrites++;
    if(cloudWrites===1)reentered=exRedeemCommit(nested);
    throw Error('simulated offline cloud')
   }};
   try{commit(first)}finally{window.sdcPlatform=bridge;window.sdcCloud=cloud}
   check(sync===1&&cloudWrites===1&&reentered?.ok===false&&readyToSave,'post-write sync failure or nested transaction');
   refuse(first,'double click');refuse(second,'stale all after partial recovery');
   const last=quote('all');
   check(last.ok&&last.count===1&&last.total+first.total===amount,'partial retry');
   const get=Storage.prototype.getItem,put=Storage.prototype.setItem;
   let writes=0,missed=false;
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)writes++;return put.call(this,k,v)};
   Storage.prototype.getItem=function(k){
    if(k===SAVE_KEY&&writes&&!missed){missed=true;return null}
    return get.call(this,k)
   };
   try{
    const attempt=exRedeemCommit(last);
    check(!attempt.ok&&!readyToSave&&missed,'uncertain settlement did not lock');
    check(!exRedeemCommit(last).ok&&!saveGame({forceDisk:true}),'replayed uncertain transaction')
   }finally{Storage.prototype.getItem=get;Storage.prototype.setItem=put}
   const disk=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(writes===1&&!disk.exProfile.priest.length&&disk.hero.bag.find(o=>o.key==='coin').count===120001-amount,'partial or repeated debit');
   return {sync,cloudWrites,writes,missed,fee:amount,remaining:120001-amount}
  },sample)
 }finally{await page.context().setOffline(false)}
 await page.reload();
 const stable=await page.evaluate(()=>[home,readyToSave,campGold(),exProfile.priest.length,p.bag.filter(o=>o.kind==='gear').map(o=>o.id).sort((a,b)=>a-b)]);
 assert.deepEqual(stable,[true,true,results.remaining,0,sample.ids]);
 console.log('T10 quota, other tab, offline bridge, verification read and restart',results,stable)
});
