// node scripts/check-p3-spear.mjs — real expedition geometry, local isolated origin.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const results=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),{foe}=arena;
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  if(!career.unlockedWeapons.includes('spear'))career.unlockedWeapons.push('spear');
  const eq=(x,y,msg)=>ensure(JSON.stringify(x)===JSON.stringify(y),msg+' got '+JSON.stringify(x)+' expected '+JSON.stringify(y));
  const near=(x,y,msg)=>ensure(Math.abs(x-y)<1e-6,msg+' got '+x+' expected '+y);
  const report={seed:arena.seed,hz:[],mark:[],practice:[]},r=WR.spear;
  function setup(branch='A',level=3,weapon='spear'){
   p.gear.fill(null);p.gear[0]=arena.rollWeapon(weapon);
   career.weaponXp.spear=mastery.kills[level-1];career.weaponBranches.spear=branch;
   arena.reset();eq([currentWeapon(),weaponBranch(),weaponLevel()],['spear',branch,level],'loadout');
   return trip.flags
  }
  const hits=label=>gmCombat.hits.filter(o=>!label||o.label===label).reverse();
  const go=(k='heavy')=>{action(k,false,{len:0});ensure(p.act?.k===k,'start '+k);return p.act};
  const strikeNow=(k='heavy',i=0)=>{p.combo=i;setAttack(k,0);const a=p.act;playAction(a,a.total);return a};
  const start=()=>{keys.add('KeyK');const a=go();playAction(a,a.hitAt);return a};
  const finish=a=>{keys.delete('KeyK');playAction(a,.001);eq(a.spearPhase,'finish','release');playAction(a,a.total)};
  const timed=(a,d,dt)=>{while(d>1e-9){let frame=min(d,dt);playAction(a,frame);d-=frame}};
  const shot=(owner,x=9)=>{
   orbs=[{owner,x:p.x+x,y:p.y,v:10,a:PI,age:0,r:2}];hitstop=0;step(.001)
  };
  const block=fn=>{
   walls.push({x:p.x+43,y:p.y,r:6,kind:[...highCover][0]});
   try{fn()}finally{walls.pop()}
  };
  setup('A',1);
  const kit=[0,1,2,3].map(i=>weaponMove('spear',i));
  near(kit.slice(0,3).reduce((n,o)=>n+o.duration,0),.93/.95,'cycle');
  eq(kit.map(o=>o.shape),[1,2,2,1],'shapes');
  eq(kit.map(o=>[o.reach,o.advance,o.plant]),[[108,0,6],[110,0,4],[117,0,11],[138,0,23]],'planted reach');
  eq(kit.slice(1,3).map(o=>o.sector),[120,60],'sectors');
  for(const level of [1,3])for(const i of [0,1,2,3]){
   const f=setup('A',level),a={k:i===3?'heavy':'light',combo:i,weapon:'spear',a:0};
   const m=moveFor(a),tip=level===3?.58:.65;
   const contact=ratio=>weaponContact(a,{id:0},m,0,ratio,f);
   eq([contact(.3).operationMul,contact(.45).operationMul,contact(tip-1e-5).operationMul,contact(tip).operationMul],
    [i===1?1:.75,1,1,1.5],'inner and outer edges '+i);
   a.rangeBoost=.25;near(moveFor(a).reach,1.25*m.reach,'extended reach');
   if(i===1)eq(spearBand(a),98,'sweep base');
   if(i===3)near(m.mul,3.2*1.12,'independent thrust')
  }
  {
   const f=setup('A',1),nearby=foe(30),axis=foe(65),side=foe(48,48*depth);
   const sweep=strikeNow('light',1),rows=hits();
   eq(rows.map(q=>q.spearTip),['','距离','距离'],'per-enemy sweep');
   eq([f.spearMark.id,f.spearMark.layers],[axis.id,1],'one axis mark');
   near(axis.max-axis.hp,side.max-side.hp,'same tier');ensure(nearby.hp<nearby.max,'inner sweep');
   replay();ageWeaponState(f,sweep.total+.5);ensure(!f.spearMark,'link expires')
  }
  {
   setup('A',1);const e=foe(90);strikeNow();
   eq(hits()[0].spearTip,'距离','planted thrust');
   near(p.x-arena.start.x,0,'thrust keeps footing');
   setup('A',1);const v=foe(90);let a=go();playAction(a,a.hitAt*.4);v.x-=30;playAction(a,a.total);
   eq(hits()[0].spearTip,'','enemy moves in');
   setup('A',1);foe(90);a=go();p.x+=30;playAction(a,a.total);
   eq(hits()[0].spearTip,'','voluntary movement');
   setup();foe(80);block(()=>strikeNow());eq(hits().length,0,'wall blocks hit');
   setup();const q=foe(70);q.cast={k:'melee',a:PI};q.stun=0;
   strikeNow('light',2);ensure(q.stun>0&&!q.cast,'lift interrupts');
   setup();const king=foe(70);king.boss=true;king.phase=2;king.stun=0;
   strikeNow('light',2);ensure(king.hp<king.max&&!king.stun,'boss still takes damage')
  }
  for(const i of [0,1,2]){
   const f=setup(),target=foe(92);strikeNow('light',i);
   const floor=i===2?2:1;
   eq(f.spearMark.layers,floor,'earned mark');f.spearMark.left=.001;
   const a=go();ageWeaponState(f,1);replay();playAction(a,a.total);
   const hit=hits('贯穿')[0];
   eq([f.spearMark,hit.targetId,hit.spearChain],[undefined,target.id,floor],'locked on start');
   report.mark.push(hit.n)
  }
  {
   const f=setup(),target=foe(92);strikeNow('light',2);
   foe(35);foe(50);foe(69);foe(74);strikeNow();
   eq(hits('贯穿').map(h=>h.spearChain),[0,1,2,3,4],'order wins over mark');
   near(hits('贯穿').at(-1).spec,hits('贯穿')[0].spec+.6,'cap');
   setup();const first=foe(90);strikeNow('light',2);first.alive=false;foe(91);strikeNow();
   eq(hits('贯穿')[0].spearChain,0,'no transfer');
   setup();foe(90);strikeNow('light',0);held.add('guard');heroStep(.01);
   ensure(!trip.flags.spearMark,'guard clears link')
  }
  for(const perfect of [false,true]){
   const f=setup(),e=foe(80);f.spearTarget=e.id;
   p.act={k:'roll',age:0,total:.001,a:0,evaded:perfect};playAction(p.act,.001);
   p.link=.43;p.combo=0;
   const a=go('light'),m=moveFor(a);playAction(a,a.total);
   eq([a.combo,a.follow,a.spearPerfect,m.shape,m.width,m.reach,m.advance],[1,true,perfect,1,9,98,0],'retains sequence');
   near(hits()[0].mul,1.12*(perfect?1.5:1.25),'roll bonus');eq(f.spearMark.layers,2,'riposte mark')
  }
  for(const heldLight of [false,true]){
   const f=setup();foe(95);f.returnThrust=.5;
   const a=go();heroStep(a.hitAt+.001);
   ensure(a.spearLanded&&!canStart('light'),'wait for recovery');
   if(heldLight)keys.add('KeyJ');else press('light');
   heroStep(a.total*r.chainAt-a.age+.0001);heroStep(.001);
   eq([p.act.k,p.act.combo,p.act.follow],['light',1,false],'early sweep');
   ensure(!f.returnThrust,'single follow-up')
  }
  setup();let a=go();playAction(a,a.total*.8);
  ensure(!canStart('light'),'miss never opens sweep');
  {
   const f=setup('B'),one=foe(33),two=foe(45);a=start();
   eq([a.spearBeat,a.spearH,a.spearCounts[one.id],a.spearCounts[two.id]],[1,1,1,1],'one group');
   one.x+=160;two.x+=160;playAction(a,a.hitAt);eq(a.spearH,1,'empty beat');
   two.x-=160;playAction(a,a.hitAt);one.x-=160;const third=foe(89);
   finish(a);const sweep=hits('强力横扫');
   eq([a.spearBeat,a.spearH,sweep.length],[3,2,3],'two useful beats');
   eq(sweep.map(t=>t.spearTip),['','连中',''],'target-specific tip');
   near(sweep[0].spec,sweep[1].spec,'shared final bonus');
   near(sweep[0].spec,hits('旋枪')[0].spec+2*r.stepGain,'finisher only');
   ensure(third.vx>0&&!p.act,'outward push');
   report.group=sweep.map(h=>h.n)
  }
  for(const hz of [30,60,120,7]){
   setup('B');foe(44);a=start();
   timed(a,1,1/hz);near(a.spearSpent,(r.startCost+r.drain)*.94,'elapsed fee');
   eq(a.spearBeat,5,'fixed time beat count');finish(a);
   eq(hits('强力横扫').length,1,'one final');report.hz.push([hz,a.spearBeat,a.spearSpent])
  }
  {
   const f=setup('B');foe(30);a=start();
   playAction(a,a.total*.5);const prev=stat('speed');f.dashBoost=1;
   ensure(stat('speed')>prev,'speed fixture');const after=spearTiming().interval;
   playAction(a,after*.49);eq(a.spearBeat,1,'fraction retained');
   playAction(a,after*.02);eq(a.spearBeat,2,'half of faster beat');
   p.wait=0;const st=p.st;heroStep(.01);near(st-p.st,r.drain*.94*.01,'no natural recovery');
   const saved=p.st;restoreSt(3);restoreSt(12);restoreSt(7);near(p.st-saved,r.refundCap,'limited rebates');
   const remaining=p.st;modal='pause';step(.1);modal='';near(p.st,remaining,'paused');
   p.st=1;action('roll',false,{len:0});ensure(a===p.act&&heavyHeld(),'failed cancel');
   p.st=80;action('roll',false,{len:0});ensure(p.act.k==='roll'&&!heavyHeld()&&!hits('强力横扫').length,'roll consumes hold')
  }
  {
   setup('B');foe(32);a=start();playAction(a,1.55);
   eq(a.spearH,r.hCap,'cap');const added=foe(50);playAction(a,2*a.total);
   eq(a.spearCounts[added.id],2,'new target after cap');
   resetInput('blur');ensure(!p.act&&!hits('强力横扫').length,'lost input');
   setup('B');foe(42);a=start();trip.flags.pMicroCC=.2;heroStep(.01);
   ensure(!p.act&&!heavyHeld(),'hard interruption');
   setup('B');foe(36);a=start();ensure(canStart('dash'),'hold can cancel into skill');
   action('dash',false,{len:1,angle:0});ensure(p.act.k==='dash'&&!heavyHeld(),'skill consumed')
  }
  {
   setup('B');foe(43);p.st=heavyStaminaCost();keys.add('KeyK');a=go();playAction(a,1);
   eq([p.st,a.spearBeat,hits('强力横扫').length,heavyHeld()],[0,1,1,false],'last point buys opener and sweep');
   setup('B');foe(46);a=start();p.st=r.drain*.94*a.total;playAction(a,a.total);
   eq([a.spearPhase,a.spearBeat,p.st,p.exhaust],['finish',2,0,true],'paid final tick');
   restoreSt(6);playAction(a,1);ensure(!p.act&&hits('强力横扫').length===1,'no restart from refund');
   setup('B');foe(49);a=go();playAction(a,1);
   eq([a.spearBeat,a.spearH,hits('强力横扫').length],[1,1,1],'short tap');
   near(a.spearSpent,9.4,'tap cost')
  }
  {
   setup('B');const gun=foe(135);a=start();block(()=>shot(gun));
   eq([a.spearDeflect,a.spearH,gun.hp===gun.max,orbs.length],[true,0,true,0],'blocked owner');
   const incoming=foe(90);finish(a);eq(hits('强力横扫')[0].spearTip,'拦弹','late enemy');
   setup('B');const gun2=foe(126);a=start();shot(gun2);
   ensure(gun2.hp<gun2.max&&a.spearH===0&&hits('长枪弹返')[0].type==='extra','return only');
   setup('B');const gun3=foe(129);a=go();playAction(a,a.total+.16);shot(gun3);
   ensure(!a.spearDeflect&&gun3.hp<gun3.max,'intercept after final has no retroactive tip')
  }
  {
   setup('B');const e=foe(30);e.boss=true;e.phaseLock=1;a=start();eq(a.spearH,0,'immune');
   e.phaseLock=0;e.phase=2;e.hp=1;e.boss=false;playAction(a,a.total);
   eq(a.spearH,1,'kill counts');
   const f=setup('B',5,'spinePike');foe(46);f.empowerSpear=4;
   a=start();playAction(a,a.total);
   eq(hits('锋芒').length,0,'no early flame');near(hits()[0].mul,r.spinBase*r.spinMul*1.1,'empower respects coefficient');
   delete f.empowerSpear;finish(a);
   eq(hits('锋芒').length,1,'one flame');near(hits('锋芒')[0].mul,r.flameMul,'independent flame');
   near(hits('强力横扫')[0].spec,hits('旋枪')[0].spec+2*r.masterGain,'master gain');
   eq(affinity('spinePike',{key:'slag'})[1],'weaponDmg','new forge');ensure(!affinity('spinePike',{key:'ingot'}),'wrong material');
   setup('A',3,'spinePike');foe(83);strikeNow();eq(hits('锋芒').length,1,'one thrust flame')
  }
  for(const hold of [0,1,2,-1]){
   setup('B');const st=p.st;resetDummy();dummy.spearMulti=true;dummy.spearHold=hold;
   dummyHit('heavy');const q=dummy.spearReport;
   eq(q.beats,1+Math.floor((hold<0?(st-9.4)/(r.drain*.94):hold)/r.interval),'practice duration');
   eq(q.rows.length,2*(q.beats+1),'both targets');eq(p.st,st,'practice costs isolated');
   report.practice.push([hold,q.beats,q.h,q.paid])
  }
  {
   setup();resetDummy();dummy.distance=1;dummy.spearPush=true;dummyHit('heavy');
   const row=dummy.spearReport.rows[0];
   ensure(row.damage>0&&row.projected>kit[3].reach+5,'thrust projects the push past the extended reach');
   dummyHit('heavy');const again=dummy.spearReport.rows[0];
   near(again.distance,row.projected,'push persists between strikes');eq(again.damage,0,'pushed beyond reach');
   const f=setup('B');foe(50);
   bonus.drum=4;f.drum=true;f.sniperStance=2;f.rangeBoost=1;f.bloodHeavy=1;
   const t=spearTiming();keys.add('KeyK');a=go();
   near(a.paid,0,'free start');near(a.hitAt,t.start,'first only wind');
   near(moveFor(a).reach,r.spinRadius*1.25,'extended reach');
   playAction(a,a.hitAt);near(a.hitAt,r.interval,'boost does not change interval');
   playAction(a,a.total);near(a.spearSpent,r.interval*t.drain,'waiver does not cover hold');
   keys.delete('KeyK');playAction(a,.001);near(moveFor(a).reach,r.finishRadius*1.25,'extended finisher');
   playAction(a,a.total);const two=hits('旋枪'),end=hits('强力横扫')[0];
   ensure(two[0].gen>two[1].gen&&end.gen===two[0].gen,'first and final buffs');
   ensure(two[0].pierce>two[1].pierce&&end.pierce>two[0].pierce,'sniper and tip');
   delete bonus.drum
  }
  return report
 });
 console.log('P3 spear mechanics',JSON.stringify(results))
});
