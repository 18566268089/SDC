// Local, deterministic checks on the live expedition combat path. No saved account or server.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const result=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),{foe}=arena;
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  if(!career.unlockedWeapons.includes('sabre'))career.unlockedWeapons.push('sabre');
  const w=WR.sabre,report={seed:arena.seed,conversion:[],spin:[],boss:[]};
  const equal=(a,b,msg)=>ensure(JSON.stringify(a)===JSON.stringify(b),msg+' got '+JSON.stringify(a)+' expected '+JSON.stringify(b));
  const near=(a,b,msg)=>ensure(abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  const neutral={len:0,angle:0},side={len:1,angle:PI/2};
  function setup(branch='A',n=0,level=3){
   p.gear.fill(null);p.gear[0]=arena.rollWeapon('sabre');
   career.weaponXp.sabre=mastery.kills[level-1];career.weaponBranches.sabre=branch;
   arena.reset();camera.x=200;camera.y=50;
   if(n)moonGain(trip.flags,n,false);
   equal([currentWeapon(),weaponBranch(),weaponLevel()],['sabre',branch,level],'family');
   return trip.flags
  }
  function start(k,m=neutral){
   action(k,false,m);ensure(p.act?.k===k,'cannot start '+k);return p.act
  }
  function hit(k,m=neutral){
   const a=start(k,m);playAction(a,a.total);return a
  }
  function second(m=side){
   p.link=.4;p.combo=0;return hit('light',m)
  }
  const cuts=()=>gmCombat.hits.filter(h=>h.type==='weapon').reverse();
  const reject=(s,msg)=>{
   let failed=false;
   try{decodeProgress(JSON.stringify(s))}catch(_){failed=true}
   ensure(failed,msg)
  };
  for(const model of ['sabre','sandSabre'])for(const lv of [1,2,3,4,5]){
   setup('A',0,lv);p.gear[0]=arena.rollWeapon(model);
   const a=hit('light'),b=hit('light'),c=hit('light'),d=hit('heavy');
   equal([a.combo,b.combo,c.combo],[0,1,2],model+' combo at '+lv);
   near(moveFor(a).mul+moveFor(b).mul+moveFor(c).mul,3.1592,'baseline combo');
   near(d.paid,lv>=3?15.04:16,'mastery cost');
   ensure(!trip.flags.moonDance&&!sabreExit(trip.flags),'empty attacks');
   if(model==='sandSabre'){
    foe(40);p.running=true;
    const sand=hit('light');
    ensure(sand.follow&&!sand.moonTriggered&&!sand.sabreLateral,'automatic sand step cannot activate')
   }
  }
  let f=setup('A',10);
  for(const ext of [0,.03,.10,.43,.50,.555,.68,.75]){
   p.gear[0].mods=[{key:'moveSpd',value:ext}];
   const E=min(ext,.68),L=min(.125,.68-E),H=min(.125,.68-E-L);
   near(stat('moveSpd'),E+L+H,'cap');
   near(sabreDanceBonus(f),3.5*E+3*L,'passive');
   near(sabreDanceBonus(f,true),3.5*E+3*(L+H),'active');
   report.conversion.push([ext,sabreDanceBonus(f),sabreDanceBonus(f,true)])
  }
  f=setup('A',5);let e=foe(40);
  const activate=second();
  near(activate.sabreLateral,w.sideStep,'voluntary path');
  near(activate.moonBonus,.375,'pre-hit layer five');
  equal([f.moonDance,f.moonDirection,f.moonLinks],[6,1,2],'activated on five');
  const turn=hit('light');
  near(turn.moonBonus,.45,'next blade uses sixth layer');
  equal([turn.combo,turn.sabreTurn,moveFor(turn).sector,f.moonLinks],[2,true,w.turnArc,1],'turn');
  ensure(!hit('heavy').moonActive&&!f.moonLinks,'light then heavy cannot spend final light slot');
  f=setup('A',10);e=foe(40);foe(42);
  const multi=second();equal(cuts().map(t=>t.spec),[1.75,1.75],'all targets on same activation');
  resetInput('blur');triggerWeaponEmpower();
  equal([f.moonLinks,f.moonDirection],[2,1],'blur and instant preserve direction');
  p.st=0;action('heavy',false,neutral);ensure(!p.act&&f.moonLinks===2,'failed payment must not spend route');
  p.st=stamina();e.alive=false;enemies[2].alive=false;
  hit('light');hit('light');equal(f.moonLinks,0,'misses spend light slots');
  visit(arena.start);e=foe(36);
  const same=second();equal([same.moonReason,f.moonLinks],['同向',0],'new target does not clear direction');
  const reverse=second({len:1,angle:-PI/2});
  equal([!!reverse.moonTriggered,f.moonLinks,f.moonDirection],[true,2,-1],'reverse');
  ageWeaponState(f,w.duration+w.extended+.01);
  ensure(!f.moonDirection&&!f.moonLinks&&!f.moonDance,'expiration');
  f=setup('A',10);e=foe(42);
  const slight=second({len:w.deadZone-.001,angle:PI/2});
  ensure(!slight.sabreTravel&&!f.moonLinks,'stick dead zone');
  p.vy=400;p.combo=0;p.link=.4;controlDown('light','push');heroStep(.06);controlUp('light','push');
  ensure(!p.act?.sabreLateral&&!f.moonLinks,'involuntary push');p.vy=0;
  f=setup('A',10);e=foe(42);
  f.pRoot=.35;ensure(!second().sabreTravel&&!f.moonLinks,'rooted');
  delete f.pRoot;
  walls.push({x:p.x,y:p.y+22*depth,r:6,kind:[...highCover][0]});
  const blocked=second();walls.pop();
  ensure(blocked.sabreTravel<w.threshold&&!f.moonLinks,'blocked step');
  f=setup('A',10);e=foe(36);e.boss=true;e.phaseLock=2;foe(40);
  const immune=second();equal([immune.sabreHits,immune.moonReason,f.moonLinks],[1,'未命中参照',0],'immune reference');
  f=setup('A',7);e=foe(40);e.wardHp=1e5;e.wardMax=1e5;
  p.gear[0].mods=[{key:'leech',value:.1}];p.hp=20;
  const ward=second();
  ensure(ward.moonTriggered&&f.moonDance===8&&cuts()[0].absorbed>0&&!cuts()[0].hpLoss&&p.hp===20,'ward counts without leech');
  f=setup();e=foe(40);Object.assign(e,{boss:true,hp:Math.ceil(e.max*.55)+1,phase:1});
  p.gear[0].mods=[{key:'leech',value:.1}];p.hp=20;hit('light');
  near(cuts()[0].hpLoss,1,'phase cap');near(p.hp-20,.1,'phase leech uses committed damage');
  f=setup('A',10);e=foe(36);f.moonDirection=1;
  p.combo=0;p.link=.4;
  const avoid=start('light',side);playAction(avoid,avoid.hitAt*.86);
  e.cast={k:'slam',a:PI,area:{...avoid.sabreStart,r:10}};attack(e);
  playAction(avoid,avoid.total);
  equal([avoid.moonReason,f.moonDirection,f.moonLinks],['避险换位',1,2],'confirmed strike avoided');
  f=setup('A');e=foe(40);foe(44);
  const budget=p.st,arc=hit('heavy',side);
  near(arc.paid,15.04,'A paid');near(budget-p.st,7.52,'A group refund');
  equal([arc.sabreHits,f.moonDance,sabreExit(f)],[2,4,'return'],'arc');
  keys.add('KeyW');controlDown('light','test');keys.delete('KeyW');heroStep(.001);
  const back=p.act;ensure(back?.sabreVariant==='return'&&back.combo===0,'fresh return');
  controlUp('light','test');playAction(back,back.total);
  near(range(p,arena.start),0,'return ends at origin');near(budget-p.st,7.52,'no repeat refund');
  equal([f.moonDance,back.sabreHits],[6,2],'one light per target');
  f=setup();e=foe(40);held.add('light');hit('heavy',side);keys.add('KeyW');heroStep(.01);
  ensure(p.act?.k==='light'&&!p.act.sabreVariant,'old held light cannot return');
  f=setup();e=foe(40);e.boss=true;hit('heavy',side);
  ensure(sabreExit(f)==='return','single boss return');
  e.alive=false;keys.add('KeyW');controlDown('light','test');heroStep(.01);
  ensure(p.act?.combo===0&&!p.act.sabreVariant,'missing target falls back');
  // Direction belongs to the new press, even when the arc is still recovering.
  for(const [x,y,returns] of [[0,0,false],[0,1,false],[1,0,false],[0,-w.deadZone/2,false],[1,-1,true],[0,-1,true]]){
   f=setup();foe(40);
   const a=start('heavy',side);playAction(a,a.hitAt);
   const landing={x:p.x,y:p.y};
   stick.x=x;stick.y=y;controlDown('light','tap');controlUp('light','tap');
   stick.x=0;stick.y=returns?0:-1;
   for(let i=0;p.act===a&&i<60;i++)heroStep(1/120);
   stick.y=0;
   const light=p.act;
   equal([light?.k,light?.combo,light?.sabreVariant],['light',0,returns?'return':''],'buffered direction '+[x,y]);
   ensure(a.age<a.total,'recovery input was delayed');
   playAction(light,light.total);
   ensure(range(p,returns?arena.start:landing)<1,'wrong landing '+[x,y]);
   equal(hit('light').combo,1,'continue into light two')
  }
  // In order: trail only, trail + final sector, final sector only.
  function returnTrial(){
   const flags=setup(),trail=foe(68);
   const arc=start('heavy',{len:1,angle:0});
   for(let i=0;p.act===arc&&i<120;i++)playAction(arc,1/60);
   ensure(arc.sabrePath.some(q=>q.y>arena.start.y+w.arcBend*depth/2),'curved approach');
   const both=foe(37-w.arcStep),end=foe(40-w.arcStep,38*depth);
   const hp=[trail.hp,both.hp,end.hp],moon=flags.moonDance;
   keys.add('KeyA');controlDown('light','tap');controlUp('light','tap');keys.delete('KeyA');heroStep(.001);
   const a=p.act;ensure(a?.sabreVariant==='return','return toward start');
   return {flags,trail,both,end,hp,moon,a}
  }
  for(const hz of [30,60,120,1]){
   const {flags,trail,both,end,hp,moon,a}=returnTrial();
   for(let i=0;!a.hit&&i<hz;i++)playAction(a,1/hz);
   const rows=cuts().filter(h=>h.label==='折返斩');
   ensure(rows.every(h=>h.spec===rows[0].spec),'same moon conversion on trail and final sector');
   near(range(p,arena.start),0,'reverse end '+hz);
   equal([a.sabreHits,flags.moonDance,rows.length],[3,moon+3,3],'combined sweep '+hz);
   for(const target of [trail,both,end])equal(rows.filter(h=>h.targetId===target.id).length,1,'one hit '+[hz,target.id]);
   ensure(trail.hp<hp[0]&&both.hp<hp[1]&&end.hp<hp[2],'all contacts deal damage');
   ensure(!hitTestShape(p,trail,a.a,moveFor(a))&&hitTestShape(p,both,a.a,moveFor(a)),'trail and overlap geometry');
   equal(gmCombat.events.find(v=>v.phase==='本体结算').contacts,3,'single combined GM strike')
   equal(gmCombat.events.filter(v=>v.phase==='接触'&&v.kind==='light').length,1,'one light beat')
  }
  {
   const {a,trail,both,end,hp,moon}=returnTrial();
   playAction(a,a.hitAt*.5);
   ensure(!a.hit&&trail.hp<hp[0]&&both.hp<hp[1]&&end.hp===hp[2],'damage while returning');
   const saved=replay(),after=[trail.hp,both.hp];
   const bad=structuredClone(saved);bad.hero.act.seen.pop();reject(bad,'incomplete return hit list');
   restoreProgress(saved);gmMode=true;phase='play';modal='';
   const resumed=p.act;ensure(resumed?.sabreReverse&&!resumed.hit,'resume partial return');
   playAction(resumed,resumed.total);
   equal([enemies[trail.id].hp,enemies[both.id].hp],after,'no duplicate contacts after load');
   equal([resumed.sabreHits,trip.flags.moonDance],[3,moon+3],'finish after load');
   near(resumed.moonBonus,a.moonBonus,'same bonus after load');
   ensure(enemies[end.id].hp<hp[2],'remaining sector after load')
  }
  {
   const {a,trail,both,end,hp,moon,flags}=returnTrial();
   playAction(a,a.hitAt*.5);
   const after=[trail.hp,both.hp];
   const roll=hit('roll');
   ensure(roll.k==='roll'&&!a.hit&&!p.act,'roll cancels the remaining path');
   equal([trail.hp,both.hp,end.hp,flags.moonDance],[...after,hp[2],moon+2],'cancel keeps only committed hits')
  }
  {
   const {a,trail,both,hp}=returnTrial();
   // A new pillar cuts the return path after the first contacts.
   const behind=foe(-w.arcStep);
   walls.push({x:p.x-w.arcStep/2,y:p.y,r:12,kind:[...highCover][0]});
   playAction(a,a.total);walls.pop();
   ensure(a.sabreBlocked&&a.sabreTravel>0&&range(p,arena.start)>w.threshold,'return stops at cover');
   ensure(trail.hp<hp[0]&&both.hp<hp[1]&&behind.hp===behind.max,'sweep respects cover')
  }
  f=setup();resetDummy();dummy.sabreSide=1;dummyHit('heavy');dummyHit('light');
  ensure(!dummy.anim.sabreVariant,'practice same direction stays');
  dummyHit('heavy');dummy.sabreSide=-1;dummyHit('light');
  equal(dummy.anim.sabreVariant,'return','practice reversal');
  for(const count of [1,2,3,4]){
   f=setup('B');e=foe(40);const initial=p.st;
   held.add('heavy');const spin=start('heavy');
   playAction(spin,spin.sabreBeats[count-1]+1e-6);
   held.delete('heavy');if(p.act)playAction(spin,.001);
   equal([spin.beatIndex,f.moonDance,e.bleedStacks,cuts().length],[count,count,min(3,count),count],'release '+count);
   near(initial-p.st,15.04,'single target paid');
   equal(sabreExit(f),count===4?'chase':'step','exit');
   report.spin.push({count,labels:cuts().map(t=>t.label),debit:initial-p.st});
   controlDown('light','edge');heroStep(.001);controlUp('light','edge');
   equal([p.act?.sabreVariant,p.act?.combo],count===4?['chase',0]:['step',1],'fresh light');
   const before=e.bleedStacks;playAction(p.act,p.act.total);equal(e.bleedStacks,before,'exit is not heavy')
  }
  f=setup('B');e=foe(40);foe(42);held.add('heavy');
  const before=p.st,b=hit('heavy');near(before-p.st,7.52,'one refund per round');
  equal([b.targets.length,cuts().length,f.moonDance],[2,8,10],'group contacts');
  f=setup('B');e=foe(40);foe(41);held.add('heavy');gmFlags.god=true;
  const free=hit('heavy');gmFlags.god=false;
  equal([free.paid,gmCombat.moves.get(free).refunded],[0,0],'free attack refund');
  f=setup('B',10);e=foe(35);second();held.add('heavy');
  const active=hit('heavy');
  ensure(active.moonActive&&f.moonLinks===0&&cuts().length===5&&cuts().every(h=>h.spec===1.75),'all four slots inherit');
  f=setup('B');e=foe(38);controlDown('heavy','held');heroStep(.01);controlUp('heavy','held');
  const tap=p.act;playAction(tap,tap.total);equal(tap.beatIndex,1,'tap first beat only');
  f=setup('B');e=foe(38);controlDown('heavy','held');heroStep(.01);
  resetInput('blur');ensure(!p.act&&!cuts().length,'cancel before first beat');
  f=setup('B');e=foe(38);controlDown('heavy','held');heroStep(.01);
  f.pMicroCC=.1;heroStep(.01);ensure(!p.act&&!heavyHeld(),'interrupted spin');
  f=setup('B');e=foe(38);controlDown('heavy','held');heroStep(.01);controlDown('roll','roll');heroStep(.01);
  ensure(p.act?.k==='roll'&&!heavyHeld(),'roll consumes hold');
  f=setup('B');e=foe(38);controlDown('heavy','held');heroStep(.01);
  const first=p.act;playAction(first,first.total);heroStep(.01);
  ensure(p.act?.spin&&p.act!==first&&!p.act.moonActive&&!sabreExit(f),'new round without pursuit');
  near(stamina()-p.st,30.08,'two paid rounds');
  f=setup('B');e=foe(38);p.st=0;controlDown('heavy','held');heroStep(.01);
  p.st=stamina();heroStep(.01);ensure(!p.act&&!heavyHeld(),'no restart after exhaustion');
  f=setup('B');resetDummy();dummy.sabreSide=1;moonGain(dummy,10,true);
  dummyHit('light');dummyHit('light');dummyHit('heavy');
  ensure(dummy.sabreReport?.rows.length===4&&dummy.sabreReport.rows.every(t=>t.active)&&sabreExit(dummy)==='chase','dummy beat report');
  dummyHit('light');equal(dummy.anim.sabreVariant,'chase','dummy pursuit');
  f=setup('A',10);e=foe(40);second();
  const snap=replay();
  equal([snap.trip.flags.moonDirection,snap.trip.flags.moonLinks],[1,2],'stored route');
  for(const [k,value] of [['moonDirection',0],['moonDance',11],['moonLinks',3]]){
   const bad=structuredClone(snap);bad.trip.flags[k]=value;reject(bad,'invalid '+k)
  }
  const arcSave=start('heavy',side);playAction(arcSave,arcSave.hitAt*.65);
  const during=replay();ensure(during.hero.act.sabrePath.length>1,'save path');
  during.hero.act.sabrePath.push({x:p.x+300,y:p.y});reject(during,'invalid path');
  f=setup('B',10);e=foe(40);second();held.add('heavy');
  const stream=start('heavy');playAction(stream,stream.hitAt+.001);
  const saved=replay(),badBeat=structuredClone(saved);
  badBeat.hero.act.sabreBeats[2]=0;reject(badBeat,'invalid beat');
  ensure(saved.hero.act.moonActive&&!saved.trip.flags.moonLinks,'saved heavy already spent route');
  restoreProgress(saved);ensure(!p.act&&!heavyHeld()&&!trip.flags.moonLinks&&trip.flags.moonDirection===1,'no resume hold or route refresh');
  phase='play';modal='';
  f=setup('A',9,5);e=foe(41);hit('light');hit('light');
  equal(fx.filter(o=>o.k==='essence'&&o.moonHeal===w.orb).length,1,'one mastery orb per crossing');
  f=setup('A',10);e=foe(40);f.moonDirection=1;
  const roll=start('roll',side);playAction(roll,.09);hurt(15,0,e);playAction(roll,roll.total);
  e.x=p.x+40;e.y=p.y;
  const follow=hit('light');
  equal([follow.combo,follow.follow,follow.moonReason,f.moonLinks],[1,true,'避险换位',2],'roll follow uses true dodge');
  near(follow.total,weaponMove('sabre',1).duration/stat('speed'),'second swing timing');
  f=setup('A',10);e=foe(44);keys.add('KeyS');held.add('run');
  for(let i=0;i<16;i++)heroStep(1/120);
  const run=hit('light');
  ensure(run.follow&&run.sabreLateral>=w.threshold&&f.moonLinks===2,'sprint follow');
  f=setup('B');e=foe(39);controlDown('heavy','held');heroStep(.01);
  playAction(p.act,p.act.hitAt);controlDown('light','fresh');heroStep(.001);
  ensure(p.act?.sabreVariant==='step'&&!heavyHeld(),'manual exit consumes held heavy');
  f=setup('B');e=foe(39);held.add('heavy');hit('heavy');e.bleed=e.bleedStacks=0;
  controlDown('light','fresh');heroStep(.001);
  ensure(!p.act?.sabreVariant&&p.act.combo===0,'spent bleed invalidates pursuit');
  f=setup('B');e=foe(39);held.add('heavy');
  const ranks=career.ranks[37],cores=career.cores.slice();
  career.ranks[37]=1;career.cores.push(37);
  const cap=3+talent(37);ensure(cap>3,'bleed talent');
  hit('heavy');equal(!!sabreExit(f),cap<=4,'live bleed cap');
  hit('heavy');equal(sabreExit(f),'chase','second spin saturates talent cap');
  career.ranks[37]=ranks;career.cores=cores;
  f=setup('B');e=foe(39);held.add('heavy');
  f.bloodDomain=1;const reduced=hit('heavy');
  near(reduced.hitAt,WR.spin.duration*WR.spin.beats[0]*(1-GR.bloodDomain.wind)/stat('speed',{trainingDummy:true,bloodDomain:1}),'first beat discount');
  // Same seeded king, leech-only weapon, unmodified combat, identical attack count.
  // Pin the king to separate damage and healing from the boss AI and incoming attacks.
  for(const route of ['stand','circle','alternate']){
   f=setup('A',10);p.gear[0].mods=[{key:'leech',value:.10}];p.hp=12;
   const king=enemies.find(o=>o.exSeat!=null),hp=p.hp;
   Object.assign(king,{x:p.x+43,y:p.y,delay:0,stun:50,hp:1e6,max:1e6});
   ensure(king.boss&&closest(p)===king,'expedition boss');
   held.add('light');let sign=1,activations=0,ticks=0;
   while(cuts().length<12&&ticks++<600){
    const d=range(p,king),a=dir(p,king)+sign*(PI/2-clamp((d-39)/30,0,.55));
    if(route!=='stand'){stick.x=cos(a);stick.y=sin(a)}
    const old=gmCombat.count;heroStep(1/120);
    if(gmCombat.count>old&&p.act?.moonTriggered){
     activations++;if(route==='alternate')sign*=-1
    }
   }
   equal(cuts().length,12,'held light trial '+route);
   const leech=cuts().reduce((s,h)=>s+h.leech,0);
   near(p.hp-hp,leech,'leech separated from other healing');
   report.boss.push({route,king:king.type,activations,hits:cuts().length,damage:gmCombat.totals.weapon,leech,other:p.hp-hp-leech})
  }
  equal(report.boss.map(r=>r.activations),[0,1,4],'held direction cannot renew');
  ensure(report.boss[0].damage<report.boss[2].damage,'passive below active');
  return report
 });
 console.log('P4 sabre',JSON.stringify(result))
});

