// Run from SDC-pages. --compare also runs the same input against the v0.32.8 git snapshot.
// Independent Chrome profiles, no production saves or remote requests.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
const root=resolve('docs'),touch=process.argv.includes('--touch');
async function open(baseline=false){
 const origin='https://sdc-ecology.invalid';
 const page=await browser.newPage(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=url.pathname.slice(1),path=resolve(root,file);
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(file==='favicon.ico')return route.fulfill({status:204});
  if(baseline&&['index.html','platform.js','data/bundle.js'].includes(file)){
   const body=execFileSync('git',['show','25bb165:docs/'+file],{maxBuffer:12e6});
   return route.fulfill({body,contentType:file==='index.html'?'text/html':'application/javascript'})
  }
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 assert.equal(await page.evaluate(()=>typeof alertEncounter),baseline?'undefined':'function');
 await page.evaluate(()=>{
  let seed=712;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // This synthetic arena replaces the entire enemy list, including all regional bosses.
  // Use the classic map so its save is consistent. Older comparison builds predate exLegacy.
  if(typeof exLegacy!=='undefined')exLegacy=true;
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();
  window.arena=(weapon='moonBow')=>{
   phase='play';modal=null;gmMode=true;gmCombatReset();gmCombat.crit='off';hitstop=0;
   home=false;enemies=[];walls=[];relief.fill(LAND);buildLanes();
   chests=[];events=[];fx=[];orbs=[];stains=[];drops=[];particles=[];labels=[];dummy=null;
   trip.flags={};mouse.aim=false;clearPlayerMinions();clearPlayerProjectiles();
   if(!career.unlockedWeapons.includes(weapon))career.unlockedWeapons.push(weapon);
   career.weaponXp[weapon]=0;career.weaponBranches[weapon]='A';p.gear.fill(null);p.gear[0]=loot(weapon,0);
   resetHero(W/2,500);resetInput();Object.assign(p,{hp:stat('hp'),st:stamina(),inv:0,face:1,combo:0,vx:0,vy:0,cd:{}});
   camera.x=320-p.x;camera.y=180-p.y;updateZone();
  };
  window.testFoe=(type,x,y=0,squadId=0)=>Object.assign(spawn(type,p.x+x,p.y+y),{squadId});
  window.testShot=()=>{p.combo=0;setAttack('light',0);playAction(p.act,p.act.total);stepPlayerProjectiles(1)};
 });
 return {page,errors}
}
async function trials(baseline){
 const {page,errors}=await open(baseline);
 const result=await page.evaluate(()=>{
  const results=[];
  for(const [weapon,back,pair] of [
   ['moonBow',false,[['archer',260],['warden',235,23]]],
   ['dualRevolvers',true,[['hound',150],['trapper',168,14]]],
   ['abyssGrimoire',false,[['bone',109]]],
   ['sword',false,[['knight',46],['hound',72,18]]],
   ['axe',false,[['knight',46],['hound',72,18]]]
  ]){
   arena(weapon);
   if(weapon==='abyssGrimoire'){walls=[{x:p.x+52,y:p.y,kind:'column',r:14,prop:true}];buildLanes()}
   const group=pair.map(args=>testFoe(...args)),initial=p.hp;
   keys.add('KeyJ');if(back)keys.add('KeyA');
   let start=elapsed,threat=null,shots=0,act=null,firstHit=null,netted=false;
   for(let i=0;i<480&&p.hp>0&&!modal&&group.some(e=>e.alive);i++){
    step(1/60);
    if(!threat&&p.act&&p.act!==act){act=p.act;shots++}
    if(firstHit===null&&group.some(e=>e.hp<e.max))firstHit=+(elapsed-start).toFixed(2);
    if(trip.flags.slow>0)netted=true;
    const attacker=group.find(e=>e.cast);
    if(!threat&&attacker)threat=[attacker.cast.k,+(elapsed-start).toFixed(2)]
   }
   keys.clear();
   results.push({weapon,openingActions:shots,firstTell:threat,firstHit,netted,damageTaken:+(initial-p.hp).toFixed(1),left:group.filter(o=>o.alive).length,
    enemyLoss:group.reduce((v,o)=>v+o.max-Math.max(0,o.hp),0),seconds:+(elapsed-start).toFixed(2)})
  }
  return results
 });
 assert.deepEqual(errors,[]);await page.close();
 console.log(baseline?'v0.32.8':'working tree',JSON.stringify(result));
 return result
}
try{
 const {page,errors}=await open();
 const report=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const roundtrip=()=>decodeProgress(JSON.stringify(snapshot()));
  const report={};
  const roster=Object.keys(F).filter(k=>!Object.hasOwn(constructs,k));
  check(roster.length===41&&roster.every(k=>foeTips[k]&&foeRoles[k]),'incomplete field guide');
  check(new Set(roster.filter(k=>k!=='mimic').map(k=>foeRoles[k])).size===6,'tactical roles');
  arena();
  const bow=testFoe('archer',260),guard=testFoe('warden',235,23),other=testFoe('bone',258,-18,2),far=testFoe('hound',267,137);
  testShot();
  check(bow.hp<bow.max&&guard.aggro&&!other.aggro&&!far.aggro,'one-hop alert, squad index zero and range');
  for(let i=0;i<100;i++)for(const e of enemies)enemyStep(e,.01);
  check(bow.cast?.k==='barrage'&&guard.guardLine&&!other.aggro,'bow response & shield');
  report.opener={bow:bow.cast.k,guard:guard.guardLine.hp};
  let save=roundtrip();
  check(save.level.enemies[1].squadId===0&&save.level.enemies[1].guardLine.left>0,'lost live shield');
  save.level.enemies[1].squadId=88888;
  assertBad(save,'unknown squad');
  function assertBad(s,what){
   let ok=false;try{decodeProgress(JSON.stringify(s))}catch{ok=true}
   check(ok,'invalid save accepted '+what)
  }
  save=roundtrip();save.level.enemies[0].reactionCD=-1;assertBad(save,'negative timer');
  const before=p.x;p.x-=410;enemyStep(guard,.05);
  check(!guard.aggro&&!guard.guardLine,'leash clears guard');
  p.x=before;arena();
  const victim=testFoe('bone',180),friend=testFoe('eye',254,18);
  victim.hp=1;testShot();check(!victim.alive&&friend.aggro,'first hit kill did not alert');
  friend.wait=0;enemyStep(friend,.02);check(friend.cast?.k==='gaze','long response');
  const lane=JSON.stringify(friend.cast.z);p.y+=52;enemyStep(friend,.1);
  check(lane===JSON.stringify(friend.cast.z),'retargeted after tell');
  arena();
  const tent=testFoe('bone',140),ally=testFoe('hound',221,18);
  damage(tent,.02,0,0,false,true,'tentacle',null,null,{dmgType:'dot',summon:true});
  check(ally.aggro,'summon did not alert');
  const outside=testFoe('bat',126,-18,2);
  damage(tent,.02,0,0,false,true,'pulse');
  check(!outside.aggro,'DOT woke unrelated pack');
  arena('dualRevolvers');
  const dog=testFoe('hound',190);dog.aggro=true;dog.wait=0;
  keys.add('KeyA');
  for(let i=0;i<24;i++)step(1/60);
  check(dog.pursuit>0&&flankDestination(dog,range(p,dog)),'early chase requires nearby player or front ally');
  const start=range(p,dog);for(let i=0;i<40;i++)step(1/60);
  check(range(p,dog)<start,'hound failed to close gap');
  report.chase=[start,range(p,dog)].map(Math.round);
  for(const [type,key] of [['trapper','trapper'],['digger','digger'],['slime','venom'],['overseer','overseer'],['stalker','stalker']]){
   const e=testFoe(type,154,17);e.aggro=true;
   specialCast(e);
   check(e.cast?.k===key,'no predictive tell '+type);
   const preview=e.cast.z[0];
   if(type==='digger'||type==='slime')check(preview.x<p.x,'no lead '+type);
   if(type==='trapper'||type==='overseer')check((type==='trapper'?e.cast.z[2]:preview).end.x<p.x,'net/hook too short');
   const lock=JSON.stringify(e.cast.z);p.x+=25;enemyStep(e,.01);p.x-=25;
   check(lock===JSON.stringify(e.cast.z),'prediction moved '+type)
  }
  keys.clear();resetTrail();
  arena();
  const runner=testFoe('hound',112);runner.aggro=true;
  runner.lunge={from:{x:runner.x,y:runner.y},to:{x:p.x+40,y:p.y,w:8},a:PI,time:.005};
  enemyStep(runner,.01);check(runner.stun>0&&!runner.lunge,'miss recovery');
  runner.home.x=runner.x+375;enemyStep(runner,.01);check(!runner.aggro&&runner.returning,'home leash');
  alertEncounter(runner,true);check(!runner.aggro,'return reset by damage');
  arena();
  const scout=testFoe('hound',151),behind=testFoe('trapper',220),adjacent=testFoe('bone',212,15,2);
  enemyStep(scout,.02);
  check(scout.aggro&&behind.aggro&&!adjacent.aggro,'first sight must be pack-local');
  arena();
  const wolf=spawn('alpha',p.x+123,p.y);wolf.aggro=true;wolf.hp=wolf.max*.2;
  enemyStep(wolf,.02);
  const adds=enemies.filter(e=>e.summon);
  check(adds.length===2,'missing phase hounds');
  p.x-=610;
  for(let i=0;i<110;i++)for(const o of enemies)enemyStep(o,.01);
  check(enemies.every(o=>!o.aggro),'summoned hounds pursued after disengagement');
  arena();
  const leashed=testFoe('hound',90);leashed.home.x+=280;leashed.returning=true;leashed.wait=0;
  const oldDecoy=bonus.decoy;bonus.decoy=2;effect('lure',leashed,.6,{decoy:true,tick:0});
  step(1/60);check(leashed.returning&&!leashed.aggro&&!leashed.cast,'decoy reactivated a returning hound');
  bonus.decoy=oldDecoy;
  const replies={};
  for(const k of Object.keys(F).filter(bossType)){
   arena();const boss=spawn(k,p.x+303,p.y);boss.wait=0;
   alertEncounter(boss,true);enemyStep(boss,.01);check(!boss.cast,'free opener missing '+k);
   alertEncounter(boss,true);enemyStep(boss,.01);
   check(boss.cast&&boss.reactionCD>0&&boss.seq===0,'boss did not answer '+k);
   replies[k]=boss.cast.k;roundtrip();
   boss.cast=null;boss.wait=0;alertEncounter(boss,true);alertEncounter(boss,true);enemyStep(boss,.01);
   check(!boss.cast,'boss ignored cooldown '+k)
  }
  check(Object.keys(replies).length===8,'boss pool');
  report.bosses=replies;
  arena();
  const hidden=testFoe('bone',105);
  walls=[{x:p.x+52,y:p.y,r:14,kind:'column',prop:true}];buildLanes();
  enemyStep(hidden,.02);check(!hidden.aggro,'inactive enemy saw through a pillar');
  p.y-=42;enemyStep(hidden,.02);check(hidden.aggro,'enemy failed to reacquire after peeking');
  arena();testFoe('bone',121);const old=roundtrip();delete old.level.enemies[0].squadId;
  check(!decodeProgress(JSON.stringify(old)).level.enemies[0].squadId,'legacy enemy');
  return report
 });
 assert.deepEqual(errors,[]);console.log('ecology',report);await page.close();
 const current=await trials(false);
 if(process.argv.includes('--compare')){
  const original=await trials(true);
  assert.equal(current[0].firstTell[0],'barrage');
  assert.ok(!original[0].firstTell||current[0].firstTell[1]<original[0].firstTell[1]);
  assert.ok(original[2].firstHit!==null&&current[2].firstHit===null&&current[2].enemyLoss===0,'blocked summoner opening');
  for(const i of [3,4]){
   assert.equal(current[i].left,0);
   assert.equal(current[i].damageTaken,original[i].damageTaken,'melee damage changed');
   assert.equal(current[i].seconds,original[i].seconds,'melee time changed');
  }
  assert.ok(current[1].netted&&!original[1].netted,'straight retreat should run into the predicted net');
 }
}finally{await browser.close()}
