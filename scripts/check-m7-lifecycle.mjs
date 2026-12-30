// H10 / H13 / H18 / H20. All input and all storage are in disposable pages.
// The app uses its real Android bridge, with only the OS filesystem simulated.
import {m7Test} from './m7-fixture.mjs';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=resolve('../docs/reviews/C3-M7/part3/return'),report=process.argv.includes('--report');
const facts=await m7Test(async page=>{
 const assets=[];
 page.on('request',r=>assets.push(r.url()));
 // Observe the exact serialized state available at the start of the first frame,
 // before any dismissal event or subsequent auto-save can run.
 const first=await page.evaluate(()=>{
  const play=exHeartPlay;
  let atCommit;
  exHeartPlay=()=>{atCommit=localStorage.getItem(SAVE_KEY);return play()};
  try{
   m7.take(m7.start({seed:6004,cash:7}));m7.finish();
   check(exHeartPlaying()&&atCommit,'missing commit');
   return atCommit
  }finally{exHeartPlay=play}
 });
 const a=JSON.parse(first);
 assert.equal(a.version,33);assert.equal(a.exProfile.emberHeart.returnTrips,1);
 const count=await page.evaluate(()=>{
  exHeartDismiss();
  let registrations=0;
  const orig=EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener=function(...args){
   if(this===window||this===document)registrations++;
   return orig.apply(this,args)
  };
  const ledger=[],firstDaySaved=exProfile.emberHeart.firstDay;
  try{
   for(let i=1;i<=5;i++){
    if(i>1){
     m7.take(m7.start({seed:i%2?6004:10744,fresh:false}));
     m7.finish();check(!exHeartPlaying(),'unearned repeat')
    }
    const h=exProfile.emberHeart;
    check(h.returnTrips===i&&h.firstZone===2&&h.firstDay===firstDaySaved,'return mismatch');
    pendingStoryQueue=[];dialogueState=null;leavePanel();
    const o=findRelicCopies(m7.key)[0]?.o;
    panel('merchant');check(o&&!sellItem(o)&&sellItem(o),'sale '+i);
    leavePanel();
    check(campGold()===i*m7.value+7&&!findRelicCopies(m7.key).length,'sale amount '+i);
    panel('gallery','heart');
    const button=el('heartExhibit').querySelector('[data-do=heartReplay]');
    const stable=()=>JSON.stringify({...snapshot(),time:0});
    const before=stable();
    for(let j=0;j<6;j++){
     button.click();check(document.querySelectorAll('#emberHeartShow').length===1,'overlap');
     if(j%2)exHeartFrame(emberShow.at+5100);else exHeartDismiss();
     check(!el('emberHeartShow')&&!el('veil').inert&&document.activeElement===button,'stuck replay');
    }
    check(stable()===before&&!exProfile.pending.length&&exCustodyLegacyCount()===0,'drift '+i);
    ledger.push({returns:h.returnTrips,held:findRelicCopies(m7.key).length,gold:campGold()});
    leavePanel()
   }
  }finally{EventTarget.prototype.addEventListener=orig}
  check(!registrations,'new global listeners '+registrations);
  return {registrations,ledger,replays:30}
 });
 const mobile=await m7Test(async android=>{
  await android.addInitScript(({raw,key})=>{
   const path='emberwatch/'+key+'.json';
   const state=window.mirror={writes:[],read:[],reject:false};
   localStorage.removeItem(key);
   const stable='emberWatch.camp.v22',gm='emberWatch.gm.v22.beta';
   localStorage[stable]='stable-sentinel';localStorage[gm]='gm-sentinel';
   window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{
    Filesystem:{
     async readFile(file){
      state.read.push(file.path);
      if(file.path!==path)throw Object.assign(new Error('no such file'),{code:'OS-PLUG-FILE-0008'});
      return {data:sessionStorage.latest||raw}
     },
     async writeFile(file){
      if(file.path!==path||file.directory!=='DATA')throw Error('unexpected path '+file.path);
      state.writes.push({version:JSON.parse(file.data).version,failed:state.reject});
      if(state.reject)throw Error('injected no space');
      sessionStorage.latest=file.data;return {uri:'memory://'+path}
     }
    },
    App:{addListener(){}}
   }};
   window.protectedSlots=()=>localStorage[stable]==='stable-sentinel'&&localStorage[gm]==='gm-sentinel';
   window.background=value=>{
    Object.defineProperty(document,'hidden',{configurable:true,value});
    Object.defineProperty(document,'visibilityState',{configurable:true,value:value?'hidden':'visible'});
    document.dispatchEvent(new Event('visibilitychange'))
   };
  },{raw:first,key:'emberWatch.camp.v22.beta'});
  await android.reload();
  const state=await android.evaluate(async()=>{
   await sdcPlatform.startup;
   check(sdcPlatform.env==='android'&&readyToSave&&protectedSlots(),'disk-only boot');
   check(!exHeartPlaying()&&exHeartWearsTitle()&&findRelicCopies(m7.key).length===1&&
     exProfile.emberHeart.returnTrips===1&&campGold()===7,'re-granted first return');
   pendingStoryQueue=[];dialogueState=null;leavePanel();panel('gallery','heart');
   const btn=el('heartExhibit').querySelector('[data-do=heartReplay]');
   btn.click();check(exHeartPlaying(),'no manual replay after cold boot');
   background(true);background(false);
   if(exHeartPlaying())exHeartDismiss();
   check(modal==='gallery'&&btn===document.activeElement&&!el('veil').inert,'background return');
   leavePanel();panel('merchant');
   const o=findRelicCopies(m7.key)[0].o;
   mirror.reject=true;
   check(!sellItem(o)&&sellItem(o)&&saveGame({verify:true,forceDisk:true}),'sale on Android');
   await new Promise(r=>setTimeout(r,80));
   const local=JSON.parse(localStorage[SAVE_KEY]);
   check(mirror.writes.some(row=>row.failed)&&!local.hero.bag.some(o=>o.key===m7.key),'local fallback');
   mirror.reject=false;window.dispatchEvent(new Event('pagehide'));
   await new Promise(r=>setTimeout(r,80));
   const restored=JSON.parse(sessionStorage.latest);
   check(restored.version===33&&!restored.hero.bag.some(o=>o.key===m7.key)&&
    restored.exProfile.emberHeart.returnTrips===1&&protectedSlots(),'failed mirror retry');
   return {version:restored.version,background:true,read:mirror.read,attempts:mirror.writes}
  });
  await android.reload();
  state.reboot=await android.evaluate(async()=>{
   await sdcPlatform.startup;
   check(readyToSave&&!exHeartPlaying()&&campGold()===13140007&&exHeartWearsTitle()&&
    protectedSlots()&&!findRelicCopies(m7.key).length&&exProfile.emberHeart.returnTrips===1,'disk cold restore');
   return {gold:campGold(),title:achievements.title,count:exProfile.emberHeart.returnTrips,copies:findRelicCopies(m7.key).length}
  });
  return state
 },{touch:true});
 return {commit:{version:a.version,firstZone:a.exProfile.emberHeart.firstZone},cycles:count,
   extraArtwork:assets.filter(url=>/ember-.*\.(png|webp|gif|webm)/.test(url)).length,simulatedAndroid:mobile}
});
assert.equal(facts.extraArtwork,0);
if(report){mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,'lifecycle.json'),JSON.stringify(facts,null,2)+'\n')}
console.log('M7 lifecycle',JSON.stringify(facts));