// ADR 067 §2.2 and §2.4. Keep the AI, phase gates, hit stop and knockback.
for(const revision of ['bf687dd',null])await isolated(async page=>{
 const measurements=await page.evaluate(legacy=>{
  exLegacy=true;init();pendingStoryQueue=[];dialogueState=null;startExpedition();
  gmMode=true;gmFlags.god=false;mode=worldTier=0;cycle=1;audioSettings.halt=true;
  ensure(legacy===!WR.sabre.spinWeights,'wrong baseline');
  // Stop after the lethal hit. A trip back to camp would refill HP and replace gear.
  endRun=()=>{phase='loss'};
  const original=structuredClone({career,trip,bonus,bonusIds,services,bestiary,chronicle,achievements,contracts});
  const fights=[],distance=[],oath=[],round2=n=>Math.round(n*100)/100;
  // Measure actual healing, excluding leech. Incoming DOT can bypass the GM hit journal.
  const originalHeal=heal;let healed=0;
  heal=(...args)=>{const hp=p.hp,result=originalHeal(...args);healed+=max(0,p.hp-hp);return result};
  function setup(branch,leech,base,y=340){
   ({career,trip,bonus,bonusIds,services,bestiary,chronicle,achievements,contracts}=structuredClone(original));
   elapsed=xp=kills=found=slain=winDelay=0;finished=false;home=false;
   let seed=712;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   phase='play';modal=null;enemies=[];walls=[];relief.fill(LAND);
   fx=[];orbs=[];drops=[];particles=[];labels=[];stains=[];dummy=null;
   trip.flags={};gmCombatReset();gmCombat.crit='off';activeCovenants=[];
   career.weaponXp.sabre=mastery.kills[2];career.weaponBranches.sabre=branch;
   p.gear.fill(null);p.gear[0]=loot('sabre',0);p.gear[0].val=base-H.power;
   p.gear[0].mods=[{key:'leech',value:leech},{key:'maxHpPct',value:.25}];
   resetHero(W/2,y);
   Object.assign(p,{hp:stat('hp'),st:stamina(),inv:0,face:1,combo:0,cd:{},guard:false,parryTime:0});
   camera.x=320-p.x;camera.y=200-p.y;updateZone();
   ensure(stat('basePower')===base&&p.hp===150&&stat('leech')===leech,'legacy build '+[stat('basePower'),p.hp,stat('leech')])
  }
  // Nine regions, four crown seats. Each has one base and one alternate boss.
  // Force the alternate actors in the same mode for an equal-stat test. The
  // ordinary nightRoster filters them by minimum mode and cycle.
  const roster=expedition.zones.flatMap((zone,index)=>zone[4]?[zone[4],...Object.keys(frontier).filter(type=>
   frontier[type][2]===2&&frontier[type][0].includes(index))]:[]);
  ensure(roster.length===8&&new Set(roster).size===8&&roster.every(bossType),'check crown roster '+roster);
  for(const hz of [60,120])for(const type of roster)for(const route of legacy?['dry','stand']:['dry','stand','circle','alternate']){
   setup('A',route==='dry'?0:.05,35);moonGain(trip.flags,10,false);
   const e=spawn(type,p.x+48,p.y);e.aggro=true;
   const initial=e.hp,life=p.hp;healed=0;
   ensure(abs(range(e,p)-48)<1e-6,'unequal opening distance');
   let frames=0,leech=0,sign=1,activations=0,last,sideHits=0,sideLeech=0,sideActivations=0,edge=false;
   keys.add('KeyJ');
   while(e.alive&&p.hp>0&&phase==='play'&&!modal&&frames<30*hz){
    if(route==='circle'||route==='alternate'){
     const a=dir(p,e)+sign*(PI/2-clamp((range(p,e)-41)/38,0,1.5));
     stick.x=cos(a);stick.y=sin(a)
    }
    const n=gmCombat.count;step(1/hz);frames++;
    ensure(gmCombat.count-n<=gmCombat.hits.length,'GM journal overflow');
    for(const h of gmCombat.hits.slice(0,gmCombat.count-n)){
     leech+=h.leech;
     if(h.targetId!==e.id){sideHits++;sideLeech+=h.leech}
    }
    if(p.x<=21||p.x>=W-21||p.y<=MINY||p.y>=MAXY)edge=true;
    if(p.act?.moonTriggered&&p.act!==last){
     last=p.act;activations++;if(p.act.sabreTarget!==e.id)sideActivations++;
     if(route==='alternate')sign*=-1
    }
   }
   ensure(gmCombat.count>0,'no attacks '+type+' '+phase);
   const seconds=frames/hz,damage=initial-max(e.hp,0);
   const stop=!e.alive?'kill':p.hp<=0?'loss':frames===30*hz?'timeout':'interrupted';
   fights.push({hz,type,route,stop,seconds:round2(seconds),bossLeft:round2(max(e.hp,0)),hp:round2(max(0,p.hp)),
    dps:round2(damage/seconds),lost:round2(life-max(p.hp,0)),leech:round2(leech),other:round2(healed-leech),
    shield:trip.flags.shield||0,activations,sideHits,sideLeech:round2(sideLeech),sideActivations,edge,
    adds:[...new Set(enemies.filter(q=>q!==e).map(q=>q.type))]})
  }
  for(const hz of [60,120])for(const d of [12,25,36,50,62,72,75]){
   setup('B',.05,100);p.hp=20;
   const e=spawn('bone',p.x+d,p.y);
   Object.assign(e,{hp:1e5,max:1e5,r:5,baseR:0,wait:60,speed:0,delay:0});
   keys.add('KeyK');action('heavy',false,{len:0,angle:0});
   const a=p.act;let stun=0;
   for(let i=0;i<6*hz;i++){
    step(1/hz);if(!p.act)keys.delete('KeyK');
    if(e.stun>0)stun++
   }
   ensure(a.beatIndex===4,'incomplete spin');
   const hits=gmCombat.hits.filter(h=>h.type==='weapon').length;
   distance.push({hz,d,stun:round2(stun/hz),hits,posture:MonsterDefense.weaponPostureDamage('heavy','sabre',a)*hits,ticks:gmCombat.hits.filter(h=>h.type==='dot').length,
    damage:gmCombat.totals.weapon,bleed:gmCombat.totals.dot,leech:round2(gmCombat.hits.reduce((n,h)=>n+h.leech,0))})
  }
  for(const count of [1,2]){
   setup('B',.05,35);career.oath='berserker';p.hp=20;
   for(let n=0;n<count;n++)Object.assign(spawn('bone',p.x+23+n*4,p.y),{hp:1e5,max:1e5,r:5,baseR:0,wait:60,speed:0});
   keys.add('KeyK');action('heavy',false,{len:0,angle:0});healed=0;
   const a=p.act;playAction(a,a.total);
   const leech=gmCombat.hits.reduce((n,h)=>n+h.leech,0),other=round2(healed-leech);
   ensure(other===count*4*.04*stat('hp'),'berserker independent healing '+other);
   if(!legacy)ensure(gmCombat.events.filter(v=>v.phase==='战狂回血').reduce((sum,v)=>sum+v.healed,0)===other,'GM oath ledger');
   oath.push({count,leech:round2(leech),other})
  }
  // Separate the camera-independent collision check from the empty-field score.
  const boundary=[];
  if(!legacy)for(const [y,side] of [[340,1],[MAXY-8,1],[MAXY-8,-1]]){
   setup('A',.05,35,y);moonGain(trip.flags,10,false);
   const king=spawn('thornTree',p.x+48,p.y);king.aggro=true;
   p.combo=0;p.link=.4;stick.y=side;keys.add('KeyJ');step(1/60);
   const blade=p.act;
   for(let i=0;i<30&&!blade.hit;i++)step(1/60);
   ensure(blade.combo===1&&blade.hit&&blade.sabreHits===1,'boundary probe missed');
   boundary.push({edge:y!==340,side,lateral:round2(blade.sabreLateral),trigger:!!blade.moonTriggered,reason:blade.moonReason})
  }
  if(!legacy)ensure(boundary[0].trigger&&!boundary[1].trigger&&boundary[2].trigger,'boundary response');
  ensure(distance[0].hits===4&&distance[6].hits===0,'distance mismatch');
  ensure(fights.every(v=>v.other>=0&&v.leech>=0&&v.stop!=='interrupted'),'interrupted AI battle');
  return {fights,distance,oath,boundary}
 },!!revision);
 console.log('P4 controlled comparison',revision||'working',JSON.stringify(measurements))
},false,revision);
