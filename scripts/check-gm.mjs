// Run from the repository root with playwright-core available and Chrome or Edge installed.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 for(const touch of [false,true]){
 const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
 const press=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.stack);console.error(err.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-test.invalid';
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  // Only the isolated desktop fixture exercises a delayed mock cloud response.
  // The real beta and the touch fixture retain their local-only policy.
  if(!touch&&url.pathname==='/platform.js')return route.fulfill({contentType:'application/javascript',
   body:readFileSync(path,'utf8')+'\nwindow.sdcPlatform.localOnly=false;'});
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 page.setDefaultTimeout(4700);
 // Simulate a cloud response that was requested before the profile switch.
 if(!touch){
  await page.addInitScript(()=>localStorage.setItem('sdc.pages.sync.v1.beta',JSON.stringify({user:'fixture',revision:1,dirty:false})));
  await page.route(origin+'/config.json',r=>r.fulfill({json:{supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',publishableKey:'sb_publishable_fixture'}}));
  await page.route(origin+'/supabase-2.121.0.js',r=>r.fulfill({contentType:'application/javascript',body:`
   window.reads=0;window.writes=0;
   window.supabase={createClient:()=>({
    auth:{getSession:async()=>({data:{session:{user:{id:'fixture'}}}}),onAuthStateChange(){}},
    from(){return this},select(){return this},eq(){return this},
    maybeSingle(){
     if(++reads===1)return new Promise(resolve=>window.releaseCloud=resolve);
     return Promise.resolve({data:null})
    },
    rpc(){writes++;return Promise.resolve({data:[]})}
   })}
  `}))
 }
 await page.goto(origin+'/index.html');
 if(!touch)await page.waitForFunction(()=>window.releaseCloud!==undefined);
 const gm=action=>press('button[data-gm="'+action+'"]');
 const cli=async text=>{
  await page.fill('#gmCmdInput',text);
  if(touch)await gm('run');else await page.press('#gmCmdInput','Enter')
 };
 const start=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  // Four kings, the roaming option and the old rift belong to pre-v29 routes.
  window.startLegacyTrip=()=>{
   exLegacy=true;
   try{startExpedition()}finally{exLegacy=false}
   if(exActive()||route.exMap||enemies.filter(e=>e.boss).length!==4)throw Error('legacy four-king fixture')
  };
  window.cloudEvents=[];
  const old=window.sdcCloud;
  window.sdcCloud={draw(){},...old,saved(data){cloudEvents.push(['save',gmMode,data.hero.bag.length]);old?.saved(data)},
   github:{...old?.github,suspend(){cloudEvents.push(['suspend',gmMode]);old?.github?.suspend()},resume(){cloudEvents.push(['resume',gmMode]);old?.github?.resume()}}};
  localStorage.setItem(BACKUP_KEY,'formal-backup');
  panel('gm');runGMCommand('mastery all 5');runGMCommand('god');
  return [modal,gmFlags.god,weaponLevel(),p.gold]
 });
 assert.deepEqual(start.slice(0,3),['',false,1]);
 if(touch){
  await page.evaluate(()=>panel('pause'));await press('[data-do="gmconsole"]')
 }else{
  await page.keyboard.press('F8');await page.keyboard.press('x')
 }
 const normal=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
 if(!touch)assert.deepEqual(await page.evaluate(async()=>{
  panel('pause');
  const copy=JSON.parse(JSON.stringify(snapshot()));copy.career.level=3;copy.experienceGoal=experienceFor(3);
  releaseCloud({data:{revision:2,payload:JSON.stringify(copy)}});
  await new Promise(r=>setTimeout(r,0));
  await window.sdcCloud.check(true);panel('gm');
  return [gmMode,career.level,reads,writes,localStorage.getItem(BACKUP_KEY)]
 }),[true,1,1,0,'formal-backup']);
 assert.equal(await page.locator('.gmNav button').count(),5);
 for(const key of ['gear','combat','luck','weapon']){
  await gm('tab:'+key);
  assert.equal(await page.evaluate(()=>{const box=document.querySelector('.gmScroll');return box.scrollWidth<=box.clientWidth+1}),true,key)
 }
 await gm('weapon:select:knife');
 await page.fill('#gmWx','119');await gm('weapon:apply');
 assert.equal(await page.evaluate(()=>weaponLevel('knife')),2);
 await gm('cmd:branch knife B');await gm('weapon:equip');
 assert.deepEqual(await page.evaluate(()=>[currentWeapon(),weaponLevel(),career.weaponXp.knife,weaponBranch()]),['knife',3,120,'B']);
 await cli('Mastery all 5');await cli('branch all B');
 await cli('story rebuild all');await gm('weapon:presets');
 await press('[data-do="mSaveBD-0"]');await press('.close[data-do="back"]');
 await cli('wxp axe 119');
 assert.deepEqual(await page.evaluate(()=>{
  const copy=decodeProgress(JSON.stringify(snapshot()));
  return [weaponLevel('axe'),weaponBranch('axe'),copy.loadouts[0].weaponBranches.axe,copy.loadouts[0].weaponBranches.spear]
 }),[2,'A','A','B']);
 for(const bad of ['wxp knife -1','mastery all 6','mastery constructor 2','branch sword D','give sword 2','paragon NaN','<img src=x>']){
  await cli(bad);
  assert.equal(await page.evaluate(()=>gmLogs.at(-1).cls),'err',bad)
 }
 await gm('tab:log');
 assert.equal(await page.locator('#gmLogBox img').count(),0);
 await gm('tab:help');await gm('fill:forgegear axe 2 4 9');await gm('run');
 await cli('wt 3');await cli('lv 60');await cli('paragon 2');await cli('combat crit on');await cli('luck 50');
 const beforeSim=await page.evaluate(()=>localStorage.getItem(GM_SAVE_KEY));
 await cli('sim boss 1000 50 3 2');
 assert.equal(await page.evaluate(()=>localStorage.getItem(GM_SAVE_KEY)),beforeSim,'simulation wrote to disk');
 // Since iteration E, Lv.1 grants a point. Simulation must preserve both unspent pools.
 assert.deepEqual(await page.evaluate(()=>[gmTab,career.level,treePoints(),paragonPoints(),available(),currentWeapon(),p.gear[0].plus,gmCombat.crit,gmLuckOverride]),['luck',60,60,2,62,'axe',9,'on',.5]);
 await page.evaluate(()=>{
  panel('cloud');if(modal!=='gm')throw Error('cloud access');
  showImport(localStorage.getItem(SAVE_KEY),'backup');
  if(incoming||modal!=='gm')throw Error('import leak');
  pauseView='settings';panel('pause');
 });
 assert.equal(await page.locator('[data-do="cloud"],[data-do="import"],[data-do="undo"],[data-do="confirm"]').count(),0);
 await press('[data-do="gmconsole"]');
 await page.evaluate(()=>{
  leavePanel();startLegacyTrip();panel('gm');runGMCommand('spawn lord');runGMCommand('killall');
  if(slain!==4)throw Error('GM boss altered progress');
  drop({x:W/2,y:241},'coin',313);
  decodeProgress(JSON.stringify(snapshot()));saveGame();
 });
 assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),normal,'GM changed official save');
 await gm('exitgm');
 assert.deepEqual(await page.evaluate(()=>cloudEvents.filter(([k])=>k!=='save')),[['suspend',false],['resume',false]]);
 assert.deepEqual(await page.evaluate(()=>{
  begin();for(let i=0;i<130;i++)step(.016);
  return [gmMode,home,drops.length,enemies.length,el('radar').hidden,el('guide').hidden,p.gold,weaponLevel(),gmCombat.crit,gmLuckOverride,localStorage.getItem(BACKUP_KEY),cloudEvents.some(([k,gm])=>k==='save'&&gm)]
 }),[false,true,0,0,true,true,start[3],1,'auto',null,'formal-backup',false]);
 const state=await page.evaluate(()=>{
  startLegacyTrip();p.gear[4]=loot('uPhantomBoots',4);
  const ev=events.find(x=>x.kind==='rift');if(!ev)throw Error('missing rift');
  activeRift={ev,left:8.25,wave2:false};bossHitTaken=true;xpFrac=.625;
  p.act={k:'roll',age:0,total:H.dodge,a:0,phantomSeen:new Set([enemies[0]])};
  const old=snapshot();old.hero.act.phantomSeen={};
  if(decodeProgress(JSON.stringify(old)).hero.act.phantomSeen.length!==0)throw Error('legacy roll');
  const where=[p.x,p.y,enemies.length,route.terrainSeed,ev.x];
  toggleGMMode();
  if(!gmMode||!p.gear[0]||p.gear[0].plus!==9||weaponLevel('sword')!==5||weaponBranch('knife')!=='B'||slain!==4)throw Error('GM readback');
  panel('gm');runGMCommand('branch all B');
  if(weaponBranch('axe')!=='B'||home)throw Error('forced field switch');
  leavePanel();startLegacyTrip();panel('gm');runGMCommand('win');
  document.querySelector('[data-do="roam"]').click();panel('gm');runGMCommand('killall');
  if(slain!==4||!finished)throw Error('boss progress after GM win');
  decodeProgress(JSON.stringify(snapshot()));
  runGMCommand('resetgm');
  if(!gmMode||!home||weaponLevel()!==1||gmTab!=='main'||modal!=='gm')throw Error('GM reset');
  toggleGMMode();
  if(JSON.stringify(where)!==JSON.stringify([p.x,p.y,enemies.length,route.terrainSeed,activeRift?.ev?.x]))throw Error('expedition replaced');
  const result=[gmMode,home,modal,activeRift.left,events.includes(activeRift.ev),bossHitTaken,xpFrac,p.act.phantomSeen.has(enemies[0]),switchWeaponBranch('sword','B')];
  playAction(p.act,.016);
  return result
 });
 assert.deepEqual(state,[false,false,'pause',8.25,true,true,.625,true,false]);
 assert.equal(await page.evaluate(()=>{
  localStorage.setItem(GM_SAVE_KEY,'damaged GM data');toggleGMMode();
  return gmMode&&home&&Object.keys(localStorage).some(k=>k.startsWith(GM_SAVE_KEY+'.unreadable.')&&localStorage.getItem(k)==='damaged GM data')
 }),true,'bad GM save was not preserved');
 await page.evaluate(()=>{
  // Current maps have a variable number of kings. Only occupied seats grant seals.
  exMapPrepare({size:'small',seed:364});startExpedition();panel('gm');
  if(!exActive()||!route.exMap.bosses.length)throw Error('missing current expedition');
  const id=trip.id,seats=route.exMap.bosses.slice(),normal=localStorage.getItem(SAVE_KEY);
  runGMCommand('spawn lord');
  const summoned=enemies.find(e=>e.gmSpawn&&e.boss);
  if(!summoned)throw Error('missing summoned king');
  summoned.hp=0;defeat(summoned,false);
  if(slain||trip.ex.seals||trip.ex.earned||exProfile.crowns[worldTier].length)throw Error('summon advanced current map');
  runGMCommand('killall');
  const cleared=()=>slain===seats.length&&trip.ex.seals===slain&&trip.ex.earned===slain&&
   seats.every(z=>exProfile.crowns[worldTier].includes(z)&&enemies.some(e=>e.exSeat===z&&e.exClaimed&&!e.alive));
  if(!cleared()||finished||!saveGame({forceDisk:true,verify:true}))throw Error('current GM map or seal count');
  if(localStorage.getItem(SAVE_KEY)!==normal)throw Error('current GM map changed ordinary save');
  toggleGMMode();
  if(gmMode||exActive()||!activeRift)throw Error('legacy profile missing after GM expedition');
  toggleGMMode();
  if(!gmMode||!exActive()||trip.id!==id||route.exMap.seed!==364||!cleared())throw Error('GM expedition readback')
 });
 assert.deepEqual(errors,[]);
 console.log('GM shell, mastery, profile isolation and expedition resume passed · '+(touch?'844x390 touch':'1280x720 desktop'));
 await page.close()
 }
}finally{await browser.close()}
