// B1/B2 integration. Snapshots exercise game code and original map content.
import {m7Test,audit,auditDir} from './m7-fixture.mjs';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const shots=process.argv.includes('--report');
if(shots)mkdirSync(auditDir,{recursive:true});
const report=[];
for(const touch of [false,true]){
 const label=touch?'touch':'desktop';
 report.push(await m7Test(async page=>{
  const snap=async name=>{if(shots)await page.screenshot({path:join(auditDir,label+'-'+name+'.png')})};
  const out=await page.evaluate(()=>{
   window.m7box=m7.start({seed:6004});
   const o=m7box.items.find(o=>o.key===m7.key);
   check(!o.known&&!el('emberHeartReveal')&&!exScan.querySelector('.emberHeartIcon')&&!exScan.innerText.includes('烬月之心'),'unknown leak');
   exScanSetPack(true);
   // For captures, keep real enemies/inputs active but prevent prior animation time
   // from making a new capture depend on the host's scheduling latency.
   m7.reveal(m7box);
   const tile=el('exScanGrid').querySelector('[data-item="'+o.id+'"]');
   check(tile.querySelector('canvas.emberHeartIcon')&&!modal&&emberReveal,'no live icon');
   const frame=emberReveal;exHeartFrame(frame.at+300);
   const a=tile.getBoundingClientRect(),b=frame.cv.getBoundingClientRect();
   const delta=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);
   check(delta<2&&!frame.cv.hidden,'detached burst '+delta);
   check(getComputedStyle(frame.node).pointerEvents==='none'&&frame.node.textContent.includes('13,140,000'),'reveal text or focus');
   check(!p.bag.includes(o)&&!safe.items.includes(o)&&!pendingRelics.includes(o.key),'premature claim');
   const tick=route.exMap.clock;
   return {width:innerWidth,height:innerHeight,delta,tick,zone:m7box.exSearch.site.zone}
  });
  await page.waitForTimeout(145);await snap('discover');
  Object.assign(out,await page.evaluate(({tick})=>{
   check(!modal&&route.exMap.clock>tick,'stopped live timer '+route.exMap.clock+' vs '+tick);
   if(emberReveal)exHeartFrame(emberReveal.at+1501);
   check(!el('emberHeartReveal'),'lingering burst');
   exSearchStop();useNearby();check(!el('emberHeartReveal'),'duplicate reveal');
   const o=m7.take(m7box,'safe');
   check(!pendingRelics.includes(o.key),'old modal still queued');
   m7.rejectWrite(()=>m7.finish('death'));
   check(exRetry&&!exHeartPlaying(),'uncommitted first show');
   exAction('ex-retry');
   check(modal==='summary'&&!exRetry&&emberShow&&el('veil').inert,'first show not active');
   return {name:o.name,gold:campGold(),date:exProfile.emberHeart.firstDay}
  },out));
  await page.waitForTimeout(2150);
  await snap('first');
  assert.equal(await page.locator('#emberHeartShow strong').textContent(),'烬月之心');
  assert.equal(await page.locator('#emberHeartShow span').textContent(),'长夜之中，唯一不灭的光。');
  assert.equal(await page.locator('#emberHeartShow b').textContent(),'13,140,000 金');
  if(touch)await page.locator('#emberHeartShow button').tap();
  else{await page.keyboard.down('Escape');await page.keyboard.down('Escape');await page.keyboard.up('Escape')}
  await snap('settled');
  await page.evaluate(()=>{
   check(modal==='summary'&&!emberShow&&!el('veil').inert&&el('panel').innerText.includes('保险匣保住'),'skip-through');
   const before=JSON.stringify(exProfile);
   exAction('ex-review');check(!emberShow,'autoplay on review');
   const gamepad={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gamepad]});
   gpState.nextProbe=0;gamepad.buttons[0].pressed=true;gpState.prev[0]=true;
   exHeartPlay();pollGamepad(1);
   check(!!emberShow,'held input leaked');
   gamepad.buttons[0].pressed=false;pollGamepad(2);
   gamepad.buttons[0].pressed=true;pollGamepad(3);pollGamepad(4);
   check(!emberShow&&modal==='summary','pad leaked');
   delete navigator.getGamepads;
   exHeartPlay();exHeartFrame(emberShow.at+5001);
   check(!emberShow&&JSON.stringify(exProfile)===before,'replay mutated profile');
   const render=exHeartScene;
   try{exHeartScene=()=>{throw Error('missing scene')};exHeartPlay();
    check(emberShow.static&&el('emberHeartShow').classList.contains('emberStill'),'missing static card')}
   finally{exHeartScene=render;exHeartDismiss()}
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
   exHeartPlay();check(emberShow.static&&emberShow.reduced,'motion setting ignored');exHeartDismiss();
   const b=m7.start({seed:10744});
   m7.reveal(b);exHeartFrame(emberReveal.at+100);
   check(emberReveal.cv.hidden&&emberReveal.node.textContent.includes('烬月之心'),'reduced reveal');
   m7.take(b);m7.finish();
   check(!!emberShow,'second independent profile');exHeartDismiss()
  });
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{
   // One real protected item plus ordinary catalogue goods in a full bag.
   m7.take(m7.start({seed:6004}));m7.finish();exHeartDismiss();
   pendingStoryQueue=[];dialogueState=null;leavePanel();
   const o=p.bag.find(v=>v.key===m7.key);check(o,'no trophy');
   const one=DB.all('item_base').filter(r=>r.w===1&&r.h===1&&r.kind==='relic'&&r.code!==m7.key);
   for(let i=0;i<BW*BH;i++)if(!insert(loot(one[i%one.length].code)))break;
   check(p.bag.length===BW*BH,'not full');
   panel('inventory');o.locked=true;focusItemInCursor(o);selected=o;renderCargo();
   check(describe(o).includes('长夜吞噬')&&el('panel').textContent.includes('烬月之心'),'missing description');
   const icon=el('panel').querySelector('.tile .emberHeartIcon');
   check(icon&&icon.width===32&&icon.height===32,'small icon');
   check(!pendingRelics.includes(o.key),'old queue');
  });
  await snap('inventory');
  if(!touch){
   await page.evaluate(()=>{
    pendingRelics=['exUltimateCurio','voidEye'];leavePanel();
    check(modal==='trophy'&&!pendingRelics.length&&!el('panel').textContent.includes('烬月之心'),'mixed trophy queue');
    empty();
    const b=m7.start({seed:10744});
    m7.reveal(b);exScanSetPack(false);
    exHeartFrame(emberReveal.at+180);
    check(!modal&&el('exScanPack').hidden,'pack reopened');
    exSearchStop();exHeartFrame(emberReveal.at+200);
    check(!emberReveal&&!el('emberHeartReveal'),'effect survived cancel')
   })
  }
  // Inject only competing report flags and dialogue requests. The two
  // expeditions, receipts, automatic ceremony and close path are real.
  const overlaps=await page.evaluate(()=>{
   const seen=[];
   for(const fresh of [true,false]){
    m7.take(m7.start({seed:fresh?6004:10744,fresh}));
    const r=m7.finish(),before=JSON.stringify(exProfile);
    check(!!emberShow===fresh&&modal==='summary'&&!exRetry,'wrong automatic show');
    pendingStoryQueue=['S3B','S4'];
    if(fresh){
     window.dispatchEvent(new Event('blur'));
     leavePanel();
     check(!emberShow&&modal==='summary'&&pendingStoryQueue.length===2,'lost report after blur')
    }
    // U2-I exposes unlocks in the stats tab. Navigate the real receipt first
    // and render a separate copy for the simulated progression flags.
    const card=el('panel'),w=Object.keys(weaponFamilies)[0];
    card.querySelector('[data-do="ur-stats"]').click();
    check(card.querySelector('[data-do="ur-stats"][aria-pressed="true"]')&&
     card.querySelector('.ur-side').innerText.includes('烬月之心')&&!emberShow,'lost heart on stats tab');
    const report=U2Report.report({...r,promotion:true,unlocked:[w]});
    check(report.includes('新世界阶已解锁')&&report.includes('已解锁 '+weaponFamilies[w].name)&&
     report.includes('烬月之心')&&el('weaponUnlock').hidden,'promotion or weapon conflict');
    check(JSON.stringify(exProfile)===before,'queue changed settlement');
    leavePanel();
    for(const code of ['S3B','S4']){
     check(modal==='dialogue'&&dialogueState?.stage.code===code&&!emberShow,'missing dialogue '+code);
     seen.push(code);advanceDialogue(true)
    }
    check(!pendingStoryQueue.length&&!dialogueState&&!emberShow,'queued again')
   }
   return seen
  });
  return {...out,touch,fullBag:true,live:true,noDuplicate:true,skip:touch?'touch':'keyboard',pad:'simulated',staticFallback:true,reducedMotion:true,overlaps}
 },{touch}))
}
console.log('M7 B1/B2',report);audit('m7-presentation.json',report);
