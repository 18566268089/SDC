// Exercise browser pointer dispatch, including the separate HUD interaction prompt.
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';

for(const touch of [false,true])await isolated(async page=>{
 if(!touch){
  const xy=await page.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;story.stage='S1';render();
   const q=campResidents().find(o=>o.job==='gate'),r=stage.getBoundingClientRect();
   return [r.left+(q.x+camera.x)*r.width/640,r.top+(q.y-48+camera.y)*r.height/360]
  });
  await page.mouse.click(...xy);
  assert.equal(await page.evaluate(()=>modal),'gate','camp left click')
  // Verify a normal, serializable route before constructing edge-case scenes.
  const aim=await page.evaluate(()=>{
   leavePanel();exMapPrepare({size:'small',seed:364});startExpedition();
   resetInput();notice=0;el('toast').hidden=true;
   for(const b of chests){
    if(!b.exSearch||b.exSearch.locked||b.exSearch.purpose==='loose')continue;
    visit({x:b.x-36,y:b.y});confine(p);uncover();render();updateRadar();
    if(visibleChest!==b||visibleEvent||exExitAt())continue;
    const r=stage.getBoundingClientRect();
    window.liveBox=b;
    return [r.left+(b.x+camera.x)*r.width/640,r.top+(b.y-12+camera.y)*r.height/360]
   }
  });
  assert(aim,'missing natural chest');
  await page.mouse.move(...aim);
  await page.waitForFunction(()=>exHoveredBox===liveBox&&!el('interact').hidden,undefined,{timeout:3000});
  if(process.env.SDC_MOUSE_SHOT)await page.screenshot({path:process.env.SDC_MOUSE_SHOT});
  await page.mouse.click(...aim);
  assert(await page.evaluate(()=>!exSearchState&&saveGame({forceDisk:true,verify:true})&&!saveError&&replay().version===31&&replay().economyVersion===1),'normal save after attack');
  console.log('营地左键与真实远征宝箱悬停、攻击、v31 存档校验通过')
 }
 await page.evaluate(()=>{
  // Partial maps below deliberately have no original roster or loot ledger.
  exCfg('map').world.enabled=false; // This open-air fixture deliberately disables the departure commit.
  readyToSave=false;init();pendingStoryQueue=[];dialogueState=null;
  exMapPrepare({size:'small',seed:364});startExpeditionNow();
  enemies=[];events=[];orbs=[];chests=[];notice=hitstop=0;
  p.gear[0]=loot('axe');resetWeaponState();
  exCfg('search').times.fill(30);
  const entry=route.entry,site=route.exMap.sites[0],realPress=press;
  window.mouseActions=[];
  press=(k,pointer)=>{mouseActions.push([k,pointer]);return realPress(k,pointer)};
  window.placeTarget=kind=>{
   ensure(!modal&&!exSearchState,'overlay leaked from previous input');
   resetInput();visit(site);p.cd={};p.st=stamina();p.act=null;
   mouseActions.length=0;route.entry=entry;events=[];chests=[];enemies=[];notice=hitstop=shake=0;
   const q={x:p.x+(kind==='far'?expedition.chestRange+36:kind==='enemy'||kind==='pair'?36:12),y:p.y};
   if(kind==='portal')route.entry={x:q.x+53,y:q.y};
   else if(kind==='event')exMapEvent({...q,z:zoneAt(q.x,q.y),kind:'spring'});
   else{
    if(kind==='pair')exSearchSpawn({x:p.x-12,y:p.y,kind:'medical'});
    window.box=exSearchSpawn({...q,kind:kind==='corpse'?'corpse':'military'});
    box.exSearch.locked=kind==='enemy';
    if(kind==='enemy'){
     window.foe=Object.assign(spawn('bone',q.x,q.y),{hp:1e5,max:1e5,stun:40,speed:0});
     window.testKey=loot('exKey');ensure(insert(testKey),'no space for key')
    }
    if(kind==='empty'){box.items=[];box.searched=true}
   }
   uncover();updateRadar();render();
   if(kind==='near'||kind==='prompt')ensure(visibleChest===box&&!el('interact').hidden,'missing nearby target');
   if(kind==='prompt'){
    const r=el('interact').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]
   }
   const r=stage.getBoundingClientRect();
   return [r.left+(q.x+camera.x)*r.width/640,r.top+(q.y-12+camera.y)*r.height/360]
  }
 });
 const point=kind=>page.evaluate(k=>placeTarget(k),kind);
 const searching=()=>page.evaluate(()=>exSearchState===box&&!modal&&!p.act&&!mouseActions.length);
 if(touch){
  await point('near');await page.locator('#interact').tap({timeout:3000});
  assert(await searching(),'touch interaction must still open the box');
  console.log('触控 · 远征交互按钮开箱正常');return
 }
 for(const kind of ['near','empty','far','event','portal','prompt','corpse']){
  for(const [button,action] of [['left','light'],['right','heavy']]){
   await page.mouse.move(...await point(kind));
   await page.mouse.down({button});
   if(kind==='near'){
    await page.waitForFunction(k=>p.act?.k===k&&(k==='light'||p.act.charging),action,{timeout:2500});
   }
   const down=await page.evaluate(()=>[mouseActions,held.has('light'),heavyHeld(),!!modal,!!exSearchState]);
   assert.deepEqual(down,[[[action,true]],button==='left',button==='right',false,false],kind+' '+button);
   await page.mouse.up({button});
   assert(await page.evaluate(()=>!held.has('mouse')&&!held.has('light')&&!heavyHeld()&&!modal&&!exSearchState),
    kind+' '+button+' released or accidentally interacted')
  }
 }
 // Hitting an enemy occupying a locked box must not spend the key or stop the combo.
 await page.mouse.move(...await point('enemy'));
 await page.mouse.down();
 await page.waitForFunction(()=>foe.hp<foe.max,undefined,{timeout:3000});
 const first=await page.evaluate(()=>foe.hp);
 await page.waitForFunction(hp=>foe.hp<hp,first,{timeout:3000});
 await page.mouse.up();
 assert(await page.evaluate(()=>box.exSearch.locked&&p.bag.includes(testKey)&&!exSearchState&&!modal),'attacking used a key');
 await page.mouse.move(...await point('far'));
 await page.waitForFunction(()=>exHoveredBox===box&&el('interact').textContent.includes('靠近'),undefined,{timeout:2500});
 assert(await page.evaluate(()=>{
  const near=exSearchSpawn({x:p.x+12,y:p.y,kind:'medical'});updateRadar();
  return visibleChest===near&&exHoveredBox!==box&&el('interact').textContent.includes(cacheTitle(near))
 }),'a distant preview must not advertise the wrong target');
 await page.mouse.move(...await point('pair'));
 await page.waitForFunction(()=>visibleChest===box&&exHoveredBox===box&&el('interact').textContent.includes('中键'),undefined,{timeout:2500});
 await page.mouse.down({button:'middle'});await page.mouse.up({button:'middle'});
 assert(await searching(),'the hovered reachable box should win over the nearest box');
 await page.keyboard.press('Escape');
 for(const key of ['middle','g']){
  const xy=await point('near');
  if(key==='middle')await page.mouse.click(...xy,{button:'middle'});
  else await page.keyboard.press(key);
  assert(await searching(),key+' should search without attacking');
  await page.keyboard.press('Escape')
 }
 await point('near');
 await page.evaluate(()=>{layout.KeyG='KeyU';updateRadar()});
 assert.match(await page.locator('#interact').innerText(),/U.*中键/);
 await page.keyboard.press('u');
 assert(await searching(),'custom interact binding');
 await page.keyboard.press('Escape');
 await page.mouse.click(...await point('event'),{button:'middle'});
 assert.equal(await page.evaluate(()=>modal),'event');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>{visit(route.exMap.exits[0]);updateRadar();render()});
 await page.mouse.click(...await page.evaluate(()=>{
  const r=el('interact').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]
 }),{button:'middle'});
 assert.equal(await page.evaluate(()=>trip.ex.exit?.kind),'fixed');
 console.log('远征鼠标 · 近箱、空箱、远箱、遗骸、奇遇、入口、交互提示均可轻重击。连击保留钥匙，悬停选箱、重绑交互键、中键搜索与撤离通过')
},touch);
