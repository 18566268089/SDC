// Run from the repository root with playwright-core available and Chrome or Edge installed.
// Add --touch for a landscape phone viewport. Requests stay local in a temporary profile.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const touch=process.argv.includes('--touch');
 const page=await browser.newPage(touch?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
 const press=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.stack);console.error(err.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-test.invalid';
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 await page.evaluate(()=>{
  init();dialogueState=null;pendingStoryQueue=[];
  equip(p.bag.find(o=>o.key==='knife'));career.weaponXp.knife=120;
  panel('master');
  if(el('panel').querySelector('[data-do="weaponBranch-B"]'))throw Error('初始角色提前开放进阶分支');
  chronicle.bossKills=1;panel('master')
 });
 await press('[data-do="mTab-weapons"]');
 await press('[data-do="weaponBranch-B"]');
 assert.equal(await page.evaluate(()=>weaponBranch()),'B');
 await page.evaluate(()=>panel('inventory'));
 await press('[data-slot="0"]');
 await press('[data-cmd="bagBranch"]');
 assert.equal(await page.evaluate(()=>weaponBranch()),'A');
 const report=await page.evaluate(()=>{
  const check=(pass,msg)=>{if(!pass)throw Error(msg)};
  const select=action=>{
   const b=el('panel').querySelector('[data-do="'+action+'"]');
   check(b&&!b.disabled,'unavailable '+action);b.click()
  };
  init();dialogueState=null;pendingStoryQueue=[];
  check(home,'expected camp');
  const kill=()=>{
   const e=spawn('bone',p.x+25,p.y);e.hp=1;
   damage(e,8,0,0,false,false,'light',null,{},{dmgType:'weapon'});
   check(!e.alive,'expected lethal damage');return e
  };
  const starter=p.bag.find(o=>o.key==='knife');
  check(starter&&currentWeapon()==='sword','initial weapons');
  startExpedition();kill();
  check(career.weaponXp.sword===1,'fallback sword XP');
  check(equip(starter)&&currentWeapon()==='knife','starter equip');
  career.weaponXp.knife=119;kill();
  check(career.weaponXp.sword===1&&career.weaponXp.knife===120&&!switchWeaponBranch('knife','B'),'starter XP or dungeon lock');
  const initial={...career.weaponXp};
  init();dialogueState=null;pendingStoryQueue=[];
  chronicle.bossKills=1; // 先满足进阶构筑的首领首杀条件，再单独检查精通等级。
  const money=campGold(),families=['sword','knife','sabre','spear','axe'];
  check(career.unlockedWeapons.join()===families.join(),'default unlocks');
  for(const k of families){
   p.gear[0]=loot(k,2);
   for(const [xp,level] of [[0,1],[39,1],[40,2],[119,2],[120,3],[259,3],[260,4],[499,4],[500,5],[601,5]]){
    career.weaponXp[k]=xp;
    check(weaponLevel()===level,'wrong mastery '+k+' '+xp)
   }
   career.weaponXp[k]=119;
   panel('master');select('mTab-weapons');
   check(masterWeapon===k&&el('panel').querySelector('[data-do="weaponBranch-B"]').disabled&&!switchWeaponBranch(k,'B'),'premature branch '+k);
   career.weaponXp[k]=120;panel('master');select('weaponBranch-B');
   check(weaponBranch()==='B'&&campGold()===money,'master switch '+k);
   panel('inventory');bagCursor.area='gear';bagCursor.idx=0;renderCargo();
   const toggle=()=>el('panel').querySelector('[data-cmd="bagBranch"]').click();
   toggle();check(weaponBranch()==='A','bag A '+k);
   toggle();check(weaponBranch()==='B'&&campGold()===money,'bag B '+k);
  }
  check(weaponBranch('wallSword')==='B'&&weaponBranch('uEmberBlade')==='B'&&weaponBranch('spinePike')==='B'&&weaponBranch('uBloodCleaver')==='B','family aliases');
  panel('master');select('mTab-presets');select('mSaveBD-0');
  select('mTab-weapons');select('weaponBranch-A');
  check(loadouts[0].weaponBranches.axe==='B'&&weaponBranch()==='A','preset clone');
  select('mTab-presets');select('mLoadBD-0');
  check(weaponBranch()==='B','preset restore');
  check(switchWeaponBranch('axe','A')&&loadouts[0].weaponBranches.axe==='B','restored preset shares references');
  check(applyLoadout(0)&&weaponBranch()==='B','second preset restore');
  const saved=JSON.stringify(snapshot()),s=decodeProgress(saved);
  check(s.career.weaponBranches.axe==='B'&&s.loadouts[0].weaponBranches.axe==='B','save');
  for(const mutate of [v=>v.career.weaponXp.axe=119,v=>v.loadouts[0].weaponBranches.knife='C',v=>v.loadouts[0].weaponBranches.strange='A']){
   const bad=JSON.parse(saved);mutate(bad);
   let rejected=false;
   try{decodeProgress(JSON.stringify(bad))}catch{rejected=true}
   check(rejected,'corrupt branch accepted')
  }
  const old=JSON.parse(saved);delete old.loadouts[0].weaponBranches;
  decodeProgress(JSON.stringify(old));
  select('mTab-weapons');select('weaponDummy');
  check(modal==='arsenal'&&demo.tab==='dummy','dummy navigation');
  career.unlockedWeapons=['knife'];
  giveCampItem(loot('bp_knife',1));giveCampItem(loot('bp_wallSword',1));
  const plans=workItems().blueprints.map(b=>b.key);
  check(plans.includes('bp_knife')&&!plans.includes('bp_wallSword')&&!plans.includes('bp_sabre'),'smith filtering');
  check(!unlockedGearKeys().some(k=>catalog[k][5]===0&&family(k)!=='knife')&&zoneUniques(2).length===0,'drop filtering');
  check(unlockedPlans().includes('bp_knife')&&!unlockedPlans().includes('bp_spinePike'),'blueprint pool');
  career.unlockedWeapons=families;
  leavePanel();p.gear[0]=loot('wallSword',3);career.weaponXp.sword=259;
  startExpedition();check(!home,'launch');
  const e=kill();
  check(!e.alive&&career.weaponXp.sword===260&&weaponLevel()===4,'kill XP');
  defeat(e);check(career.weaponXp.sword===260,'duplicate kill');
  panel('inventory');bagCursor.area='gear';bagCursor.idx=0;renderCargo();
  check(!el('panel').querySelector('[data-cmd="bagBranch"]'),'dungeon button');
  command('bagBranch');
  check(!switchWeaponBranch('sword','A')&&!applyLoadout(0)&&weaponBranch()==='B','dungeon lock');
  return {initial,families,level:weaponLevel(),xp:career.weaponXp.sword,branch:weaponBranch(),plans}
 });
 console.log(touch?'touch':'mouse',report);
 assert.deepEqual(errors,[]);console.log('errors:',errors.length);
}finally{await browser.close()}
