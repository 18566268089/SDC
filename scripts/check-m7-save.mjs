// H16 / H17 / H18 writer compatibility. Use real pre-M7 profiles and decoder,
// retaining all full snapshots in memory in isolated offline browser contexts.
import {audit,baseBuild,baseline,m7Test,referenceSamples} from './m7-fixture.mjs';
import assert from 'node:assert/strict';

const report=await m7Test(async old=>{
 const {raw}=await referenceSamples(old);
 assert.equal(JSON.parse(raw.held).version,31);
 assert.equal(JSON.parse(raw.sold).hero.bag.some(o=>o.key==='exUltimateCurio'),false);
 assert.equal(JSON.parse(raw.held).hero.bag.find(o=>o.key==='exUltimateCurio').name,'终极收藏品（暂称）');

 const results=await m7Test(async page=>{
  const ledger=await page.evaluate(raw=>{
   const {key}=m7;
   const restore=input=>{restoreProgress(decodeProgress(input));pendingStoryQueue=[];dialogueState=null;leavePanel()};
   const title=o=>o?.key===key&&o.name==='烬月之心';
   const legacy={v:1,legacy:true,firstDay:null,firstZone:null,returnTrips:0,lastTripId:null};
   const summary={};
   for(const name of ['sold','held','safe','bag','inventory','multi300888','multi926624']){
    const source=raw[name],original=JSON.parse(source);
    restore(source);
    const received=!['bag','inventory'].includes(name),s=replay();
    check(!exHeartPlaying(),'auto ceremony on migration');
    check(s.version===(received?33:31)&&s.exProfile.returned.includes(key)===received,'wrong migration '+name);
    const h=s.exProfile.emberHeart;
    check(received?Object.keys(legacy).every(k=>legacy[k]===h?.[k]):h===undefined,'invented history '+name);
    check(!s.pendingRelics.includes(key),'stale celebration '+name);
    const a=original.exProfile.last,b=s.exProfile.last;
    if(a)check(a.net===b.net&&a.lootVal===b.lootVal&&a.cashDelta===b.cashDelta,'revalued receipt '+name);
    const copies=[...s.hero.bag,...s.safe.items,...s.vault.items,...(b?.retained||[]),...(b?.lost||[]),...(b?.shipped||[])];
    check(copies.filter(o=>o.key===key).every(title),'stale name '+name);
    if(name==='sold'){
     check(campGold()===13140000&&!findRelicCopies(key).length&&exHeartPlay(),'sold pre-upgrade copy');
     exHeartDismiss()
    }
    restore(JSON.stringify(s));
    check(JSON.stringify(replay().exProfile.emberHeart)===JSON.stringify(h),'second import changed history '+name);
    summary[name]={version:s.version,legacy:h?.legacy??null,copies:s.hero.bag.filter(o=>o.key===key).length+s.safe.items.filter(o=>o.key===key).length}
   }
   const fallback=JSON.parse(raw.sold);
   delete fallback.exProfile.returned;
   restore(JSON.stringify(fallback));
   check(exProfile.emberHeart?.legacy&&exProfile.emberHeart.returnTrips===0,'lost last-report fallback');
   m7.take(m7.start({seed:10744,fresh:false}));m7.finish();
   check(!exRetry&&!exHeartPlaying()&&exProfile.emberHeart?.legacy&&exProfile.emberHeart.returnTrips===1&&
    exProfile.emberHeart.firstZone===null&&exProfile.emberHeart.firstDay===null,'legacy replay overwrote original');
   summary.legacyThenNew={sinceUpgrade:exProfile.emberHeart.returnTrips,firstDay:exProfile.emberHeart.firstDay};
   const pre=JSON.parse(raw.held);
   pre.pendingRelics=['voidEye',key,key];
   restore(JSON.stringify(pre));
   check(pendingRelics.length===1&&pendingRelics[0]==='voidEye','filtered other mythics');
   for(const phase of ['hidden','revealed']){
    restore(raw[phase]);
    const b=chests.find(o=>o.exPlace==='plot-6'),o=b.items.find(i=>i.key===key);
    check(!home&&title(o)&&o.known===(phase==='revealed')&&!exProfile.emberHeart&&snapshot().version===31,'old field '+phase);
    m7.take(m7.enter('plot-6'));m7.finish();
    check(!exRetry&&exHeartPlaying()&&exProfile.emberHeart?.firstZone===6&&exProfile.emberHeart.returnTrips===1,'old search '+phase);
    exHeartDismiss();summary[phase]={firstZone:exProfile.emberHeart.firstZone,returns:exProfile.emberHeart.returnTrips}
   }
   restore(raw.shipped);
   check(!home&&trip.ex.shipped.some(title)&&exProfile.pending.some(title)&&!exProfile.emberHeart&&!exProfile.returned.includes(key),'old shipment credited early');
   const receipt=m7.finish('death');
   check(!exRetry&&exHeartPlaying()&&receipt.lootVal===13140000&&exProfile.emberHeart?.firstZone===2&&
    exProfile.emberHeart.returnTrips===1&&receipt.shipped.some(title),'old shipment failed settlement '+saveError);
   summary.shipped={zone:exProfile.emberHeart.firstZone,version:snapshot().version,cashDelta:receipt.cashDelta};
   // Simulate process exit after the receipt commits but before the player skips.
   return summary
  },raw);
  await page.reload();
  const checks=await page.evaluate(oldSale=>{
   check(!exHeartPlaying()&&exProfile.emberHeart?.returnTrips===1&&snapshot().version===33,'reload after commit');
   const latest=JSON.stringify(replay()),slot=localStorage.getItem(SAVE_KEY),rejects=[];
   function reject(name,input){
    let failure='';
    try{decodeProgress(input)}catch(e){failure=e.message}
    check(failure,'accepted malformed '+name);
    check(localStorage.getItem(SAVE_KEY)===slot,'overwrote main '+name);rejects.push(name)
   }
   const unmarked=JSON.parse(latest);delete unmarked.channel;
   reject('unmarked v33',JSON.stringify(unmarked));
   for(const [name,mutate] of [
    ['missing archive',a=>delete a.emberHeart],
    ['missing history',a=>delete a.returned],
    ['missing key',a=>a.returned=[]],
    ['duplicate key',a=>a.returned.push(m7.key)],
    ['unknown schema',a=>a.emberHeart.v=99],
    ['missing count',a=>delete a.emberHeart.returnTrips],
    ['negative count',a=>a.emberHeart.returnTrips=-1],
    ['fractional count',a=>a.emberHeart.returnTrips=.5],
    ['zero count',a=>a.emberHeart.returnTrips=0],
    ['future trip',a=>a.emberHeart.lastTripId=a.last.id+1],
    ['wrong last trip',a=>a.emberHeart.lastTripId=a.last.id-1],
    ['missing day',a=>a.emberHeart.firstDay=null],
    ['year zero',a=>a.emberHeart.firstDay='0000-01-01'],
    ['calendar overflow',a=>a.emberHeart.firstDay='2026-02-29'],
    ['out of bounds',a=>a.emberHeart.firstZone=9],
    ['string zone',a=>a.emberHeart.firstZone='2'],
    ['invalid history marker',a=>a.emberHeart.legacy=true],
    ['duplicate receipt instance',a=>a.last.shipped.push({...a.last.shipped[0]})]
   ]){
    const sample=JSON.parse(latest);mutate(sample.exProfile);reject(name,JSON.stringify(sample))
   }
   const zero=JSON.parse(latest);zero.exProfile.emberHeart.firstZone=0;
   check(decodeProgress(JSON.stringify(zero)).exProfile.emberHeart.firstZone===0,'valid zone 0');
   const prior=localStorage.getItem(BACKUP_KEY);
   for(const corrupt of ['{',latest.slice(0,-41)]){
    let bad=false;try{showImport(corrupt,'file')}catch{bad=true}
    check(bad&&localStorage.getItem(SAVE_KEY)===slot&&localStorage.getItem(BACKUP_KEY)===prior,'corrupt import overwrote a good slot')
   }
   // Deliberate import backs up the previous v33 before installing an old sold archive.
   showImport(oldSale,'file');check(installSave()&&exProfile.emberHeart?.legacy,'import v31 sold');
   const backup=localStorage.getItem(BACKUP_KEY);
   check(backup&&JSON.parse(backup).version===33,'v33 backup missing');
   showImport(backup,'file');check(installSave()&&!exProfile.emberHeart?.legacy&&exProfile.emberHeart.firstZone===2&&
    exProfile.emberHeart.returnTrips===1&&!exHeartPlaying(),'restore previous backup');
   const toCheck=JSON.stringify(replay());
   m7.take(m7.start({seed:926624}));
   const inFlight=JSON.stringify(replay());
   for(const hostile of ['duplicate','missing','alien']){
    const x=JSON.parse(inFlight),order=x.trip.ex.emberHeartOrder;
    if(hostile==='duplicate')order.push(order[0]);
    else if(hostile==='missing')order.push(x.trip.ex.treasureLog.find(o=>!o.seen).id);
    else order[0]=x.serial+1;
    let rejected=false;
    try{decodeProgress(JSON.stringify(x))}catch{rejected=true}
    check(rejected,'unverified reveal id '+hostile);rejects.push('reveal '+hostile)
   }
   m7.take(m7.enter('plot-3'));m7.finish();
   check(!exRetry&&exHeartPlaying(),'dual custody control');
   exHeartDismiss();
   const dual=JSON.stringify(replay());
   for(const hostile of ['duplicate source','retained freshCount']){
    const s=JSON.parse(dual),[a,b]=s.exProfile.last.retained.filter(o=>o.key===m7.key);
    check(a&&b&&a.itemId!==b.itemId&&a.fresh===1&&b.fresh===1,'two genuine units required');
    if(hostile==='duplicate source')a.heartSourceId=b.itemId;
    else a.freshCount=0;
    let rejected=false;
    try{decodeProgress(JSON.stringify(s))}catch{rejected=true}
    check(rejected,'accepted '+hostile);rejects.push(hostile)
   }
   return {toCheck,rejects,restored:true}
  },raw.sold);
  await page.evaluate(input=>localStorage.setItem(SAVE_KEY,input),raw.sold);
  await page.reload();
  const boot=await page.evaluate(input=>{
   const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
   check(readyToSave&&saved.version===33&&saved.exProfile.emberHeart.legacy&&!exHeartPlaying(),'boot migration');
   check(localStorage.getItem(SAVE_KEY+'.beforeM7')===input,'old bytes not preserved');
   return {archive:saved.version,backup:true,autoPlayed:false}
  },raw.sold);
  return {ledger,boot,...checks}
 },{m6:process.argv.includes('--m6')});
 const {toCheck,...summary}=results;
 const oldWriter=await old.evaluate(input=>{
  const before=localStorage.getItem(SAVE_KEY);let error='';
  try{decodeProgress(input)}catch(e){error=e.message}
  check(error&&before===localStorage.getItem(SAVE_KEY),'old client accepted v33');
  return {version:SAVE_VERSION,rejected:true,reason:error}
 },toCheck);
 return {baseBuild,baseline,...summary,oldWriter}
},{revision:baseline});

assert.equal(report.oldWriter.version,31);
assert.equal(report.rejects.length,24);
audit('m7-save'+(process.argv.includes('--m6')?'-m6':'')+'.json',report);
console.log('M7 H16–H18 archive',JSON.stringify(report))
