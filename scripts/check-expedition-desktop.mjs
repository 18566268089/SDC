// Windows-only offline smoke test. Run native main/preload against a private
// userData area. A separate process per boot keeps renderer state independent.
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=mkdtempSync(join(tmpdir(),'sdc-offline-')),profile=join(root,'profile');
const candidate=process.argv.includes('--candidate');
const exe=resolve(process.env.SDC_ELECTRON||'desktop/node_modules/electron/dist/electron.exe');
const manifest=JSON.parse(readFileSync('docs/version.json','utf8')),runs=[];
// Unpublished candidates may reference new scripts. Only supplement the
// private fixture, and only from local src attributes under docs/.
const assets=new Set(manifest.files.map(f=>f.path)),extra=[];
if(candidate){
 const html=readFileSync('docs/index.html','utf8');
 for(const [,file] of html.matchAll(/<script\b[^>]*\bsrc=["']\.\/((?:[\w-]+\/)*[\w-]+\.js)(?:\?[^"']*)?["']/gi)){
  if(!assets.has(file)){assets.add(file);extra.push(file)}
 }
}
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
if(process.argv.includes('--honors')){
 env.SDC_TEST_CAPTURE=resolve('../docs/reviews/C3-M7/part3/return/windows');
 mkdirSync(env.SDC_TEST_CAPTURE,{recursive:true})
}
mkdirSync(profile);

