// Run with playwright-core available on NODE_PATH. All browser requests use local assets.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-c1.invalid';
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const report=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  init();pendingStoryQueue=[];dialogueState=null;
  startExpedition();gmMode=true;phase='play';modal='';const summary={};
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const advance=seconds=>{
   while(seconds>1e-7){hitstop=0;const dt=Math.min(.02,seconds);step(dt);seconds-=dt}
  };
  const trace=name=>gmCombat.hits.filter(h=>h.label===name);
  const types=t=>gmCombat.hits.filter(h=>h.type===t);
  function prepare(id,g='A',rank=3){
   enemies=[];walls=[];relief.fill(LAND);fx=[];labels=[];particles=[];orbs=[];drops=[];stains=[];dummy=null;
   trip.flags={};career.skills=newSkillState();p.gear.fill(null);gmCombatReset();gmCombat.crit='off';mouse.aim=false;
   resetHero(W/2,341);Object.assign(p,{hp:78,st:12,face:1,combo:0,wait:30,inv:0,cd:{}});
   const sk=skillDefs[id],s=career.skills;
   s.equipped[sk.slot]=id;s.owned[id]=rank;if(rank>=2)s.glyphs[id]=g;
   updateZone()
  }
  function foe(x,y=0){
   const e=spawn('bone',p.x+x,p.y+y);
   return Object.assign(e,{hp:1e5,max:1e5,baseR:0,face:-1,delay:0,r:6,alive:true,stun:45,speed:0})
  }
  function cast(k){setAttack(k,0);save();advance(.03);render();save()}
  prepare('dash');foe(42);foe(105);const x=p.x;
  cast('dash');advance(.26);
  check(canWindLunge('dash')&&p.cd.dash>0&&trace('技能 Q').length===2,'lunge unlock');
  eq(p.x-x,122,'dash reach');const cd=p.cd.dash;
  press('dash');advance(.3);
  check(!canWindLunge('dash')&&p.cd.dash<cd&&Math.abs(Math.abs(p.x-x-122)-76)<1e-6,'free single follow-up');
  prepare('dash','B');foe(84);foe(198);const edge=foe(284),missed=foe(320);
  cast('dash');advance(.1);save();render();advance(.35);
  eq(p.x,x,'stationary Q');eq(trace('技能 Q').length,2,'wave passes through');eq(missed.hp,missed.max,'wave stops');
  check(edge.hp<edge.max&&trace('风刃爆裂').some(h=>h.type==='extra'),'wave endpoint explosion');
  check(!canWindLunge('dash'),'B cannot chain');
  prepare('dash','B');
  const guarded=foe(70),open=foe(112);
  guarded.cast={k:'bastion'};castSkyWave({a:0,skRank:3});
  const wave=fx.find(f=>f.k==='glyphWave');
  wave.age=wave.d*.6;stepSkyWave(wave);
  check(guarded.hp<guarded.max&&guarded.hp===open.hp,'wave bypasses frontal shield');
  prepare('shadowStep');gmCombat.crit='auto';let e=foe(55);cast('dash');advance(.28);
  check(trace('技能 Q')[0].crit&&e.glyphBreak===.1&&e.bleed>0,'shadow guaranteed crit');
  prepare('shadowStep','B',2);e=foe(40);p.cd.roll=5;cast('dash');advance(2);
  check(trace('影分身引爆').length===1&&p.cd.roll===0,'shadow detonation');
  prepare('shieldCharge');e=foe(110);cast('dash');advance(.38);
  check(trip.flags.shield>0&&trace('破盾波').length===1&&e.vuln>0,'shield');
  const shield=trip.flags.shield;hurt(50,PI,e);
  eq(trace('圣盾反震')[0].base,shield*2.2,'recoil amount');advance(4.1);
  eq(trace('圣盾反震').length,1,'recoil cannot trigger twice');
  prepare('shieldCharge');foe(120);cast('dash');advance(4.1);eq(trace('圣盾反震').length,1,'ward expired');
  prepare('shieldCharge','B');e=foe(-45);cast('dash');advance(.3);
  eq(p.x,x,'stationary shield');check(e.hp<e.max&&trip.flags.mountainWall>0,'shield slam');
  p.guard=true;p.parryTime=.2;p.inv=0;p.st=0;hurt(10,0,e);eq(p.st,40,'parry +15');
  prepare('wheel');e=foe(30);cast('wheel');advance(.24);save();
  check(fx.some(f=>f.k==='lavaRing'&&f.d===6),'lava life');
  eq(resolveHit(e,1,'dot',null).trace.spec,1.25,'burn bonus in ring');
  e.x+=300;eq(resolveHit(e,1,'dot',null).trace.spec,1,'normal DOT outside');
  prepare('wheel','B');const near=foe(-30);e=foe(180);cast('wheel');advance(.2);save();render();advance(.4);
  check(e.burn>0&&near.hp===near.max,'ranged wheel');
  prepare('bloodCleave');gmCombat.crit='auto';p.hp=40;e=foe(0,45);cast('wheel');advance(.24);
  check(trace('技能 E')[0]?.crit&&p.hp>40,'wide fan guaranteed crit and leech');
  prepare('bloodCleave','B');e=foe(50);Object.assign(e,{bleed:3,bleedPower:.2,bleedTick:.5,bleedStacks:3});
  const hp=p.hp;cast('wheel');advance(.25);check(e.bleed===0&&p.hp>=hp,'blood detonation');eq(trace('血祭引爆')[0].mul,3.6,'all bleed stacks');
  prepare('thunderChain');foe(45);cast('wheel');advance(.3);eq(trace('高压雷网').length,3,'lightning strikes');
  prepare('thunderChain','B');e=foe(172);const far=foe(248);
  cast('wheel');advance(.22);check(far.x>x+130&&far.x<x+208&&far.shock>0,'pull to anchor');
  prepare('star');e=foe(60);cast('star');advance(.59);save();advance(1.4);
  eq(trace('极寒永冻').length,3,'triple ice');check(fx.some(f=>f.k==='frostZone'&&f.d===5),'frost duration');
  prepare('star','B');e=foe(54);cast('star');advance(1.7);
  check(e.iceBreak===.15&&types('extra').length===0,'ice piercer');
  eq(trace('技能 R')[0].mul,5.6,'ice damage');
  for(const g of ['A','B']){
   prepare('astralBarrage',g);p.cd.dash=p.cd.wheel=10;foe(110);cast('star');advance(1.1);save();advance(g==='A'?1.2:5);
   eq(trace('技能 R').length,g==='A'?10:12,'astral sword count');
   eq(trace('星剑爆裂').length,g==='A'?3:4,'astral extra count');
   if(g==='B'){eq(p.st,36,'orbital stamina');check(p.cd.wheel<2.4&&p.cd.dash<2.4,'orbital cooldown')}
  }
  prepare('bloodDomain');foe(32);const before=stat();cast('star');
  eq(stat('armor')-before.armor,.15,'immortal armor');eq(stat('leech'),.12,'immortal leech');gainShield(20);eq(trip.flags.shield,30,'immortal shield');
  prepare('bloodDomain','B');e=foe(56);cast('star');
  eq(e.hp,e.max,'overload no shock');eq(stat('speed'),1.35,'overload speed');eq(stat('magic'),1.25,'overload arcane');eq(stat('extraDmg'),1.25,'overload extra');
  summary.legacyGlyphs=18;
  for(const id of Object.keys(skillDefs))for(const g of ['A','B']){
   prepare(id,g);const slot=skillDefs[id].slot,z=foe(72);
   cast(slot);advance(.1);render();save();advance(.24);save();
   const digest=()=>JSON.stringify([p,z,trip.flags,fx.length]);const before=digest();
   resetDummy();check(dummyHit(slot),'dummy skill '+id);
   dummyHit('light');dummyHit('heavy');
   for(let i=0;i<150;i++)stepDummy(.05);
   check(Number.isFinite(dummy.dmg)&&dummy.dmg>0&&dummy.hits<100,id+' dummy');
   check(before===digest(),id+' training leaked to field');
   if(id==='mirrorEcho')eq(trace('镜影复刻').filter(t=>t.training).length,g==='A'?4:2,'dummy mirror');
  }
  summary.dummyVariants=24;
  prepare('dash','B');career.skills.owned.mirrorEcho=3;career.skills.glyphs.mirrorEcho='A';career.skills.equipped.star='mirrorEcho';
  e=foe(66);setAttack('star',0);advance(.7);setAttack('dash',0);advance(.45);
  eq(trace('镜影复刻').length,2,'wave echoed exactly once per shadow');
  summary.extraEchoes=2;
  prepare('bloodDomain','B');home=true;trip.flags.flameTonic=12;
  cast('star');advance(6.2);
  check(!trip.flags.bloodOverload&&trip.flags.flameTonic===12,'camp practice timers');
  return summary
 });
 assert.deepEqual(errors,[]);console.log('C-1 field, dummy and effect snapshots',report)
}finally{await browser.close()}
