// Run with playwright-core on NODE_PATH. No live origin or existing saves.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],root=resolve('docs'),origin='https://sdc-ecology-guard.invalid';
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const result=await page.evaluate(()=>{
  const check=(pass,msg)=>{if(!pass)throw Error(msg)};
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const invalid=s=>{try{decodeProgress(JSON.stringify(s));return false}catch{return true}};
  // This synthetic arena replaces the entire enemy list, including all regional bosses.
  exLegacy=true;
  let state=712;
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;
  function prepare(){
   phase='play';modal=null;enemies=[];walls=[];relief.fill(LAND);fx=[];labels=[];particles=[];orbs=[];drops=[];stains=[];dummy=null;
   trip.flags={};career.skills=newSkillState();p.gear.fill(null);gmCombatReset();gmCombat.crit='off';mouse.aim=false;
   resetHero(W/2,341);resetInput();clearPlayerProjectiles();clearPlayerMinions();
   Object.assign(p,{hp:110,st:100,face:1,combo:0,wait:30,inv:0,cd:{},vx:0,vy:0});
   updateZone()
  }
  function foe(type,x,y=0){
   const e=spawn(type,p.x+x,p.y+y*depth);
   return Object.assign(e,{aggro:true,delay:0,wait:20,baseR:0,face:-1,squadId:0})
  }
  function fire(opts={}){
   firePlayerProjectile({x:p.x,y:p.y,a:0,speed:1000,r:3,reach:240,shape:5,dmgType:'weapon',mul:1,actionTag:'light',echo:false,...opts});
   stepPlayerProjectiles(.25)
  }
  function orb(e){
   orbs=[{x:e.x,y:e.y,a:PI,r:5,v:184,owner:e,age:0}];
   e.stun=5;
   for(let i=0;i<80;i++){hitstop=0;step(.01)}
  }
  prepare();
  const cover={kind:'tree',x:p.x+60,y:p.y,r:9},eye=foe('eye',120),hp=p.hp;
  walls=[cover];
  check(!combatSight(p,eye)&&!combatSight(eye,p),'high cover sight');
  fire();check(eye.hp===eye.max,'arrow tunneled through tree');
  specialCast(eye);check(eye.cast.z[0].end.x>cover.x,'beam warning bypassed tree');
  attack(eye);check(p.hp===hp,'beam damaged behind tree');
  const swords=kind=>tickFloater({kind,ownerBranch:'A',cd:0},.01,{sword:1,familiar:1},[eye],0,1);
  swords('arcaneSword');swords('familiar');stepPlayerProjectiles(1);
  check(eye.hp===eye.max,'summon shot bypassed tree');
  orb(eye);check(!orbs.length&&p.hp===hp,'enemy orb tunneled through tree');
  cover.kind='grave';check(combatSight(p,eye)&&combatSight(eye,p),'grave blocked sight');
  const effHp=e=>e.hp+(e.wardHp||0),effMax=e=>e.max+(e.wardMax||0);
  fire();check(effHp(eye)<effMax(eye),'grave blocked arrow');
  const before=effHp(eye);swords('arcaneSword');check(effHp(eye)<before,'grave blocked sword');
  orb(eye);check(p.hp<hp,'grave blocked enemy orb');
  prepare();
  const book='abyssGrimoire';
  if(!weaponAvailable(book))career.unlockedWeapons.push(book);
  career.weaponXp[book]=0;career.weaponBranches[book]='A';p.gear[0]=loot(book,0);
  const rootTarget=foe('bone',110);
  cover.kind='tree';walls=[cover];
  bookStrike({a:0,k:'light',branch:'A'});
  const tentacle=playerMinions[0];
  stepPlayerMinions(.51);
  check(tentacle.x<cover.x&&tentacle.targetId===null&&rootTarget.hp===rootTarget.max,'root placed across tree');
  tentacle.x=p.x+80;stepPlayerMinions(.51);
  check(tentacle.targetId===rootTarget.id&&rootTarget.hp<rootTarget.max,'established root lost its own sight');
  tentacle.x=p.x;stepPlayerMinions(.51);
  check(tentacle.targetId===null&&!rootTarget.tentacle,'established root kept invalid link');
  prepare();
  const guard=foe('knight',115);guard.raidTime=2;enemyStep(guard,.01);
  check(guard.guardLine&&enemyGuardWalk(guard)<1&&guard.x<p.x+115,'knight did not advance under shield');
  const full=guard.guardLine.hp;trip.flags.evaded=.7;drawEnemyGuard(guard);
  fire();check(guard.hp===guard.max&&guard.guardLine.hp<full,'ordinary frontal shot');
  check(trip.flags.evaded===.7,'blocked shot spent on-hit bonus');delete trip.flags.evaded;
  const remaining=guard.guardLine.hp;
  damage(guard,.1,0,0,false,true,'pulse',null,null,{dmgType:'dot'});
  check(guard.guardLine.hp===remaining,'dot wore down guard');
  const good=save(),bad=structuredClone(good);
  bad.level.enemies[0].guardLine.hp=-1;check(invalid(bad),'accepted negative shield HP');
  restoreProgress(good);phase='play';modal=null;walls=[];relief.fill(LAND);
  const loaded=enemies[0];
  check(loaded.guardLine.hp===remaining,'shield refilled on restore');
  fire({mul:20});check(!loaded.guardLine&&loaded.stun>0,'no stagger on shield break');
  prepare();
  const w=foe('warden',110);w.raidTime=2;enemyStep(w,.01);
  check(!w.guardLine,'wall without backline');
  const ally=foe('archer',170,40);enemyStep(w,.01);
  check(w.guardLine&&enemyGuardWalk(w)===0,'no anchored wall');
  const wallX=w.x,a=w.guardLine.a;
  fire({y:ally.y});check(ally.hp===ally.max&&w.guardLine.hp<guardCapacity(w),'did not catch shot at ally');
  fire({y:ally.y,shape:6,actionTag:'heavy'});check(ally.hp<ally.max,'penetrating shot blocked');
  p.x+=210;enemyStep(w,.01);
  check(w.guardLine?.a===a&&w.x===wallX,'wall followed attacker');
  fire({a:PI});check(w.hp<w.max,'rear shot blocked');
  applyControl(w,'freeze',.4);check(!w.guardLine,'frozen wall persisted');
  function fan(){
   prepare();
   const e=foe('shell',104);
   specialCast(e);check(e.cast?.rush,'missing initial rush');
   const light=()=>damage(e,.1,0,0,false,false,'quick',null,null,{dmgType:'weapon',actionTag:'light'});
   e.cast.age=.3;light();check(e.cast?.shellHits===1,'first hit did not count');
   light();check(e.cast?.crystal&&e.cast.age===0&&e.cast.z.length===5,'no fresh fan telegraph');
   return e
  }
  const shell=fan(),fanSave=save();
  check(fanSave.level.enemies[0].cast.crystal,'missing saved fan');
  drawEnemyGuard(shell);
  const central=shell.cast.z[2],probe={x:shell.x-102,y:shell.y+(central.w+3.1)*depth};
  check(!castConnects('shell',central,probe),'fan wider than warning');
  probe.y-=.2*depth;check(castConnects('shell',central,probe),'fan narrower than warning');
  const first=shell.cast.z[2].end.y;
  p.y+=130*depth;enemyStep(shell,.01);check(shell.cast.z[2].end.y===first,'fan tracked after lock');
  attack(shell);check(p.hp===110&&shell.stun>0,'dodged fan did not leave opening');
  const interrupted=fan(),stale=interrupted.cast;
  applyControl(interrupted,'stun',.4);frontierRelease(interrupted,stale);
  check(!interrupted.cast&&p.hp===110,'interrupted fan released');
  const direct=fan();attack(direct);check(p.hp<110&&direct.stun>0,'direct fan did not connect');
  return {shield:[full,remaining],rays:stale.z.length,fanDamage:110-p.hp}
 });
 assert.deepEqual(errors,[]);
 console.log('PASS ecology guard',result)
}finally{await browser.close()}
