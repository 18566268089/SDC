// Run from SDC-pages with playwright-core. Use an isolated, seeded expedition.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const results=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),{foe}=arena;
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  const eq=(x,y,msg)=>ensure(JSON.stringify(x)===JSON.stringify(y),msg+' got '+JSON.stringify(x)+' expected '+JSON.stringify(y));
  const near=(x,y,msg)=>ensure(Math.abs(x-y)<1e-6,msg+' got '+x+' expected '+y);
  const total={seed:arena.seed,blade:[],wave:[],levels:[],gear:[]};
  function setup(branch='A',power=0,weapon='sword'){
   p.gear.fill(null);if(weapon)p.gear[0]=arena.rollWeapon(weapon);
   career.weaponXp.sword=mastery.kills[2];career.weaponBranches.sword=branch;
   arena.reset();trip.flags.swordPower=power;
   eq([currentWeapon(),weaponBranch()],['sword',branch],'family');
   return trip.flags
  }
  function start(k,move={len:0}){
   action(k,false,move);ensure(p.act?.k===k,'start '+k);return p.act
  }
  function hit(k,move){
   const act=start(k,move);playAction(act,act.total);return act
  }
  function blockWall(body){
   walls.push({x:p.x+46,y:p.y,r:6,kind:[...highCover][0]});
   try{body()}finally{walls.pop()}
  }
  const hits=()=>gmCombat.hits.slice().reverse();
  const reject=(sample,msg)=>{
   let error;try{decodeProgress(JSON.stringify(sample))}catch(e){error=e}
   ensure(error,msg)
  };
  for(const weapon of [null,'sword','wallSword','emberSword','uEmberBlade']){
   const f=setup('A',0,weapon),e=foe(39);
   const light=start('light');controlDown('guard','test');
   heroStep(light.hitAt-.001);ensure(!p.guard&&!p.parryTime,'guard started before contact');
   heroStep(.0011);ensure(!p.act&&p.guard&&light.hit,'guard at first contact');
   near(p.parryTime,H.parry+(oathRule('duelist')?.window||0),'full parry window');
   heroStep(.01);near(p.parryTime,H.parry+(oathRule('duelist')?.window||0)-.01,'no renewal');
   hurt(10,0,e);eq(f.swordPower,2,'manual parry');
   eq(!!f.finisher,weapon==='wallSword','exclusive wall finisher');
   controlUp('guard','test');heroStep(.01);
   const second=hit('light');eq(second.combo,weapon==='wallSword'?2:1,'preserved combo');
   if(weapon!=='wallSword'){
    p.link=.01;p.guard=true;p.parryTime=p.inv=0;
    hurt(10,0,e);ensure(p.link>=WR.sword.guardLink&&p.combo===1,'normal block keeps second');
    eq(hit('light').combo,2,'finish after block')
   }
   total.gear.push(weapon||'fallback')
  }
  let f=setup(),e=foe(42);
  for(const [level,lock] of [[3,WR.sword.lock],[5,WR.sword.masterLock]]){
   setup();career.weaponXp.sword=mastery.kills[level-1];const caster=foe(34);
   p.st=42;
   for(let i=0;i<2;i++){
    caster.cast={age:.1,d:.5,k:'slash'};p.combo=1;p.link=.5;hit('light');
    near(p.st,42+WR.sword.interrupt,'one interrupt refund');near(caster.interruptLock,lock,'mastery lock')
   }
  }
  f=setup('B',2);career.ranks[9]=1;career.cores.push(9);f.swordIntent=nodeRule(9).cap;
  e=foe(52);hit('heavy');ensure(hits().some(t=>t.label==='剑意沸腾')&&f.swordPower===2,'independent talent wave');
  career.ranks[9]=0;career.cores.pop();
  f=setup('B',2,'uEmberBlade');e=foe(38);hit('light');hit('light');
  ensure(e.burn>0&&hits().filter(t=>t.label==='余烬之刃').length===1&&hits().filter(t=>t.label==='小型剑气').length===2,'fire without recursive wave');
  f=setup();e=foe(42);
  p.guard=true;p.parryTime=0;hurt(10,0,e);
  eq([p.combo,p.link,f.swordPower],[0,0,0],'block cannot skip');
  perfectDefense(false,e,true);eq(f.swordPower,0,'auto parry');
  triggerWeaponEmpower();eq(f.swordPower,1,'instant');
  triggerWeaponEmpower();triggerWeaponEmpower();eq(f.swordPower,2,'cap');
  p.st=0;action('heavy',false,{len:0});ensure(!p.act&&f.swordPower===2,'failed payment');
  p.st=stamina();const paid=start('heavy');eq(f.swordPower,0,'paid consumption');
  ensure(paid.swordTier===2&&paid.paid>0,'paid tier');
  const bad=replay();bad.hero.act.swordStep=1000;reject(bad,'invalid step');
  action('roll',false,{len:1,angle:0});ensure(!f.swordPower&&e.hp===e.max,'cancel cannot refund or hit');
  for(let level=0;level<=2;level++){
   setup('A',level);const target=foe(36);gmCombat.crit='auto';
   const a=hit('heavy'),trace=hits().find(t=>t.targetId===target.id);
   ensure(trace&&!!a.follow===!!level,'heavy '+level);
   near(trace.mul,[WR.sword.dropMul,WR.sword.thrustMul,WR.sword.decisiveMul][level]*weaponFamilies.sword.baseAtkMul,'power '+level);
   if(level){
    ensure(trace.crit&&a.swordStep===0,'close thrust '+level);
    near(p.st,stamina()-a.paid+WR.sword.refund,'refund '+level)
   }
   total.levels.push([trace.label,trace.mul,trace.pierce])
  }
  f=setup();const mob=foe(22),boss=foe(94);boss.boss=true;
  perfectDefense(false,boss);const decisive=start('heavy');
  controlDown('guard','hold');heroStep(decisive.hitAt+.0001);
  ensure(p.guard&&!p.act&&decisive.stancePaid,'quick guard');
  eq(hits().map(t=>[t.targetId,t.label]),[[boss.id,'破绽直刺·决'],[mob.id,'破绽直刺']],'source first with pierce path');
  near(hits()[0].pierce,WR.sword.decisivePierce,'primary pierce');near(hits()[1].pierce,0,'secondary pierce');
  near(p.st,stamina()-decisive.paid+WR.sword.refund,'only one refund');controlUp('guard','hold');
  setup();const source=foe(75);perfectDefense(false,source);
  const aimed=hit('heavy',{len:1,angle:PI});ensure(aimed.a===PI&&!aimed.stancePaid,'manual aim or miss');
  setup();const close=foe(38),dead=foe(89);perfectDefense(false,dead);
  const fallback=start('heavy');dead.alive=false;playAction(fallback,fallback.total);
  eq(hits().map(t=>[t.targetId,t.label]),[[close.id,'破绽直刺·决']],'source died');
  setup('A',2);foe(87);blockWall(()=>{hit('heavy');ensure(!hits().length,'thrust crossed wall')});
  for(const distance of [50,113]){
   f=setup('B',2);foe(distance);
   for(let i=0;i<3;i++){
    hit('light');eq(f.swordPower,[1,0,2][i],'cycle '+distance+'/'+i)
   }
   const parts=t=>hits().filter(h=>h.type===t).map(h=>h.mul);
   eq(parts('weapon'),distance===50?[1,1,1.6]:[],'blade unchanged');
   const waves=parts('extra');eq(waves.length,3,'one wave per action');
   if(distance===50){
    total.blade=parts('weapon');total.wave=waves;
    const sum=v=>v.reduce((x,y)=>x+y,0);
    near(sum(waves)/sum(total.blade),1.5,'4:6 base budget')
   }
  }
  f=setup('B');foe(48);hit('light');hit('light');
  eq([f.swordPower,hits().filter(t=>t.type==='extra').length],[0,0],'zero start');
  hit('light');eq(f.swordPower,2,'zero opener');
  f=setup('B');foe(45);foe(59);p.combo=1;p.link=.4;
  const third=hit('light');ensure(third.swordRecovered,'recover once');
  eq(hits().filter(h=>h.resourceBefore===0).length,1,'one award in multiple hits');
  eq(hits().length,4,'two enemies, blade and wave once each');
  f=setup('B');e=foe(49);p.combo=1;p.link=.4;
  start('light');
  e.y+=32*depth;playAction(p.act,p.act.total);
  eq([f.swordPower,...hits().map(h=>h.type)],[2,'weapon'],'blade alone');
  f=setup('B',2);hit('light');hit('light');hit('light');
  eq([f.swordPower,hits().length],[0,0],'empty third');
  f=setup('B');foe(99);p.combo=1;p.link=.4;
  blockWall(()=>{hit('light');eq([f.swordPower,hits().length],[0,0],'blocked wave')});
  for(const [combo,reach] of [116,116,137,167].entries()){
   f=setup('B',2);const edge=foe(reach+5);foe(reach+5.1);
   if(combo===1||combo===2){p.combo=combo-1;p.link=.4}
   hit(combo===3?'heavy':'light');
   eq(hits().map(h=>[h.type,h.targetId]),[['extra',edge.id]],'wave edge '+combo);
   near(range(p,arena.start),0,'no drift with wave')
  }
  for(const level of [0,1,2]){
   f=setup('B',level);e=foe(135);e.stun=0;const wind=hit('heavy');
   eq([wind.swordWave,f.swordPower,...hits().map(t=>t.type)],[3,level,'extra'],'wind '+level);
   ensure(wind.paid>0&&e.vx>0&&e.stun>0,'wind control')
  }
  f=setup('B');guardStance(f,true);eq(f.swordPower,2,'B parry');
  e=foe(73);stepSword(f,10);eq(f.swordPower,2,'no timeout near target');
  e.x=p.x+400;e.cast={k:'slash',age:0,d:.5};p.combo=1;p.link=.5;start('light');
  stepSword(f,WR.sword.quiet/2);eq(f.swordPower,2,'grace');
  stepSword(f,WR.sword.quiet/2);eq(f.swordPower,0,'remote cast and air swings cannot keep power');
  f=setup('B',1);resetDummy();dummy.swordFar=true;
  for(let i=0;i<3;i++)dummyHit('light');
  eq([dummy.swordPower,dummy.dummyStats.weapon,dummy.hits,f.swordPower],[2,0,1,1],'far dummy');
  resetWeaponState();ensure(!f.swordPower,'switch reset');
  f=setup('B');foe(105);p.combo=1;p.link=.4;
  const remote=start('light'),raw=JSON.stringify(snapshot());
  for(let i=0;i<2;i++){
   const save=decodeProgress(raw);init();restoreProgress(save);gmMode=true;gmFlags.god=false;gmCombatReset();
   modal='';phase='play';playAction(p.act,remote.hitAt+.001);
   ensure(trip.flags.swordPower===2&&p.act.swordRecovered,'pre-contact restored');
   const post=replay();init();restoreProgress(post);gmMode=true;gmFlags.god=false;gmCombatReset();
   modal='';phase='play';playAction(p.act,remote.total);ensure(!gmCombat.count&&trip.flags.swordPower===2,'no restored double wave')
  }
  f=setup('A');delete f.swordPower;
  for(const [old,want] of [[{swordStance:.2,empowerRiposte:2},2],[{empowerRiposte:1},1],[{swordPower:0,swordStance:1},0]]){
   const save=structuredClone(snapshot());Object.assign(save.trip.flags,old);
   const once=decodeProgress(JSON.stringify(save)),twice=decodeProgress(JSON.stringify(once));
   eq(twice.trip.flags.swordPower,want,'legacy one-time conversion');
   ensure(!('swordStance' in twice.trip.flags)&&!('empowerRiposte' in twice.trip.flags),'legacy keys')
  }
  const invalid=structuredClone(snapshot());invalid.trip.flags.swordPower=3;reject(invalid,'power exceeded');
  // Killing even one expedition monster creates the zone list, including when the district isn't empty.
  f=setup('A',2);const first=foe(53),last=foe(65);first.hp=1;
  last.zone=first.zone;
  hit('heavy');ensure(!first.alive&&last.alive&&Array.isArray(f.clearedZones),'kill with surviving target');
  eq(replay().trip.flags.clearedZones,[],'empty district list');
  last.hp=1;hit('light');ensure(!last.alive&&f.clearedZones.includes(first.zone),'district clear');
  const clear=replay();init();restoreProgress(clear);
  ensure(trip.flags.clearedZones.includes(first.zone)&&!exCheckDistrictClear(first.zone),'no repeat reward');
  for(const [key,values] of [['clearedZones',[first.zone,first.zone]],['revealedSecrets',[999]],['clearedZones',[999]],['other',[]]]){
   const changed=structuredClone(clear);changed.trip.flags[key]=values;reject(changed,'invalid zone data '+key)
  }
  // Hold light through the finisher. A frame error after act.hit can otherwise look like a missed wave.
  toCamp();p.gear[0]=arena.rollWeapon('uEmberBlade');career.oath='tempest';
  career.weaponBranches.sword='B';career.weaponXp.sword=mastery.kills[2];
  startAbyss(1);modal='';gmMode=true;gmFlags.god=false;
  for(const core of [true,false]){
   abyssSpawnFloor(10);walls=[];gmCombatReset();
   career.ranks[5]=+core;career.cores=core?[5]:[];bonus.drum=core?0:1;
   const wolf=enemies.find(o=>o.type==='alpha');
   enemies=[Object.assign(wolf,{x:p.x+40,y:p.y,delay:0,stun:30,aggro:true})];
   const counts=[];let last;
   controlDown('light','KeyJ');
   for(let i=0;i<480&&counts.length<6;i++){
    heroStep(1/120);
    if(!p.act?.hit||last===p.act)continue;
    last=p.act;hud();counts.push(el('weaponCount').dataset.count)
   }
   controlUp('light','KeyJ');
   eq(counts,['0/2','0/2','2/2','1/2','0/2','2/2'],'abyss held light '+(core?'backslash':'drum'));
   eq(hits().filter(h=>h.label==='剑气').length,2,'two full waves');
   ensure(core?trip.flags.backslash:trip.flags.drum,'finisher must still prime heavy')
  }
  return total
 });
 console.log('P1 sword',JSON.stringify(results))
});
