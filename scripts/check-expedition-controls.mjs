// Gameplay inputs on a real generated map. Only the position at the door,
// monster delays, search clock and virtual controller are test fixtures.
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
const out=process.env.SDC_CONTROL_EVIDENCE;
if(out)mkdirSync(out,{recursive:true});
for(const input of ['gamepad','touch','keyboard'])await isolated(async page=>{
 const touch=input==='touch',pad=input==='gamepad';
 const shot=async name=>{if(out)await page.screenshot({path:join(out,input+'-'+name+'.png'),animations:'disabled'})};
 const click=async (selector,position)=>{
  const el=page.locator(selector),opts={position,timeout:4000};
  return touch?el.tap(opts):el.click(opts)
 };
 const key=i=>page.evaluate(i=>window.sendPad(i),i);
 await page.evaluate(pad=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
  exMapPrepare({size:'large',prefer:7,seed:340803,form:'lake',bonus:true});
  if(!pad)return;
  const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[gp]});gpState.nextProbe=0;
  window.sendPad=i=>{
   gp.buttons[i].pressed=true;pollGamepad(performance.now());
   gp.buttons[i].pressed=false;pollGamepad(performance.now())
  }
 },pad);
 if(pad){
  // The five-map altar starts at the current mode. Navigate through the
  // selected theater, tier and difficulty to the planning action.
  await key(8);
  for(let n=0;n<4;n++)await key(13);
  assert.equal(await page.evaluate(()=>gpState.focusEl?.dataset.do),'exmap-open');
  await key(0)
 }
 else{
  if(touch)await click('[data-dock="gate"]');else await page.keyboard.press('Tab');
  await click('[data-do="exmap-open"]')
 }
 await shot('plan');
 if(pad){
  await key(15);await key(15);await key(0);await key(0);
  assert.deepEqual(await page.evaluate(()=>[home,gpState.focusEl?.dataset.do]),[true,'exmap-entry-2']);
  await key(13);
  assert.equal(await page.evaluate(()=>gpState.focusEl?.dataset.do),'depart')
 }else await click('[data-do="exmap-entry-2"]');
 assert.equal(await page.evaluate(()=>exMapPreview().entryIndex),2);
 if(pad)await key(0);else await click('[data-do="depart"]');
 await page.evaluate(()=>{
  ensure(!home&&route.exMap.version===3&&route.exMap.entryIndex===2,'wrong departure');
  for(const e of enemies)e.delay=60
 });
 if(pad)await key(8);else if(touch)await click('#radar');else await page.keyboard.press('Tab');
 await page.evaluate(()=>Promise.all(el('panel').getAnimations().map(a=>a.finished)));
 const pos=await page.evaluate(()=>{
  ensure(modal==='map','map not opened');
  const r=el('atlas').getBoundingClientRect(),q=route.exMap.exits[1];
  return {x:q.x/W*r.width,y:(q.y-MINY)/(MAXY-MINY)*r.height}
 });
 const pin=()=>pad?key(0):click('#mapPane',{x:pos.x,y:pos.y});
 if(pad)await key(15);
 await pin();await shot('pin');
 assert(await page.evaluate(()=>!!waypoint&&range(waypoint,route.exMap.exits[1])===0));
 await pin();assert(await page.evaluate(()=>!waypoint));
 await pin();
 if(pad)await key(1);else if(touch)await click('#panel .close');else await page.keyboard.press('Escape');
 const scene=await page.evaluate(()=>{
  ensure(!modal,'map still open');
  const m=route.exMap,s=m.plots.structures.find(o=>o.style==='small'),d=m.plots.doors.find(q=>q.tag===s.tag);
  window.box=chests.find(q=>q.exPlace===s.tag);
  visit({x:d.x,y:d.y+12});p.foot={x:p.x,y:p.y};
  ensure(!exSearchNear(box),'outside selected indoor box');
  move(p,-PI/2,42);uncover();updateZone();notice=hitstop=0;updateRadar();render();
  ensure(!visibleEvent&&visibleChest===box&&exPlotInside(m.plots,p.x,p.y)===s.tag,'door did not target box');
  return {tag:s.tag,items:box.items.length,seed:m.seed}
 });
 if(pad)await key(13);else if(touch)await click('#interact');else await page.keyboard.press('g');
 await page.evaluate(()=>{
  ensure(!modal&&exSearchState===window.box,'search did not start');
  for(let i=0;i<30&&!box.searched;i++)exSearchTick(60);
  ensure(box.searched&&box.items.every(o=>o.known),'search unfinished')
 });
 await shot('search');
 if(pad)await key(15);else await click('#exScanAll');
 const remaining=await page.evaluate(()=>{
  ensure(saveGame({forceDisk:true,verify:true}),'save '+saveError);
  return window.box.items.length
 });
 assert(remaining<scene.items);
 await page.reload();
 const recovered=await page.evaluate(tag=>readyToSave&&!home&&modal==='pause'&&
  range(waypoint,route.exMap.exits[1])===0&&chests.find(b=>b.exPlace===tag).items.length,scene.tag);
 assert.equal(recovered,remaining);
 console.log(JSON.stringify({input,...scene,remaining,recovered}))
},input==='touch');
