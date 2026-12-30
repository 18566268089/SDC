// Run from SDC-pages with playable local build and playwright-core. The browser
// runs at an isolated origin, with no access to player saves or network data.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const results=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial();
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  const report={version:snapshot().version,seed:arena.seed,start:arena.start,restores:0,field:{},dummy:{}};
  const weapons=['sword','katana','spear','sabre'];
  const round6=n=>Math.round(n*1e6)/1e6;
  const beatsPlayed=()=>gmCombat.events.filter(e=>e.phase==='接触'&&!e.training).reverse().map(e=>e.beat);
  const equal=(got,want,label)=>ensure(JSON.stringify(got)===JSON.stringify(want),
   label+' expected '+JSON.stringify(want)+', got '+JSON.stringify(got));
  function setup(w,branch){
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   career.skills=newSkillState();career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]=branch;
   p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);arena.reset();
   equal([currentWeapon(),weaponLevel(),weaponBranch()],[w,3,branch],'loadout')
  }
  function tick(seconds){
   // Compare the same simulated time with hitstop removed on both paths.
   while(seconds>1e-8){const dt=min(.01,seconds);hitstop=0;step(dt);seconds-=dt}
  }
  function heavy(){
   action('heavy',false,{len:1,angle:0});
   ensure(p.act?.k==='heavy'&&p.act.paid>0&&round6(stamina()-p.st)===round6(p.act.paid),'paid heavy');
   return p.act
  }
  function state(){
   const f=trip.flags;
   return {st:round6(p.st),x:round6(p.x),hp:enemies.filter(e=>e.exSeat===undefined).map(e=>e.hp),
    intent:f.katanaIntent||0,stance:f.swordPower||0,moon:f.moonDance||0,
    flowers:fx.filter(v=>v.k==='katanaBloom'&&!v.done).length,
    action:p.act?[p.act.weapon,p.act.paid,p.act.beatIndex,!!p.act.hit,!!p.act.dancePaid]:null}
  }
  function restore(raw){
   const decoded=decodeProgress(raw);
   init();restoreProgress(decoded);gmMode=true;gmFlags.god=false;gmCombatReset();gmCombat.crit='off';
   modal='';phase='play';el('veil').hidden=true;
   ensure(!heavyHeld()&&!buffer,'restored an old held or buffered attack');
   report.restores++
  }
  function compare(label,raw,seconds){
   const start=state();tick(seconds);const end=state();
   ensure(!end.action,label+' incomplete control');
   // Decode afresh each time. Also re-save the restored state before advancing.
   restore(raw);equal(state(),start,label+' initial restore');
   const again=JSON.stringify(snapshot());tick(seconds);equal(state(),end,label+' after running');
   restore(again);tick(seconds);equal(state(),end,label+' second save and restore');
   return end
  }
  function reject(label,mutate,message){
   const sample=replay();mutate(sample);
   let error;
   try{decodeProgress(JSON.stringify(sample))}catch(e){error=e.message}
   ensure(error&&(!message||error.includes(message)),label+' rejection: '+String(error))
  }

  // Guard both world invariants violated by the old hand-built battlefield.
  setup('sword','A');
  reject('position',s=>s.level.position.x++,'角色位置与地形');
  reject('inside obstacle',s=>{
   const wall=s.level.route.exMap.plots.walls.find(q=>q.r>0);
   s.level.position.x=s.hero.x=wall.x;s.level.position.y=s.hero.y=wall.y
  },'角色位置与地形');
  reject('boss seats',s=>delete s.level.enemies[0].exSeat,'区域首领');
  for(const w of weapons)for(const branch of ['A','B']){
   setup(w,branch);
   const label=w+branch;
   if(label==='swordA')trip.flags.swordPower=2;
   if(label==='sabreB'){
    // A held spin must stop immediately on restore. Already resolved hits,
    // moon stacks and the two-target refund survive, unplayed beats do not.
    for(const beats of [0,1,2]){
     setup(w,branch);arena.foe(38);arena.foe(55);keys.add('KeyK');
     const a=heavy();
     if(beats)tick(a.total*WR.spin.beats[beats-1]+.005);
     equal(a.beatIndex,beats,'sabre mid-spin checkpoint');
     const before=state();
     if(beats)ensure(a.dancePaid&&before.moon>=2+WR.sabre.extra&&before.hp.every(h=>h<100000),'sabre missing refund or hit');
     for(let n=0;n<2;n++){
      restore(JSON.stringify(snapshot()));
      equal(state(),{...before,action:null},'sabre interrupted by restore')
     }
     tick(.25);
     const after=state();
     equal([after.action,after.hp,after.moon],[null,before.hp,before.moon],'sabre paid a cancelled beat');
     if(beats===1)report.field[label]={damage:after.hp.map(h=>100000-h),moon:after.moon,interrupted:true}
    }
   }else{
    arena.foe(38);if(w==='sabre')arena.foe(55);
    const a=heavy(),raw=JSON.stringify(snapshot()),seconds=a.total+.15;
    if(label==='swordA')ensure(a.follow&&a.swordTier===2&&!trip.flags.swordPower,'unspent stance');
    if(label==='spearB'){
     reject('old beat limit',s=>s.hero.act.beatIndex=5);
     reject('old duration limit',s=>s.hero.act.total=6.1)
    }
    if(label==='sabreA'){
     for(const invalid of [-1,A.heavy[7]+1,'0',null])
      reject('bad payment '+invalid,s=>s.hero.act.paid=invalid,'重击实付耐力');
    }
    const end=compare(label+' before hit',raw,seconds);
    ensure(end.hp.length&&end.hp.every(h=>h<100000),label+' missed fixture target');
    restore(raw);tick(a.hitAt+.005);
    ensure(p.act?.hit&&p.act.paid===a.paid,label+' first contact');
    if(w==='sabre')ensure(p.act.dancePaid&&trip.flags.moonDance===2+WR.sabre.extra,'missing first refund');
    const after=compare(label+' after hit',JSON.stringify(snapshot()),seconds-(a.hitAt+.005));
    equal(after.hp,end.hp,label+' same damage before/after first hit');
    if(label==='spearB')equal(beatsPlayed(),[2,3,4],'restore cannot repeat first beat');
    report.field[label]={damage:end.hp.map(h=>100000-h),intent:end.intent,moon:end.moon};
    if(label==='sabreA'){
     // Distinguish legacy snapshots with no payment data from a free strike.
     const old=JSON.parse(raw);delete old.hero.act.paid;
     restore(JSON.stringify(old));tick(a.hitAt+.005);
     equal(round6(p.st-old.hero.st),round6(A.heavy[7]*WR.sabre.refund),'legacy fallback refund');
     old.hero.act.paid=0;restore(JSON.stringify(old));tick(a.hitAt+.005);
     equal(round6(p.st-old.hero.st),0,'free heavy refund')
    }
   }

   setup(w,branch);const field=state();resetDummy();
   dummy.distance=.85;
   if(label==='swordA')dummyHit('parry');
   if(w==='katana')dummy.katanaIntent=KR.cap;
   ensure(dummyHit('heavy')&&dummy.anim.weapon===w&&dummy.anim.branch===branch,label+' dummy action');
   if(label==='swordA')ensure(dummy.anim.follow,'dummy stance');
   if(w==='katana')ensure(dummy.anim.iaiDash&&dummy.katanaIntent===0,'dummy iai');
   if(label==='sabreB'||label==='spearB')equal(dummy.hits,4,label+' dummy four beats');
   if(label==='spearA'){
    const tip=dummy.dmg;resetDummy();dummy.distance=.2;dummyHit('heavy');
    ensure(tip>dummy.dmg,'dummy near/far condition ignored')
   }
   equal(state(),field,label+' training leaked into expedition');
   report.dummy[label]=dummy.hits
  }

  // A restored hold loses input. It never becomes an intentional release.
  setup('katana','A');trip.flags.katanaIntent=KR.cap;keys.add('KeyK');
  const held=heavy();tick(.55);
  ensure(held.charging&&heavyHeld(),'expected held katana');
  const charging=JSON.stringify(snapshot()),paidStamina=p.st;
  ensure(decodeProgress(charging).hero.act.charging,'decode removed charge too early');
  restore(charging);ensure(!p.act&&p.st===paidStamina,'restored hold or refunded charge');
  tick(.4);ensure(!p.act&&trip.flags.katanaIntent===KR.cap&&!gmCombat.hits.length,'lost hold triggered iai');
  setup('katana','A');trip.flags.katanaIntent=KR.cap;keys.add('KeyK');
  const target=arena.foe(106);heavy();tick(.75);keys.delete('KeyK');tick(.08);hurt(10,0,target);
  equal([state().intent,state().flowers],[5,10],'counter setup');
  const rawCounter=JSON.stringify(snapshot());
  const pending=compare('pending blooms',rawCounter,.43);
  ensure(pending.intent===5&&!pending.flowers&&gmCombat.hits.some(h=>h.label==='见切刀花'),'lost blossom damage');
  const bloomIds=()=>{
   const hits=gmCombat.hits.filter(h=>h.label==='见切刀花');
   ensure(hits.length&&hits.every(h=>h.actionId&&h.targetId===target.id&&h.beat===1),'missing bloom or target attribution');
   return [...new Set(hits.map(h=>h.actionId))]
  };
  const stab=gmCombat.hits.find(h=>h.type==='weapon');
  ensure(stab?.actionId,'missing resumed thrust');
  equal(bloomIds(),[stab.actionId],'pending flowers belong to resumed thrust');
  restore(rawCounter);tick(.24);
  ensure(!p.act&&state().flowers===10,'need a post-recovery pending bloom checkpoint');
  restore(JSON.stringify(snapshot()));
  action('light',false,{len:0});tick(.05);
  const nextId=gmCombat.events.find(e=>e.kind==='light')?.id;
  const lateIds=bloomIds();
  ensure(nextId&&lateIds.length===1&&lateIds[0]!==nextId,'late flowers credited to new attack');
  report.blooms={resumed:stab.actionId,following:nextId,separateBatch:lateIds[0]};

  // Run the legacy scheduler with a deliberately longer timeline in this
  // isolated page only. The production four-beat and save limits stay intact.
  setup('spear','B');
  const oldSpin=WR.spin;
  equal(oldSpin.beats.length,4,'old spin beats');
  try{
   WR.spin={...oldSpin,duration:6.4*stat('speed'),beats:[.1,.25,.4,.55,.72,.92]};
   arena.foe(42);const long=heavy();
   ensure(long.total>5,'long spin fixture');
   tick(5.1);equal(long.beatIndex,5,'fifth beat past five seconds');
   render();tick(1.4);equal(long.beatIndex,6,'sixth beat');
   ensure(!p.act,'long spin did not finish');
   equal(beatsPlayed(),[1,2,3,4,5,6],'extended contact sequence');
   resetDummy();dummyHit('heavy');equal(dummy.hits,6,'dummy extended spin');
   report.spin={duration:round6(long.total),field:long.beatIndex,dummy:dummy.hits}
  }finally{WR.spin=oldSpin}
  setup('sabre','B');resetDummy();dummyHit('heavy');equal(dummy.hits,4,'spin override leaked to sabre');
  return report
 });
 console.log('P0 combat recovery and isolated extended spin',JSON.stringify(results,null,2))
});
