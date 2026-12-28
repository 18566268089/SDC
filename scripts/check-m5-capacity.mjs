// M5.5 T13 / T18. Disposable local beta in Chrome. Do not run against a player profile.
// Timing groups match the M4 large-map seeds. History is a validated synthetic
// expansion of one real six-piece death, not hundreds of hand-played runs.
import {m5Test} from './m5-fixture.mjs';
import {cpus,platform} from 'node:os';
import assert from 'node:assert/strict';

function setup(){
 window.requestAnimationFrame=()=>0;
 const encoder=new TextEncoder();
 const bytes=raw=>encoder.encode(raw).length;
 const nodes=v=>1+(v&&typeof v==='object'?Object.values(v).reduce((n,o)=>n+nodes(o),0):0);
 const metrics=raw=>({bytes:bytes(raw),nodes:nodes(JSON.parse(raw)),chars:raw.length});
 const rng=seed=>{Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)};
 rng(340800);
 empty();
 const equipSix=()=>{
   for(const key of ['sword','mail','ring','helm','boots','gloves']){
    const o=loot(key,4,1,2);
    const extra=Object.keys(affixDefs).find(k=>!o.mods.some(m=>m.key===k));
    o.mods.push(makeAffixObj(extra,4,2));o.runes=runeKeys.slice(0,2);o.locked=true;
    setTemper(o,gearMaxPlus(o));o.m3=o.m6=o.m9=true;
    for(const m of o.mods.slice(0,3)){m.stars=1;updateMod(m)}
    check(o.mods.length===4&&o.runes.length===2&&insert(o)&&equip(o),'gear '+key)
   }
  };
 const cash=1e10;
 check(insert(loot('coin',0,cash)),'liquid funds');
 equipSix();
 exMapPrepare({size:'large',seed:340800,form:'river'});
 check(startExpedition()&&trip.ex.recoverable.length===6,'first departure '+saveError);
 p.hp=0;endRun(false);
 check(home&&!exRetry&&exProfile.priest.length===6,'first settlement '+saveError);
 leavePanel();pendingStoryQueue=[];dialogueState=null;equipSix();
 exMapPrepare({size:'large',seed:340800,prefer:7,form:'river',bonus:true});
 const base=JSON.stringify(snapshot());
 const original=decodeProgress(base),one=original.exProfile.priest;
 const make=batches=>{
  const s=JSON.parse(base),a=s.exProfile;
  const past=[];
  for(let t=1;t<batches;t++){
   for(const source of a.priest){
    const q=structuredClone(source);q.item.id=s.serial++;q.tripId=t;
    past.push(q)
   }
  }
  s.chronicle.deaths+=batches-1;s.chronicle.runs+=batches-1;
  a.priest.unshift(...past);
  return JSON.stringify(s)
 };
 const backups=[BACKUP_KEY,SAVE_KEY+'.beforeEconomy.import'];
 const store=(raw,backupRaw)=>{
  restoreProgress(decodeProgress(raw));leavePanel();ecoCommit(raw);
  if(backupRaw!==raw)decodeProgress(backupRaw);
  for(const key of backups)ecoBackup(key,backupRaw);
  check(localStorage.getItem(SAVE_KEY)===raw&&backups.every(k=>localStorage.getItem(k)===backupRaw),'initial backup mismatch')
 };
 const noLoss=(raw,backupRaw)=>{
  check(home&&readyToSave&&!trip.ex&&!exRetry&&!exBusy,'failed to restore camp');
  const s=JSON.parse(raw);
  check(localStorage.getItem(SAVE_KEY)===raw&&backups.every(k=>localStorage.getItem(k)===backupRaw),'camp or backup overwritten');
  check(JSON.stringify(s.exProfile.priest)===JSON.stringify(exProfile.priest)&&p.gold===cash&&
   s.hero.gear.every((o,i)=>o.id===p.gear[i]?.id),'lost item or money')
 };
 const sample=({batches,i})=>{
  const seed=340800+i,form=exForms[i%4],ms={};
  const measure=(key,fn)=>{
   const start=performance.now(),result=fn();
   ms[key]=+(performance.now()-start).toFixed(3);
   return result
  };
  rng(seed);
  const raw=make(batches),backupRaw=make(Math.min(175,batches));
  store(raw,backupRaw);
  const m=exMapPrepare({size:'large',seed,form,prefer:7,bonus:true});
  check(m.version===3&&m.seed===seed&&m.size==='large','wrong map '+seed);
  const prior=JSON.stringify(exProfile.priest);
  const ids=p.gear.map(o=>o.id);
  check(measure('depart',()=>startExpedition())&&exActive()&&trip.ex.riskVersion===1,'departure '+seed+' / '+batches+' '+saveError);
  const field=localStorage.getItem(SAVE_KEY);
  const decoded=measure('decode',()=>decodeProgress(field));
  check(decoded.trip.ex.recoverable.length===6&&decoded.exProfile.priest.length===6*batches,'lost manifest');
  const reserve=metrics(JSON.stringify(exRiskHeadroom(decoded)));
  measure('settle',()=>{p.hp=0;endRun(false);el('panel').getBoundingClientRect()});
  check(home&&!exRetry&&exProfile.last.held.length===6&&p.gold===cash,'death '+saveError);
  check(prior===JSON.stringify(exProfile.priest.slice(0,-6))&&ids.every(id=>exProfile.last.held.some(r=>r.itemId===id)),'death changed older rows');
  const settled=localStorage.getItem(SAVE_KEY);
  const saved=measure('decodeCamp',()=>decodeProgress(settled));
  check(saved.exProfile.priest.length===(batches+1)*6,'lost receipt');
  const q=measure('quoteAll',()=>exRedeemQuote('all'));
  check(q.count===saved.exProfile.priest.length&&q.total===saved.exProfile.priest.reduce((s,r)=>s+r.fee,0)&&
   q.total<cash&&(q.ok||q.error.includes('行囊')),'invalid quote '+q.error);
  check(p.gold===cash&&localStorage.getItem(SAVE_KEY)===settled&&backups.every(k=>localStorage.getItem(k)===backupRaw),'preview charged or backup overwritten');
  return {batches,seed,form,ms,camp:metrics(raw),field:metrics(field),reserve,settled:metrics(settled),backupEach:bytes(backupRaw),
   quote:{count:q.count,total:q.total,ok:q.ok,error:q.error}}
 };
 const quota=()=>{
  const raw=make(300),backupRaw=make(200);
  store(raw,backupRaw);
  const result={camp:metrics(raw),backupEach:metrics(backupRaw),seed:340800};
  rng(result.seed);
  exMapPrepare({size:'large',seed:result.seed,prefer:7,form:'river',bonus:true});
  // Observe the real write without replacing the browser's quota behavior.
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k===SAVE_KEY)result.attempt=metrics(v);
   try{return write.call(this,k,v)}
   catch(e){result.storageError=e.name;throw e}
  };
  let started;
  try{started=startExpedition()}finally{Storage.prototype.setItem=write}
  if(started){
   check(!result.storageError&&trip.ex?.riskVersion===1,'unsafe write succeeded');
   p.hp=0;endRun(false);check(home&&!exRetry,'settlement after large write');
   result.blocked=false;
  }else{
   check(result.storageError==='QuotaExceededError'&&saveError.includes(exRiskText('capacity')),'unexpected quota result '+saveError);
   noLoss(raw,backupRaw);
   result.blocked=true;result.message=saveError;
   const row=exProfile.priest[0],q=exRedeemQuote(row.item.id);
   check(q.ok&&exRedeemCommit(q).ok&&cash-p.gold===row.fee,'could not redeem after quota refusal');
   check(backups.every(k=>localStorage.getItem(k)===backupRaw),'quota retry damaged backup');
   result.returned=row.item.id;result.paid=q.total
  }
  return result
 };
 const boundary=()=>{
  const batchNodes=nodes(one)-1;
  const batches=1+Math.floor((179999-nodes(original))/batchNodes);
  const raw=make(batches),backupRaw=make(125);
  store(raw,backupRaw);
  rng(340800);
  exMapPrepare({size:'large',seed:340800,prefer:7,form:'river',bonus:true});
  check(!startExpedition()&&saveError.includes(exRiskText('capacity')),'unsafe departure accepted or not marked as capacity '+saveError);
  const bad=saveError;
  noLoss(raw,backupRaw);
  const click=name=>{
   const b=el('panel').querySelector('[data-do="m5-'+name+'"]');
   check(b&&!b.disabled,'missing '+name);b.click()
  };
  exPriestOpen('open','priest');
  const target=exProfile.priest.find(q=>q.item.id===exPriestView.id);
  click('one');
  const q=exPriestView.review?.quote;
  check(q?.ok&&q.total===target.fee,'single claim not reachable');
  click('confirm');
  const after=localStorage.getItem(SAVE_KEY),s=decodeProgress(after);
  check(p.gold===cash-target.fee&&s.exProfile.priest.length===batches*6-1,'single claim refused '+exPriestView.notice);
  check(s.hero.bag.some(o=>o.id===target.item.id)&&backups.every(k=>localStorage.getItem(k)===backupRaw),'single claim or backup lost');
  return {batches,prior:metrics(raw),backupEach:bytes(backupRaw),blocked:bad,
   after:metrics(after),count:s.exProfile.priest.length,returned:target.item.id,paid:q.total,gold:p.gold}
 };
 window.capacity={sample,boundary,quota};
 return {firstBatch:metrics(JSON.stringify(one)),initial:metrics(base),gear:one.map(({item:o})=>[o.key,o.grade,o.tier,o.plus,o.mods.length,o.runes.length])}
}
function percentiles(rows){
 const keys=['camp.bytes','camp.nodes','field.bytes','field.nodes','reserve.bytes','reserve.nodes','settled.bytes','settled.nodes','ms.decode','ms.depart','ms.settle','ms.decodeCamp','ms.quoteAll'];
 return Object.fromEntries(keys.map(metric=>{
  const [group,k]=metric.split('.');
  const sorted=rows.map(row=>row[group][k]).sort((a,b)=>a-b);
  const pct=q=>sorted[Math.ceil(rows.length*q)-1];
  return [metric,{p50:pct(.5),p95:pct(.95)}]
 }))
}
const data=await m5Test(async page=>{
 const setupInfo=await page.evaluate(setup);
 const report={os:platform(),cpu:cpus()[0]?.model,chrome:page.context().browser().version(),setupInfo,rows:[],stats:{}};
 report.quota=await page.evaluate(()=>capacity.quota());
 const groups=[1,40,120,200,300];
 for(let i=-1;i<12;i++){
  for(const batches of i%2?groups.slice().reverse():groups){
   const row=await page.evaluate(opts=>capacity.sample(opts),{batches,i:i<0?3:i});
   if(i>=0)report.rows.push(row)
  }
 }
 for(const batches of groups){
  const rows=report.rows.filter(r=>r.batches===batches);
  assert.equal(rows.length,12);
  report.stats[batches]=percentiles(rows)
 }
 report.boundary=await page.evaluate(()=>capacity.boundary());
 await page.reload();
 assert.equal(await page.evaluate(r=>home&&readyToSave&&!saveError&&exProfile.priest.length===r.count&&p.gold===r.gold&&
  p.bag.filter(o=>o.id===r.returned).length===1&&!exProfile.priest.some(q=>q.item.id===r.returned),report.boundary),true);
 report.boundary.reloaded=true;
 return report
});
console.log(JSON.stringify(data,null,2));
