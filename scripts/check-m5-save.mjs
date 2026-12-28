// C3-M5 T12 / T13. All snapshots come from disposable clients. No player saves.
import assert from 'node:assert/strict';
import {legacySnapshot} from './economy-fixture.mjs';
import {migrationSample} from './check-economy-migration.mjs';
import {interruptedField} from './check-economy-recovery.mjs';
import {m5Test,beforeM5Test} from './m5-fixture.mjs';

// Generate v30 inputs with the actual 3501 client from Git.
const old=await beforeM5Test(page=>page.evaluate(()=>{
 empty();
 check(applyBankruptcyMercy()&&Econ.mercy(p.gear[0]),'v30 relief');
 const normal=loot('knife');
 check(insert(normal)&&insert(loot('coin',0,121111)),'v30 inventory');
 const camp=JSON.stringify(replay());
 // A v30 preset could unload the default relief knife into an unopened vault.
 empty();saveLoadout(0);
 check(applyBankruptcyMercy()&&!npcRebuilt('vault'),'legacy preset setup');
 for(let i=0;i<BW*BH;i++)p.bag.push({...loot('ore'),gx:i%BW,gy:Math.floor(i/BW)});
 check(applyLoadout(0)&&!p.gear[0]&&vault.items[0]?.mercy,'legacy preset fallback');
 const hidden=JSON.stringify(replay());
 check(replay().version===30&&!exProfile.priest,'non-lab beta cut over');
 empty();
 const sword=loot('sword',2),spare=loot('sword',2);
 check(insert(sword)&&equip(sword)&&insert(spare)&&insert(loot('coin',0,123456)),'v30 field');
 exMapPrepare({form:'river',size:'small',seed:340629});startExpedition();
 check(exActive()&&!trip.ex.riskVersion&&trip.ex.gear.includes(sword.id),'v30 departure');
 return {camp,hidden,field:JSON.stringify(replay()),worn:sword.id,spare:spare.id}
}));

await m5Test(async page=>{
 const blade=await page.evaluate(()=>{
  const original=vault.items.find(Econ.mercy),q=exMercyQuote(),next=serial;
  check(original&&q.reclaimId===original.id&&q.keys.join()==='knife','cannot recover hidden loan');
  check(!exMercyCommit(q,'axe').ok,'cannot turn a hidden loan into a different weapon');
  check(exMercyCommit(exMercyQuote(),'knife').ok&&p.gear[0].id===original.id&&!vault.items.length&&serial===next,'lost or duplicated old knife');
  check(!applyLoadout(0)&&p.gear[0].id===original.id&&!vault.items.length&&!exMercyQuote().ok,'new preset put loan in locked vault');
  check(saveGame({forceDisk:true}),'preset rollback did not save');
  return original.id
 });
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[p.gear[0]?.id,vault.items.length,exMercyQuote().ok]),[blade,0,false]);
 console.log('T11/T12 old unopened vault, original restored and preset bypass blocked',blade)
},{raw:old.hidden});

const camp31=await m5Test(async page=>{
 const verify=()=>page.evaluate(before=>{
  check(home&&readyToSave&&Econ.active&&!saveError,'v30 camp upgrade '+saveError);
  check(localStorage.getItem(SAVE_KEY+'.beforeM5')===before,'v30 backup not preserved byte for byte');
  const s=decodeProgress(localStorage.getItem(SAVE_KEY));
  const gift=p.gear[0],plain=p.bag.find(o=>o.key==='knife');
  check(gift.id===JSON.parse(before).hero.gear[0].id&&price(gift)===0&&Econ.mercy(gift),'relief knife identity');
  check(!Econ.mercy(plain)&&price(plain)>0&&plain.id!==gift.id,'normal knife misclassified');
  return [s.version,s.economyVersion,s.exProfile.priest.length,campGold(),gift.id,plain.id]
 },old.camp);
 const result=await verify();
 assert.deepEqual(result.slice(0,4),[31,1,0,121111]);
 await page.reload();assert.deepEqual(await verify(),result);
 console.log('T12 v30/1 camp -> v31/1, original backup, loan and ordinary knives',result);
 return page.evaluate(()=>localStorage.getItem(SAVE_KEY))
},{raw:old.camp});

