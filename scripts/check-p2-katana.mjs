// P2 太刀. Uses real expedition geometry, contact, hit, save, return and DoT paths.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';
await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const report=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),{foe,start}=arena,summary={};
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  if(!career.unlockedWeapons.includes('katana'))career.unlockedWeapons.push('katana');
  const equip=(b='A')=>{
   career.skills=newSkillState();career.weaponXp.katana=mastery.kills[0];career.weaponBranches.katana=b;
   p.gear.fill(null);p.gear[0]=arena.rollWeapon('katana');arena.reset();gmFlags.oneHit=false;
   phase='play';modal='';gmMode=true;gmFlags.god=false;
   return trip.flags
  };
  const eq=(v,n,label)=>ensure(abs(v-n)<1e-5,label+' got '+v+', expected '+n);
  const trace=name=>gmCombat.hits.filter(h=>h.label===name);
  const flowers=()=>fx.filter(f=>f.k==='katanaBloom');
  function run(seconds,dt=.01){
   while(seconds>1e-8){hitstop=0;const t=min(seconds,dt);step(t);seconds-=t}
  }
  function until(test,dt=1/120){
   for(let i=0;i<300;i++){if(test())return;hitstop=0;heroStep(dt)}
   throw Error('timed out '+test.toString())
  }
  function hold(t=.75){
   trip.flags.katanaIntent=KR.cap;keys.add('KeyK');action('heavy',false,{len:0});
   p.act.a=0;playAction(p.act,t);
   ensure(p.act.charging,'charging');
   keys.delete('KeyK');return p.act
  }
  function dash(t){
   const a=hold(t);playAction(a,.01);ensure(a.iaiDash,'dash required');return a
  }
  function settleBlooms(){
   for(const f of flowers()){
    f.age=f.delay;
    D5Live.within(f,()=>stepKatanaEffect(f,0))
   }
  }
  for(const hz of [60,120])for(const b of ['A','B'])for(const type of ['key','touch','pad','mouse']){
   const f=equip(b);foe(42);foe(56);f.katanaIntent=8;
   if(type==='key')keys.add('KeyK');
   else if(type==='pad')gpState.hold.heavy=true;
   else{held.add('heavy');if(type==='mouse'){held.add('right');mouse.x=p.x+camera.x+42;mouse.y=p.y+camera.y-15}}
   const fee=heavyStaminaCost(),initial=p.st,dt=1/hz;
   heroStep(dt);const heavy=p.act;heavy.a=0;
   until(()=>p.act!==heavy,dt);
   ensure(p.act?.iai&&p.act.charging&&p.act.chargeTime===0,'held chain '+type+' '+hz);
   ensure(heavy.age<heavy.total&&heavy.age>=heavy.total*KR.chainAt-1e-8,'chain boundary');
   eq(f.katanaIntent,10,'overflow');eq(initial-p.st,2*fee,'two payments')
  }
  summary.heldChains=16;
  for(const mode of ['release','miss','short','external','poor','free']){
   const f=equip();if(mode!=='miss')foe(48);
   f.katanaIntent=mode==='short'?5:6;if(mode==='poor')p.st=heavyStaminaCost();
   keys.add('KeyK');action('heavy',false,{len:0});const heavy=p.act;
   if(mode==='external')gainKatana(f,4);
   playAction(heavy,heavy.hitAt+.01);
   if(mode==='release')keys.delete('KeyK');
   if(mode==='free')gmFlags.god=true;
   playAction(heavy,heavy.total*.74-heavy.age);
   ensure(mode==='free'?p.act?.iai&&p.act.paid===0:p.act===heavy,'chain control '+mode)
  }
  {
   const f=equip();foe(40);foe(50);p.st=40;p.combo=2;setAttack('light',0);strike(p.act);
   eq(f.katanaIntent,3,'circle gain');eq(p.st,40+KR.finisherSt,'single regen');
   f.katanaIntent=5;katanaDodge(f);setAttack('light',0);strike(p.act);
   ensure(canStart('heavy')&&f.katanaIntent===10,'instant follow cancel')
  }
  for(const payable of [true,false]){
   const f=equip();foe(42);f.katanaIntent=5;katanaDodge(f);action('light',false,{len:0});
   const follow=p.act;ensure(follow.follow&&!canStart('heavy'),'no cancel before contact');
   p.st=payable?50:0;until(()=>follow.hit);
   const cost=heavyStaminaCost(),before=p.st;press('heavy');keys.add('KeyK');heroStep(1/120);
   if(payable){
    ensure(p.act?.iai&&p.act.charging&&follow.age/follow.total<.61,'charged at first post-hit input');
    eq(p.st,before-cost,'follow to iai pays fee')
   }else ensure(p.act===follow&&f.katanaIntent===10,'insufficient follow stamina')
  }
  for(const mode of ['free','ghost','empty']){
   const f=equip(),e=foe(144),ghost=bonus.ghost;
   if(mode==='free')f.freeDodge=true;
   if(mode==='ghost')bonus.ghost=1;
   p.st=52;action('roll',false,{len:0});
   if(mode!=='empty')hurt(1,0,e);
   until(()=>!p.act);
   if(mode==='empty')ensure(!f.katanaWindow&&p.st<52,'missed roll still costs');
   else{
    eq(p.st,52,'no residual roll fee');
    action('light',false,{len:0});strike(p.act);
    eq(p.st,52,'no second refund');eq(f.katanaIntent,5,'free roll grants intent on follow hit')
   }
   bonus.ghost=ghost
  }
  {
   const f=equip();const e=foe(140);action('roll',false,{len:0});
   const paid=p.act.paid,st=p.st;hurt(10,0,e);press('light');
   ensure(f.katanaPending&&!f.katanaWindow,'pending only');
   until(()=>!p.act);eq(f.katanaWindow,stanceDuration('katana'),'entire follow window');
   heroStep(1/120);ensure(p.act?.follow,'prebuffer consumed');
   until(()=>p.act.hit);eq(f.katanaIntent,5,'one follow');
   eq(p.st,st+paid*KR.followRefund,'actual refund')
  }
  {
   const f=equip();const e=foe(46);e.hp=1;
   const previous=bonus.echo;bonus.echo=1;f.lightHits=2;
   katanaDodge(f);setAttack('light',0);strike(p.act);
   eq(f.katanaIntent,5,'kill gave intent');eq(trace('疾刺见切').length,1,'blade before echo');
   bonus.echo=previous
  }
  for(const b of ['A','B'])for(const charge of [.15,.45,.75])for(const d of [50,105,195]){
   const results=[];
   for(const late of [false,true]){
    const f=equip(b),e=foe(d);e.baseR=.24;
    const a=dash(charge);if(late)playAction(a,.22);
    hurt(10,0,e);hurt(10,0,e);
    if(!late)playAction(a,.22);
    ensure(a.counterDone,'counter settled');
    const landed=d<=a.iaiDistance+e.r;
    eq(trace('居合穿刺').length,Number(landed),'pierce count '+b);
    if(landed){
     const t=trace('居合穿刺')[0];
     eq(t.operation,1+KR.counterAmp,'independent amp');
     eq(t.pierce,b==='B'?KR.pierce:0,'main pierce')
    }
    if(b==='A'){
     eq(flowers().length,2*round(mixNum(KR.minBlooms,KR.maxBlooms,a.charge)),'bloom batch');
     if(landed)ensure(flowers().filter(x=>x.primary).length>=round(mixNum(KR.focusMin,KR.focusMax,a.charge)),'focused coverage')
    }else{
     eq(flowers().length,1,'B endpoint only');
     eq(trace('绯月回斩').length,Number(landed),'return once');
     if(landed){eq(trace('绯月回斩')[0].pierce,0,'return pierce');eq(trace('绯月回斩')[0].leech,0,'return leech')}
    }
    eq(f.katanaIntent,b==='A'?5:3,'refund once');
    results.push([e.max-e.hp,gmCombat.count]);
    settleBlooms();ensure(!e.sakura,'early flowers await end');playAction(a,.06);
    if(b==='A'&&landed){
     const amount=trace('见切刀花').reduce((s,h)=>s+h.hpLoss,0);
     eq(e.sakura.left,amount*KR.bleedRate*stat('dotDmg'),'per-target loss')
    }
   }
   eq(results[0][0],results[1][0],'early/late damage '+b+' '+d+' '+charge);
   eq(results[0][1],results[1][1],'early/late GM count')
  }
  summary.timingCases=36;
  for(const manual of [false,true]){
   const f=equip();const e=foe(50);const a=dash();hurt(10,0,e);playAction(a,.28);
   const x=p.x;action('light',false,{len:manual?1:0,angle:0});
   ensure(p.act.follow,'post-counter follow');
   if(manual){eq(p.x,x,'manual direction takes priority');eq(p.act.a,0,'manual heading')}
   else{
    eq(p.act.backTarget,e.id,'back target');eq(range(p,e),KR.followReach,'minimum backstep');
    const moved=p.x;strike(p.act);eq(p.x,moved,'no extra step');eq(f.katanaIntent,10,'backstep can fill')
   }
  }
  for(const why of ['dead','outside','wall']){
   equip();const e=foe(50),a=dash();hurt(10,0,e);playAction(a,.28);
   if(why==='dead')e.alive=false;
   if(why==='outside')e.y+=40;
   if(why==='wall')walls.push({x:p.x-80,y:p.y,r:10,kind:'column'});
   const x=p.x;action('light',false,{len:0});
   ensure(p.act.follow&&p.act.backTarget==null&&p.x===x,'fallback normal thrust '+why);
   if(why==='wall')walls.pop()
  }
  for(const d of [55,206]){
   equip();const a=hold(),w={x:start.x+d,y:start.y,r:12,kind:'cart',art:'rubble',exLand:true};walls.push(w);
   const preview=katanaPreview(a);
   if(d===55){ensure(katanaPath(p,0,210)<95,'non-iai still blocked');eq(preview.distance,210,'cross marked rubble')}
   else ensure(preview.distance<206&&preview.distance>150,'safe short landing');
   while(p.act){playAction(a,.01);ensure(range(p,w)>=w.r+min(p.r||9,14)-1e-6,'no frame ends in rubble')}
   eq(p.x-start.x,preview.distance,'preview matches end');walls.pop()
  }
  for(const free of [false,true]){
   const f=equip();gmFlags.god=free;
   f.shadowStrike=true;f.rangeBoost=2;f.bloodHeavy=1;
   p.st=40;const a=hold();
   walls.push({x:start.x+60,y:p.y,r:12,kind:'cart'});
   ensure(katanaPreview(a).blocked,'ordinary obstacle');
   playAction(a,.01);walls.pop();
   ensure(p.act===null&&p.inv===0&&!a.hit&&f.katanaIntent===10,'no commit');
   eq(p.st,40,'refund paid only');ensure(f.shadowStrike&&f.rangeBoost&&f.bloodHeavy,'reserved boosts returned')
  }
  {
   equip();const e=foe(50);gmCombat.crit='on';e.baseR=.3;e.vuln=5;
   e.bleed=4;e.bleedTick=.5;e.bleedPower=.2;e.bleedStacks=1;
   const a=dash();playAction(a,.22);hurt(10,0,e);playAction(a,.06);
   ensure(!e.sakura,'late flowers not prepaid');settleBlooms();
   const hits=trace('见切刀花'),loss=hits.reduce((s,t)=>s+t.hpLoss,0);
   ensure(hits.length&&hits.every(t=>t.crit),'critical flowers');
   const expected=loss*KR.bleedRate*stat('dotDmg');
   eq(e.sakura.left,expected,'no double amp');eq(ailmentCount(e),1,'one bleed status');
   replay();updateEnemyStatuses(e,.5);
   const paid=trace('刀花流血')[0].n;
   eq(e.sakura.left,expected-paid,'unpaid balance');
   katanaBleed(e,loss,a);eq(e.sakura.left,2*expected-paid,'stack without reset paid');
   updateEnemyStatuses(e,4);
   const dots=trace('刀花流血');
   ensure(dots.every(t=>!t.crit&&t.type==='dot')&&!e.sakura,'fixed noncrit DoT');
   eq(dots.reduce((s,t)=>s+t.n,0),round(2*expected),'full bleed balance');
   ensure(trace('流血').length>0,'independent regular bleed');
   summary.bleed={loss,paid,total:round(2*expected)}
  }
  {
   equip();const e=foe(55);e.wardHp=1e5;e.wardMax=1e5;
   katanaBloom(e,false,true,KR.delay);settleBlooms();
   ensure(!e.sakura&&trace('见切刀花')[0].hpLoss===0,'no bleed from shield');
   e.wardHp=0;e.boss=true;e.phaseLock=1;katanaBloom(e,false,true,KR.delay);settleBlooms();
   ensure(!e.sakura,'immune target excluded')
  }
  for(const b of ['A','B']){
   equip(b);resetDummy();dummy.katanaIntent=10;dummy.katanaCounter=true;dummyWeaponHit('heavy');
   stepDummy(.3);ensure(dummy.katanaWindow>0&&dummy.katanaIntent===(b==='A'?5:3),'dummy refund');
   if(b==='A')ensure(dummy.target.sakura?.left>0&&trace('见切刀花').length===KR.focusMax,'dummy flowers');
   else ensure(trace('绯月回斩').length===1&&trace('绯月刀花').length===1,'dummy return');
   eq(trip.flags.katanaIntent||0,0,'dummy isolation')
  }
  // Earlier in-flight saves lack primary/index and already contain B's five path flowers.
  for(const b of ['A','B']){
   equip(b);const e=foe(100);dash();hurt(10,0,e);
   const old=structuredClone(snapshot());
   delete old.hero.act.counterSource;
   if(b==='B')for(let i=0;i<5;i++)old.effects.push({
    k:'katanaBloom',x:start.x+21+42*i,y:start.y,age:0,large:false,bleed:false,
    delay:KR.delay,d:KR.delay+KR.fade,done:false
   });
   for(const f of old.effects)if(f.k==='katanaBloom'){delete f.index;delete f.primary}
   init();restoreProgress(decodeProgress(JSON.stringify(old)));gmMode=true;phase='play';modal='';gmCombatReset();
   const pending=flowers();run(.4);ensure(pending.every(f=>f.done),'pre-P2 flowers resolved');
   ensure(!trace('绯月回斩').length,'pending B flowers replace new return');replay()
  }
  {
   equip();const e=foe(50);const a=dash();playAction(a,.22);
   const s=replay();const id=e.id;
   init();restoreProgress(s);gmMode=true;phase='play';modal='';gmCombatReset();
   hurt(10,0,enemies[id]);ensure(p.act.counterDone,'late counter after restore');
   settleBlooms();const pending=replay();ensure(pending.hero.act.bloomLoss.length,'saved pending balance');
   const bad=structuredClone(pending);bad.hero.act.bloomLoss[0].loss=-1;
   let rejected=false;try{decodeProgress(JSON.stringify(bad))}catch{rejected=true}ensure(rejected,'invalid loss rejected');
   init();restoreProgress(pending);gmMode=true;phase='play';modal='';
   run(.1);ensure(enemies[id].sakura?.left>0&&trip.flags.katanaWindow>0,'restored end settlement');
   const before=enemies[id].sakura.left,again=replay();
   init();restoreProgress(again);gmMode=true;phase='play';modal='';run(.05);
   eq(enemies[id].sakura.left,before,'no second payout')
  }
  return summary
 });
 console.log('P2 katana, chains, real contact, path, refunds, early/late counters, bleed, recovery',report)
});