// This function is serialized as a CommonJS launcher next to the copied main.js.
function launch(){
 const {app,session}=require('electron'),fs=require('node:fs');
 const {SDC_TEST_PROFILE:profile,SDC_RESULT:out,SDC_STEP:step}=process.env;
 if(step==='read-error'){
  const read=fs.readFileSync;
  fs.readFileSync=function(file,...args){
   if(String(file).endsWith('emberWatch.camp.v22.beta.json'))throw Object.assign(Error('test disk read denied'),{code:'EACCES'});
   return read.call(this,file,...args)
  }
 }
 app.setPath('userData',profile);app.setPath('sessionData',profile);
 app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest((d,done)=>done({cancel:/^https?:/.test(d.url)})));
 app.on('browser-window-created',(_,w)=>{
  w.show=()=>{};w.setOpacity(0);w.setSkipTaskbar(true);w.setFocusable(false);
  const run=fn=>w.webContents.executeJavaScript('('+fn.toString()+')()');
  const until=async fn=>{
   for(let n=0;n<50;n++){
    if(await run(fn))return;
    await new Promise(done=>setTimeout(done,50))
   }
   throw Error('timeout '+fn+' '+JSON.stringify(await run(()=>[document.hidden,modal,phase,home])))
  };
  w.webContents.once('did-finish-load',async()=>{
   const data={step,electron:process.versions.electron};
   try{
    Object.assign(data,await run(()=>({url:location.href,env:sdcPlatform.env,beta:sdcPlatform.isBeta,build:sdcPlatform.getVersionInfo().build})));
    if(step==='fresh'){
     w.showInactive();
     await until(()=>!document.hidden);
     data.key=await run(()=>{
      if(!readyToSave||!home||!sdcPlatform.isBeta)throw Error('fresh beta required');
      leavePanel();pendingStoryQueue=[];dialogueState=null;
      exMapPrepare({seed:340808,size:'large',form:'canyon',bonus:true,entryIndex:1});
      if(!startExpedition())throw Error('departure '+saveError);
      const b=chests.find(o=>o.exPlace==='plot-7');
      Object.assign(p,{x:b.x,y:b.y,foot:{x:b.x,y:b.y}});
      uncover();begin();updateRadar();
      if(!saveGame({forceDisk:true,verify:true}))throw Error(saveError);
      waypoint={x:route.exMap.exits[0].x,y:route.exMap.exits[0].y};
      return SAVE_KEY
     });
     w.hide();
     await until(()=>document.hidden&&modal==='pause');
     data.background=await run(()=>({modal,hidden:document.hidden,waypoint,disk:JSON.parse(sdcDesktop.readSaveSync(SAVE_KEY)).waypoint}))
    }else if(step==='economy'){
     w.showInactive();await until(()=>!document.hidden);
     data.economy=await run(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+saveError)};
      const player=trip.id;
      toggleGMMode();check(gmMode&&home&&Econ.active,'GM profile');
      runGMCommand('vault 2');
      const box=chests.find(o=>o.exVault),lock=exVaultLock(box);
      useNearby();const proof=exSearchState;
      for(let i=0;!proof.searched&&i<proof.total;i++)exSearchTick(8);
      exSearchStop();check(lock.ready,'credential');
      Object.assign(p,{x:box.x,y:box.y,foot:{x:box.x,y:box.y}});
      uncover();useNearby();exSearchTick(.12);
      const gp={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[gp]});gpState.nextProbe=0;
      const pad=i=>{
       gp.buttons[i].pressed=true;pollGamepad(performance.now());
       gp.buttons[i].pressed=false;pollGamepad(performance.now())
      };
      pad(14);exSearchTick(.09);exSearchStop();check(saveGame({verify:true,forceDisk:true}),'save');
      const raw=sdcDesktop.readSaveSync(GM_SAVE_KEY);
      check(raw===localStorage.getItem(GM_SAVE_KEY),'disk');
      restoreProgress(decodeProgress(raw));leavePanel();useNearby();
      const b=exSearchState;
      check(b.exVault.page===1&&b.items[0].progress===.09&&b.exVault.other.items[0].progress===.12,'progress');
      exSearchTick(8);pad(15);exSearchTick(8);
      check(b.exVault.page===0&&rotateInPlace(b.items[0],b.items,4,4),'rotation');
      pad(15);check(!exSearchState&&exFinish(true,'撤离'),'finish');
      check(exHeartPlaying()&&exProfile.emberHeart?.returnTrips===1,'GM first return');
      exHeartDismiss();
      leavePanel();panel('merchant');
      const item=p.bag.find(q=>q.key==='exUltimateCurio'),before=campGold();
      check(item&&!sellItem(item)&&campGold()===before,'confirmation');
      check(sellItem(item)&&campGold()-before===13140000,'sale');
      leavePanel();toggleGMMode();
      check(!gmMode&&trip.id===player&&!home,'normal profile changed');
      const gm=JSON.parse(sdcDesktop.readSaveSync(GM_SAVE_KEY)),normal=JSON.parse(sdcDesktop.readSaveSync(SAVE_KEY));
      check(gm.version===33&&gm.exProfile.emberHeart.returnTrips===1&&!gm.hero.bag.some(o=>o.key==='exUltimateCurio'),'GM sale disk');
      check(normal.version===31&&!normal.exProfile.emberHeart&&!exProfile.emberHeart&&!exHeartPlaying(),'GM archive leaked');
      return {version:SAVE_VERSION,search:[.12,.09],gamepad:'simulated',rotated:true,sale:13140000,
       restored:true,gmVersion:gm.version,gmKey:GM_SAVE_KEY,isolated:true}
     })
    }else if(step==='death'||step==='redeem'||step==='verify'){
     data.priest=await w.webContents.executeJavaScript('('+function(step){
      const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+saveError)};
      check(!gmMode&&readyToSave&&SAVE_VERSION===31,'v31 expected');
      if(step==='death'){
       check(!home&&trip.ex.riskVersion===1,'contract');
       leavePanel();p.hp=0;endRun(false);
       check(!exRetry&&home&&exProfile.priest.length&&campGold()===120000,'death');
      }else if(step==='redeem'){
       check(home&&exProfile.priest.length&&campGold()===120000,'cold recovery');
       const offer=exRedeemQuote('all');
       check(offer.ok&&exRedeemCommit(offer).ok&&!exRedeemCommit(offer).ok,'payment')
      }
      const raw=sdcDesktop.readSaveSync(SAVE_KEY);
      check(home&&raw===localStorage.getItem(SAVE_KEY),'disk out of sync');
      const result={gold:campGold(),held:exProfile.priest.map(q=>q.item.id),
       paid:exProfile.last.heldValue,returned:p.bag.filter(o=>o.kind==='gear').map(o=>o.id),deaths:chronicle.deaths};
      if(step!=='verify'){readyToSave=false;localStorage.removeItem(SAVE_KEY)}
      return result
     }.toString()+')('+JSON.stringify(step)+')')
    }else if(step==='heart'||step==='heart-sale'||step==='heart-sold'){
     w.showInactive();await until(()=>!document.hidden);
     data.heart=await w.webContents.executeJavaScript('('+function(step){
      const key='exUltimateCurio',check=(ok,msg)=>{if(!ok)throw Error(msg+' '+saveError)};
      const held=()=>p.bag.find(o=>o.key===key);
      let autoPlayed=exHeartPlaying();
      check(!gmMode&&readyToSave&&home&&!autoPlayed,'cold normal profile');
      if(step==='heart'){
       check(!exProfile.emberHeart&&!exProfile.returned.includes(key),'already awarded');
       pendingStoryQueue=[];dialogueState=null;leavePanel();
       unlockedWorldTier=worldTierChoice=1;
       exMapPrepare({seed:10744,size:'medium',form:'river',prefer:2});
       check(startExpedition()&&!home&&worldTier===1&&route.exMap.seed===10744,'departure');
       const b=chests.find(q=>q.exPlace==='plot-2'),o=b?.items.find(i=>i.key===key);
       check(o&&!o.known,'fixed natural treasure');
       Object.assign(p,{x:b.x,y:b.y,foot:{x:b.x,y:b.y}});uncover();useNearby();
       check(exSearchState===b,'container');
       for(let i=0;i<=b.total&&!o.known;i++)exSearchTick(12);
       check(o.known&&exchange(o,b.items,p.bag,BW,BH,null,b),'take');
       exSearchStop();
       check(held()===o&&exFinish(true,'撤离'),'settlement');
       autoPlayed=exHeartPlaying();
       check(autoPlayed&&document.querySelectorAll('#emberHeartShow').length===1,'first ceremony');
       check(exProfile.last.lootVal===13140000&&exProfile.last.cashDelta===0,'valuation');
       exHeartDismiss()
      }else if(step==='heart-sale'){
       const o=held(),before=campGold();
       check(o?.name==='烬月之心','cold first copy');
       pendingStoryQueue=[];dialogueState=null;leavePanel();panel('merchant');
       check(!sellItem(o)&&campGold()===before,'sale confirmation');
       check(sellItem(o)&&campGold()-before===13140000&&!held(),'sale');
       check(saveGame({forceDisk:true,verify:true}),'sale disk')
      }else check(!held(),'sold copy returned');
      const raw=sdcDesktop.readSaveSync(SAVE_KEY),saved=JSON.parse(raw);
      check(saved.version===33&&raw===localStorage.getItem(SAVE_KEY),'normal v33 disk');
      const h=exProfile.emberHeart;
      check(h?.returnTrips===1&&h.firstZone===2&&!h.legacy&&h.lastTripId===exProfile.last.id,'heart archive');
      check(JSON.stringify(saved.exProfile.emberHeart)===JSON.stringify(h)&&saved.exProfile.returned.includes(key),'disk archive');
      check(saved.hero.bag.some(i=>i.key===key)===(step==='heart'),'disk custody');
      if(step!=='heart-sold'){readyToSave=false;localStorage.removeItem(SAVE_KEY)}
      return {version:saved.version,archive:h,gold:campGold(),copies:Number(!!held()),autoPlayed}
     }.toString()+')('+JSON.stringify(step)+')')
     if(step==='heart-sold'&&process.env.SDC_TEST_CAPTURE){
      // Native desktop rendering after a cold launch from the disk copy,
      // using only the temporary test profile and the real app:// assets.
      w.setContentSize(1280,720);
      const shot=async name=>{
       await new Promise(done=>setTimeout(done,480));
       const frame=await w.webContents.capturePage();
       if(frame.isEmpty())throw Error('Missing native '+name);
       fs.writeFileSync(require('path').join(process.env.SDC_TEST_CAPTURE,name+'.png'),frame.toPNG());
       return frame.getSize()
      };
      await run(()=>{
       pendingStoryQueue=[];dialogueState=null;leavePanel();begin();hud();render();
       if(!exHeartWearsTitle()||!exHeartAltar())throw Error('Missing title or altar after sale')
      });
      data.camp=await shot('camp');
      await run(()=>{
       if(!exHeartOpenExhibit()||!el('heartExhibit').innerText.includes('持有 ×0'))throw Error('Missing archive')
      });
      data.gallery=await shot('sold');
      await run(()=>el('heartExhibit').querySelector('[data-do=heartReplay]').click());
      await until(()=>exHeartPlaying());
      await new Promise(done=>setTimeout(done,1550));
      data.replay=await shot('replay');
      await run(()=>{
       exHeartDismiss();
       if(modal!=='gallery'||document.activeElement.dataset.do!=='heartReplay'||exProfile.emberHeart.returnTrips!==1)
        throw Error('Replay changed archive');
       leavePanel();if(modal)throw Error('Unexpected return target')
      })
     }
    }else if(step==='read-error'){
     data.protected=await run(()=>!readyToSave&&saveError.includes('磁盘')&&!saveGame()&&!localStorage.getItem(SAVE_KEY))
    }else if(step==='missing'){
     data.protected=await run(()=>document.querySelector('#resourceError')?.innerText.includes('已暂停读写存档')&&!window.sdcCloud);
     data.intact=await w.webContents.executeJavaScript('localStorage.getItem('+JSON.stringify(process.env.SDC_KEY)+')===sdcDesktop.readSaveSync('+JSON.stringify(process.env.SDC_KEY)+')')
    }else{
     data.state=await run(()=>({ready:readyToSave,home,modal,seed:route.exMap?.seed,entry:route.exMap?.entryIndex,waypoint,
      inside:!!exPlotInside(route.exMap.plots,p.x,p.y),diskCopy:sdcDesktop.readSaveSync(SAVE_KEY)===localStorage.getItem(SAVE_KEY)}));
     if(step==='cold')await run(()=>{readyToSave=false;localStorage.removeItem(SAVE_KEY)})
    }
   }catch(e){data.error=e.stack}
   fs.writeFileSync(out,JSON.stringify(data));
   app.exit()
  })
 });
 require('./main.js')
}
function fixture(id,missing=false){
 const dir=join(root,id);mkdirSync(dir);
 for(const file of ['main.js','preload.js'])copyFileSync('desktop/'+file,join(dir,file));
 for(const file of ['version.json',...assets]){
  if(missing&&file==='expedition/world.js')continue;
  const dst=join(dir,'www',file);mkdirSync(dirname(dst),{recursive:true});copyFileSync('docs/'+file,dst)
 }
 const launcher=join(dir,'launch.cjs');
 writeFileSync(launcher,'('+launch.toString()+')()');
 return launcher
}
const normal=fixture('normal'),broken=fixture('missing',true);
function boot(step,key=''){
 const out=join(root,step+'.json');
 execFileSync(exe,['--user-data-dir='+profile,step==='missing'?broken:normal],{
  env:{...env,SDC_TEST_PROFILE:profile,SDC_STEP:step,SDC_RESULT:out,SDC_KEY:key},timeout:18000,windowsHide:true});
 const data=JSON.parse(readFileSync(out,'utf8'));
 assert(!data.error,data.error);assert.equal(data.url,'app://ember/index.html');
 assert.equal(data.env,'electron');assert.equal(data.build,manifest.build);assert(data.beta);
 runs.push(data);return data
}
const {key,background}=boot('fresh');
assert.match(key,/beta/);assert(background.hidden&&background.waypoint);
assert.deepEqual(background.disk,background.waypoint);
const disk=join(profile,'saves',key+'.json'),before=readFileSync(disk,'utf8');
assert.equal(JSON.parse(before).level.route.exMap.seed,340808);
const missing=boot('missing',key);
assert(missing.protected&&missing.intact);assert.equal(readFileSync(disk,'utf8'),before);
for(const step of ['cold','disk-only']){
 if(step==='disk-only'){
  const preserved=readFileSync(disk,'utf8');
  assert(boot('read-error').protected);assert.equal(readFileSync(disk,'utf8'),preserved)
 }
 assert.deepEqual(boot(step).state,{
 ready:true,home:false,modal:'pause',seed:340808,entry:1,waypoint:background.waypoint,inside:true,diskCopy:true
 });
}
const economy=boot('economy').economy;
assert.equal(economy.version,31);
const gmDisk=join(profile,'saves',economy.gmKey+'.json'),gmBefore=readFileSync(gmDisk,'utf8');
const lost=boot('death').priest,paid=boot('redeem').priest;
assert(lost.paid>0&&lost.deaths===1&&lost.held.length);
assert.deepEqual(paid,{gold:lost.gold-lost.paid,held:[],paid:lost.paid,returned:lost.held,deaths:1});
assert.deepEqual(boot('verify').priest,paid);
const heart=boot('heart').heart;
assert.equal(heart.gold,paid.gold);
const sold=boot('heart-sale').heart;
assert.deepEqual(sold,{...heart,gold:heart.gold+13140000,copies:0,autoPlayed:false});
assert.deepEqual(boot('heart-sold').heart,sold);
assert.equal(readFileSync(gmDisk,'utf8'),gmBefore);
console.log(JSON.stringify({profile:'temporary',candidate,extra,runs},null,2));