await beforeM5Test(page=>page.evaluate(raw=>{
 const before=localStorage.getItem(SAVE_KEY);
 let failed=false;
 try{showImport(raw,'file')}catch{failed=true}
 check(failed&&localStorage.getItem(SAVE_KEY)===before,'non-lab beta accepted v31 or changed its slot')
},camp31));

await m5Test(async page=>{
 const verify=()=>page.evaluate(()=>{
  const s=replay();
  check(readyToSave&&!saveError&&exActive()&&!home,'v30 field resume');
  check(!s.trip.ex.riskVersion&&!s.trip.ex.recoverable,'retroactively created a recovery list');
  check(saveGame({forceDisk:true}),'v30 field resave');
  const disk=JSON.parse(localStorage.getItem(SAVE_KEY));
  return [s.version,disk.version,s.economyVersion,p.gold,route.exMap.seed]
 });
 const state=await verify();
 assert.deepEqual(state,[30,30,1,123456,340629]);
 await page.reload();assert.deepEqual(await verify(),state);
 const result=await page.evaluate(({worn,spare})=>{
  leavePanel();p.hp=0;endRun(false);
  const s=decodeProgress(localStorage.getItem(SAVE_KEY)),r=s.exProfile.last;
  check(home&&!exRetry&&s.version===31&&s.economyVersion===1&&!s.exProfile.priest.length,'v30 death cutover');
  check(!r.riskVersion&&r.result==='death'&&!r.gold&&!p.gold&&r.initialGold===123456,'v30 death lost cash');
  check(p.gear[0]?.id===worn&&r.lost.some(o=>o.itemId===spare),'v30 protection changed');
  check(el('panel').textContent.includes('旧远征结算'),'old summary not labelled');
  exPriestAction('m5-open');
  check(dialogueState?.stage.code==='S3B'&&dialogueState.lines[1].text.includes('旧约')&&dialogueState.lines[2].text.includes('下次出发'),'misleading legacy dialogue');
  advanceDialogue(true);advanceDialogue(true);
  check(modal==='recovery'&&el('panel').textContent.includes('暂无待赎'),'unexpected legacy claim');
  return {id:r.id,loss:r.loss,cash:r.cashDelta,worn:p.gear[0].id}
 },{worn:old.worn,spare:old.spare});
 await page.reload();
 const firstNew=await page.evaluate(({id,worn})=>{
  check(exProfile.last.id===id&&home&&p.gear[0].id===worn,'old death replayed');
  leavePanel();exMapPrepare({form:'river',size:'small',seed:340630});startExpedition();
  const s=replay(),x=s.trip.ex;
  check(x.riskVersion===1&&x.recoverable.some(i=>i.itemId===worn),'next departure did not switch');
  return [s.version,s.economyVersion,x.riskVersion]
 },result);
 assert.deepEqual(firstNew,[31,1,1]);
 console.log('T12 v30/1 field, old death, new departure',state,result,firstNew)
},{raw:old.field});

// Exercise real historical data and the original conversion code, including
// partially converted (v30 / economy 0) in-flight saves.
const v29=await legacySnapshot(migrationSample);
const interrupted=await legacySnapshot(interruptedField);
const v30zero=await beforeM5Test(page=>page.evaluate(()=>{
 const s=replay();
 check(s.version===30&&s.economyVersion===0&&!s.home,'legacy bridge');
 return JSON.stringify(s)
}),{raw:interrupted.raw});

