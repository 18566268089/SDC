// M7 and U2-H. Send right-stick and R3 samples through the normal gamepad poll.
import {m7Test} from './m7-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out='../docs/reviews/C3-M7/part3/return/gamepad';
const report=process.argv.includes('--report');
if(report)mkdirSync(out,{recursive:true});
const result=await m7Test(async page=>{
 const stamp=Date.now();
 await page.clock.install({time:stamp});
 await page.clock.pauseAt(stamp+1200);
 await page.evaluate(()=>{
  const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
  gpState.nextProbe=0;
  window.pressRightStick=k=>{
   if(k==='right')g.axes[2]=1;else g.buttons[11].pressed=true;
   pollGamepad(performance.now());
   g.axes[2]=0;g.buttons[11].pressed=false;
   pollGamepad(performance.now())
  };
  window.testBox=m7.start({seed:6004});
  window.testHeart=exSearchNext(testBox);
  check(testHeart.key===m7.key&&!testHeart.known,'expected hidden heart');
  testHeart.progress=Math.max(0,testBox.exSearch.slots[testHeart.id].seconds-.68);
  exScanSetPack(true);hudState='';hud();render()
 });
 await page.clock.runFor(320);
 await page.evaluate(()=>{
  check(!testHeart.known&&!exScan.innerText.includes('烬月之心')&&!el('emberHeartReveal'),'hidden slot leaked');
  check(!exScanItem(el('exScanGrid').querySelector('.tile[data-item="'+testHeart.id+'"]')),'hidden slot selectable')
 });
 await page.clock.runFor(580);
 await page.evaluate(()=>{
  check(emberReveal?.o===testHeart&&testHeart.known&&!modal,'reveal not live');
  pressRightStick('right');
  check(exScan.querySelector('.known.uh-focus')?.dataset.item===String(testHeart.id),'focus not on heart');
  pressRightStick('click');
  check(exScanPick?.o===testHeart&&testBox.items.includes(testHeart)&&!p.bag.includes(testHeart)&&!safe.items.includes(testHeart),'R3 took without confirming');
  check(el('exScanToBag').classList.contains('uh-focus'),'no destination');
  pressRightStick('right');
  check(el('exScanToSafe').classList.contains('uh-focus'),'no safe focus')
 });
 if(report)await page.screenshot({path:out+'/confirm.png'});
 await page.evaluate(()=>{
  pressRightStick('click');
  check(safe.items.filter(o=>o===testHeart).length===1&&!testBox.items.includes(testHeart)&&!p.bag.includes(testHeart),'wrong custody');
  check(!exHeartHonored()&&!modal,'premature reward')
 });
 await page.clock.runFor(65);
 return page.evaluate(()=>{
  check(!emberReveal&&!el('emberHeartReveal'),'stale burst on transferred item');
  m7.finish('death');
  check(exHeartPlaying()&&exProfile.emberHeart.returnTrips===1,'insured return failed');
  return {input:'simulated-right-stick',firstR3:'select',secondR3:'safe',trips:exProfile.emberHeart.returnTrips,result:exProfile.last.result,held:findRelicCopies(m7.key).length}
 })
});
assert.equal(result.held,1);
if(report)writeFileSync(out+'/result.json',JSON.stringify(result,null,2)+'\n');
console.log(result);
