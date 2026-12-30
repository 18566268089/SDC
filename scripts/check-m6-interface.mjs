// Local desktop / touch smoke, using actual DOM and live canvas, no account.
import {m6Test} from './m6-fixture.mjs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const out=resolve((process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part1')+'/ui');
for(const touch of [false,true])await m6Test(async page=>{
 const name=touch?'touch':'desktop';
 page.setDefaultTimeout(8000);
 const shot=part=>page.screenshot({path:resolve(out,name+'-'+part+'.png'),animations:'disabled'});
 const btn=act=>page.locator('#panel [data-do="'+act+'"],#panel [data-cmd="'+act+'"]').first();
 const click=act=>touch?btn(act).tap():btn(act).click();
 await page.evaluate(()=>{
  empty();exMapPrepare({form:'river',size:'small',seed:340651});
  panel('gate');
  check(el('panel').textContent.includes('靠近露天金币'),'intro')
 });
 await shot('gate');
 assert.ok(await btn('depart').evaluate(b=>b.getBoundingClientRect().bottom<=document.getElementById('panel').getBoundingClientRect().bottom),'departure below fold '+name);
 await click('depart');
 const face=await page.evaluate(()=>{
  check(exActive()&&trip.ex.goldRules===1,'depart '+saveError);
  // Freeze only the advancing clock while capturing. Find a visible point
  // outside automatic pull, inside the manual nearby list.
  step=()=>{};
  const list=m6GroundViews(),q=list.find(o=>o.large);
  for(let i=0;i<32;i++){
   const a=2*Math.PI*i/32;visit({x:q.x+cos(a)*109,y:q.y+sin(a)*109});
   if(tileAt(p.x,p.y)===LAND&&nav.free[navCell(p)]&&m6GroundReach(q))break
  }
  check(nearbyGroundDrops().includes(q),'no manual point');
  camera.x=clamp(320-p.x,640-W,0);camera.y=travelCameraY();uncover();notice=0;render();
  return {id:q.m6Id,value:q.value}
 });
 await shot('field');
 await page.evaluate(()=>panel('ground'));
 await click('ground-pile-'+face.id);
 assert.match(await page.locator('#panel').innerText(),/大金币堆/);
 await shot('near');
 await click('pickGround');
 const got=await page.evaluate(()=>[p.gold,trip.ex.ground.picked,trip.ex.ground.bonus]);
 assert.deepEqual(got,[face.value,face.value,0]);
 await page.evaluate(()=>{
  leavePanel();dock();exAction('ex-home');
  check(home&&!exRetry,'summary '+saveError);
  check(exSummaryHTML(exProfile.last).includes('露天实收'),'report');
  pendingStoryQueue=[];leavePanel();panel('gate');
  check(!el('panel').textContent.includes('靠近露天金币'),'repeat intro')
 });
 console.log(name,'gate, field, select, claim and exit',face)
},{touch});
