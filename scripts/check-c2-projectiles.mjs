// Run with playwright-core on NODE_PATH. Exercise the actual combat loop in an isolated offline profile.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],root=resolve('docs'),origin='https://sdc-c2-projectiles.invalid';
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 const local=route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 };
 await page.route('**/*',local);
 await page.goto(origin+'/index.html');
 const result=await page.evaluate(()=>{
  const check=(pass,msg)=>{if(!pass)throw Error(msg)};
  const eq=(a,b,msg)=>check(abs(a-b)<1e-6,msg+' '+a+' != '+b);
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const invalid=s=>{try{decodeProgress(JSON.stringify(s));return false}catch{return true}};
  const report={};
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;
  if(!career.unlockedWeapons.includes('dualRevolvers'))career.unlockedWeapons.push('dualRevolvers');
  function prepare(branch='A'){
   phase='play';modal=null;enemies=[];walls=[];relief.fill(LAND);fx=[];labels=[];particles=[];orbs=[];drops=[];stains=[];dummy=null;
   trip.flags={};career.skills=newSkillState();p.gear.fill(null);gmCombatReset();gmCombat.crit='off';mouse.aim=false;
   career.weaponXp.dualRevolvers=0;career.weaponBranches.dualRevolvers=branch;
   p.gear[0]=loot('dualRevolvers',0);resetHero(W/2,341);resetInput();clearPlayerProjectiles();
   Object.assign(p,{hp:110,st:100,face:1,combo:0,wait:30,inv:0,cd:{},vx:0,vy:0});
   updateZone();stepRevolver(0,trip.flags);
   check(weaponBranch()===branch,'wrong branch');
   return trip.flags
  }
  function foe(x,y=0){
   const e=spawn('bone',p.x+x,p.y+y);
   return Object.assign(e,{hp:1e5,max:1e5,baseR:0,face:-1,delay:0,r:6,alive:true,stun:45,speed:0})
  }
  function tick(seconds){
   while(seconds>1e-7){hitstop=0;const dt=min(.01,seconds);step(dt);seconds-=dt}
  }
  const trace=label=>gmCombat.hits.filter(h=>h.label===label);
  function fire(opts={}){
   return firePlayerProjectile({x:p.x,y:p.y,a:0,speed:1000,r:3,reach:175,shape:5,dmgType:'weapon',mul:1,echo:false,...opts})
  }
  function hold(){
   keys.add('KeyK');setAttack('heavy',0);
   for(let i=0;i<80&&!p.act?.airborne;i++)tick(.01);
   keys.delete('KeyK');check(p.act?.airborne,'held heavy did not start barrage')
  }
  prepare();let far=foe(125),near=foe(40);
  fire();stepPlayerProjectiles(.2);
  check(near.hp<near.max&&far.hp===far.max&&!playerProjectiles.length,'swept single target, earliest hit wins');
  const hp=near.hp;fire({shape:6});stepPlayerProjectiles(.04);
  check(near.hp<hp&&playerProjectiles[0].hitIds.has(near.id),'piercing ledger');
  const logged=save(),hitOnce=near.hp;
  check(logged.playerProjectiles.length===1&&logged.playerProjectiles[0].hitIds.includes(near.id),'flying save');
  restorePlayerProjectiles(logged.playerProjectiles);stepPlayerProjectiles(.2);
  check(near.hp===hitOnce&&far.hp<far.max&&!playerProjectiles.length,'no repeat hit after restore');
  logged.playerProjectiles[0].hitIds=[-1];check(invalid(logged),'reject invalid hit IDs');
  prepare();const spread=fire({shape:7,count:3,spread:PI/3});
  check(spread.length===3&&spread[0].vy<0&&spread[2].vy>0,'spread');
  clearPlayerProjectiles();near=foe(96);far=foe(155);
  fire({shape:8,end:ahead(p,0,100),delay:.4,r:30});stepPlayerProjectiles(.38);render();
  check(near.hp===near.max,'early circle damage');stepPlayerProjectiles(.03);
  check(near.hp<near.max&&far.hp===far.max,'delayed radius');
  prepare();near=foe(110);const block=landCols*floor(p.y/bankSize)+floor((p.x+52)/bankSize);
  relief[block]=ABYSS;fire();stepPlayerProjectiles(.2);
  check(near.hp===near.max&&!playerProjectiles.length,'terrain barrier');
  prepare();near=foe(115);let event='';
  projectileEnds.test=(_,why)=>{event=why};
  fire({hover:.65,hoverTicks:3,hoverMul:.1,catchTime:.45,onEnd:'test',spin:10});
  stepPlayerProjectiles(.14);stepPlayerProjectiles(.65);
  check(gmCombat.hits.filter(h=>h.type==='dot').length===3,'hover ticks');
  restorePlayerProjectiles(save().playerProjectiles);render();stepPlayerProjectiles(.2);
  const ring=playerProjectiles[0];check(ring.phase==='catch','catch window');
  p.x=ring.x;p.y=ring.y;stepPlayerProjectiles(.01);check(event==='catch','recovered blade');
  fire({hover:.2,catchTime:.1,onEnd:'test'});
  for(let n=0;n<10;n++)stepPlayerProjectiles(.1);
  check(event==='miss','missed catch');delete projectileEnds.test;
  report.shapes=[5,6,7,8,'hover','catch','miss'];
  let f=prepare();near=foe(110);
  for(let i=0;i<3;i++){p.combo=i;setAttack('light',0);tick(.42)}
  check(f.revAmmo===8&&trace('左轮').length===2&&trace('右轮').length===2,'1+1+2 direct shots');
  check(gmCombat.hits.every(h=>h.type==='weapon'),'light damage type');
  f.revAmmo=1;p.combo=2;setAttack('light',0);tick(.13);
  check(f.revReload>0&&f.revAmmo===0,'empty trigger');render();save();
  check(!action('light',false,walkVector()),'fire blocked during reload');
  const old=p.x;keys.add('KeyD');tick(.28);keys.clear();
  check(p.x>old&&f.revReload>0,'move during reload');
  press('roll');tick(.03);check(p.act?.k==='roll'&&f.revAmmo===0,'roll during reload');
  hurt(20,0,near);check(f.revAmmo===12&&!f.revReload,'perfect roll instant refill');
  tick(.35);eq(trace('滑步双射').length,2,'free roll shots');
  check(trace('滑步双射').every(h=>h.type==='extra'),'no recursive roll procs');
  eq(trace('滑步双射')[0].mul,.30*(1+2*affix('dodgeSave')),'roll conversion');
  f=prepare();near=foe(70);far=foe(68,10);const immune=foe(72,-11);immune.unstoppable=1;
  setAttack('heavy',0);tick(.26);
  check(!p.act?.airborne&&f.revAmmo===12&&near.vx>0&&far.vx>0&&immune.vx===0,'short kick controls, excludes armored target');
  f=prepare();near=foe(53);near.boss=true;
  const start=p.x;hold();check(p.act.backflip,'boss backflip');
  tick(.22);render();check(p.x<start-30&&p.act.airborne,'backflip travel');
  const before=p.hp;hurt(20,0,{type:'bone',boss:false,alive:true});eq(before-p.hp,15,'air mitigation');
  check(p.act.airborne,'light cannot interrupt');
  const remain=f.revAmmo;p.inv=0;hurt(20,0,near,false,'slam');
  check(!p.act&&remain>0&&remain<12,'boss heavy interrupts');
  tick(.85);check(f.revAmmo===remain&&!f.revReload,'interruption preserves unspent ammo');
  f=prepare('B');near=foe(58);gmCombat.crit='auto';hold();tick(.26);render();
  const snap=save();check(snap.hero.act.airborne&&snap.playerProjectiles.length,'mid-barrage save');
  const bad=structuredClone(snap);bad.hero.act.airAmmo=-2;check(invalid(bad),'reject invalid barrage');
  const originalAmmo=f.revAmmo,originalShots=playerProjectiles.length;
  restoreProgress(snap);modal=null;phase='play';walls=[];relief.fill(LAND);
  f=trip.flags;near=enemies[0];
  check(p.act.airborne&&f.revAmmo===originalAmmo&&playerProjectiles.length===originalShots,'mid-barrage resume');
  const hpBefore=p.hp;hurt(20,0,near);eq(hpBefore-p.hp,12,'B mitigation');
  tick(1.22);
  const last=trace('绯红末弹');
  check(last.length===2&&last.every(h=>h.type==='weapon'&&h.crit),'B final two guaranteed crits');
  check(trace('绯红火爆').length===2&&near.burn>0,'B final blasts and burn');
  check(trace('腾空弹雨').length===14&&f.revAmmo===0&&f.revReload>0,'B 16 rounds then reload');
  const reloading=save(),left=f.revReload;
  restoreProgress(reloading);modal=null;phase='play';walls=[];relief.fill(LAND);f=trip.flags;
  eq(f.revReload,left,'resume reload');
  tick(.81);check(f.revAmmo===16&&!f.revReload,'B reload');
  report.barrage={finalCrit:last.length,rounds:16,interruptedRemaining:remain};
  f=prepare();near=foe(100);career.skills.equipped.star='mirrorEcho';career.skills.owned.mirrorEcho=3;career.skills.glyphs.mirrorEcho='A';
  setAttack('star',0);tick(.65);p.combo=2;setAttack('light',0);tick(.5);
  eq(trace('镜影复刻').length,4,'twin echoes per original projectile only');
  const beforeEcho=trace('镜影复刻').length;revolverRoll(0);tick(.4);
  eq(trace('镜影复刻').length,beforeEcho,'derived roll shots cannot echo');
  f=prepare();const plain=revolverReloadTime(f),dump=revolverDumpTime(f);
  eq(plain,.85,'reload baseline');eq(dump,.85,'barrage baseline');
  p.gear[0].mods=[{...makeAffixObj('speed',1,0),native:true}];syncLegacyMods(p.gear[0]);
  check(stat('speed')>1&&revolverReloadTime(f)<plain,'attack speed conversion');
  eq(plain/revolverReloadTime(f),stat('speed'),'full reload conversion');
  eq(dump/revolverDumpTime(f),stat('speed'),'full dump conversion');
  career.weaponXp.dualRevolvers=500;
  eq(plain/revolverReloadTime(f),stat('speed')*1.25,'master reload speed');
  p.st=10;hold();tick(1.3);check(p.st>=60&&f.revHaste>0,'master landing');
  report.reload=[plain,revolverReloadTime(f)];return report
 });
 assert.deepEqual(errors,[]);console.log('C-2 player projectiles, A/B revolvers and airborne combat',result)
 for(const touch of [false,true]){
  const input=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  input.on('pageerror',e=>errors.push(e.message));
  await input.route('**/*',local);
  await input.clock.install({time:Date.UTC(2026,0,1)});
  await input.clock.pauseAt(Date.UTC(2026,0,1,0,0,1));
  await input.goto(origin+'/index.html');
  await input.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal=null;
   career.unlockedWeapons.push('dualRevolvers');p.gear.fill(null);p.gear[0]=loot('dualRevolvers',0);
   startExpedition();enemies=[];walls=[];relief.fill(LAND);phase='play';modal=null;el('veil').hidden=true;
   p.hp=stat('hp');p.st=stamina();render();hud()
  });
  const cdp=await input.context().newCDPSession(input);
  const button=async k=>input.evaluate(k=>{
   const b=slots[k].getBoundingClientRect();
   const x=b.x+b.width/2,y=b.y+b.height/2;
   if(document.elementFromPoint(x,y)?.closest('button')?.dataset.pad!==k)throw Error('blocked control '+k);
   return {x,y,id:1}
  },k);
  const heavy=await button('heavy'),light=await button('light');
  const send=(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  const down=()=>touch?send('touchStart',[heavy]):input.keyboard.down('k');
  const up=()=>touch?send('touchEnd'):input.keyboard.up('k');
  const advance=s=>input.evaluate(s=>{
   for(let i=0;i<Math.round(s*100);i++)heroStep(.01);
   render();hud();
   return {kind:p.act?.k,hold:!!p.act?.revHold,air:!!p.act?.airborne,ammo:trip.flags.revAmmo,reload:!!trip.flags.revReload}
  },s);
  if(touch){await send('touchStart',[light]);await send('touchEnd')}
  else await input.keyboard.press('j');
  assert.equal((await advance(.5)).ammo,11,'single shot');
  await down();await up();const tap=await advance(.8);
  assert(!tap.air&&tap.ammo===11&&!tap.kind,'tap kicks without spending rounds');
  if(touch){
   await down();assert((await advance(.06)).hold);await send('touchCancel');
   assert(!(await advance(.1)).kind,'cancel hold')
  }
  await down();assert((await advance(.1)).hold,'hold starts');
  const volley=await advance(.32);assert(volley.air&&volley.ammo<11,'automatic airborne firing');
  await up();const landed=await advance(.81);
  assert(!landed.air&&!landed.ammo&&landed.reload,'landed reload');
  assert.equal((await advance(.85)).ammo,12,'full magazine');
  assert.deepEqual(errors,[]);console.log(touch?'844x390 touch':'keyboard','tap, hold, volley, reload OK')
 }
}finally{await browser.close()}
