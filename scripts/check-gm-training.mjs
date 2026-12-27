// Run with Playwright Core and Chrome (or SDC_BROWSER=msedge). Isolated local game and saves.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const root=resolve('docs'),origin='https://gm-training.invalid',errors=[];
 page.setDefaultTimeout(6500);
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const tap=sel=>page.locator(sel).tap();
 await tap('#pause');await tap('[data-do="gmconsole"]');
 const normal=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
 await tap('[data-gm="cmd:god"]');await tap('[data-gm="cmd:onehit"]');
 await tap('[data-gm="combat:still"]');
 const gm=await page.evaluate(()=>localStorage.getItem(GM_SAVE_KEY));
 assert.ok(gm&&normal);
 assert.deepEqual(await page.evaluate(()=>[gmTraining.auto,gmFlags.god,gmFlags.oneHit,home,modal,enemies.length]),[false,false,false,false,'',1]);
 await tap('[data-pad="light"]');
 await page.waitForFunction(()=>runStats().dmgDealt>0);
 await tap('[data-practice="auto"]');
 await page.waitForFunction(()=>runStats().dmgTaken>0);
 await tap('#pause');
 assert.ok(await page.getByText('训练暂停').isVisible());
 await tap('[data-do="postMode"]');
 assert.equal(await page.evaluate(()=>gmTraining.auto),false);
 await tap('[data-practice="reset"]');
 assert.deepEqual(await page.evaluate(()=>[runStats().dmgTaken,runStats().dmgDealt,p.hp===stat('hp'),orbs.length]),[0,0,true,0]);
 await tap('[data-practice="exit"]');
 assert.deepEqual(await page.evaluate(()=>[!!gmTraining,gmFlags.god,gmFlags.oneHit,home,modal]),[false,true,true,true,'gm']);
 assert.equal(await page.evaluate(()=>localStorage.getItem(GM_SAVE_KEY)),gm);
 console.log('Touch: GM entry, light hit, auto hit, pause, switch, reset, camp and GM flags restored');
 await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const tick=n=>{for(let i=0;i<n;i++)step(1/120)};
  const waitFor=(cond,msg)=>{for(let i=0;i<900&&!cond();i++)tick(1);check(cond(),msg)};
  const savedState=()=>{const s=snapshot();delete s.time;return JSON.stringify(s)};
  const field=()=>{
   dialogueState=null;pendingStoryQueue=[];leavePanel();startExpedition();
   p.hp-=20;p.pots=1;gainShield(7);
   for(const k of ['power','quickQ','quickQ','quickQ','quickQ','goldGuard']){
    if(grantPerk(perkIndex[k]))trip.triggered++
   }
   const e=enemies[0];e.burn=2;
   orbs.push({x:e.x,y:e.y,a:0,r:5,v:116,owner:e,age:0});
   panel('gm')
  };
  field();decodeProgress(JSON.stringify(snapshot()));
  const original=savedState(),oldEnemies=enemies,oldOrbs=orbs,oldCombat=gmCombat;
  gmCombat.target={training:true,baseR:.42,broken:0,pierce:0,status:''};
  dispatchGMCommand('combat still');
  const disk=localStorage.getItem(GM_SAVE_KEY),post=gmTraining.post;
  check(trip.stacks[perkIndex.power]===1&&bonus.power===1,'blessing clone');
  check(trip.flags.qReserve&&Number.isFinite(stat('armor'))&&p.gold===gmTraining.saved.p.gold,'charges and gold-based armor');
  tick(800);
  check(!post.cast&&!orbs.length&&!runStats().dmgTaken,'passive post attacked');
  damage(post,1e6,0,500);tick(100);
  check(post.alive&&post.hp===post.max&&post.x===post.home.x&&post.y===post.home.y&&!trip.kills&&!drops.length,'immortal anchored post');
  check(gmCombat.hits[0].baseR===.42&&trainingStats().dps>0,'GM target and DPS');
  setPostMode(true);
  const incoming=()=>waitFor(()=>post.cast?.k==='slash'&&post.cast.age>post.cast.d-.05,'melee warning');
  incoming();keys.add('KeyC');press('guard');tick(12);keys.clear();
  check(runStats().parries===1&&gmCombat.incoming.result==='完美招架','perfect parry');
  incoming();press('roll');tick(12);
  check(runStats().dodges===1&&gmCombat.incoming.result==='闪避','dodge');
  resetGMTraining();keys.add('KeyC');waitFor(()=>runStats().blocks===1,'sustained guard');keys.clear();
  resetGMTraining();p.x-=135;
  waitFor(()=>gmTraining.post.cast?.k==='volley','volley warning');
  waitFor(()=>orbs.length,'volley fired');setPostMode(false);
  check(!orbs.length&&!gmTraining.post.cast,'cancel volley');tick(420);
  check(!runStats().dmgTaken,'stale projectile');
  setPostMode(true);p.hp=1;
  waitFor(()=>runStats().dmgTaken>0,'ranged hit');
  check(p.hp===stat('hp')&&phase==='play'&&!modal&&!home,'lethal rescue');
  p.hp=20;potion();readScroll();panel('inventory');dispatchGMCommand('resetgm');
  check(!recall&&!modal&&gmTraining&&p.pots<maxPots(),'training actions');
  saveGame({forceDisk:true});saveSoon();autoPause();
  check(modal==='pause'&&localStorage.getItem(GM_SAVE_KEY)===disk,'training leaked to disk');
  const atPause=elapsed;tick(240);check(elapsed===atPause,'pause');
  exitGMTraining();
  check(gmCombat===oldCombat&&enemies===oldEnemies&&orbs===oldOrbs&&orbs[0].owner===enemies[0],'reference restoration');
  check(savedState()===original,'expedition save changed');
  decodeProgress(JSON.stringify(snapshot()))
 });
 console.log('Field: stationary, DPS, melee/ranged warnings, parry, block, dodge, lethal rescue, projectile cancellation and exact expedition restore');
 await page.evaluate(()=>{
  const oldWeapon=p.gear[0],owned=career.unlockedWeapons.slice();
  const all=playableWeapons();
  if(all.length!==14)throw Error('weapon count '+all.length);
  career.unlockedWeapons=all;
  for(const w of all){
   p.gear[0]=loot(w,0);resetWeaponState();
   startGMTraining(false);
   if(w==='abyssGrimoire'){
    const post=gmTraining.post;
    for(let j=0;j<WR.abyssGrimoire.cap;j++)rootTentacle(addPlayerMinion('tentacle',post,'A',post),post);
    syncTentacleStatus();p.hp=30;tickTentacle(playerMinions[0],WR.abyssGrimoire.tick,1);
    if(!(p.hp>30))throw Error('tentacle drain');
    resetGMTraining()
   }
   if(w==='tollHammer'){
    const {x,y}=gmTraining.post;
    stepTollWave({x,y,count:tollRules.wavesB,age:tollRules.period*tollRules.wavesB,done:0});
    if(!(trip.flags.shield>0))throw Error('toll wave shield');
    resetGMTraining()
   }
   for(let i=0;i<360;i++){
    if(i===0)press('light');
    if(i===118)press('dash');
    step(1/120)
   }
   if(!runStats().dmgDealt||!gmTraining.post.alive||gmTraining.post.x!==W/2||gmTraining.post.y!==222)throw Error(w+' training contact');
   render();hud();exitGMTraining()
  }
  p.gear[0]=oldWeapon;career.unlockedWeapons=owned;resetWeaponState();decodeProgress(JSON.stringify(snapshot()))
 });
 console.log('14 weapons: real combat actions and anchored post');
 await tap('[data-gm="tab:combat"]');await tap('[data-gm="combat:auto"]');
 await page.keyboard.press('F8');
 assert.deepEqual(await page.evaluate(()=>[gmMode,!!gmTraining,home,localStorage.getItem(SAVE_KEY)]),[false,false,true,normal]);
 await page.evaluate(()=>{startGMTraining(true);if(gmTraining)throw Error('GM guard')});
 await tap('#pause');await tap('[data-do="gmconsole"]');await tap('[data-gm="combat:auto"]');
 const field=await page.evaluate(()=>{
  const before=localStorage.getItem(GM_SAVE_KEY);
  window.dispatchEvent(new Event('blur'));
  if(modal!=='pause')throw Error('lost focus did not pause');
  window.dispatchEvent(new Event('pagehide'));
  if(before!==localStorage.getItem(GM_SAVE_KEY))throw Error('pagehide overwrote save');
  return before
 });
 await page.reload();
 assert.equal(await page.evaluate(()=>localStorage.getItem(GM_SAVE_KEY)),field);
 await tap('#pause');await tap('[data-do="gmconsole"]');
 assert.ok(await page.evaluate(()=>gmMode&&!gmTraining&&!home&&modal==='gm'&&enemies.length>1&&trip.stacks[perkIndex.power]===1));
 console.log('Background and reload: prior GM expedition intact');
 assert.deepEqual(errors,[]);
 console.log('F8, formal save isolation, console and page errors: OK')
}finally{await browser.close()}