await m5Test(async page=>{
 const summary=await page.evaluate(({before,field,bridge})=>{
  const inspect=()=>{
   const s=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(s.home&&s.version===31&&s.economyVersion===1&&!s.exProfile.priest.length,'old camp cutover');
   check(p.gold===123000&&s.exProfile.last.net===-35000&&s.exProfile.last.initialGold===5000,'double conversion');
   check(services.salvageMail.length===16&&salvageFee(services.salvageMail[15])===17000,'legacy mail price');
  };
  check(localStorage.getItem(SAVE_KEY+'.beforeEconomy')===before,'lost v29 backup');
  inspect();
  for(let i=0;i<2;i++){showImport(before,'file');check(installSave(),'reinstall v29');inspect()}
  const mail=services.salvageMail[15],cash=campGold();
  redeemSalvage(15);
  check(cash-campGold()===17000&&services.salvageMail.length===15&&!exProfile.priest.length,'legacy mail charged twice');
  check([...p.bag,...vault.items].some(o=>o.id===mail.id&&!o.legacyRecoveryFee),'mail identity changed');
  const outcomes=[];
  for(const raw of [field.raw,bridge]){
   showImport(raw,'file');check(installSave()&&exActive()&&!Econ.active,'old field import');
   const s=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(s.version===30&&s.economyVersion===0&&p.gold===120,'switched units during a trip');
   check(exSearchNext(chests.find(o=>o.id===field.id)).progress===field.progress,'search restarted');
   leavePanel();
   check(exFinish(true,'撤离')&&home&&Econ.active&&!exRetry,'post-trip conversion');
   const camp=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(camp.version===31&&camp.economyVersion===1&&p.gold===120000&&!camp.exProfile.priest.length,'wrong camp version or amount');
   outcomes.push([JSON.parse(raw).version,s.version,camp.version,p.gold])
  }
  return outcomes
 },{before:v29,field:interrupted,bridge:v30zero});
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[replay().version,p.gold,exProfile.priest.length]),[31,120000,0]);
 console.log('T12 v29 camp re-import, old mail fee 17000, [input,field,camp,gold]',summary)
},{raw:v29});

