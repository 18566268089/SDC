// T03. Exercise the production save/load and settlement entry points in isolated
// browser contexts. No live cloud connection and no existing player save.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {economyTest,legacySnapshot} from './economy-fixture.mjs';
import {history,migrationSample} from './check-economy-migration.mjs';

export const interruptedField=()=>{
 init();leavePanel();pendingStoryQueue=[];dialogueState=null;
 exMapPrepare({form:'river',size:'medium',prefer:2,seed:340629,entryIndex:0});
 startExpedition();
 const box=chests.find(o=>o.exSearch?.purpose==='production')||chests.find(o=>o.exSearch?.full&&!o.exSearch.locked);
 Object.assign(p,{x:box.x,y:box.y,foot:{x:box.x,y:box.y}});uncover();
 exSearchBegin(box);exSearchTick(.1);exSearchStop();
 check(exSearchNext(box)?.progress>0,'search not in progress');
 const raw=JSON.stringify(snapshot());decodeProgress(raw);
 return {raw,id:box.id,progress:exSearchNext(box).progress}
};
async function run(){
const field=await legacySnapshot(interruptedField),before=JSON.parse(field.raw);
assert.equal(before.level.route.exMap.version,3);
await economyTest(async page=>{
 const load=()=>page.evaluate(({id,progress})=>{
  const b=chests.find(o=>o.id===id),m=chests.find(o=>o.exPlace==='mural')?.items[0];
  check(readyToSave&&!saveError&&!Econ.active&&exActive()&&!home,'legacy field not restored');
  check(replay().economyVersion===0&&replay().version===30,'legacy marker missing');
  check(m?.w===4&&m?.h===2&&p.gold===120,'mixed units or changed original size');
  check(exSearchNext(b).progress===progress,'search timer restarted');
  return route.exMap.seed
 },{id:field.id,progress:field.progress});
 assert.equal(await load(),before.level.route.exMap.seed);await page.reload();await load();
 const result=await page.evaluate(()=>{
  leavePanel();defeat(enemies.find(o=>o.boss));dock();
  const put=Storage.prototype.setItem;
  const failWrites=predicate=>{Storage.prototype.setItem=function(key,value){
   if(key===SAVE_KEY&&predicate(JSON.parse(value)))throw Error('quota simulation');
   return put.call(this,key,value)
  }};
  const first=localStorage.getItem(SAVE_KEY);
  failWrites(s=>!s.home&&s.cycle===2);
  try{check(!exAdvance()&&cycle===1&&trip.ex.seals===1&&!Econ.active,'failed deepening mutated original')}
  finally{Storage.prototype.setItem=put}
  check(localStorage.getItem(SAVE_KEY)===first,'deepening failure wrote slot');
  check(exAdvance()&&cycle===2&&!Econ.active&&p.gold===120,'old night changed economy');
  const night=decodeProgress(localStorage.getItem(SAVE_KEY));
  check(night.economyVersion===0&&night.trip.ex.spent===1,'lost legacy night');
  defeat(enemies.find(o=>o.boss));
  // Simulate closing the application after committing the settled old camp
  // but before the new version could be written.
  failWrites(s=>s.home&&s.economyVersion===1);
  try{check(!exFinish(true,'撤离')&&exRetry,'migration write failure not surfaced')}
  finally{Storage.prototype.setItem=put}
  const saved=decodeProgress(localStorage.getItem(SAVE_KEY));
  check(saved.home&&saved.economyVersion===0&&saved.exProfile.last?.redeemed===1,'no old settled camp');
  check(saved.exProfile.last?.reward===20+5,'old seal paid at new rate');
  check(saved.exProfile.last?.spent===1&&saved.exProfile.last?.earned===2,'old seals changed');
  return {serial:saved.serial,runs:saved.chronicle.runs,id:saved.exProfile.last.id,reward:saved.exProfile.last.reward}
 });
 await page.reload();
 const after=await page.evaluate(()=>{
  check(readyToSave&&Econ.active&&home&&p.gold===120000,'restart did not resume conversion');
  const s=replay(),r=exProfile.last;
  check(r.earned===2&&r.spent===1&&r.redeemed===1&&r.rewards.find(o=>o.key==='coin')?.count===18000,'seal/cash mismatch');
  check(!exFinish(true,'撤离'),'duplicate settlement');
  return {serial:s.serial,runs:s.chronicle.runs,id:r.id,reward:r.reward}
 });
 assert.deepEqual(after,{...result,reward:result.reward*1000});
 console.log('T03 v3 old search, night, interrupted commit, restart',result,after);
 const die=await page.evaluate(raw=>{
  showImport(raw,'file');check(installSave()&&!Econ.active,'restore old field');
  check(exFinish(false,'阵亡')&&home&&Econ.active,'death conversion');
  const r=exProfile.last;
  check(r.redeemed===0&&r.result==='death'&&r.initialGold===120000,'death ledger');
  return [r.loss,r.net]
 },field.raw);
 console.log('T03 death [loss,net]',die);
 // Generate actual previous clients' in-flight saves. The v28 save has no
 // trip.ex. v1 and v2 have their own entity and route formats.
 const fixtures=[
  await history(page,'a2f7a26',()=>{init();startExpedition();return JSON.stringify(snapshot())}),
  await history(page,'11ca860',()=>{init();exMapPrepare({size:'medium',prefer:2,seed:340602});startExpedition();return JSON.stringify(snapshot())}),
  await history(page,'8c5b984',()=>{init();exMapPrepare({river:true,seed:340602});startExpedition();return JSON.stringify(snapshot())})
 ];
 for(const [map,raw] of fixtures.entries()){
  const result=await page.evaluate(({map,raw})=>{
   showImport(raw,'file');check(installSave(),'install old route '+map+' '+saveError);
   check(!Econ.active&&!home&&p.gold===120&&replay().economyVersion===0,'field unit '+map);
   const expected=map===0?!trip.ex:map===1?!route.exMap.version||route.exMap.version===1:route.exMap.version===2;
   check(expected,'wrong map version '+map);
   leavePanel();
   if(!map){toCamp('extract');check(saveGame({verify:true}),'v28 return')}
   else check(exFinish(true,'撤离'),'v29 return '+map);
   check(Econ.active&&p.gold===120000&&home&&replay().economyVersion===1,'migration after return '+map);
   return p.gold
  },{map,raw});
  assert.equal(result,120000)
 }
 console.log('T03 v28 field and v1/v2 routes: OK')
},{raw:field.raw});

const camp=await legacySnapshot(migrationSample);
await economyTest(async page=>{
 const report=await page.evaluate(raw=>{
  const old=JSON.parse(raw),normal=localStorage.getItem(SAVE_KEY);
  check(replay().version===30&&!window.sdcCloud,'isolation disabled');
  localStorage.setItem(GM_SAVE_KEY,raw);
  toggleGMMode();
  check(gmMode&&p.gold===123000&&localStorage.getItem(GM_SAVE_KEY+'.beforeEconomy')===raw,'GM migration');
  dispatchGMCommand('gold 13140000');check(p.gold===13263000,'GM gold command');
  toggleGMMode();
  check(!gmMode&&p.gold===120000&&decodeProgress(localStorage.getItem(GM_SAVE_KEY)).hero.bag[0].count===13263000,'GM isolation');
  // Refuse to commit against an active slot modified since this tab loaded it.
  const other={...JSON.parse(normal),time:Date.now()+200};
  localStorage.setItem(SAVE_KEY,JSON.stringify(other));
  check(!saveGame()&&!readyToSave&&localStorage.getItem(SAVE_KEY)===JSON.stringify(other),'stale tab won');
  // Inject a pre-commit failure when saving the exact raw v29 backup.
  localStorage.setItem(SAVE_KEY,raw);
  localStorage.removeItem(SAVE_KEY+'.beforeEconomy');
  const put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY+'.beforeEconomy')throw Error('quota simulation');return put.call(this,k,v)};
  try{loadGame()}finally{Storage.prototype.setItem=put}
  check(!readyToSave&&localStorage.getItem(SAVE_KEY)===raw,'prebackup failure lost original');
  loadGame();
  check(readyToSave&&p.gold===123000&&localStorage.getItem(SAVE_KEY+'.beforeEconomy')===raw,'backup retry');
  // Post-commit disk failure must not rerun conversion or alter cash.
  const platform=window.sdcPlatform,save=platform.saveFile;
  let attempts=0;platform.saveFile=()=>{attempts++;throw Error('disk offline')};
  try{check(saveGame({forceDisk:true}),'local write lost because disk failed')}finally{platform.saveFile=save}
  check(attempts===1&&decodeProgress(localStorage.getItem(SAVE_KEY)).hero.bag[0].count===123000,'failed disk retry altered assets');
  return {gold:p.gold,gm:'isolated',backup:'intact',tabs:'blocked',platform:'local commit retained'}
 },camp);
 console.log('T03 recovery',report);
 // A newer clock on an old native snapshot cannot win against the migrated slot.
 await page.addInitScript(raw=>{
  const disk=JSON.parse(raw);
  disk.time=Date.now()+60000;
  if(sessionStorage.getItem('unknownDisk'))disk.version=99;
  window.diskWrites=0;
  window.sdcDesktop={readSaveSync:()=>JSON.stringify(disk),writeSave:()=>window.diskWrites++}
 },camp);
 await page.reload();
 assert(await page.evaluate(()=>readyToSave&&Econ.active&&sdcPlatform.isDesktop&&JSON.parse(localStorage.getItem(SAVE_KEY)).economyVersion===1&&saveGame()&&!window.diskWrites));
 await page.evaluate(()=>{sessionStorage.setItem('unknownDisk','1');localStorage.removeItem(SAVE_KEY)});
 await page.reload();
 assert(await page.evaluate(()=>!readyToSave&&saveError&&!window.diskWrites&&!localStorage.getItem(SAVE_KEY)));
 console.log('T03 newer timestamp on legacy disk ignored, unsupported disk-only save retained')
})

