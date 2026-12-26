// Run from the game root with Chrome and playwright-core on NODE_PATH.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 const root=resolve('docs'),origin='https://sdc-c3-chakram.invalid';
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),path=resolve(root,u.pathname.slice(1));
  if(u.origin!==origin||!path.startsWith(root+sep))return route.abort();
  return u.pathname==='/favicon.ico'?route.fulfill({status:204}):route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const result=await page.evaluate(()=>{
  const ok=(test,label)=>{if(!test)throw Error(label)};
  const eq=(a,b,label)=>ok(abs(a-b)<1e-6,label+' '+a+' != '+b);
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const rejected=data=>{try{decodeProgress(JSON.stringify(data))}catch{return true}return false};
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;
  const w='arcaneChakram',report={};
  if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
  const trace=type=>gmCombat.hits.filter(h=>h.type===type);
  const blades=()=>playerProjectiles.filter(q=>q.kind==='chakram');
  const bombs=()=>playerProjectiles.filter(q=>q.kind==='chakramBomb');
  function prepare(branch='A',xp=0){
   phase='play';modal=null;enemies=[];walls=[];relief.fill(LAND);fx=[];labels=[];particles=[];orbs=[];drops=[];stains=[];dummy=null;
   trip.flags={};career.skills=newSkillState();p.gear.fill(null);gmCombatReset();gmCombat.crit='off';mouse.aim=false;
   career.weaponXp[w]=xp;career.weaponBranches[w]=branch;
   p.gear[0]=loot(w,0);resetHero(W/2,341);resetInput();clearPlayerProjectiles();
   Object.assign(p,{hp:110,st:100,face:1,combo:0,wait:30,inv:0,cd:{},vx:0,vy:0});
   updateZone();stepChakram(0,trip.flags);ok(weaponBranch()===branch,'wrong branch');
   const e=spawn('bone',p.x+120,p.y);
   Object.assign(e,{hp:1e5,max:1e5,baseR:0,face:-1,delay:0,r:6,alive:true,stun:45,speed:0});
   return trip.flags
  }
  function run(sec){
   while(sec>1e-8){hitstop=0;const dt=min(.005,sec);step(dt);sec-=dt}
  }
  function wait(predicate,label){
   for(let i=0;i<600&&!predicate();i++)run(.005);
   ok(predicate(),label)
  }
  function catchReady(n=1){
   wait(()=>blades().filter(q=>q.phase==='catch').length===n,'missing catch rings');render()
  }
  let f=prepare();
  eq(f.chakramCount,4,'branch A capacity');
  ok(action('light',false,walkVector()),'light action');wait(()=>blades()[0]?.phase==='hover','contact');
  eq(f.chakramCount,3,'spent one blade');eq(trace('weapon').length,1,'one contact');eq(blades()[0].reach,185,'range');
  eq(blades()[0].hover,.65,'hover duration');run(.30);eq(trace('dot').length,1,'first cut');
  const state=save();restorePlayerProjectiles(state.playerProjectiles);
  const invalid=structuredClone(state);invalid.trip.flags.chakramCount=99;ok(rejected(invalid),'reject invalid blade count');
  invalid.trip.flags.chakramCount=3;invalid.playerProjectiles[0].ticks=99;ok(rejected(invalid),'reject invalid hover');
  keys.add('KeyD');run(.35);keys.clear();eq(trace('dot').length,3,'three total cuts across restore');
  const landing=blades()[0].catchAt;ok(landing.x>p.x&&range(p,landing)>=40&&range(p,landing)<=75,'forward landing');
  catchReady();const radius=blades()[0].catchRadius;
  restorePlayerProjectiles(save().playerProjectiles);keys.add('KeyD');
  wait(()=>bombs().length,'walking catch');keys.clear();
  eq(f.chakramCount,4,'immediate refund');eq(bombs()[0].r,52,'first blast radius');render();
  restorePlayerProjectiles(save().playerProjectiles);run(.4);
  eq(trace('extra').length,1,'single non-recursive explosion');
  const first=trace('extra')[0];eq(first.spec,stat('magic')+stat('extraDmg')-1,'one additive region');
  report.baseMove=stat('moveSpd');report.light=gmCombat.hits.map(t=>t.type).reverse();
  f=prepare('B');ok(action('heavy',false,walkVector()),'heavy action');
  wait(()=>blades().length===3,'three projectiles');eq(f.chakramCount,0,'all spent');
  ok(new Set(blades().map(q=>q.a)).size===3,'spread');eq(blades()[0].hover,1.3,'B duration');
  const st=p.st;ok(!action('light',false,walkVector())&&!action('heavy',false,walkVector()),'no overspend');eq(p.st,st,'blocked heavy free');
  wait(()=>enemies[0].bleed>0,'bleed applied');ok(enemies[0].frostSlow>0,'slow applied');
  wait(()=>f.chakramRegen>0,'first missed blade');eq(f.chakramRegen,1.5,'recovery time');
  const missed=save();report.regen=missed.trip.flags.chakramRegen;
  const corrupt=structuredClone(missed);corrupt.trip.flags.chakramRegen=10;ok(rejected(corrupt),'invalid regen');
  restoreProgress(missed);phase='play';modal=null;walls=[];relief.fill(LAND);f=trip.flags;
  run(1.495);eq(f.chakramCount,0,'no early recovery');run(.005);eq(f.chakramCount,1,'first refund');
  run(.8);eq(f.chakramCount,3,'independent refunds');eq(trace('extra').length,0,'miss cannot attack');
  f=prepare();setAttack('light',0);catchReady();
  const rollRing=blades()[0];
  ok(action('roll',false,walkVector()),'roll toward ring');eq(chakramCatchRadius(rollRing),radius*1.6,'roll radius');
  wait(()=>bombs().length,'roll pickup');eq(bombs()[0].r,52,'one ring cannot trigger starburst');
  f=prepare('A',500);gmCombat.crit='auto';setAttack('heavy',0);catchReady(3);save();
  const set=blades();eq(set[0].hover,.9,'master hover');eq(set[0].catchRadius,radius*1.2,'master ring');
  ok(new Set(set.map(q=>q.y)).size===3,'branch A return arc');
  for(const k of skills)p.cd[k]=4;
  p.x=set[1].x;p.y=set[1].y;ok(action('roll',false,walkVector()),'roll');run(.005);
  eq(f.chakramCount,4,'roll catches all');eq(bombs().length,3,'three bombs');ok(bombs().every(q=>q.r>52),'starburst');
  ok(bombs().some(q=>q.sureCrit),'third catch guaranteed crit');for(const k of skills)eq(p.cd[k],2.995,'all CD -1');
  const mul=bombs().map(q=>q.mul).sort((a,b)=>a-b);eq(mul[1]/mul[0],1.18,'second catch');eq(mul[2]/mul[0],1.36,'third catch');
  report.starburst=bombs().map(q=>q.r);run(.5);eq(trace('extra').length,3,'starburst damage');
  f=prepare('B');setAttack('light',0);catchReady();const target=enemies[0];
  igniteEnemy(target,3);target.poison=2;target.poisonTick=.5;ok(target.bleed>0,'bleed survives until catch');
  p.x=blades()[0].x;p.y=blades()[0].y;run(.45);
  eq(trace('extra').length,1,'B detonation');ok(!(target.bleed||target.burn||target.poison),'consumed remaining DOT');
  report.detonation=trace('extra')[0].mul;
  f=prepare();p.gear[4]=loot('galeBoots',0);p.gear[1]=loot('robe',0);p.gear[0].mythicMod='extraEcho';
  ok(stat('moveSpd')>0&&stat('magic')>1&&stat('extraDmg')>1,'positive modifiers');
  setAttack('light',0);catchReady();p.x=blades()[0].x;p.y=blades()[0].y;run(.4);
  const enhanced=trace('extra')[0];eq(enhanced.spec,stat('magic')+stat('extraDmg')-1,'magic and extra add');
  eq(enhanced.mul/(1+stat('moveSpd')*4),first.mul/(1+4*report.baseMove),'movement conversion');
  report.dual=enhanced.spec;
  prepare();enemies[0].r=35;
  p.st=40;p.cd.dash=3;effect('astralField',p,2,{skRank:3,glyph:'B'});
  setAttack('heavy',0);p.act.refund=6;
  const beforeFan=p.st;strike(p.act);stepPlayerProjectiles(.21);
  eq(trace('weapon').length,1,'first blade arrived');restorePlayerProjectiles(savePlayerProjectiles());
  stepPlayerProjectiles(.22);eq(trace('weapon').length,3,'all three blades');
  eq(trace('arcane').length,1,'one volley proc per throw after reload');
  eq(p.st-beforeFan,6+GR.orbitalFlow.stamina,'single sprint and glyph refund');
  eq(p.cd.dash,3-GR.orbitalFlow.refund,'one orbital refund');
  f=prepare();effect('mirrorCast',p,3,{glyph:'A',skRank:2});setAttack('light',0);catchReady();
  p.x=blades()[0].x;p.y=blades()[0].y;run(.5);
  eq(trace('extra').filter(h=>h.label==='镜影复刻').length,2,'mirror only copies initial projectile');
  eq(trace('extra').length,3,'no recursive copies or bombs');eq(f.chakramCount,4,'echo cannot refund extra blades');
  for(const branch of ['A','B']){
   f=prepare(branch);const before=JSON.stringify(f);gmCombatSample(true);
   ok(dummy.dummyStats.weapon&&dummy.dummyStats.dot&&dummy.dummyStats.extra,'dummy channels '+branch);
   eq(gmCombat.total,dummy.dmg,'GM totals');
   ok(gmCombat.hits.some(h=>h.effect)&&JSON.stringify(f)===before&&!playerProjectiles.length,'isolated dummy');
   resetDummy();dummyHit('chakramMiss');dummyHit('heavy');for(let i=0;i<56;i++)stepDummy(.05);
   ok(dummy.chakramRegen>0&&!dummy.dummyStats.extra,'dummy miss '+branch)
  }
  prepare();setAttack('light',0);run(.3);resetWeaponState();
  ok(!playerProjectiles.length&&trip.flags.chakramCount===undefined,'equipment cleanup');
  return report
 });
 assert.deepEqual(errors,[]);console.log('C-3 arcaneChakram',JSON.stringify(result))
}finally{await browser.close()}
