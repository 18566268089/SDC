// Run from SDC-pages with playwright-core on NODE_PATH. Uses a fresh, offline browser profile.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-melee.invalid';
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 await page.evaluate(installWeaponFixture);
 const report=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),nativeWalls=walls.slice();
  gmMode=true;phase='play';modal='';
  const hammer='tollHammer',scythe='moonScythe',summary={};
  for(const w of [hammer,scythe])if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const trace=name=>gmCombat.hits.filter(h=>h.label===name);
  const fields=k=>fx.filter(f=>f.k===k);
  function tick(seconds){
   while(seconds>1e-8){hitstop=0;const dt=min(.01,seconds);step(dt);seconds-=dt}
  }
  function setup(w,b='A',level=1){
   phase='play';modal=null;
   walls=nativeWalls.slice();orbs=[];drops=[];stains=[];
   career.skills=newSkillState();p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);
   career.weaponXp[w]=mastery.kills[level-1];career.weaponBranches[w]=b;
   arena.reset();
   check(currentWeapon()===w&&weaponBranch()===b,'equip '+w+' '+b)
  }
  function foe(x,attrs={},type='bone'){
   const e=spawn(type,p.x+x,p.y);
   return Object.assign(e,{hp:100000,max:100000,baseR:0,face:-1,delay:0,r:6,alive:true,stun:0,speed:0,wait:50},attrs)
  }
  function swing(kind='heavy',combo=0){
   p.combo=combo;setAttack(kind,0);
   const a=p.act;tick(a.hitAt+.001);
   check(a.hit,'no contact frame '+kind);
   return a
  }
  function rejects(s){
   try{decodeProgress(JSON.stringify(s))}catch{return true}
   return false
  }
  function resume(){
   const snapshot=save();
   init();restoreProgress(snapshot);modal=null;phase='play';
   gmMode=true;gmCombatReset();gmCombat.crit='off'
  }
  setup(hammer);const shield=foe(53,{baseR:.5},'knight');
  for(let i=0;i<3;i++){
   const a=swing('light',i);
   eq(moveFor(a).shape,1,'hammer light rectangle');
   check(trace('轻击')[0].broken>=.4,'shield break')
  }
  setup(hammer);
  const poise=foe(50,{boss:true});
  p.gear[0].mods=[{...makeAffixObj('speed',1,0),native:true}];syncLegacyMods(p.gear[0]);
  const speed=affix('speed');check(speed>0,'speed fixture');
  eq(stat('speed'),1+speed/2,'heavy weapon speed');
  const knock={k:'light',combo:0,weapon:hammer,branch:'A',motion:comboNames[0],a:0,face:1};
  poise.cast={k:'slam'};strike(knock);eq(poise.axePoise,1+speed/2,'remaining speed becomes poise');
  setup(hammer);
  const wall=foe(50);walls.push({x:p.x+150,y:p.y,r:12});swing();tick(.04);render();
  const flight=save();flight.effects.find(f=>f.k==='tollFlight').target=9999;
  check(rejects(flight),'reject unknown flying enemy');
  tick(.16);check(wall.x<p.x+134&&wall.x>p.x+120&&wall.stun>0,'stops on front of pillar');
  const hit=trace('撞墙粉碎')[0];check(hit?.type==='extra','wall damage');
  check(stat('breakDef')>0,'nonzero break');
  eq(hit.spec,stat('extraDmg')+stat('breakDef')*2.2,'hammer conversion');
  summary.wall=hit.n;
  const baselineStun=wall.stun;
  setup(hammer,'A',5);const master=foe(50);walls.push({x:p.x+150,y:p.y,r:12});swing();tick(.2);
  eq(master.stun-baselineStun,.5,'master wall stun');
  function travel(level){
   setup(hammer,'A',level);const e=foe(50),from=e.x;
   swing();tick(.41);check(!trace('撞墙粉碎').length,'no impact in open terrain');return e.x-from
  }
  eq(travel(3)/travel(1),1.2,'Lv3 flight distance');
  setup(hammer);foe(50);const other=foe(117);foe(188);swing();tick(.34);
  const chain=trace('撞敌粉碎');check(chain.length>=4&&chain[0].mul>chain.at(-1).mul,'progressive bowling collisions');
  check(other.stun>0,'impact stun');
  setup(hammer);foe(50,{boss:true});swing();save();tick(1.2);
  eq(trace('丧钟余震').length,3,'three waves');summary.waves=3;
  setup(hammer);foe(45,{elite:true,unstoppable:3});swing();tick(1.1);
  eq(trace('丧钟余震').length,3,'unstoppable waves');
  setup(hammer,'B');foe(-88);swing();tick(1.2);
  eq(trace('丧钟余震').length,5,'radial B');check(trip.flags.shield>0,'shield conversion');
  setup(hammer);const behind=foe(-45);p.guard=true;hurt(10,PI,behind);eq(trip.flags.tollWindow,1.5,'block window');
  const counter=swing();check(counter.follow&&counter.hitAt<=.05&&behind.stun>0,'instant counter');
  tick(.6);eq(trace('丧钟余震').length,1,'counter wave');
  setup(hammer,'A',3);p.guard=true;p.parryTime=.15;hurt(10,PI,foe(55));eq(trip.flags.tollWindow,1.65,'Lv2 extra window');
  tick(1.66);check(!swing().follow,'expired window');
  setup(hammer);foe(40,{boss:true});
  effect('mirrorCast',p,4,{skRank:1,glyph:''});swing();tick(.24);
  eq(trace('丧钟余震').length,1,'first delayed pulse');eq(trace('镜影复刻').length,1,'only one mirrored attack');
  resume();tick(.55);
  eq(trace('丧钟余震').length,2,'resume only outstanding pulses');
  setup(scythe);const cut=foe(84);
  for(let i=0;i<3;i++){
   const m=moveFor(swing('light',i));
   eq(m.reach,95,'scythe reach');eq(m.arc*360/PI,130,'fan')
  }
  tick(.52);check(cut.bleed>0&&trace('流血')[0]?.type==='dot'&&range(p,cut)<65,'finisher bleed + pull');
  eq(cut.bleedPower,WR.moonScythe.bleed*(1+stat('leech')*12),'leech to bleed');
  setup(scythe);const archer=foe(145,{},'archer'),far=foe(168);
  const cast=swing();eq(moveFor(cast).reach,180,'hook reach');render();save();
  const before=p.st;check(!action('heavy',false,{len:0})&&p.st===before,'cooldown before stamina');
  tick(.25);check(range(p,archer)<60&&archer.stun>0&&far.hp===far.max,'single pull nearest');
  setup(scythe);const protectedByWall=foe(130);walls.push({x:p.x+70,y:p.y,r:9});
  swing();tick(.24);eq(protectedByWall.hp,protectedByWall.max,'no hook through pillars');
  setup(scythe,'A',3);const boss=foe(201,{boss:true}),oldX=p.x;
  eq(moveFor(swing()).reach,210,'Lv3 hook reach');tick(.05);render();save();tick(.22);
  check(p.x>oldX+120&&boss.x===oldX+201&&trace('旋镰斩').length===1,'boss leap + spin');
  summary.leap=p.x-oldX;
  setup(scythe,'B');const weak=foe(54,{hp:29000});p.st=10;p.hp=30;
  swing('light');eq(p.st,22,'execute stamina');check(p.hp>=30+round(stat('hp')*.04),'execute heal');
  const execute=trace('收割斩杀')[0];check(execute?.type==='extra','execute type');
  check(stat('leech')>0,'nonzero leech');
  eq(execute.spec,stat('extraDmg')+stat('leech')*12,'leech to execute');
  swing('light');eq(trace('收割斩杀').length,1,'per-target cooldown');
  foe(45,{hp:29000});swing('light');eq(trace('收割斩杀').length,2,'other target independent');
  tick(1.21);check(!(weak.reapCd>0),'cooldown expired');
  // Low-health bosses have already crossed the phase transition and its immunity window.
  setup(scythe,'B');foe(46,{hp:30000});foe(68,{boss:true,phase:2,hp:18000});swing('light');
  eq(trace('收割斩杀').length,0,'strict threshold');
  setup(scythe,'B',5);foe(45,{hp:34000});foe(70,{boss:true,phase:2,hp:21000});swing('light');
  eq(trace('收割斩杀').length,2,'Lv5 higher threshold');
  setup(scythe,'A');foe(50,{hp:31000});swing('light');
  check(trace('收割斩杀')[0]?.mul>execute.mul,'A higher threshold and extra multiplier');
  setup(scythe,'A');foe(55,{hp:1});swing();check(!trip.flags.hookCd&&trip.flags.scytheHaste>0,'kill resets and hastes');
  setup(scythe,'B');const tether=foe(138);p.hp=35;p.inv=10;swing();tick(.6);save();render();
  const drainStart=p.hp;tick(1.2);check(p.hp>drainStart&&tether.bleedStacks>=3,'stacking blood tether');
  tick(2.21);eq(fields('moonBlood').length,0,'four seconds');
  setup(scythe);action('roll',false,{len:0});hurt(10,PI,foe(-150));
  eq(trip.flags.scytheWindow,.6,'dodge window');tick(.29);
  const follow=foe(91);check(swing('light').follow&&follow.bleed>0&&range(p,follow)<68,'dodge hook');
  check(consumeBleed(follow)>0&&follow.bleedStacks===0,'blood cleave consumes the same bleed');
  setup(scythe,'B');const reap=foe(155,{boss:true,phase:2,hp:17500});swing();tick(.05);
  const invalid=save();invalid.level.enemies[reap.id].reapCd=2;check(rejects(invalid),'invalid execution timer');
  resume();tick(.56);
  eq(trace('收割斩杀').length,0,'restored hook cannot execute twice');
  eq(trace('旋镰斩').length,1,'restored hook finishes');
  check(enemies[reap.id].bleedStacks>0&&fields('moonBlood').length===1,'restored blood tether');
  resetWeaponState();check(!fields('moonBlood').length&&!trip.flags.hookCd,'cleanup on swap');
  for(const w of [hammer,scythe])for(const branch of ['A','B']){
   setup(w,branch);resetDummy();const flags=JSON.stringify(trip.flags),hp=p.hp,st=p.st;
   if(w===hammer){dummyHit('parry');dummyHit('heavy');check(dummy.anim.follow,'dummy guard')}
   else{dummyHit('evade');dummyHit('light');check(dummy.anim.follow,'dummy dodge');dummyHit('heavy')}
   for(let i=0;i<120;i++)stepDummy(.02);
   check(dummy.dummyStats.weapon>0&&dummy.dummyStats[w===hammer?'extra':'dot']>0,'training '+w+branch);
   check(JSON.stringify(trip.flags)===flags&&hp===p.hp&&st===p.st&&!fx.some(f=>melee3Effects.has(f.k)),'training leaked');
   check(dummyWeaponInfo()&&dummyControls(),'dummy tips')
   gmCombatReset();gmCombat.crit='off';gmCombatSample(true);
   const example=trace(w===hammer?'丧钟余震':'收割斩杀');
   check(example.length>0&&example.every(h=>h.type==='extra'&&h.training),'GM sample '+w+branch);
   if(w===hammer&&branch==='A'){
    resetDummy();dummyHit('tollTarget');dummyHit('heavy');stepDummy(.4);
    eq(trace('撞墙粉碎').length,1,'training wall')
   }
  }
  summary.training=4;return summary
 });
 assert.deepEqual(errors,[]);console.log('C3 melee',report)
}finally{await browser.close()}
