import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const previous=path=>execFileSync('git',['show','a2f7a26:docs/'+path],{maxBuffer:12e6});
await isolated(async(page,origin)=>{
 const old=await page.context().browser().newPage();
 await old.route('**/*',route=>{
  const url=new URL(route.request().url()),path=url.pathname.slice(1);
  if(url.origin!==origin||!['index.html','data/bundle.js','platform.js','assets/b35/frames.js'].includes(path))return route.abort();
  return route.fulfill({body:previous(path),contentType:path.endsWith('.js')?'application/javascript':'text/html'})
 });
 // Use a separate browser context to avoid touching the new page's storage listener.
 await old.goto(origin+'/index.html');
 const fixtures=await old.evaluate(()=>{
  init();safe.level=1;safe.items=[loot('coin',0,99)];
  services.salvageMail=Array.from({length:16},()=>loot('ring'));
  p.bag.find(o=>o.kind==='potion').count=13;
  const camp=JSON.stringify(snapshot());
  startExpedition();const field=JSON.stringify(snapshot());
  trip.triggered++;trip.pending++;rollChoices();panel('reward');
  const pending=JSON.stringify(snapshot());
  leavePanel();choose(0);trip.pending=0;trip.triggered=0;offers=[];slain=4;finished=true;panel('win');
  return {camp,field,pending,win:JSON.stringify(snapshot())}
 });
 await old.close();
 assert.equal(JSON.parse(fixtures.camp).version,28);
 const result=await page.evaluate(f=>{
  const inspect=raw=>{readyToSave=false;init();localStorage.setItem(SAVE_KEY,raw);loadGame();ensure(readyToSave,'load failed '+saveError)};
  localStorage.removeItem(SAVE_KEY+'.before29');
  inspect(f.camp);
  ensure(localStorage.getItem(SAVE_KEY+'.before29')===f.camp,'backup');
  ensure(replay().version===30&&replay().economyVersion===1&&services.salvageMail.length===16&&safe.level===1&&!safe.items.length,'mail or safe');
  ensure(exProfile.pending.some(o=>o.count===99000&&o.kind==='currency'),'coin');
  exClaim();
  ensure([...p.bag,...vault.items].filter(o=>o.kind==='potion').reduce((n,o)=>n+o.count,0)===13,'stack total');
  const migrated=JSON.stringify(snapshot());inspect(migrated);ensure(services.salvageMail.length===16&&!exProfile.pending.length,'double migration');
  inspect(f.pending);ensure(modal==='reward'&&offers.length===3&&trip.pending===1&&!trip.ex,'reward');
  inspect(f.win);ensure(modal==='win'&&!trip.ex,'win');
  inspect(f.field);ensure(!home&&!exActive()&&!route.exMap&&route.main.length===13,'legacy route');
  leavePanel();toCamp('extract');ensure(home&&!exProfile.last,'old trip counted');
  startExpedition();ensure(exActive(),'new route after old trip');replay();
  const invalid=s=>{try{decodeProgress(JSON.stringify(s));return false}catch{return true}};
  const bad=replay();bad.level.route.exMap.exits=[];ensure(invalid(bad),'accepted no exits');
  const duplicate=replay();duplicate.exProfile.pending.push(duplicate.hero.bag[0]);ensure(invalid(duplicate),'accepted duplicate');
  const currency=replay();currency.hero.bag.find(o=>o.kind==='currency').exLots[0].n++;ensure(invalid(currency),'accepted incorrect lot');
  ensure(saveGame({verify:true}),'commit before GM switch');
  const before=localStorage.getItem(SAVE_KEY);localStorage.setItem(GM_SAVE_KEY,f.camp);toggleGMMode();
  if(window.sdcPlatform.channel==='beta'){
   ensure(gmMode&&exProfile.pending.length&&localStorage.getItem(GM_SAVE_KEY+'.before29')===f.camp,'GM migration');
   toggleGMMode()
  }else ensure(!gmMode&&localStorage.getItem(GM_SAVE_KEY)===f.camp&&!localStorage.getItem(GM_SAVE_KEY+'.before29'),'stable opened GM save');
  ensure(!gmMode&&exActive()&&JSON.stringify(exProfile.pending)===JSON.stringify(JSON.parse(before).exProfile.pending)&&JSON.parse(before).trip.id===trip.id,'GM isolation');
  readyToSave=false;init();localStorage.removeItem(SAVE_KEY+'.before29');localStorage.setItem(SAVE_KEY,f.camp);
  const orig=Storage.prototype.setItem;
  Storage.prototype.setItem=()=>{throw Error('quota')};
  try{loadGame()}finally{Storage.prototype.setItem=orig}
  ensure(!readyToSave&&localStorage.getItem(SAVE_KEY)===f.camp,'overwrite on quota failure');
  readyToSave=true;init();exMapPrepare({size:'large',seed:872});startExpedition();
  const ship=trip.id;
  for(let i=1;i<4;i++){
   defeat(enemies.find(e=>e.boss));dock();commandClick('ex-deep');ensure(cycle===i+1,'cycle')
  }
  exMapTick(570);
  vault.level=VAULT_MAX_LEVEL;vault.items=[];
  for(let gy=0;gy<vaultRows();gy++)for(let gx=0;gx<VW;gx++)vault.items.push({...loot('ring'),gx,gy});
  for(let i=0;i<60;i++)exProfile.pending.push(loot('mail',3));
  const bytes=new TextEncoder().encode(JSON.stringify(replay())).length;
  ensure(saveGame({forceDisk:true,verify:true}),'large save');
  return {bytes,ship}
 },fixtures);
 await page.reload();
 const resumed=await page.evaluate(()=>[cycle,trip.id,exProfile.pending.length,route?.exMap?.stage,readyToSave]);
 assert.deepEqual(resumed,[4,result.ship,60,3,true]);
 console.log('v28 camp, field, reward, victory, quota failure, GM, v30 multi-night reload',result);
 const transport=await page.evaluate(()=>{
  const previous=window.sdcCloud,platform=window.sdcPlatform,flags=exCfg('core');
  let bridge,cloud;
  window.sdcPlatform={...platform,saveFile:(key,raw,force)=>{bridge={key,raw,force}}};
  window.sdcCloud={saved:data=>{cloud=JSON.stringify(data)},github:{pause(){},connected(){return false}},draw(){},detach(){},stale(){}};
  ensure(saveGame({forceDisk:true})&&bridge.force&&bridge.raw===cloud,'platform and cloud snapshot differ');
  const id=trip.id;
  for(const source of ['file','cloud','github']){
   const incomingRaw=source==='github'?new TextDecoder().decode(Uint8Array.from(atob(btoa(Array.from(new TextEncoder().encode(cloud),c=>String.fromCharCode(c)).join(''))),c=>c.charCodeAt(0))):cloud;
   showImport(incomingRaw,source);
   ensure(installSave()&&exActive()&&trip.id===id&&exProfile.pending.length===60,source+' transfer')
  }
  flags.enabled=false;
  restoreProgress(replay());ensure(exActive(),'disabled new trips lost in-flight map');
  leavePanel();exFinish(true,'测试回营');ensure(!exRetry&&home,'in-flight recovery');
  startExpedition();ensure(!exActive()&&route.main.length===13,'disabled departure');
  flags.enabled=true;
  const fresh=localStorage.getItem(SAVE_KEY);
  loadedSnapshot=null;
  window.dispatchEvent(new StorageEvent('storage',{key:SAVE_KEY,newValue:fresh}));
  ensure(!readyToSave&&!saveGame()&&localStorage.getItem(SAVE_KEY)===fresh,'write after conflict');
  window.sdcCloud=previous;window.sdcPlatform=platform;
  return ['platform snapshot','offline transfer','rollback','storage conflict']
 });
 console.log(transport)
})
