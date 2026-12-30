// Run from SDC-pages. The browser only sees files in docs, using an isolated origin.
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
 const root=resolve('docs'),origin='https://sdc-katana.invalid';
 const routeLocal=route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 };
 await page.route('**/*',routeLocal);
 await page.addInitScript(installWeaponFixture);
 await page.goto(origin+'/index.html');
 const report=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  init();pendingStoryQueue=[];dialogueState=null;
  const {reset,foe,start,seed}=startWeaponTrial(),summary={seed,start};
  gmMode=true;phase='play';modal='';
  if(!career.unlockedWeapons.includes('katana'))career.unlockedWeapons.push('katana');
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const trace=name=>gmCombat.hits.filter(h=>h.label===name);
  function tick(seconds){
   while(seconds>1e-8){hitstop=0;const dt=min(.01,seconds);step(dt);seconds-=dt}
  }
  function setup(b='A',level=1){
   career.skills=newSkillState();p.gear.fill(null);p.gear[0]=loot('katana',0);
   career.weaponXp.katana=mastery.kills[level-1];career.weaponBranches.katana=b;
   reset();
   check(currentWeapon()==='katana'&&weaponBranch()===b,'equip '+b)
  }
  const flowers=()=>fx.filter(f=>f.k==='katanaBloom');
  const intent=()=>trip.flags.katanaIntent||0;
  function hold(seconds){
   trip.flags.katanaIntent=10;keys.add('KeyK');setAttack('heavy',0);tick(seconds);
   check(p.act?.charging&&intent()===10,'hold locks 10 intent');
   render();save()
  }
  function release(){keys.delete('KeyK');tick(.01)}
  setup();const x=p.x;
  setAttack('light',0);tick(.32);eq(intent(),0,'air swing');
  const close=foe(40);foe(69);foe(110);
  for(let i=0;i<3;i++){
   p.combo=i;setAttack('light',0);
   const m=moveFor(p.act);eq(m.shape,i===2?2:1,'light shape');
   if(i===2)eq(m.arc*360/PI,135,'finisher fan');
   tick(.42);eq(intent(),[1,2,5][i],'one gain per swing')
  }
  setAttack('heavy',0);eq(moveFor(p.act).shape,1,'heavy rectangle');tick(.68);
  eq(intent(),9,'vertical cut');summary.normal=intent();
  setup();trip.flags.katanaIntent=10;tick(8.99);eq(intent(),10,'grace before decay');
  tick(.01);eq(intent(),9,'first idle tick');tick(2);eq(intent(),7,'one per second');
  setup();action('roll',false,{len:0});const source=foe(175);
  hurt(30,0,source);check(p.act.evaded,'perfect roll');tick(.29);
  setAttack('light',0);check(p.act.follow,'light becomes quick thrust');
  tick(.3);eq(intent(),5,'counter thrust intent');check(source.hp<source.max,'counter hit');
  check(!trip.flags.katanaWindow,'one follow-up per dodge');summary.follow=intent();
  setup();katanaDodge(trip.flags);tick(.61);setAttack('light',0);check(!p.act.follow,'follow-up timeout');
  setup();hold(.52);press('roll');tick(.01);
  check(p.act?.k==='roll'&&intent()===10&&!heavyHeld(),'roll cancels hold without spending intent');
  tick(.35);check(!p.act,'cancelled hold does not restart');
  setup();hold(.14);release();tick(.62);eq(intent(),10,'tap is an ordinary cut');
  for(const [seconds,distance] of [[.15,95],[.45,152.5],[.75,210]]){
   setup();hold(seconds);release();save();tick(.29);
   eq(p.x-x,distance,'charge reach');eq(intent(),0,'charge spends 10');
   check(!flowers().length,'A needs a counter to blossom')
  }
  setup();hold(.75);walls.push({x:p.x+80,y:p.y,r:10});release();tick(.3);walls.pop();
  check(p.x===x&&intent()===10&&p.inv===0,'blocked dash does not commit');
  setup();const target=foe(109);hold(.75);release();tick(.08);
  const hp=p.hp;hurt(90,0,target);
  eq(p.hp,hp,'dash invulnerability');eq(hitstop,.06,'counter hitstop');
  eq(intent(),5,'A refund');eq(flowers().length,10,'A doubles five blooms');
  hurt(90,0,target);eq(intent(),5,'counter paid once');eq(flowers().length,10,'flowers queued once');
  render();const mid=save();eq(mid.effects.filter(f=>f.k==='katanaBloom').length,10,'pending flowers saved');
  mid.hero.act.iaiDistance=211;let invalid=false;
  try{decodeProgress(JSON.stringify(mid))}catch{invalid=true}
  check(invalid,'reject invalid distance');
  tick(.24);check(flowers().every(f=>!f.done),'flowers wait .25 seconds');
  tick(.02);render();save();
  const bloomHits=trace('见切刀花');
  check(bloomHits.length>0&&bloomHits.every(h=>h.type==='extra')&&target.sakura?.left>0,'A extra and derived bleed');
  const paid=bloomHits.length;tick(.18);eq(trace('见切刀花').length,paid,'bloom cannot pay twice');
  summary.A={refund:intent(),flowers:flowers().length};
  setup('B');const end=foe(205);end.baseR=.4;
  hold(.75);release();tick(.28);
  const hit=gmCombat.hits.find(h=>h.type==='weapon');
  eq(hit.mul,KR.maxB,'B full-charge factor');eq(hit.pierce,.35,'B pierce');
  check(trace('绯月刀花').length===1&&trace('绯月刀花')[0].type==='extra','B guaranteed giant flower');
  summary.B={mul:hit.mul,pierce:hit.pierce};
  setup('B');hold(.15);release();hurt(30,0,foe(45));eq(intent(),3,'B refund');
  eq(flowers().length,0,'B has no path flowers');tick(.31);
  check(flowers().length===1&&flowers()[0].large&&trace('绯月回斩').length===1,'B return and terminal bloom');
  setup('A',5);hold(.66);eq(p.act.charge,1,'mastery faster charge');
  release();hurt(10,0,foe(65));eq(intent(),7,'mastery +2');
  setup();const dummyFoe=foe(60);
  p.gear[0].mods=[{...makeAffixObj('dodgeSave',1,0),native:true}];syncLegacyMods(p.gear[0]);
  katanaDodge(trip.flags);const expected=stat('dodgeSave')*1.8;
  check(expected>0,'dodge saving fixture');setAttack('light',0);tick(.31);
  eq(gmCombat.hits.find(h=>h.type==='weapon').spec,stat('weaponDmg')+expected,'follow-up conversion');
  katanaBloom(dummyFoe,false,false,.25);tick(.26);
  eq(trace('见切刀花')[0].spec,stat('extraDmg')+expected,'bloom conversion');
  summary.conversion=expected;
  // Reload a real in-flight action, including unresolved A hits. No second counter reward.
  setup();hold(.75);release();const sourceId=foe(106).id;hurt(10,0,enemies[sourceId]);tick(.08);
  const resuming=save();init();restoreProgress(resuming);modal=null;phase='play';
  gmMode=true;gmCombatReset();
  hurt(10,0,enemies[sourceId]);eq(intent(),5,'restored counter does not pay twice');
  tick(.34);eq(p.x-x,210,'restored dash finishes');eq(flowers().length,10,'restored flowers');
  check(flowers().every(f=>f.done)&&trace('见切刀花').length>0,'restored damage');
  return summary
 });
 assert.deepEqual(errors,[]);console.log('C-2 katana, charge/roll/counter, blooms and saved effects',report)
 await page.close();
 for(const touch of [false,true]){
  const input=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  input.on('pageerror',e=>errors.push(e.stack));
  await input.route('**/*',routeLocal);
  await input.addInitScript(installWeaponFixture);
  await input.clock.install({time:Date.UTC(2026,0,1)});
  await input.clock.pauseAt(Date.UTC(2026,0,1,0,0,1));await input.goto(origin+'/index.html');
  const [heavy,roll]=await input.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal=null;
   if(!career.unlockedWeapons.includes('katana'))career.unlockedWeapons.push('katana');
   p.gear.fill(null);p.gear[0]=loot('katana',0);
   const arena=startWeaponTrial();phase='play';modal=null;el('veil').hidden=true;
   arena.reset();trip.flags.katanaIntent=10;render();hud();
   return ['heavy','roll'].map(k=>{
    const r=slots[k].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}
   })
  });
  const cdp=await input.context().newCDPSession(input);
  const send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,id)=>({...p,id:id+1}))});
  const down=()=>touch?send('touchStart',[heavy]):input.mouse.down({button:'right'});
  const up=()=>touch?send('touchEnd',[]):input.mouse.up({button:'right'});
  const advance=seconds=>input.evaluate(seconds=>{
   for(let i=0;i<Math.round(seconds*60);i++)heroStep(1/60);
   render();hud();return [p.act?.k||'',p.act?.charge||0,trip.flags.katanaIntent,!!p.act?.iaiDash]
  },seconds);
  if(!touch)await input.mouse.move(829,363);
  await down();const held=await advance(.45);
  assert.equal(held[0],'heavy');assert.ok(Math.abs(held[1]-.5)<.01);
  if(touch)await send('touchStart',[heavy,roll]);else await input.keyboard.press('Space');
  assert.deepEqual(await advance(.08),['roll',0,10,false]);
  assert.deepEqual(await advance(.4),['',0,10,false]);
  await up();await down();assert.deepEqual(await advance(.8),['heavy',1,10,false]);
  await up();assert.deepEqual(await advance(.08),['heavy',1,0,true]);
  assert.deepEqual(await advance(.45),['',0,0,false]);assert.deepEqual(errors,[]);
  console.log(touch?'Touch':'Mouse','katana hold, dodge cancel and release OK');await input.close()
 }
}finally{await browser.close()}
