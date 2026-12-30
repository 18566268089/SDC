// U2-H. Use isolated game actors and real HUD, render, command and camera paths.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {isolated} from './expedition-fixture.mjs';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await isolated(async page=>{
 const device=touch?'touch':'desktop';
 const snap=async name=>{
  if(capture)await page.screenshot({path:join(capture,device+'-hud-'+name+'.png'),animations:'disabled'})
 };
 // Keep each screenshot on the chosen simulation tick, even on slow hosts.
 await page.evaluate(()=>{window.requestAnimationFrame=()=>0});
 await page.waitForTimeout(100);
 const start=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();
  exCfg('map').world.enabled=false;exMapPrepare({size:'small',prefer:2,seed:364});startExpedition();
  ensure(exActive()&&!home,'start');
  ensure(!saveError&&saveGame(),'unaltered game snapshot');
  // Actors below replace the map roster. Never try to persist these test-only fixtures.
  readyToSave=false;
  notice=0;el('toast').hidden=true;el('hint').hidden=true;
  career.unlockedWeapons=playableWeapons();
  window.equipTest=w=>{p.gear[0]=loot(w,2);resetWeaponState();ensure(currentWeapon()===w,w)};
  window.showFrame=()=>{updateZone();updateRadar();render();hud()};
  window.buttonText=k=>slots[k].querySelector('.uh-next').textContent;
  window.locations=()=>['heroPanel','radar','potion','bag',...Object.values(slots)].map(o=>{
   const q=(typeof o==='string'?el(o):o).getBoundingClientRect();
   return [q.x,q.y,q.width,q.height].map(Math.round)
  });
  enemies=[];events=[];orbs=[];chests=[];labels=[];resetInput();
  window.base=route.exMap.sites.find(q=>q.x>580&&q.x<W-540&&q.z===2)||route.exMap.sites.find(q=>q.x>580&&q.x<W-540);
  visit(base);p.foot={x:p.x,y:p.y};uncover();
  // Compare identical equipment before/after entering combat. Sword has its own meter now.
  equipTest('spear');showFrame();
  return locations()
 });
 assert.ok(await page.locator('#uhHelm').isVisible());
 assert.ok(await page.locator('#coins').isVisible());
 await snap('explore');
 const count=await page.evaluate(()=>{
  const checks=[
   ['sword','swordPower','heavy','直刺'],['knife','shadowStab','light','双刺'],
   ['spear','returnThrust','light','回马'],['sabre','stepCut','light','回旋'],['axe','axeCounter','heavy','反震'],
   ['tollHammer','tollWindow','heavy','敲钟'],['moonScythe','scytheWindow','light','勾割'],
   ['arcaneBlade','minionFollow','light','回闪'],['abyssGrimoire','minionFollow','light','汲步'],
   ['eclipseStaff','staffWarp','light','星弹'],['moonBow','bowStep','heavy','瞬矢'],['katana','katanaWindow','light','疾刺']
  ];
  const f=trip.flags;
  for(const [w,key,k,text] of checks){
   equipTest(w);
   f[key]=w==='sword'?1:.55;
   const unchanged=JSON.stringify(f);
   hud();
   ensure(buttonText(k)===text&&buttonText(k==='heavy'?'light':'heavy')==='',w+' '+buttonText(k));
   ensure(JSON.stringify(f)===unchanged,'HUD changed '+w);
   p.cd[k]=.1;hud();ensure(!buttonText(k),w+' cd');p.cd[k]=0;
   p.act={k,age:.01,total:1};hud();ensure(!buttonText(k),w+' recovery');p.act=null;
   delete f[key];hud();ensure(!buttonText(k),w+' stale');
   if(w==='sword'||w==='axe'){
    career.weaponXp[w]=120;career.weaponBranches[w]='B';f[key]=1;hud();
    ensure(weaponBranch()==='B','branch switch '+w);
    if(w==='sword'){
     ensure(buttonText('light')==='小剑气'&&buttonText('heavy')==='御风','B powered light');
     f.swordPower=0;p.link=.25;p.combo=1;hud();
     ensure(buttonText('light')==='完整剑气','B third light even when empty');
     p.combo=p.link=0;f.swordPower=2;hud()
    }else ensure(!buttonText(k),'inactive stance '+w);
    career.weaponBranches[w]='A';p.st=0;hud();
    ensure(buttonText(k)===(w==='sword'?'缺耐':''),'low stamina');p.st=stamina();delete f[key]
   }
  }
  for(const [w,key,val,msg] of [['dualRevolvers','revReload',.4,'装填'],['arcaneChakram','chakramCount',0,'需三刃'],['eclipseStaff','element2',0,'需双印']]){
   equipTest(w);f[key]=val;hud();
   ensure(slots.heavy.querySelector('.cool').textContent===msg,w+' resource');
   ensure(!buttonText('heavy'),'misleading ready hint')
  }
  equipTest('spear');career.weaponXp.spear=120;
  f.returnThrust=stanceDuration('spear')/2;f.spearPerfect=true;f.empowerSpear=2.5;hud();
  const badge=slots.light.querySelector('.uh-next');
  ensure(badge.style.getPropertyValue('--remain')==='50%'&&badge.dataset.tone==='gold','perfect return window');
  ensure(slots.light.querySelector('.uh-prime').textContent==='瞬充 2.5s','independent spear prime');
  p.act={k:'heavy',weapon:'spear',branch:'A',spearLanded:true,hit:true,total:1,age:.7};
  U2Hud.frame();ensure(buttonText('light')==='横扫','early sweep takes priority over return');p.act=null;
  delete f.returnThrust;delete f.spearPerfect;delete f.empowerSpear;
  f.spearMark={id:0,layers:2,left:.35};U2Hud.frame();
  ensure(buttonText('heavy')==='贯穿','thrust mark');delete f.spearMark;
  career.weaponBranches.spear='B';hud();ensure(buttonText('heavy')==='按住旋枪','spear hold');
  p.act={k:'heavy',weapon:'spear',spearPhase:'hold',spearH:2};U2Hud.frame();
  const ticks=slots.heavy.querySelector('.uh-spin'),reserve=el('energy').querySelector('.uh-reserve');
  ensure(buttonText('heavy')==='松开横扫'&&ticks.querySelectorAll('.lit').length===2&&!reserve.hidden,'spear count and reserve');
  p.act.spearH=WR.spear.hCap;p.act.spearDeflect=true;p.st=dodgeCost();U2Hud.frame();
  ensure(ticks.classList.contains('full')&&ticks.classList.contains('deflected')&&buttonText('heavy').includes('低耐'),'spear full and low');
  p.act.spearPhase='finish';U2Hud.frame();ensure(buttonText('heavy')==='横扫'&&reserve.hidden,'spear release');
  p.act=null;p.st=stamina();career.weaponBranches.spear='A';hud();
  ensure(ticks.hidden&&slots.light.querySelector('.uh-prime').hidden,'spear cleanup');
  equipTest('sabre');Object.assign(f,{moonDance:WR.sabre.cap,moonDirection:1,moonLinks:2});hud();
  ensure(buttonText('heavy')==='满月','sabre direct heavy');f.moonLinks=1;p.link=.2;p.combo=0;hud();
  ensure(!buttonText('heavy')&&buttonText('light')==='错步','sabre light spent heavy opportunity');
  p.link=0;sabreRoute(f).exit={kind:'step',left:.1};hud();
  ensure(buttonText('light')==='错步','sabre step exit');ageSabreRoute(f,.11);hud();
  ensure(!buttonText('light'),'sabre exit expired');
  equipTest('katana');f.katanaIntent=KR.cap;hud();
  ensure(buttonText('heavy')==='长按·居合','hold cue');
  f.katanaPending=true;hud();ensure(buttonText('light')==='待追','locked follow cue');
  delete f.katanaPending;f.katanaWindow=stanceDuration('katana')/2;hud();
  ensure(buttonText('light')==='疾刺'&&slots.light.querySelector('.uh-next').style.getPropertyValue('--remain')==='50%','actionable window');
  delete f.katanaWindow;p.st=0;hud();ensure(buttonText('heavy')==='缺耐','full intent but low stamina');
  p.st=stamina();p.act={k:'heavy',katanaChain:true};keys.add('KeyK');hud();
  ensure(buttonText('heavy').endsWith('按住蓄力'),'chain hold');
  keys.delete('KeyK');hud();ensure(!buttonText('heavy'),'released');p.act=null;
  f.katanaIntent--;hud();ensure(!buttonText('heavy'),'full intent only');
  equipTest('sword');guardStance(f,true);hud();ensure(buttonText('heavy')==='决','perfect parry');
  if(!mobile){
   const old=layout.KeyK;layout.KeyK='KeyO';updateKeys();hud();
   ensure(slots.heavy.getAttribute('aria-label').endsWith('O 决'),'custom key');
   layout.KeyK=old;updateKeys();const wasMouse=mouse.field;mouse.field=false;gpState.connected=true;hud();
   ensure(slots.heavy.getAttribute('aria-label').endsWith('Y 决')&&stage.classList.contains('uh-pad'),'pad prompt');
   mouse.field=wasMouse;gpState.connected=false;hud()
  }
  const guardTarget=spawn('bone',p.x+42,p.y);
  Object.assign(guardTarget,{x:p.x+42,y:p.y,delay:0,aggro:true});
  ageWeaponState(f,20);stepSword(f,20);hud();
  ensure(buttonText('heavy')==='决'&&f.swordPower===2,'no in-combat sword expiry');
  enemies=[];
  stepSword(f,WR.sword.quiet);hud();ensure(!buttonText('heavy')&&!f.swordPower,'leave combat clears sword');
  p.gear[0]=null;resetWeaponState();hud();
  ensure(!buttonText('heavy')&&el('weaponRes').title==='剑势 0 / 2 · 坠剑','empty slot backup sword');
  return new Set(checks.map(r=>r[0]).concat('arcaneChakram','dualRevolvers')).size
 });
 assert.equal(count,14);
 if(capture){
  await page.evaluate(()=>{equipTest('sword');trip.flags.swordPower=2;showFrame()});
  await snap('sword-decisive');
  await page.evaluate(()=>{career.weaponBranches.sword='B';p.combo=1;p.link=.3;showFrame()});
  await snap('sword-wind');
  await page.evaluate(()=>{career.weaponBranches.sword='A';p.combo=p.link=0})
 }
 const fight=await page.evaluate(()=>{
  equipTest('spear');trip.flags.returnThrust=.75;
  window.foe=spawn('matron',p.x+82,p.y);
  Object.assign(foe,{x:p.x+82,y:p.y,angry:true,aggro:true,hp:Math.ceil(foe.max*.36),_announced:true});
  windup(foe,'volley',.83,Math.PI);foe.cast.age=.3;showFrame();
  return locations()
 });
 assert.deepEqual(fight,start);
 assert.ok(await page.locator('#boss .bossEnrageTag').isVisible());
 assert.ok(!await page.locator('#coins').isVisible());
 await snap('boss');
 await page.evaluate(()=>{
  equipTest('katana');trip.flags.katanaIntent=KR.cap;trip.flags.shield=18;
  visit(route.exMap.exits[0]);uncover();foe.x=p.x+83;foe.y=p.y+5;
  ensure(exUseExit()&&trip.ex.exit,'exit');showFrame()
 });
 for(const id of ['#boss','#uhClock','#weaponRes','.uh-next:not([hidden])'])assert.ok(await page.locator(id).isVisible(),id);
 await snap('exit');
 await page.evaluate(()=>{
  ensure(!saveError,'unexpected save failure before simulated warning');
  saveNotice('本机保存失败 · 空间不足');
  const rect=id=>el(id).getBoundingClientRect();
  ensure(rect('saveWarning').top>=rect('uhClock').bottom,'save warning overlapped exit timer');
  saveNotice()
 });
 await page.evaluate(()=>{
  visit(base);exExitTick(.01);ensure(!trip.ex.exit,'leaving circle');
  enemies=[];activeRift={left:3};updateZone();ensure(el('uhClock').textContent.includes('裂隙'),'rift');
  activeRift=null;notice=0;el('toast').hidden=true;showFrame();ensure(el('uhClock').hidden,'stale timer');
  const o=Object.assign(loot('ore',0),{gx:0,gy:0});
  const box=exSearchPrepare({x:p.x+10,y:p.y,size:4,kind:'chest',chest:true,prop:true,id:0,revealed:0,searched:false,items:[o]},{fixed:true,purpose:'production'});
  chests.push(box);uncover();exSearchBegin(box);ensure(exSearchState===box,'open');
  exSearchManage();ensure(!el('exScanPack').hidden,'expanded');render();
  // A clear, explored lane with the archer just inside the occluded edge.
  walls.length=0;
  const e=spawn('archer',p.x-190,p.y);
  e.x=(exScan.offsetLeft+exScan.offsetWidth)*640/stage.clientWidth-camera.x-21;
  e.y=p.y;uncover(e);e.aggro=true;window.archer=e;
  showFrame();ensure(el('uhDanger').hidden,'no warning from proximity');
  windup(e,'volley',.9,dir(e,p));e.cast.age=.37;showFrame();
  ensure(!el('uhDanger').hidden,'concealed volley');
  const bounds=n=>n.getBoundingClientRect();
  ensure(bounds(el('uhDanger')).left>=bounds(exScan).right-1,'arrow behind panel');
  ensure(bounds(el('blessingLine')).bottom<=bounds(exScan).top+1,'blessings blocked by search');
  ensure(bounds(exScan).right<stage.getBoundingClientRect().left+(p.x+camera.x)*stage.clientWidth/640,'player covered')
 });
 await snap('threat');
 await page.evaluate(()=>{
  const e=window.archer,origin=e.x;
  e.x=p.x-22;render();ensure(el('uhDanger').hidden,'uncovered warning duplicated');
  e.x=origin;walls.push({x:(p.x+e.x)/2,y:p.y,kind:'column',r:18});
  render();ensure(el('uhDanger').hidden,'warning revealed through cover');
  walls.pop();fog.fill(0);render();ensure(el('uhDanger').hidden,'warning in unexplored area');
  exSearchStop();render();ensure(el('uhDanger').hidden,'stale warning')
 });
 console.log(device,{weapons:count,anchors:start.length,bossAndExit:true,warning:'occluded, clear, blocked, unexplored'})
},touch);