await economyTest(async page=>{
 await page.addInitScript(()=>{
  window.writes=[];
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{Filesystem:{
   writeFile:({path,data})=>new Promise((resolve,reject)=>window.writes.push({path,data,resolve,reject}))
  }}};
  for(const k of ['sdc.pages.sync.v1.beta','sdc.github.sync.v1.beta'])localStorage.setItem(k,'conflicting-profile')
 });
 await page.reload();
 await page.evaluate(async()=>{
  const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
  check(sdcPlatform.isAndroid&&Econ.active&&readyToSave&&!sdcCloudLoaded(),'offline lab');
  function sdcCloudLoaded(){return !!window.sdcCloud||['sdc.pages.sync.v1.beta','sdc.github.sync.v1.beta'].some(k=>localStorage.getItem(k)!=='conflicting-profile')}
  check(saveGame({forceDisk:true}),'android first commit');
  await tick();
  check(writes.length===1,'first disk write');
  p.bag.find(o=>o.kind==='currency').count+=2000;check(p.gold===122000,'mock new earnings');
  check(saveGame({forceDisk:true}),'android newer commit');
  const latest=localStorage.getItem(SAVE_KEY);
  await tick();
  check(writes.length===1&&writes[0].data!==latest,'overlapping disk writes');
  writes[0].reject(Error('simulated offline'));await tick();
  check(writes.length===2&&writes[1].data===latest,'outdated disk retry');
  writes[1].resolve();await tick();
  sdcPlatform.saveFile(GM_SAVE_KEY,latest,true);await tick();
  writes[2].reject(Error('GM offline'));await tick();
  window.dispatchEvent(new Event('pagehide'));await tick();
  const retried=writes.slice(3).find(op=>op.path.endsWith(GM_SAVE_KEY+'.json'));
  check(retried&&retried.data===latest&&p.gold===122000&&!sdcCloudLoaded(),'GM retry or cloud conflict');
  for(const op of writes.slice(3))op.resolve()
 });
 console.log('T03 mock Android ordered writes and offline retry, both cloud profiles untouched')
})
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await run();
