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
 const closeBag=async()=>touch?click('#panel .close'):page.keyboard.press('Escape');
 const bag=async()=>{
  assert(await page.evaluate(()=>modal==='chest'&&opened===window.box&&!!el('bagGrid')&&!!el('chestGrid')));
  assert(!await page.isVisible('#exScan'))
 };
 await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  exMapPrepare({size:'small',seed:364});startExpedition();
  for(const e of enemies)e.delay=30;
  events=[];orbs=[];chests=[];notice=hitstop=0;
  visit(route.exMap.sites[0]);resetInput();p.bag=[];
  const item=(key,gx,gy)=>Object.assign(loot(key),{gx,gy});
  const items=[item('ore',0,0),item('mail',2,1),item('leaf',4,4)];
  window.box=exSearchPrepare({x:p.x+12,y:p.y,size:5,kind:'chest',chest:true,prop:true,id:0,revealed:0,searched:false,items},{fixed:true,purpose:'production'});
  exCfg('search').times.fill(30);
  chests.push(box);uncover();updateRadar();
  ensure(visibleChest===box,'cannot interact with fixture')
 });
 await start();
 await page.waitForFunction(()=>exSearchState===window.box&&box.items[0].progress>0,undefined,{timeout:3000});
 const bounds=await page.evaluate(()=>{
  const scan=el('exScan'),game=el('game').getBoundingClientRect();
  const r=scan.getBoundingClientRect();
  ensure(!modal&&r.width&&r.left>=game.left+game.width*.4,'live view missing');
  const tiles=[...scan.querySelectorAll('.exScanTile.unknown')];
  ensure(tiles.length===3&&box.items.every(o=>!scan.textContent.includes(o.name)),'revealed names too early');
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
  exSearchTick(31);ensure(!modal&&box.revealed===1,'opened full bag before last item')
 },previous);
 await click('#exScanBag');await bag();
 const paused=await page.evaluate(()=>[elapsed,box.items[1].progress]);
 await click('#panel [data-cmd="all"]');
 assert.deepEqual(await page.evaluate(()=>[elapsed,box.items[0].progress]),paused);
 assert.deepEqual(await page.evaluate(()=>[box.items.length,p.bag.length,p.bag[0]?.key]),[2,1,'ore']);
 await closeBag();
 await page.waitForFunction(n=>!modal&&exSearchState===box&&box.items[0].progress>n,paused[1],{timeout:3000});
 assert.equal(await page.locator('#exScan .exScanTile.unknown').count(),2);
 assert.equal(await page.locator('#exScan .exScanTile.known').count(),0);
 if(!touch){await page.keyboard.press('b');await bag();await closeBag()}
 await page.evaluate(()=>{
  ensure(exSearchNext(box).key==='mail','skipped item after transfer');
  ensure(replay().level.chests[0].revealed===1,'partial transfer invalidated save');
  exSearchTick(31);ensure(!modal&&exSearchNext(box).key==='leaf','out of order completion');
  exSearchTick(31)
 });
 await bag();
 await click('#panel [data-cmd="all"]');await closeBag();
 assert.deepEqual(await page.evaluate(()=>[!!modal,!!exSearchState,box.items.length,p.bag.map(o=>o.key).sort()]),[false,false,0,['leaf','mail','ore']]);
 await page.evaluate(()=>{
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
 console.log({touch,bounds,manual:true,cancel:true,partialTransfer:true,autoOpen:true,interrupt:true})
},touch)
