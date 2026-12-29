// Local, disposable Chrome profile. Run from SDC-pages with playwright-core on NODE_PATH.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
export async function searchCheck(check,touch=false){
 const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
 const root=resolve('docs'),origin='https://sdc-search.invalid',errors=[];
 try{
  const page=await browser.newPage(touch?{viewport:{width:667,height:375},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.stack));
  await page.route('**/*',r=>{
   const url=new URL(r.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return r.abort();
   if(url.pathname==='/favicon.ico')return r.fulfill({status:204});
   return r.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>{
   let state=364;
   Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   init();pendingStoryQueue=[];dialogueState=null;
   // These artificial inventories intentionally replace all real sites and events.
   exCfg('map').world.enabled=false;
   startExpedition();pendingStoryQueue=[];dialogueState=null;
   window.worldEnemies=enemies;
   phase='play';modal=null;home=false;enemies=[];chests=[];events=[];orbs=[];hitstop=0;notice=0;
   if(!exActive())throw Error('new expedition unavailable');
   resetInput();Object.assign(p,{x:route.exMap.sites[0].x,y:route.exMap.sites[0].y,act:null,inv:0,guard:false});
   window.testBox=(kind='military',size=4)=>exSearchSpawn({x:p.x+14,y:p.y,kind,size,z:zoneAt(p.x,p.y)});
   window.check=(ok,msg)=>{if(!ok)throw Error(msg)}
  });
  const result=await page.evaluate(check,touch);
  assert.deepEqual(errors,[]);
  console.log(result)
 }finally{await browser.close()}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)for(const touch of [false,true])await searchCheck(mobileTest=>{
 const box=testBox(),items=box.items.slice(),first=items[0];
 updateRadar();
 const interact=()=>{
  if(mobileTest){el('interact').click();return}
  for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{code:'KeyG',bubbles:true,cancelable:true}))
 };
 const layout=()=>{
  const button=el('interact'),rect=button.getBoundingClientRect();
  check(!button.hidden&&rect.width&&rect.left>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight&&button.scrollWidth<=button.clientWidth&&button.scrollHeight<=button.clientHeight,'prompt clipped');
  return [Math.ceil(rect.width),Math.ceil(rect.height),getComputedStyle(button).fontSize]
 };
 const near=layout();
 interact();check(exSearchState&&!modal,'start live');
 const scan=el('exScan'),visible=()=>!scan.hidden&&!!scan.getClientRects().length;
 const game=el('game').getBoundingClientRect(),bounds=scan.getBoundingClientRect();
 check(visible()&&el('interact').hidden,'competing live controls');
 check(bounds.left>=game.left-1&&bounds.width>=game.width*.12&&bounds.right<=game.left+game.width*.5&&bounds.top>=game.top-1&&bounds.bottom<=game.bottom+1,'scan panel clipped or covering combat');
 for(const id of ['exScanBag','exScanClose']){
  const control=el(id),r=control.getBoundingClientRect();
  check(r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,'control clipped '+id)
 }
 const live=[Math.ceil(bounds.width),Math.ceil(bounds.height)];
 const count=cls=>el('exScanGrid').querySelectorAll('.exScanTile.'+cls).length;
 const pack=()=>!!el('exScanPack').getClientRects().length;
 const insured=()=>!!el('exScanSafe').getClientRects().length;
 check(!pack()&&insured(),'first open should show the safe with bag folded');
 check(count('unknown')===items.length&&!count('known'),'unknown footprints');
 check(!el('exScanGrid').innerHTML.includes(first.name),'item name visible before reveal');
 const calm={x:p.x+26,y:p.y,alive:true,r:4,hp:10,delay:0};
 check(!minionTarget(p,70,[calm])&&minionTarget(p,70,[calm,{...calm,aggro:true}])?.aggro,'summon woke patrol');
 const before=elapsed;
 for(let i=0;i<12;i++)step(1/60);
 const at=first.progress;
 check(at>0&&elapsed>before&&!first.known,'simulation did not advance');
 const toggle=()=>mobileTest?el('exScanBag').click():interact();
 const collapsed=elapsed;
 step(.02);check(first.progress>at&&elapsed>collapsed,'collapsed inventory paused search');
 toggle();check(!modal&&visible()&&pack()&&insured(),'expand bag');
 const expanded=first.progress;
 step(.02);check(first.progress>expanded&&visible(),'expanded inventory paused search');
 toggle();check(!modal&&visible()&&!pack()&&insured(),'collapse bag');
 toggle();check(!modal&&visible()&&pack()&&insured(),'re-expand bag');
 window.dispatchEvent(new Event('blur'));const hidden=first.progress;step(.1);check(modal==='pause'&&first.progress===hidden,'background time');leavePanel();
 const locked=JSON.stringify(first);
 keys.add('KeyD');step(.02);keys.delete('KeyD');
 check(!exSearchState&&!visible()&&JSON.stringify(first)===locked,'movement consumed progress');
 openBox(box);check(exSearchState&&visible()&&pack()&&JSON.stringify(first)===locked,'reopened reroll or lost bag state');
 p.inv=1;hurt(15,0,null);check(exSearchState,'invincible interrupted');
 p.inv=0;gainShield(1000);const hp=p.hp;
 first.progress=box.exSearch.slots[first.id].seconds-.001;
 orbs.push({x:p.x-1,y:p.y,v:100,a:0,r:3,age:0,owner:{id:0,x:p.x+20,y:p.y,dmg:15}});
 step(.02);check(!exSearchState&&!visible()&&!first.known&&p.hp===hp&&!orbs.length,'shielded last hit');
 openBox(box);exSearchTick(.02);
 check(first.known&&box.revealed===1,'reveal');
 check(visible()&&count('known')===1&&count('unknown')===items.length-1&&!modal,'stale tile');
 box.items.reverse();check(exSearchNext(box)===items[1],'order changed');
 exSearchStop();chests=[];
 const door=testBox('locked');openBox(door);check(!exSearchState&&door.exSearch.locked,'no key');
 const key=exCargoMark(loot('exKey'),'search');p.bag.push(key);
 openBox(door);check(exSearchState&&!door.exSearch.locked&&!p.bag.includes(key),'key not consumed');
 press('guard');check(!exSearchState&&!visible(),'defense');
 resetInput();p.inv=0;hitstop=0;
 const pad={index:0,connected:true,buttons:[],axes:[0,0,0,0]};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 const tap=i=>{
  pad.buttons[i]={pressed:true};pollGamepad(performance.now()+3000);
  pad.buttons[i]={pressed:false};pollGamepad(performance.now()+3000)
 };
 tap(13);check(exSearchState===door&&!modal&&!pack()&&insured(),'pad start');
 tap(13);check(!modal&&pack(),'pad expand');
 tap(13);check(!modal&&!pack()&&insured(),'pad collapse');
 tap(13);check(!modal&&pack(),'pad re-expand');
 tap(15);check(!modal&&exSearchState===door&&door.items.length===door.total,'pad took unknown item');
 check(!modal&&visible(),'pad resume');step(.03);
 const snap=()=>{enemies=worldEnemies;const s=JSON.stringify(snapshot());enemies=[];return s};
 const saved=snap(),state=JSON.stringify(door.items);
 exSearchTick(10);tap(15);
 check(!modal&&door.revealed===1&&door.items.length===door.total-1&&door.items.every(o=>!o.known),'pad did not take only the revealed item');
 delete navigator.getGamepads;pollGamepad(performance.now()+4000);
 restoreProgress(decodeProgress(saved));check(!exSearchState&&modal==='pause','reload auto started');
 enemies=[];leavePanel();openBox(chests[0]);check(JSON.stringify(chests[0].items)===state&&exSearchState,'reload rerolled');
 const speed=[];
 for(const fps of [30,60]){
  restoreProgress(decodeProgress(saved));enemies=[];leavePanel();openBox(chests[0]);
  const old=chests[0].items[0].progress;
  for(let i=0;i<fps/5;i++)for(let sub=0;sub<60/fps;sub++)step(1/60);
  speed.push(chests[0].items[0].progress-old)
 }
 check(speed.every(v=>Math.abs(v-.2)<1e-8),'simulation mismatch');
 exSearchStop();chests=[];
 const stats=runStats().chests;bonus.scavenger=3;
 const complete=b=>{
  openBox(b);
  check(!pack()&&insured(),'new container inherited previous expansion');
  el('exScanBag').click();
  for(let i=0;i<b.total;i++){
   check(!modal&&visible()&&pack(),'missing bag '+b.exSearch.purpose);
   exSearchTick(10)
  }
  check(b.searched&&exSearchState===b&&!modal&&visible()&&pack()&&insured(),'no completed inventory '+b.exSearch.purpose);
  check(!count('unknown')&&count('known')===b.total,'missing final tile');
  const old=elapsed;
  step(.02);check(elapsed>old&&b.revealed===b.total&&exSearchState===b,'paused or repeated final reveal');
  exSearchStop()
 };
 p.hp=stat('hp')*.4;const hurtHp=p.hp;
 complete(testBox('medical'));complete(testBox('living',3));check(p.hp===hurtHp&&runStats().chests===stats,'small drawer bonus');
 const full=testBox('production',4);complete(full);
 check(p.hp>hurtHp&&runStats().chests===stats+1,'full chest reward');
 const now=p.hp;openBox(full);
 check(!modal&&visible()&&pack()&&exSearchState===full,'completed inventory not live on reopen');
 exSearchStop();check(p.hp===now&&runStats().chests===stats+1,'repeat reward');
 const supply={x:p.x+8,y:p.y,kind:'spring',used:false,event:true,prop:true};
 events.push(supply);openEvent(supply);eventCommand('spring');check(supply.used&&p.hp>now,'no spring heal');
 const after=p.hp;openEvent(supply);eventCommand('spring');check(p.hp===after,'repeat spring');
 const shop={...supply,kind:'peddler',used:false};events.push(shop);mode=1;
 insert(loot('coin',0,Econ.active?200000:200));p.pots=0;openEvent(shop);const cash=p.gold;
 for(let i=0;i<5;i++)eventCommand('peddlerPot');
 eventCommand('peddlerScroll');
 check(!eventPanel().includes('回城卷轴')&&shop.exStock.peddlerPot===0&&cash-p.gold===(Econ.active?56000:56),'stock/scroll');
 return {mobileTest,near,live,speed,liveInventory:true,blurPaused:true,shield:true,order:true,lock:true,shop:true,save:true}
},touch)
if(import.meta.url===pathToFileURL(process.argv[1]).href)await searchCheck(()=>{
 readyToSave=false;if(Econ.enabled)Econ.switchMode(false);
 exLegacy=true;init();exLegacy=true;pendingStoryQueue=[];dialogueState=null;startExpedition();
 const box=chests[0];Object.assign(p,{x:box.x,y:box.y});notice=0;modal=null;
 openBox(box);searchStep(.1);const raw=snapshot();
 delete raw.exProfile;delete raw.exSearchLuck;delete raw.economyVersion;raw.version=28;
 exLegacy=false;restoreProgress(decodeProgress(JSON.stringify(raw)));if(modal)leavePanel();
 openBox(chests[0]);const item=chests[0].items[0],before=item.progress;
 searchStep(.1);check(!exActive()&&modal==='chest'&&before>0&&item.progress>before,'legacy modal search');
 return {legacy:'v28',before,after:item.progress}
})
