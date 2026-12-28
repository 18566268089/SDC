// T17. All data comes from disposable beta clients. No real cloud, phone or player profile.
import assert from 'node:assert/strict';
import {beforeM5Test,m5Test} from './m5-fixture.mjs';

const run=await m5Test(page=>page.evaluate(()=>{
 empty();
 const sword=loot('sword',2),id=sword.id;
 check(insert(sword)&&equip(sword)&&insert(loot('coin',0,120000)),'initial gear');
 exMapPrepare({size:'small',seed:340629,form:'river'});
 check(startExpedition()&&trip.ex.riskVersion===1,'departure');
 const field=localStorage.getItem(SAVE_KEY),fee=price(sword);
 p.hp=0;endRun(false);
 check(home&&!exRetry&&exProfile.priest[0].item.id===id,'death');
 const camp=localStorage.getItem(SAVE_KEY);
 pendingStoryQueue=[];leavePanel();toggleGMMode();
 check(gmMode&&!exProfile.priest.length,'private GM profile');
 dispatchGMCommand('gold 123000');check(saveGame({forceDisk:true}),'GM save');
 return {field,camp,fee,id,gm:localStorage.getItem(GM_SAVE_KEY),gmGold:campGold()}
}));
for(const raw of [run.camp,run.field]){
 await beforeM5Test(async page=>{
  const result=await page.evaluate(old=>[!readyToSave,!!saveError,!saveGame({forceDisk:true}),localStorage.getItem(SAVE_KEY)===old],raw);
  assert.deepEqual(result,[true,true,true,true])
 },{raw})
}
console.log('3501 refuses to rewrite v31 camp and field');

await m5Test(async page=>{
 const settled=await page.evaluate(({id,fee})=>{
  check(!home&&exActive()&&!M5_NEW_RUNS&&trip.ex.riskVersion===1,'rollback lost contract');
  leavePanel();p.hp=0;endRun(false);leavePanel();pendingStoryQueue=[];
  const before=localStorage.getItem(SAVE_KEY),q=exProfile.priest[0];
  check(home&&!exRetry&&q.item.id===id&&q.fee===fee&&p.gold===120000,'rollback settlement');
  check(startExpedition()===false&&home&&localStorage.getItem(SAVE_KEY)===before,'maintenance changed assets');
  check(exMercyCommit(exMercyQuote(),'sword').ok&&Econ.mercy(p.gear[0]),'relief unavailable');
  const offer=exRedeemQuote(id);
  check(offer.ok&&exRedeemCommit(offer).ok&&!exRedeemCommit(offer).ok,'payment retry');
  return [campGold(),exProfile.priest.length,p.bag.filter(o=>o.id===id).length,chronicle.deaths]
 },run);
 assert.deepEqual(settled,[120000-run.fee,0,1,1]);
 await page.reload();
 assert.deepEqual(await page.evaluate(id=>[campGold(),exProfile.priest.length,p.bag.filter(o=>o.id===id).length,chronicle.deaths],run.id),settled);
 console.log('v31 maintenance, frozen trip, no new departure, relief and redemption',settled)
},{raw:run.field,modify:(file,body)=>file==='expedition/recovery.js'?body.replace('const M5_NEW_RUNS=true;','const M5_NEW_RUNS=false;'):body});

