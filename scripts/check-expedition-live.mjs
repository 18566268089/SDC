// Use real pointer and keyboard events in an isolated browser. Slot durations
// are stretched in this fixture to avoid racing the browser on slower devices.
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';

for(const touch of [false,true])await isolated(async page=>{
 const click=async selector=>{
  const target=page.locator(selector);
  if(touch)await target.tap({timeout:3000});
  else await target.click({timeout:3000})
 };
 const start=async()=>touch?click('#interact'):page.keyboard.press('g');
 const live=async expanded=>{
  assert(await page.evaluate(()=>!modal&&exSearchState===window.box&&!p.act));
  for(const id of ['exScan','exScanGrid','exScanSafe','exScanAll','exScanBag'])assert(await page.isVisible('#'+id),id);
  for(const id of ['exScanPack','exScanBagGrid','exScanSort'])assert.equal(await page.isVisible('#'+id),expanded,id)
 };
 const cdp=touch?await page.context().newCDPSession(page):null;
 const drag=async(from,to)=>{
  const center=async locator=>{
   const r=await locator.boundingBox({timeout:2000});
   assert(r&&r.width&&r.height,'invisible drag source or target');
   return {x:r.x+r.width/2,y:r.y+r.height/2}
  };
  const a=await center(page.locator(from)),b=await center(to);
  if(touch){
   const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',a);await send('touchMove',b);await send('touchEnd')
  }else{
   await page.mouse.move(a.x,a.y);await page.mouse.down();
   await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up()
  }
 };
 await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  // The synthetic box replaces the complete field manifest. Use the v1 open-air fixture.
  exCfg('map').world.enabled=false;
  p.bag=[];safe.level=2;safe.items=[];
  exMapPrepare({size:'small',seed:364});startExpedition();
  for(const e of enemies)e.delay=30;
  events=[];orbs=[];chests=[];notice=hitstop=0;
  visit(route.exMap.sites[0]);resetInput();
  const item=(key,gx,gy)=>Object.assign(loot(key),{gx,gy});
  const items=[item('ore',0,0),item('mail',2,1),item('leaf',4,4)];
  window.box=exSearchPrepare({x:p.x+12,y:p.y,size:5,kind:'chest',chest:true,prop:true,id:0,revealed:0,searched:false,items},{fixed:true,purpose:'production'});
  exCfg('search').times.fill(30);
  chests.push(box);uncover();updateRadar();
  ensure(visibleChest===box,'cannot interact with fixture')
 });
 await start();
 await page.waitForFunction(()=>exSearchState===window.box&&box.items[0].progress>0,undefined,{timeout:3000});
 await live(false);
 await click('#exScanBag');
 await live(true);
 const bounds=await page.evaluate(()=>{
  const scan=el('exScan'),game=el('game').getBoundingClientRect();
  const r=scan.getBoundingClientRect();
  ensure(!modal&&r.width&&r.left>=game.left-1&&r.right<=game.left+game.width*.6,'live view missing or covering combat');
  const tiles=[...scan.querySelectorAll('.exScanTile.unknown')];
  ensure(tiles.length===3&&box.items.every(o=>!scan.innerHTML.includes(o.name)),'revealed names too early');
  ensure(tiles[0].classList.contains('active')&&el('exScanAll').disabled,'search cursor or transfer state');
  const grids=['exScanGrid','exScanSafeGrid','exScanBagGrid'].map(id=>el(id).getBoundingClientRect());
  const [chest,insured,pack]=grids;
  ensure((insured.top>=chest.bottom-1||insured.left>=chest.right-1)&&pack.left>=Math.max(chest.right,insured.right)-1,'inventory grid overlap');
  ensure(el('exScanSafeGrid').querySelectorAll('.cell').length===6&&el('exScanBagGrid').querySelectorAll('.cell').length===48,'wrong capacity');
  for(const g of grids)ensure(g.left>=r.left-1&&g.right<=r.right+1&&g.top>=r.top-1&&g.bottom<=r.bottom+1,'clipped grid');
  const [small,large,last]=tiles.map(o=>o.getBoundingClientRect()).sort((a,b)=>a.top-b.top);
  ensure(large.width>small.width*1.65&&large.height>small.height*1.65&&large.left>small.left&&last.left>large.left,'footprints do not match grid');
  for(const o of [small,large,last])ensure(o.left>=r.left-1&&o.right<=r.right+1&&o.top>=r.top-1&&o.bottom<=r.bottom+1,'clipped tile');
  return [Math.round(r.width),Math.round(r.height)]
 });
 await click('#exScanClose');
 const previous=await page.evaluate(()=>{
  ensure(!modal&&!exSearchState&&!p.act,'close triggered combat');
  updateRadar();return box.items[0].progress
 });
 await start();
 await page.evaluate(n=>{
  ensure(exSearchState===box&&box.items[0].progress>=n,'lost progress on reopen');
  exSearchTick(31);ensure(!modal&&box.revealed===1,'first reveal paused or skipped')
 },previous);
 if(!touch){
  // Releasing over a button after starting on an empty cell isn't a click.
  await page.locator('#exScanBagGrid .cell').first().hover();await page.mouse.down();
  await page.locator('#exScanAll').hover();await page.mouse.up();
  assert.equal(await page.evaluate(()=>box.items.length),3);
  await page.locator('#exScanGrid .known').hover();
  assert(await page.isVisible('#exScanTip'));
  await page.locator('#exScanGrid .active').hover();
  assert(!await page.isVisible('#exScanTip'))
 }
 const before=await page.evaluate(()=>[elapsed,box.items[1].progress]);
 await click('#exScanAll');await live(true);
 assert.deepEqual(await page.evaluate(()=>[box.items.length,p.bag.length,p.bag[0]?.key]),[2,1,'ore']);
 await page.waitForFunction(([time,n])=>!modal&&elapsed>time&&exSearchState===box&&box.items[0].progress>n,before,{timeout:3000});
 assert.equal(await page.locator('#exScan .exScanTile.unknown').count(),2);
 assert.equal(await page.locator('#exScan .exScanTile.known').count(),0);
 await click('#exScanBag');await live(false);
 await page.evaluate(()=>{
  ensure(exSearchNext(box).key==='mail','skipped item after transfer');
  ensure(replay().level.chests[0].revealed===1,'partial transfer invalidated save');
  exSearchTick(31);ensure(!modal&&exSearchNext(box).key==='leaf','out of order completion')
 });
 await drag('#exScanGrid .exScanTile.known',page.locator('#exScanSafeGrid .cell').first());
 await live(false);
 assert(await page.evaluate(()=>replay().safe.items.some(o=>o.key==='mail')));
 assert.deepEqual(await page.evaluate(()=>[box.items.length,safe.items.length,safe.items[0]?.key,p.bag.length]),[1,1,'mail',1]);
 const toggle=()=>touch?click('#exScanBag'):page.keyboard.press('b');
 await toggle();await live(true);
 await drag('#exScanSafeGrid .tile[data-item]',page.locator('#exScanBagGrid .cell').last());
 assert.deepEqual(await page.evaluate(()=>[safe.items.length,p.bag.find(o=>o.key==='mail')?.gy]),[0,4]);
 await click('#exScanSort');await live(true);
 assert.equal(await page.evaluate(()=>p.bag.find(o=>o.key==='mail')?.gy),0);
 await toggle();await live(false);
 const finished=await page.evaluate(()=>{exSearchTick(31);ensure(box.searched,'last reveal missing');return elapsed});
 await page.waitForFunction(time=>elapsed>time,finished,{timeout:3000});
 await live(false);
 if(touch)await click('#exScanClose');else await page.keyboard.press('Escape');
 await page.evaluate(()=>{ensure(!exSearchState&&!modal,'did not close');updateRadar()});
 await start();await live(false);
 if(touch)await click('#exScanAll');else await page.keyboard.press('t');
 assert.deepEqual(await page.evaluate(()=>[!!modal,!!exSearchState,box.items.length,p.bag.map(o=>o.key).sort()]),[false,false,0,['leaf','mail','ore']]);
 await page.evaluate(()=>{
  // Simulate a fully expanded and completely full pack.
  BH=11;p.bag=[];
  for(let i=0;i<BW*BH;i++)ensure(insert(loot('ring')),'fill pack');
  window.box=exSearchPrepare({x:p.x+12,y:p.y,size:3,kind:'chest',chest:true,prop:true,id:1,revealed:0,searched:false,
   items:[Object.assign(loot('leaf'),{gx:0,gy:0})]},{fixed:true,purpose:'production'});
  chests.push(box);openBox(box);exSearchTick(31)
 });
 await live(false);
 await click('#exScanAll');await live(false);
 assert.deepEqual(await page.evaluate(()=>[box.items.length,p.bag.length,box.items[0].key]),[1,88,'leaf']);
 await toggle();await live(true);
 await click('#exScanPages [data-cmd=bagNext]');
 assert.equal(await page.locator('#exScanBagGrid .tile').count(),40);
 await drag('#exScanBagGrid .tile:first-of-type',page.locator('#exScanSafeGrid .cell').first());
 await click('#exScanAll');
 assert.deepEqual(await page.evaluate(()=>[!!exSearchState,box.items.length,p.bag.length,safe.items[0].key,p.bag.find(o=>o.key==='leaf').gy]),[false,0,88,'ring',6]);
 await page.evaluate(()=>{
  p.bag=[];notice=0;
  const spawn=kind=>exSearchSpawn({kind,size:4,z:zoneAt(p.x,p.y),x:p.x+12,y:p.y});
  const loose=spawn('loose');openBox(loose);
  ensure(!exSearchState&&!modal&&!loose.items.length,'loose item opened a bag');
  for(const action of ['light','roll']){
   resetInput();p.act=null;
   const chest=spawn('living');openBox(chest);
   ensure(exSearchState===chest,'action setup');
   exSearchTick(.02);
   const next=exSearchNext(chest),progress=next.progress;
   press(action);
   ensure(!exSearchState&&!modal&&el('exScan').hidden&&progress>0&&next.progress===progress,'not interrupted by '+action)
  }
 });
 console.log({touch,bounds,collapse:true,cancel:true,partialTransfer:true,safeDrag:true,sort:true,liveCompletion:true,fullPack:true,paging:true,interrupt:true})
},touch)
