// Run from SDC-pages with Node 22+ and playwright-core on NODE_PATH.
// All requests use a local asset mirror in a fresh browser context. No real saves or cloud calls.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(6000);
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.stack);console.error(err.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-gm-combat.invalid';
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),name=url.pathname.slice(1),path=resolve(root,name);
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(name==='favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path});
 });
 await page.goto(origin+'/index.html');
 const normal=await page.evaluate(()=>{
  init();readyToSave=true;pendingStoryQueue=[];dialogueState=null;modal=null;
  p.gear.fill(null);p.hp=91;
  resetDummy();dummyHit('light');
  gmCombatHP(5,5);
  if(p.hp!==91||gmCombat.count||gmCombatAction('hud')||gmCombatCommand(['combat','hud']))throw Error('GM controls active in normal game');
  toggleGMMode();pendingStoryQueue=[];dialogueState=null;modal=null;
  return localStorage.getItem(SAVE_KEY)
 });
 assert.ok(normal);
 const stats=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-7,msg+' '+a+' != '+b);
  const trace=()=>gmCombat.hits[0];
  const reports={};
  for(const w of ['sword','knife','sabre','spear','axe']){
   p.gear.fill(null);p.gear[0]=loot(w,0);resetWeaponState();
   career.weaponXp[w]=99999;
   for(const b of ['A','B']){
    career.weaponBranches[w]=b;gmCombatAction('clear');gmCombatAction('demo');
    check(gmCombat.total>0&&gmCombat.total===dummy.dmg,'weapon test '+w+b);
    check(weaponBranch()===b,'weapon branch '+w+b);
    if(b==='A')check(gmCombat.hits.some(t=>t.effect),'missing conversion '+w);
    for(const t of gmCombat.hits)check(t.n===Math.round(t.base*t.gen*t.spec*t.operation*t.target),'five zones '+w+b);
    reports[w+b]=gmCombat.hits.map(t=>t.label).join('/');
   }
  }
  check(reports.swordB.includes('剑气')&&reports.swordA.includes('招架')&&reports.knifeA.includes('引爆'),'extra sources');
  check(reports.swordB.split('/').filter(t=>t==='小型剑气').length===2&&reports.swordB.includes('御风剑气')&&reports.swordA.includes('破绽直刺·决'),'full sword samples');
  gmCombatAction('clear');p.gear.fill(null);resetWeaponState();resetDummy();
  gmCombatAction('crit-on');
  dummyHit('light');dummyHit('dash');dummyHit('parry');dummyStrike(.4,{dmgType:'dot',status:'bleed'});
  check(Object.values(gmCombat.totals).every(n=>n>0),'four types');
  check(gmCombat.hits.every(t=>t.crit===(t.type!=='dot')),'crit on except DoT');
  gmCombatAction('crit-off');dummy.forceCrit=true;dummyHit('light');
  check(!trace().crit,'crit off overrides sure crit');
  for(let i=0;i<40;i++)dummyStrike(.45,{dmgType:'dot',status:'burn'});
  check(gmCombat.hits.length===36&&gmCombat.count>40&&gmCombat.total===dummy.dmg,'bounded history');
  gmCombatAction('prev');check(gmCombat.index===1,'previous hit');gmCombatAction('latest');
  const total=gmCombat.total;
  gmCombatAction('freeze');dummyHit('heavy');check(gmCombat.total===total&&dummy.dmg>total,'freeze only recorder');
  gmCombatAction('freeze');gmCombatAction('clear');check(!gmCombat.total&&!trace()&&gmCombat.crit==='off','clear keeps settings');
  home=true;startExpedition();pendingStoryQueue=[];dialogueState=null;modal=null;phase='play';
  // Keep the expedition's original boss seats. The synthetic damage target
  // is only for the isolated hit checks and must not replace the saved world.
  const expeditionEnemies=enemies;
  enemies=[];const e=spawn('bone',p.x+20,p.y);e.hp=e.max=1e6;e.baseR=.25;
  gmCombat.target={training:true,baseR:.4,broken:.15,pierce:.5};
  damage(e,1,0,0,false,false,'light');eq(trace().rFinal,.25,'dummy-only target excluded in field');
  gmCombat.target.training=false;gmCombat.target.status='shred';
  const hp=e.hp;
  damage(e,1,0,0,false,false,'heavy');eq(trace().rFinal,.125,'field target override');eq(e.hp,hp-trace().n,'actual damage');
  eq(trace().target,1.2*(1-.125),'simulated shred multiplier');
  check(!trace().training&&e.baseR===.25&&!e.breakDefVal&&!e.shred,'no target mutation');
  e.shred=1;damage(e,1,0,0,false,false,'light');eq(trace().target,1.2*(1-.125),'shred not doubled');e.shred=0;
  gmCombat.target.broken=.8;
  damage(e,1,0,0,false,false,'light');eq(trace().rFinal,-.1,'negative resistance floor');
  damage(e,.3,0,0,false,true,'pulse',null,null,gmExtra('样例'));
  check(trace().type==='extra'&&trace().pierce===0&&trace().label==='样例','extra source, no pierce');
  gmCombatAction('restore');gmFlags.oneHit=false;
  p.inv=0;p.guard=false;p.hp=100;trip.flags.shield=5;
  hurt(20,0,e);check(gmCombat.incoming.shieldAfter===0&&p.hp<100&&gmCombat.taken===100-p.hp,'shield and hp');
  hurt(20,0,e);check(gmCombat.incoming.result==='无敌帧','invulnerability');
  p.inv=0;p.guard=true;p.parryTime=.1;hurt(20,0,e);check(gmCombat.incoming.result==='完美招架','parry');
  gmFlags.god=true;hurt(20,0,e);check(gmCombat.incoming.result==='GM 无敌','god mode');gmFlags.god=false;
  enemies=expeditionEnemies;
  gmCombatReset();panel('gm');
  return reports
 });
 console.log('GM weapon A/B samples, field mitigation and hit tracing',stats);
 const click=id=>page.locator('[data-gm="combat:'+id+'"]').click();
 await page.locator('[data-gm="tab:combat"]').click();
 const fieldState=()=>page.evaluate(()=>JSON.stringify([p.hp,p.st,p.x,p.y,p.cd,trip.flags,enemies.map(e=>[e.hp,e.x,e.y])]));
 const paused=await fieldState();
 await click('hud');await click('crit-on');
 await page.locator('#gmcBase').fill('40');await page.locator('#gmcBreak').fill('15');await page.locator('#gmcPierce').fill('50');
 await page.locator('#gmcStatus').selectOption('shock');
 await click('target');await click('sample');
 assert.deepEqual(await page.evaluate(()=>[gmCombat.hits[0].rFinal,gmCombat.hits[0].crit,gmCombat.hits[0].status,!!el('gmCombatHud')&&!el('gmCombatHud').hidden]),[.125,true,'感电',true]);
 assert.ok((await page.locator('.gmcZones b').count())===5);
 await page.setViewportSize({width:844,height:390});
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.gmcPanel,.gmcPanel .gmSec,.gmcPanel .gmRow')].every(x=>x.scrollWidth<=x.clientWidth+3)),'mobile overflow');
 await page.setViewportSize({width:1280,height:720});
 await click('dummy');
 await page.locator('[data-dummy="heavy"]').click();
 await page.locator('#panel [data-do="back"]').click();
 assert.equal(await page.evaluate(()=>modal),'gm');
 assert.ok(paused===await fieldState(),'dummy trial changed the paused expedition');
 await page.locator('[data-gm="tab:combat"]').click();
 await click('freeze');await click('clear');
 assert.deepEqual(await page.evaluate(()=>[gmCombat.frozen,gmCombat.count,gmCombat.crit]),[true,0,'on']);
 await click('reset');
 assert.deepEqual(await page.evaluate(()=>[gmCombat.frozen,gmCombat.crit,gmCombat.target,el('gmCombatHud').hidden]),[false,'auto',null,true]);
 await page.locator('#gmcLife').fill('50');await page.locator('#gmcSt').fill('40');await click('hp');
 assert.ok(await page.evaluate(()=>p.hp===round(stat('hp')*.5)&&p.st===stamina()*.4));
 const isolated=await page.evaluate(()=>{
  gmCombatCommand(['combat','crit','off']);gmCombatCommand(['combat','hud','on']);gmCombatCommand(['combat','hud','on']);
  gmCombatCommand(['combat','hp','25','70']);
  if(gmCombat.crit!=='off'||!gmCombat.hud||p.hp!==round(stat('hp')*.25)||p.st!==stamina()*.7)throw Error('command mismatch');
  gmCombatAction('sample');saveGame();
  if(saveError)throw Error(saveError);
  const formal=localStorage.getItem(SAVE_KEY),test=localStorage.getItem(GM_SAVE_KEY);
  if(!test||test.includes('gmCombat'))throw Error('recorder persisted');
  toggleGMMode();
  if(gmMode||gmCombat.hits.length||gmCombat.crit!=='auto'||gmCombat.hud||!el('gmCombatHud').hidden)throw Error('GM residue');
  const hp=p.hp;resetDummy();dummyHit('heavy');if(gmCombat.hits.length)throw Error('normal capture resumed');
  return {formal,hp}
 });
 assert.ok(isolated.formal===normal&&isolated.hp===91,'normal save modified');
 assert.deepEqual(errors,[]);
 console.log('GM combat UI, commands, HUD and normal-save isolation OK')
}finally{await browser.close()}
