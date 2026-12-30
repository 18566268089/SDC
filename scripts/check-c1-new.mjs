// Run with playwright-core available on NODE_PATH. All browser requests use local assets.
import {createRequire} from 'node:module';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';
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
 await page.evaluate(installWeaponFixture);
 const report=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial();gmMode=true;phase='play';modal='';const summary={};
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const trace=name=>gmCombat.hits.filter(h=>h.label===name);
  const tick=(dt)=>{
   while(dt>1e-8){hitstop=0;const d=min(.025,dt);step(d);dt-=d}
  };
  function learn(id,rank,glyph){
   const vs=career.skills,slot=skillDefs[id].slot;
   vs.owned[id]=rank;vs.equipped[slot]=id;
   if(rank>=2)vs.glyphs[id]=glyph;
   else delete vs.glyphs[id]
  }
  function setup(id,rank=1,glyph='A'){
   // Flatten the test arena so tree placement cannot change the measured distances.
   arena.reset();walls=[];relief.fill(LAND);drops=[];
   career.skills=newSkillState();p.gear.fill(null);trip.flags={};
   gmCombatReset();gmCombat.crit='off';
   resetHero(arena.start.x+120,arena.start.y);Object.assign(p,{hp:60,st:32,face:1,combo:0,wait:30,inv:0,cd:{}});
   learn(id,rank,glyph);mouse.aim=false;updateZone()
  }
  function foe(x,y=0){
   const e=spawn('bone',p.x+x,p.y+y);
   Object.assign(e,{hp:100000,max:100000,baseR:0,face:-1,delay:0,r:5,alive:true,stun:50});
   return e
  }
  setup('backstepTrap');let x=p.x;
  setAttack('dash',0);eq(p.inv,.22,'backstep invulnerability');tick(.1);save();
  tick(.13);eq(x-p.x,110,'backstep distance');eq(p.inv,0,'iframes end');
  tick(1.24);check(fx.some(f=>f.k==='iceMine'),'mine timed out early');tick(.04);
  check(!fx.some(f=>f.k==='iceMine'),'mine did not expire');
  setup('backstepTrap');let e=foe(49);setAttack('dash',0);tick(.01);
  const baseMine=trace('霜影冰雷')[0];eq(baseMine.mul,skillDefs.backstepTrap.mul,'base ice mine');
  check(baseMine.type==='extra'&&e.frostSlow>2.4&&e.trapSlow>2.4,'frost slow');
  setup('backstepTrap',2,'A');setAttack('dash',0);tick(.23);
  const mines=fx.filter(f=>f.k==='iceMine');eq(mines.length,3,'mine count');
  eq(mines[0].x-mines[1].x,110/3,'mine spacing');eq(mines[1].x-mines[2].x,110/3,'mine spacing');
  render();save();e=foe(mines[2].x-p.x-12);
  tick(.01);eq(trace('霜影冰雷')[0].mul,.85,'small ice mine');eq(e.glyphBreak,.1,'extra break');
  check(e.glyphBreakTime>3.95,'break duration');eq(p.st,32+GR.backstepTrap.stamina,'mine stamina');
  setup('backstepTrap',3,'B');e=foe(30);setAttack('dash',0);const cd=p.cd.dash;
  hurt(5,0,e);hurt(5,0,e);eq(p.cd.dash,cd*.5,'single dodge refund');tick(.23);
  check(trip.flags.sniperStance>2.95,'sniper on landing');save();
  setAttack('heavy',0);const heavy=p.act;
  check(heavy.sniper&&!trip.flags.sniperStance,'sniper consumption');
  eq(weaponContact(heavy,e,moveFor(heavy),0,.5,trip.flags).pierce,.25,'sniper pierce');
  check(heavy.swordTier===1&&!trip.flags.swordPower,'perfect backstep grants one thrust');
  setAttack('heavy',0);eq(heavy.total*(1+GR.sniperStance.speed),p.act.total-p.act.hitAt*(1-WR.sword.lead),'sniper thrust speed');
  p.gear[0]=loot('axe',0);setAttack('heavy',0);const rate=p.act.chargeRate;
  trip.flags.sniperStance=1;setAttack('heavy',0);eq(p.act.chargeRate,rate*(1+GR.sniperStance.speed),'sniper axe charge');
  summary.backstep={spacing:Math.round((mines[0].x-mines[1].x)*100)/100,mines:mines.length,iframes:.22};
  setup('plagueNova',2,'A');foe(-22);setAttack('wheel',0);
  eq(fx.find(f=>f.k==='plagueField').x,p.x+180,'empty forward cone reaches maximum range');
  setup('plagueNova');e=foe(146);e.burn=2;e.bleed=2;e.bleedStacks=2;
  setAttack('wheel',0);const impact=gmCombat.hits.at(-1);
  check(impact.type==='arcane'&&impact.mul===1.8,'plague arcane impact');
  eq(trace('灾阵引爆').length,6,'2 ticks per active status');
  check(fx.some(f=>f.k==='plagueField'&&f.skRank===1)&&e.poison===GR.plagueNova.poison&&!e.plagueSlow,'rank I field with poison and no slow');
  setup('plagueNova',2,'A');e=foe(145);const q=foe(220);
  setAttack('wheel',0);const field=fx.find(f=>f.k==='plagueField');
  eq(field.x,p.x+145,'plague location');eq(field.r,110,'plague radius');
  check(e.plagueSlow>0,'slow');e.burn=4;e.bleed=3;e.bleedStacks=2;defeat(e);
  eq(field.d,GR.plagueNova.life+GR.plagueSpread.extension,'plague extension');eq(q.burn,4*GR.plagueSpread.carry,'spread burn');eq(q.bleed,3*GR.plagueSpread.carry,'spread bleed');
  eq(q.bleedStacks,2,'preserved stacks');
  for(let i=0;i<4;i++)defeat(foe(145));
  eq(field.d,GR.plagueNova.life+GR.plagueSpread.cap,'plague cap');render();save();
  setup('plagueNova',3,'B');e=foe(130);e.burn=2;e.bleed=2;e.tentacle=2;e.tentaclePower=.7;
  markKnife(e,2,false);setAttack('wheel',0);
  eq(trace('灾阵引爆').length,12,'3 ticks each, 4 status types');
  check(trace('灾阵引爆').every(h=>h.type==='extra'),'no recursive plague hits');
  eq(p.cd.wheel,7.2-GR.plagueNova.refund*4,'unique status reduction');
  const hp=p.hp,st=p.st;updateEnemyStatuses(e,.5);
  const ticks=gmCombat.hits.filter(t=>t.type==='dot').length;
  eq(ticks,4,'four drain ticks');eq(p.hp-hp,ticks*stat('hp')*GR.abyssDrain.hp,'drain HP');eq(p.st-st,ticks*GR.abyssDrain.stamina,'drain stamina');
  eq(plagueMinionRate(),1+GR.abyssDrain.speed,'minion speed hook');
  const bleed=consumeBleed(e);check(bleed>0&&!e.bleed&&!e.knifeMarks,'consume bleed');
  eq(consumeBleed(e),0,'no double bleed');save();
  summary.plague={statusHits:trace('灾阵引爆').length,fieldDuration:field.d,hp:p.hp-hp,st:p.st-st};
  setup('mirrorEcho');e=foe(35);setAttack('star',0);
  eq(activeMirror().d,7,'mirror duration');
  setAttack('light',0);strike(p.act);tick(.119);eq(trace('镜影复刻').length,0,'echo delay');
  render();save();tick(.002);eq(trace('镜影复刻').length,1,'single echo');
  eq(trace('镜影复刻')[0].mul,.45,'single multiplier');tick(.3);
  eq(trace('镜影复刻').length,1,'extra did not re-trigger');
  setup('mirrorEcho',2,'A');e=foe(35);const base=stat('move');
  setAttack('star',0);eq(stat('move')-base,GR.mirrorEcho.speed,'mirror movement');eq(activeMirror().d,4.5,'twin duration');
  setAttack('heavy',0);strike(p.act);render();save();tick(.125);
  eq(trace('镜影复刻').length,2,'twin echo');
  check(trace('镜影复刻').every(h=>h.mul===.38&&h.type==='extra'),'twin power');
  setup('mirrorEcho');e=foe(40);p.gear[0]=loot('sword',1);
  trip.flags.swordPower=1;setAttack('star',0);setAttack('heavy',0);
  check(p.act.follow,'sword counter active');strike(p.act);save();tick(.14);
  eq(trace('镜影复刻').length,1,'derived strike copied once');
  setup('mirrorEcho');learn('wheel',2,'B');e=foe(142);
  setAttack('star',0);setAttack('wheel',0);strike(p.act);save();tick(.14);
  eq(trace('镜影复刻').length,1,'meteor fire copied at launch');
  tick(.42);eq(trace('镜影复刻').length,1,'meteor impact did not retrigger mirror');
  setup('mirrorEcho',3,'B');e=foe(35);
  p.gear[0]=loot('sword',1);p.gear[0].mods=[{...makeAffixObj('breakDef',1,0),native:true}];syncLegacyMods(p.gear[0]);
  gmCombat.crit='on';setAttack('star',0);setAttack('light',0);strike(p.act);
  e.breakDefTime=e.breakDefVal=0;
  tick(.13);const echo=trace('镜影复刻')[0];
  check(e.shock>0||e.burn>0||e.poison>0,'element effect');
  eq(echo.critMul,stat('critDmg')+.25,'echo critical bonus');
  eq(e.breakDefVal,stat('breakDef'),'echo break');check(e.breakDefVal>0,'echo applied break');
  const before=p.st;press('star');eq(trace('镜影破碎')[0].mul,2.4,'recast burst');
  eq(p.st-before,25,'burst stamina');check(!activeMirror()&&!trip.flags.mirrorSpeed,'recast cleanup');save();
  setup('mirrorEcho',3,'A');learn('dash',2,'B');e=foe(142);
  setAttack('star',0);setAttack('dash',0);tick(.06);render();
  const during=save();check(during.effects.some(f=>f.k==='mirrorBolt'),'save contains pending bolt');
  const invalid=structuredClone(during);invalid.effects.find(f=>f.k==='mirrorBolt').width=-1;
  let rejected=false;
  try{decodeProgress(JSON.stringify(invalid))}catch{rejected=true}
  check(rejected,'invalid echo shape was not rejected');
  restoreProgress(during);modal='';phase='play';walls=[];relief.fill(LAND);
  tick(.26);eq(trace('镜影复刻').length,2,'projectile copied exactly twice');
  const near=foe(30);tick(4.3);
  check(!activeMirror()&&!trip.flags.mirrorSpeed,'expiry cleanup');
  eq(trace('镜影破碎').length,1,'automatic expiry');
  check(near.hp<near.max,'expired burst hit');save();
  summary.mirror={single:.45,twin:.38,projectile:trace('镜影复刻').length,expiry:trace('镜影破碎').length};
  return summary
 });
 assert.deepEqual(errors,[]);
 console.log('C-1 field skills, six glyphs, effects and save round-trips',report)
}finally{await browser.close()}