// T13 uses detached copies only. Re-open after every trip to prove that the
// history and the original items, including affixes and sockets, survive.
await m5Test(async page=>{
 const collected=[];
 for(let i=0;i<3;i++){
  const one=await page.evaluate(n=>{
   if(!n){empty();check(insert(loot('coin',0,98765)),'starting coins')}
   check(home&&readyToSave&&!saveError&&exProfile.priest.length===n,'previous history lost on load');
   leavePanel();
   const item=loot('sword',2,1,0);
   item.runes=[runeKeys[0]];item.locked=true;
   check(insert(item)&&equip(item),'new sword');
   const fee=price(item),original=JSON.parse(JSON.stringify(item));
   exMapPrepare({form:'river',size:'small',seed:340651+n});startExpedition();
   const x=trip.ex;
   check(x.riskVersion===1&&x.recoverable.length===1&&x.recoverable[0].itemId===item.id,'old items in new bill');
   check(x.recoverable[0].fee===fee,'departure quote');
   const rejected=[];
   let exposed=0;
   if(!n){
    const fresh=exCargoMark(loot('sword',2),'search',1);
    check(insert(fresh),'test pickup');exposed=price(fresh);
    const good=JSON.stringify(snapshot());decodeProgress(good);
    for(const [key,change] of [
     ['missing version',x=>delete x.riskVersion],
     ['missing list',x=>delete x.recoverable],
     ['missing original',x=>x.recoverable.pop()],
     ['duplicate',x=>x.recoverable.push({...x.recoverable[0]})],
     ['contradictory departure locations',x=>x.safeGear.push(item.id)],
     ['already forfeited',x=>x.forfeited.push(item.id)],
     ['negative',x=>x.recoverable[0].fee=-1],
     ['underpriced',x=>x.recoverable[0].fee--],
     ['unknown pricing',x=>x.recoverable[0].priceVersion=9999],
     ['pickup claim',x=>Object.assign(x.recoverable[0],{itemId:fresh.id,fee:price(fresh)})]
    ]){
     const bad=JSON.parse(good);change(bad.trip.ex);
     try{decodeProgress(JSON.stringify(bad))}catch{rejected.push(key);continue}
     throw Error('accepted corrupt expedition: '+key)
    }
   }
   p.hp=0;endRun(false);
   const r=exProfile.last;
   check(home&&!exRetry&&r.held.length===1&&r.held[0].itemId===item.id&&r.heldValue===fee,'wrong held bill');
   check(r.gold===98765&&p.gold===98765&&r.loss===exposed,'death money or loss');
   return {trip:r.id,original,fee,rejected}
  },i);
  collected.push(one);
  await page.reload();
  const saved=await page.evaluate(()=>{
   const s=decodeProgress(localStorage.getItem(SAVE_KEY));
   check(home&&readyToSave&&s.version===31&&!saveError&&s.chronicle.deaths===s.exProfile.priest.length,'stored history');
   check(![...p.gear,...p.bag,...safe.items,...vault.items,...exProfile.pending].some(o=>o&&s.exProfile.priest.some(v=>o.id===v.item.id)),'duplicate live item');
   return s.exProfile.priest.map(({tripId,item,fee})=>({trip:tripId,original:item,fee})).sort((a,b)=>a.trip-b.trip)
  });
  assert.deepEqual(saved,collected.map(({trip,original,fee})=>({trip,original,fee})));
 }
 const stress=await page.evaluate(()=>{
  const stored=localStorage.getItem(SAVE_KEY),base=JSON.parse(stored);
  const rejected=[];
  const reject=(key,raw)=>{
   let failed=false;
   try{showImport(raw,'file')}catch{failed=true}
   check(failed&&localStorage.getItem(SAVE_KEY)===stored&&campGold()===98765&&exProfile.priest.length===3,'accepted corrupt camp: '+key);
   rejected.push(key)
  };
  for(const [key,change] of [
   ['missing storage',a=>delete a.priest],
   ['orphan trip',a=>a.priest[0].tripId=a.last.id+1],
   ['zero quote',a=>a.priest[0].fee=0],
   ['negative price',a=>a.priest[0].fee=-1],
   ['altered price',a=>a.priest[0].fee++],
   ['pricing version',a=>a.priest[0].priceVersion=9999],
   ['bad count',a=>a.priest[0].item.count=2],
   ['fake loan',a=>a.priest[0].item.mercy=true],
   ['duplicate entry',a=>a.priest.push(a.priest[0])],
   ['cross container',a=>a.pending.push(a.priest[0].item)],
   ['serializer overflow',(a,s)=>a.priest[0].item.id=s.serial],
   ['temporary lots',a=>a.priest[0].item.exLots=[{id:a.priest[0].item.id,n:1,from:'start',zone:-1}]],
   ['statement total',a=>a.last.heldValue++],
   ['statement quote',a=>a.last.held[0].fee++],
   ['statement version',a=>delete a.last.riskVersion],
   // The summary can balance internally while contradicting a still-held
   // original. It remains valid after a future redemption removes the item.
   ['different original',a=>a.last.held[0].itemId=a.priest.find(o=>o.tripId!==a.last.id).item.id],
   ['balanced but wrong fee',a=>{
    a.last.held[0].fee++;a.last.held[0].value++;a.last.heldValue++
   }],
   ['held and retained',a=>a.last.held[0].itemId=a.last.retained.find(o=>o.key==='coin').itemId],
   ['unsupported save',(a,s)=>s.version++],
   ['currency overflow',(a,s)=>s.hero.bag.find(o=>o.key==='coin').count=ECO_GOLD_LIMIT+1]
  ]){
   const bad=structuredClone(base);change(bad.exProfile,bad);reject(key,JSON.stringify(bad))
  }
  const paid=structuredClone(base),report=paid.exProfile.last;
  const latest=paid.exProfile.priest.find(row=>row.tripId===report.id);
  paid.exProfile.priest=paid.exProfile.priest.filter(row=>row!==latest);
  paid.hero.bag.find(o=>o.key==='coin').count-=latest.fee;
  paid.hero.gear[0]=latest.item;
  const archived=decodeProgress(JSON.stringify(paid)).exProfile.last;
  check(archived.held[0].itemId===latest.item.id&&archived.heldValue===latest.fee,'historical bill required a live item');
  const money=structuredClone(base),coin=money.hero.bag.find(o=>o.key==='coin');
  check(!money.vault.items.length&&!coin.exLots,'unexpected money fixture');
  coin.count=ECO_GOLD_LIMIT-1;
  const bank={...coin,id:money.serial++,gx:0,gy:0,count:1};
  money.vault.items.push(bank);
  decodeProgress(JSON.stringify(money));
  bank.count++;
  reject('combined cash overflow',JSON.stringify(money));
  // A synthetic, fully populated older history and a separate UTF-8 limit
  // check (JSON trailing spaces keep scan complexity identical at the limit).
  const long=structuredClone(base),a=long.exProfile,batch=1100;
  for(const row of a.priest)row.tripId+=batch;
  a.last.id+=batch;long.trip.id+=batch;long.chronicle.runs+=batch;long.chronicle.deaths+=batch;
  const repeated=Array.from({length:batch},(_,i)=>{
   const row=structuredClone(a.priest[0]);
   row.tripId=i+1;row.item.id=long.serial++;return row
  });
  a.priest.unshift(...repeated);
  const raw=JSON.stringify(long),bytes=new TextEncoder().encode(raw).length;
  const max=raw+' '.repeat(MAX_SAVE_BYTES-bytes);
  check(decodeProgress(max).exProfile.priest.length===a.priest.length,'near-limit truncation');
  reject('UTF-8 over limit',max+' ');
  showImport(raw,'file');check(installSave(),'large history could not be stored');
  return {rejected,bytes,count:a.priest.length,limit:MAX_SAVE_BYTES}
 });
 await page.reload();
 const loaded=await page.evaluate(()=>{
  const a=exProfile.priest;
  check(readyToSave&&home&&!saveError&&new Set(a.map(row=>row.item.id)).size===a.length,'long history not restored');
  return a.length
 });
 assert.equal(loaded,stress.count);
 const pressure=await page.evaluate(()=>{
  leavePanel();
  const sword=loot('sword',2);
  check(insert(sword)&&equip(sword),'capacity test original');
  exMapPrepare({form:'river',size:'small',seed:340651});
  const original=JSON.stringify(snapshot()),bytes=v=>new TextEncoder().encode(v).length;
  check(startExpedition()&&!home,'valid long archive prevented departure');
  const raw=localStorage.getItem(SAVE_KEY),field=decodeProgress(raw,true);
  const reserve=bytes(JSON.stringify(exRiskHeadroom(field)));
  const atLimit=raw+' '.repeat(MAX_SAVE_BYTES-bytes(raw)-reserve);
  decodeProgress(atLimit,true);
  decodeProgress(atLimit+' ');
  let blocked=false;
  try{decodeProgress(atLimit+' ',true)}catch(e){blocked=e.message===exRiskText('capacity')}
  check(blocked,'did not reserve the final receipt space');
  // Fill a separate, valid camp up to the shape scanner's limit. The camp
  // still fits, while adding a generated map must refuse departure atomically.
  const s=decodeProgress(original),a=s.exProfile;
  const size=v=>1+(v&&typeof v==='object'?Object.values(v).reduce((n,o)=>n+size(o),0):0);
  const batch=Math.floor((179900-size(s))/size(a.priest[0]));
  check(batch>0,'unexpected shape budget');
  for(const row of a.priest)row.tripId+=batch;
  a.last.id+=batch;s.trip.id+=batch;s.chronicle.runs+=batch;s.chronicle.deaths+=batch;
  const earlier=Array.from({length:batch},(_,i)=>{
   const row=structuredClone(a.priest[0]);
   row.tripId=i+1;row.item.id=s.serial++;return row
  });
  a.priest.unshift(...earlier);
  const full=JSON.stringify(s);
  restoreProgress(decodeProgress(full));leavePanel();
  ecoCommit(full);
  check(localStorage.getItem(SAVE_KEY)===full,'could not store near-limit camp');
  const ids=()=>exProfile.priest.map(q=>q.item.id).join(),before=ids();
  check(!startExpedition()&&home&&!trip.ex&&!exBusy&&saveError?.includes(exRiskText('capacity')),'unsafe departure accepted or no capacity warning');
  check(p.gear[0]?.id===sword.id&&p.gold===98765&&before===ids()&&localStorage.getItem(SAVE_KEY)===full,'capacity rollback changed assets');
  return {reserve,blocked,campItems:a.priest.length,campBytes:bytes(full),nodes:size(s)}
 });
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[home,readyToSave,exProfile.priest.length,p.gold,p.gear[0]?.key]),[true,true,pressure.campItems,98765,'sword']);
 console.log('T13 receipt boundary and rollback',pressure);
 console.log('T13 trip rejections',collected[0].rejected);
 console.log('T13 [trip,id,fee] after restart',collected.map(x=>[x.trip,x.original.id,x.fee]));
 console.log('T13 corrupt imports rejected, long history reload',stress)
});