await m5Test(async page=>{
 // Native filesystem mock, delayed enough to catch an early first-run write.
 await page.addInitScript(({camp,gm})=>{
  const state=sessionStorage.getItem('diskCase')||'restore';
  const files={'emberWatch.camp.v22.beta':camp,'emberWatch.gm.v22.beta':gm};
  if(state==='corrupt')files['emberWatch.camp.v22.beta']='{bad';
  if(state==='foreign')files['emberWatch.camp.v22.beta']=JSON.stringify({...JSON.parse(camp),channel:'stable'});
  if(state==='unknown')files['emberWatch.camp.v22.beta']=JSON.stringify({...JSON.parse(camp),version:99});
  if(state==='updated')files['emberWatch.camp.v22.beta']=sessionStorage.getItem('updated');
  for(const key in files)localStorage.removeItem(key);
  if(state==='repair')for(const key in files)localStorage.setItem(key,'{bad-'+key);
  localStorage.setItem('emberWatch.camp.v22','stable-sentinel');
  window.diskWrites=[];window.diskReads=[];
  window.Capacitor={getPlatform:()=>'android',isNativePlatform:()=>true,Plugins:{Filesystem:{
   readFile:async({path,directory,encoding})=>{
    const key=path.slice('emberwatch/'.length,-5);
    diskReads.push([key,directory,encoding]);
    await new Promise(r=>setTimeout(r,15));
    if(document.body.inert)document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));
    await new Promise(r=>setTimeout(r,10));
    if(state==='blocked')throw Object.assign(Error('denied'),{code:'OS-PLUG-FILE-0007'});
    if(state==='missing')throw Object.assign(Error('not found'),{code:'OS-PLUG-FILE-0008'});
    return {data:files[key]}
   },
   writeFile:async({path,data})=>{diskWrites.push({path,data})}
  }}}
 },run);
 const cold=async state=>{
  await page.evaluate(s=>{sessionStorage.setItem('diskCase',s);readyToSave=false},state);
  await page.reload();
  await page.evaluate(async()=>{
   await sdcPlatform.startup;
   check(sdcPlatform.isAndroid&&diskReads.length===2&&diskReads.every(([k,d,e])=>[SAVE_KEY,GM_SAVE_KEY].includes(k)&&d==='DATA'&&e==='utf8'),'wrong read');
   check(localStorage.getItem('emberWatch.camp.v22')==='stable-sentinel','stable modified')
  })
 };
 await cold('repair');
 await page.evaluate(gold=>{
  check(readyToSave&&home&&exProfile.priest.length===1&&!document.body.inert,'local repair');
  toggleGMMode();check(gmMode&&campGold()===gold,'GM repair');
  for(const key of [SAVE_KEY,GM_SAVE_KEY]){
   const backup=Object.keys(localStorage).find(k=>k.startsWith(key+'.unreadable.'));
   check(backup&&localStorage.getItem(backup)==='{bad-'+key,'missing backup '+key)
  }
 },run.gmGold);
 await cold('restore');
 const result=await page.evaluate(async({id,fee,gmGold})=>{
  check(!diskWrites.length&&readyToSave&&home&&exProfile.priest[0]?.item.id===id,'premature overwrite');
  toggleGMMode();check(gmMode&&campGold()===gmGold&&!exProfile.priest.length,'wrong GM disk');
  toggleGMMode();check(!gmMode&&campGold()===120000&&exProfile.priest[0].fee===fee,'wrong ordinary disk');
  check(exRedeemCommit(exRedeemQuote(id)).ok,'payment');
  window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'));
  await new Promise(r=>setTimeout(r,20));
  const file=diskWrites.findLast(o=>o.path.endsWith(SAVE_KEY+'.json'));
  const s=decodeProgress(file.data);
  check(s.version===31&&s.hero.bag.some(o=>o.id===id)&&!s.exProfile.priest.length,'stale payment file');
  check(diskWrites.filter(o=>o.path.endsWith(GM_SAVE_KEY+'.json')).every(o=>!JSON.parse(o.data).exProfile.last),'mixed GM');
  sessionStorage.setItem('updated',file.data);
  return [campGold(),exProfile.priest.length,chronicle.deaths]
 },run);
 assert.deepEqual(result,[120000-run.fee,0,1]);
 await cold('updated');
 assert.deepEqual(await page.evaluate(()=>[campGold(),exProfile.priest.length,chronicle.deaths]),result);
 for(const reason of ['corrupt','blocked','foreign','unknown']){
  await cold(reason);
  assert(await page.evaluate(()=>!readyToSave&&saveError&&!saveGame()&&!diskWrites.length&&!localStorage.getItem(SAVE_KEY)),reason)
 }
 await cold('missing');
 assert(await page.evaluate(()=>readyToSave&&home&&campGold()===120000&&exProfile.priest.length===0&&saveGame({forceDisk:true})));
 console.log('mock Android cold start, independent GM, background, persisted payment, missing vs blocked/corrupt/foreign/future files',result)
},{touch:true});
