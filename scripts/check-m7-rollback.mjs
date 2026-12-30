// M7.5 H16–18 / H20. Chromium contexts use only the synthetic origin in
// economy-fixture. The original saves never leave memory or the test browser.
import {baseline as source,m7Test,referenceSamples} from './m7-fixture.mjs';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,basename} from 'node:path';
import assert from 'node:assert/strict';
const trees={'SDC-pages':'integrated','SDC-M7-beta':'beta','SDC-M7-3510':'beta3510'};
const label=trees[basename(process.cwd())];
assert(label,'unknown checkout');
const baseline=label==='beta3510'?'eb09e7a':source;
const head=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();
const folder=resolve('../docs/reviews/C3-M7/part3/rollback');
const evidence={baseline,head,label,isolated:true};
function record(){
 if(process.argv.includes('--report')){
  mkdirSync(folder,{recursive:true});
  writeFileSync(resolve(folder,label+'.json'),JSON.stringify(evidence,null,2)+'\n');
 }
}
const oldCache=new Map();
const mime={js:'application/javascript',css:'text/css',json:'application/json',html:'text/html',webp:'image/webp',png:'image/png'};
async function legacyRoute(route,origin){
 const url=new URL(route.request().url()),path=decodeURIComponent(url.pathname.slice(1));
 if(url.origin!==origin||!path||path.includes('..'))return route.abort();
 if(!oldCache.has(path)){
  try{oldCache.set(path,execFileSync('git',['show',baseline+':docs/'+path],{maxBuffer:32e6,stdio:['ignore','pipe','ignore']}))}
  catch{return route.abort()}
 }
 return route.fulfill({body:oldCache.get(path),contentType:mime[path.split('.').at(-1)]||'application/octet-stream'})
}
try{
 await m7Test(async(page,origin)=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let historical=true;
  await page.route('**/*',r=>historical?legacyRoute(r,origin):r.fallback());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('useM6'))window.SDC_M6_TEST=true;
   if(sessionStorage.getItem('rejectM7')){
    const fn=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
     if(this===localStorage&&k.endsWith('.beforeM7')){
      window.archiveRejected=true;
      throw new DOMException('test migration refusal','QuotaExceededError')
     }
     return fn.call(this,k,v)
    }
   }
  });
  await page.reload();
  const {raw,facts}=await referenceSamples(page);
  assert.equal(facts.sold.cash,13140000);
  assert.equal(JSON.parse(raw.sold).version,31);
  // Place the old sold file in a fresh fixture slot and force backup denial.
  await page.evaluate(source=>{
   check(typeof exHeartPlay==='undefined'&&SAVE_VERSION===31,'3508 client required');
   readyToSave=false;
   localStorage.setItem(SAVE_KEY,source);
   localStorage.setItem(GM_SAVE_KEY,'gm-sentinel');
   localStorage.setItem('emberWatch.camp.v22','stable-sentinel');
   sessionStorage.setItem('rejectM7','1')
  },raw.sold);
  historical=false;await page.reload();
  evidence.noSpace=await page.evaluate(source=>{
   sessionStorage.removeItem('rejectM7');
   return {backupAttempted:!!window.archiveRejected,paused:!readyToSave,oldUnchanged:localStorage.getItem(SAVE_KEY)===source,save:saveGame({forceDisk:true})}
  },raw.sold);
  assert.deepEqual(evidence.noSpace,{backupAttempted:true,paused:true,oldUnchanged:true,save:false});
  await page.reload();
  evidence.legacy=await page.evaluate(source=>{
   const old=JSON.parse(source),s=JSON.parse(localStorage.getItem(SAVE_KEY));
   const delta=[...new Set([...Object.keys(s),...Object.keys(old)])].filter(k=>JSON.stringify(old[k])!==JSON.stringify(s[k]));
   check(readyToSave&&!exHeartPlaying()&&localStorage.getItem(SAVE_KEY+'.beforeM7')===source,'migration backup');
   check(s.version===33&&s.exProfile.emberHeart.legacy&&s.achievements.title==='执月者'&&!findRelicCopies(m7.key).length,'legacy qualification');
   return {from:old.version,to:s.version,delta,archive:s.exProfile.emberHeart,balance:campGold(),copies:findRelicCopies(m7.key).length,auto:exHeartPlaying()}
  },raw.sold);
  assert.equal(evidence.legacy.balance,13140000);
  assert.deepEqual(evidence.legacy.archive,{v:1,legacy:true,firstDay:null,firstZone:null,returnTrips:0,lastTripId:null});
  // A distinct file contains stock but has no historical qualification.
  await page.evaluate(input=>{
   showImport(input,'file');
   check(installSave()&&readyToSave&&!exHeartHonored()&&!exHeartPlaying()&&!exProfile.emberHeart&&snapshot().version===31,'cross-file leakage');
  },raw.inventory);
  const [stale]=await Promise.all([page.waitForEvent('popup'),page.evaluate(()=>{window.open('about:blank','fixture-old')})]);
  stale.on('pageerror',e=>errors.push(e.message));
  await stale.route('**/*',r=>legacyRoute(r,origin));
  await stale.goto(origin+'/index.html');
  assert.equal(await stale.evaluate(()=>readyToSave&&SAVE_VERSION===31),true);
  const actual=await page.evaluate(()=>{
   const b=m7.start({seed:6004,cash:7});
   const item=m7.take(b);m7.finish();
   check(exHeartPlaying()&&!exRetry,'fresh receipt');
   exHeartDismiss();pendingStoryQueue=[];dialogueState=null;leavePanel();panel('merchant');
   check(!sellItem(item)&&sellItem(item)&&campGold()===13140007,'one real sale');
   check(saveGame({verify:true,forceDisk:true}),'cannot persist sale');
   // Freeze this known-good writer only. Leave the other tab untouched
   // and let Chromium deliver the last of the queued storage events.
   readyToSave=false;
   return localStorage.getItem(SAVE_KEY)
  });
  assert.equal(JSON.parse(actual).version,33);
  await stale.waitForFunction(src=>!readyToSave&&localStorage.getItem(SAVE_KEY)===src,actual,{timeout:7500,polling:50});
  evidence.oldTab=await stale.evaluate(src=>({
   paused:!readyToSave,manualWrite:saveGame({forceDisk:true}),unchanged:localStorage.getItem(SAVE_KEY)===src
  }),actual);
  assert.deepEqual(evidence.oldTab,{paused:true,manualWrite:false,unchanged:true});
  await stale.close();
  await page.evaluate(src=>{check(localStorage.getItem(SAVE_KEY)===src,'stale tab close wrote');readyToSave=false},actual);
  historical=true;await page.reload();
  evidence.oldBoot=await page.evaluate(src=>{
   const save=saveGame({verify:true,forceDisk:true});
   window.dispatchEvent(new Event('pagehide'));
   return {version:SAVE_VERSION,paused:!readyToSave,manualWrite:save,unchanged:localStorage.getItem(SAVE_KEY)===src}
  },actual);
  assert.deepEqual(evidence.oldBoot,{version:31,paused:true,manualWrite:false,unchanged:true});
  historical=false;await page.reload();
  evidence.reopen=await page.evaluate(src=>{
   const original=JSON.parse(src);
   check(readyToSave&&exHeartHonored()&&!exHeartPlaying(),'new reader not restored');
   check(JSON.stringify(exProfile.emberHeart)===JSON.stringify(original.exProfile.emberHeart),'metadata changed on rollback');
   return {copies:findRelicCopies(m7.key).length,balance:campGold(),returns:exProfile.emberHeart.returnTrips,
    title:achievements.title,version:snapshot().version,stable:localStorage.getItem('emberWatch.camp.v22')==='stable-sentinel',
    gm:localStorage.getItem(GM_SAVE_KEY)==='gm-sentinel'}
  },actual);
  assert.deepEqual(evidence.reopen,{copies:0,balance:13140007,returns:1,title:'执月者',version:33,stable:true,gm:true});
  record();
  // A confirmed legacy import is not an automatic write. Exercise it only
  // against a throwaway clone, then restore the fixture from memory.
  historical=true;await page.reload();
  evidence.confirmedLegacyImport=await page.evaluate(({v31,v33})=>{
   check(!readyToSave,'legacy expected to be paused');
   showImport(v31,'file');
   const ok=!!installSave(),main=localStorage.getItem(SAVE_KEY),backup=localStorage.getItem(BACKUP_KEY);
   const leak={allowed:ok,retainedV33:main===v33||backup===v33};
   readyToSave=false;localStorage.setItem(SAVE_KEY,v33);
   return leak
  },{v31:raw.inventory,v33:actual});
  historical=false;await page.reload();
  // Normal import offers one-step undo. A rejected restore must not
  // replace this undo file with the still-current, unrelated character.
  evidence.undo=await page.evaluate(src=>{
   showImport(src,'file');check(installSave()&&!exHeartHonored(),'different profile');
   const old=localStorage.getItem(BACKUP_KEY),main=localStorage.getItem(SAVE_KEY);
   check(JSON.parse(old).version===33&&JSON.parse(main).version===31,'old slot not retained');
   showImport(old,'backup');
   const fn=Storage.prototype.setItem;
   let attempted=false,imported;
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k===SAVE_KEY){attempted=true;throw new DOMException('test refusal','QuotaExceededError')}
    return fn.call(this,k,v)
   };
   try{imported=!!installSave()}finally{Storage.prototype.setItem=fn}
   const intact=localStorage.getItem(BACKUP_KEY)===old;
   check(localStorage.getItem(SAVE_KEY)===main&&readyToSave,'working progress changed');
   showImport(old,'backup');
   check(installSave()&&snapshot().version===33&&exProfile.emberHeart?.returnTrips===1&&
    campGold()===13140007&&!exHeartPlaying(),'confirmed backup could not resume');
   return {attempted,imported,backupIntact:intact,retry:true,undoVersion:JSON.parse(localStorage.getItem(BACKUP_KEY)).version}
  },raw.inventory);
  // Corrupt the main slot only after preserving a good backup.
  await page.evaluate(src=>{
   readyToSave=false;localStorage.setItem(BACKUP_KEY,src);
   localStorage.setItem(SAVE_KEY,src.slice(0,-19))
  },actual);
  await page.reload();
  evidence.damaged=await page.evaluate(src=>{
   check(!readyToSave&&!saveGame()&&localStorage.getItem(SAVE_KEY)===src.slice(0,-19),'corruption not stopped');
   showImport(localStorage.getItem(BACKUP_KEY),'backup');
   const fn=Storage.prototype.setItem;
   let attempted=false,imported;
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k===SAVE_KEY){attempted=true;throw new DOMException('test refusal','QuotaExceededError')}
    return fn.call(this,k,v)
   };
   try{imported=!!installSave()}finally{Storage.prototype.setItem=fn}
   const out={attempted,imported,paused:!readyToSave,mainIntact:localStorage.getItem(SAVE_KEY)===src.slice(0,-19),
    backupIntact:localStorage.getItem(BACKUP_KEY)===src};
   return out
  },actual);
  record();
  assert.deepEqual(evidence.damaged,{attempted:true,imported:false,paused:true,mainIntact:true,backupIntact:true});
  assert.deepEqual(evidence.undo,{attempted:true,imported:false,backupIntact:true,retry:true,undoVersion:31});
  await page.reload();
  evidence.restored=await page.evaluate(()=>{
   const recoverySource=localStorage.getItem(BACKUP_KEY);
   showImport(recoverySource,'backup');
   check(el('panel').innerText.includes('已有备份不会被替换'),'incorrect recovery notice');
   check(installSave(),'recovery failed');
   check(localStorage.getItem(BACKUP_KEY)===recoverySource,'recovery rotated in a placeholder');
   return {version:snapshot().version,balance:campGold(),returns:exProfile.emberHeart?.returnTrips,title:achievements.title,auto:exHeartPlaying()}
  });
  assert.deepEqual(evidence.restored,{version:33,balance:13140007,returns:1,title:'执月者',auto:false});
  if(label==='integrated'){
   // Only this tree exposes the existing private M6 test origin.
   await page.evaluate(()=>{sessionStorage.setItem('useM6','1');readyToSave=false});
   await page.reload();
   const separate=await page.evaluate(()=>{
    const main='emberWatch.camp.v22.beta';
    check(SAVE_KEY===main+'.m6'&&!exHeartHonored()&&readyToSave,'private slot inherited honour');
    let blocked=false;try{decodeProgress(localStorage.getItem(main))}catch{blocked=true}
    check(blocked,'v32 accepted v33');
    m7.take(m7.start({seed:10744,cash:43}));m7.finish();
    check(!exRetry&&exHeartPlaying()&&campGold()===43&&snapshot().version===32,'M6 outcome');
    sessionStorage.removeItem('useM6');
    readyToSave=false;
    return localStorage.getItem(SAVE_KEY)
   });
   await page.reload();
   evidence.m6=await page.evaluate(raw32=>{
    let blocked=false;try{decodeProgress(raw32)}catch{blocked=true}
    check(readyToSave&&localStorage.getItem(SAVE_KEY+'.m6')===raw32,'trial overwritten');
    return {trialVersion:JSON.parse(raw32).version,v33RejectedByM6:true,v32RejectedByNormal:blocked,
     normalVersion:snapshot().version,balance:campGold(),copies:findRelicCopies(m7.key).length}
   },separate);
   assert.deepEqual(evidence.m6,{trialVersion:32,v33RejectedByM6:true,v32RejectedByNormal:true,
    normalVersion:33,balance:13140007,copies:0})
  }
  assert.deepEqual(errors,[]);
 });
 evidence.complete=true;record();console.log(JSON.stringify(evidence));
}finally{record()}
