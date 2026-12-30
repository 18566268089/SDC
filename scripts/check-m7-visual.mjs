// C3-M7.5 plate review. No production assets or player saves are modified.
import {m7Test} from './m7-fixture.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const dir=resolve('../docs/reviews/C3-M7/part3/return/visual');
const report=process.argv.includes('--report');
if(report)mkdirSync(dir,{recursive:true});
const results=[];
for(const touch of [false,true]){
 results.push(await m7Test(async page=>{
  const stamp=Date.now(),prefix=touch?'touch':'desktop';
  const facts={build:JSON.parse(readFileSync('docs/version.json','utf8')).build,touch,viewport:page.viewportSize(),seed:6004,shots:{}};
  const shot=async (id)=>{
   if(!report)return;
   // Panel CSS transitions use compositor time, independently of the JS clock.
   if(!id.startsWith('B1'))await page.waitForTimeout(380);
   const image=await page.screenshot({path:join(dir,prefix+'-'+id+'.png'),timeout:6000});
   facts.shots[id]=createHash('sha256').update(image).digest('hex')
  };
  // Use a controlled browser clock for exact frame timing. Simulation, slot
  // timers and animation loops all run through the unmodified browser build.
  await page.clock.install({time:stamp});
  await page.clock.pauseAt(stamp+1200);
  await page.reload();
  const step=ms=>page.clock.runFor(ms);
  await page.evaluate(()=>{
   window.maxPack=()=>{
    const keys=DB.all('item_base').filter(o=>o.w===1&&o.h===1&&o.kind==='relic'&&o.code!==m7.key);
    for(let i=0;i<BW*BH;i++)if(!insert(loot(keys[i%keys.length].code)))break;
    check(p.bag.length===BW*BH,'bag size mismatch');
   };
   window.visualBox=m7.start({seed:6004});
   const o=exSearchNext(visualBox);
   check(o.key===m7.key&&!o.known,'fixture must start unrevealed');
   p.hp=18;maxPack();exScanDrawBag();exScanSetPack(true);
   check(el('exScanCapacity').textContent==='48/48'&&el('exScanBagGrid').querySelectorAll('.tile').length===48,'full grid invisible');
   o.progress=Math.max(0,visualBox.exSearch.slots[o.id].seconds-.68);
   hudState='';hud();render()
  });
  await step(330);
  facts.unknown=await page.evaluate(()=>{
   const box=visualBox,o=box.items.find(i=>i.key===m7.key);
   check(!o.known&&!el('emberHeartReveal')&&!exScan.innerText.includes(o.name)&&
    !el('exScanGrid').querySelector('.emberHeartIcon'),'early disclosure');
   check(!exScan.hidden&&p.hp>0&&p.hp<=18,'search stopped early');
   return {progress:o.progress,hp:p.hp,clock:route.exMap.clock,count:p.bag.length}
  });
  await shot('B1-unknown');
  await step(590);
  facts.burst=await page.evaluate(()=>{
   const o=visualBox.items.find(i=>i.key===m7.key),r=emberReveal;
   check(o.known&&r&&!modal&&!r.cv.hidden&&r.node.innerText.includes('13,140,000'),'burst absent '+[o.known,r?.cv?.hidden,exSearchState?.id,p.hp,performance.now()]);
   check(!p.bag.includes(o)&&!safe.items.includes(o),'automatic pickup');
   const tile=el('exScanGrid').querySelector('[data-item="'+o.id+'"]'),a=tile.getBoundingClientRect(),b=r.cv.getBoundingClientRect();
   const delta=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);
   check(delta<2&&getComputedStyle(r.node).pointerEvents==='none','drifting effect');
   const ribbon=r.node.querySelector('div'),box=ribbon.getBoundingClientRect(),clearance=exScan.getBoundingClientRect().top-box.bottom;
   check(clearance>0&&box.left>=0&&box.right<innerWidth/2&&ribbon.scrollWidth<=ribbon.clientWidth+1,'notification obstructs U2 search or overflows');
   return {clock:route.exMap.clock,age:performance.now()-r.at,hp:p.hp,delta,clearance}
  });
  assert(facts.burst.clock>facts.unknown.clock);
  await shot('B1-burst');
  await step(430);await page.evaluate(()=>exScanSetPack(false));await step(125);
  await page.evaluate(()=>check(emberReveal&&el('exScanPack').hidden&&!modal,'bad collapse'));
  await shot('B1-folded');
  await step(500);
  facts.tail=await page.evaluate(()=>{
   check(emberReveal&&!modal,'early end');
   return {age:performance.now()-emberReveal.at,clock:route.exMap.clock}
  });
  await shot('B1-tail');
  if(!touch)await page.keyboard.press('Space');
  else await page.evaluate(()=>press('roll'));
  await step(95);
  facts.evade=await page.evaluate(()=>{
   check(!exSearchState&&!modal&&!emberReveal&&el('exScan').hidden&&p.act?.k==='roll','roll failed '+[p.act?.k,p.hp,exSearchState?.id]);
   return {move:p.act.k,hp:p.hp,clock:route.exMap.clock}
  });
  await shot('B1-evade');
  // Pre/post views use the same camp with all rebuilds enabled. Existing
  // honour and completed prerequisites are a controlled previous-player state.
  await page.evaluate(()=>{
   empty();
   window.fullCamp=()=>{
    pendingStoryQueue=[];dialogueState=null;leavePanel();worldBubbles=[];
    story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
    notice=0;el('toast').hidden=true;begin();hudState='';updateRadar();hud();render()
   };
   achievements.unlocked=['tier2','richRun'];achievements.title='烬月大亨';
   fullCamp();check(!exHeartAltar(),'altar before first')
  });
  await step(200);await shot('C1-before');
  await page.evaluate(()=>{
   panel('gallery','heart');check(el('heartExhibit')?.innerText.includes('首次带回后永久点亮')&&
    !el('heartExhibit').querySelector('[data-do=heartReplay]'),'locked appearance')
  });
  await step(175);await shot('C2-locked');
  await page.evaluate(()=>leavePanel());
  await page.evaluate(()=>{
   const b=m7.start({seed:6004,fresh:false});
   window.gem=m7.take(b);m7.finish();
   check(exHeartPlaying()&&modal==='summary'&&exProfile.emberHeart?.returnTrips===1,'no first sequence')
  });
  await step(530);await shot('B2-start');
  await step(1810);
  facts.title=await page.evaluate(()=>{
   const value=el('emberHeartShow').querySelector('b');
   check(value.innerText==='13,140,000 金'&&value.scrollWidth<=value.clientWidth+1,'price cropped');
   return {name:gem.name,cash:campGold(),elapsed:performance.now()-emberShow.at}
  });
  await shot('B2-still');
  if(touch){
   const b=await page.locator('#emberHeartShow button').boundingBox();
   await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
  }else await page.keyboard.press('Escape');
  await step(250);
  await page.evaluate(()=>{
   check(modal==='summary'&&!exHeartPlaying()&&el('panel').innerText.includes('已解锁称号 · 执月者'),'lost original summary')
  });
  await shot('B2-result');
  await page.evaluate(()=>{
   fullCamp();check(!!exHeartAltar()&&achievements.title==='烬月大亨','missing honour or existing title replaced')
  });
  await step(150);await shot('C1-after');
  await page.evaluate(()=>{
   panel('achievements');el('panel').querySelector('[data-do=uo-filter-titles]').click();
   el('panel').querySelector('[data-do=uo-title-exUltimateCurio]').click();
   const button=el('panel').querySelector('[data-do=achTitle-exUltimateCurio]');
   check(!!button,'no title picker');button.click();
   check(achievements.title==='执月者','failed manual wear');fullCamp()
  });
  await step(170);await shot('C1-title');
  await page.evaluate(()=>{
   p.x=W/2+258;p.y=245;updateRadar();hudState='';hud();render();
   check(guideTarget?.job==='emberAltar'&&!el('interact').hidden,'missing altar interaction')
  });
  await step(230);await shot('C1-near');
  await page.evaluate(()=>{
   check(exHeartOpenExhibit()&&el('heartExhibit')?.innerText.includes('持有 ×1'),'exhibit receipt');
   check(el('heartExhibit').innerText.includes('赤焰矿坑')&&el('heartExhibit').innerText.includes('1 次'),'archive');
   window.beforeVisualStock=JSON.stringify(snapshot());
  });
  await step(180);await shot('C2-held');
  await page.evaluate(()=>leavePanel());
  await page.evaluate(()=>{
   const k=gem.key;
   check(k===m7.key&&gem.w===1&&gem.h===1&&p.bag.includes(gem),'missing item');
   p.bag=[gem];gem.gx=0;gem.gy=0;
   for(const id of ['seal','waxSeal','tear'])check(insert(loot(id)),'missing comparator '+id);
   maxPack();pendingRelics=[];panel('inventory');
   focusItemInCursor(gem);selected=gem;renderCargo();
   check(gem.gx+1===p.bag.find(o=>o.key==='seal').gx,'not adjacent');
   const node=el('bagGrid').querySelector('[data-item="'+gem.id+'"] canvas');
   check(node.width===32&&node.height===32,'wrong icon source')
  });
  await step(155);await shot('A1-focus');
  const iconInfo=await page.evaluate(()=>{
   const raw=key=>{
    const item=p.bag.find(i=>i.key===key),tile=el('bagGrid').querySelector('[data-item="'+item.id+'"]'),cv=tile.querySelector('canvas');
    return {key,name:item.name,x:item.gx,y:item.gy,pixels:[cv.width,cv.height],src:cv.toDataURL().split(',')[1]}
   };
   const icons=[m7.key,'seal','waxSeal','tear'].map(raw);
   gem.locked=true;renderCargo();return icons
  });
  facts.icons=iconInfo.map(({src,...data})=>{
   if(report&&!touch)writeFileSync(join(dir,data.key+'.png'),Buffer.from(src,'base64'));
   return data
  });
  assert.equal(new Set(iconInfo.map(i=>i.src)).size,4);
  await step(95);await shot('A1-lock');
  if(!touch){
   await page.evaluate(()=>{gem.locked=false;renderCargo()});
   const b=await page.locator('#bagGrid [data-item="'+await page.evaluate(()=>gem.id)+'"]').boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
   await page.mouse.down();await page.mouse.move(b.x-85,b.y+100,{steps:5});
   await step(65);
   await page.evaluate(()=>check(drag?.moved&&el('carry')?.querySelector('canvas')&&drag.o===gem,'no real drag image'));
   await shot('A1-drag');
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.up();
   await page.evaluate(()=>check(!drag&&!el('carry')&&p.bag.includes(gem),'drag failed to return'))
  }
  await page.evaluate(()=>{
   leavePanel();
   restoreProgress(decodeProgress(beforeVisualStock));
   fullCamp();
   const o=findRelicCopies(m7.key)[0].o;
   panel('merchant');
   check(!sellItem(o)&&sellItem(o)&&campGold()===13140000&&!findRelicCopies(m7.key).length,'zero-stock sale');
   leavePanel();
   check(exHeartOpenExhibit()&&el('heartExhibit')?.innerText.includes('持有 ×0'),'missing after sale')
  });
  await step(200);await shot('C2-sold');
  await page.evaluate(()=>{
   const btn=el('heartExhibit').querySelector('[data-do=heartReplay]');
   btn.click();check(exHeartPlaying(),'cannot replay')
  });
  await step(1850);
  await page.keyboard.press('Escape');await step(180);
  await page.evaluate(()=>{
   check(modal==='gallery'&&!exHeartPlaying()&&document.activeElement?.dataset.do==='heartReplay'&&
    !findRelicCopies(m7.key).length&&campGold()===13140000&&exProfile.emberHeart.returnTrips===1,'replay changed state')
  });
  await shot('C2-replay');
  await page.evaluate(()=>{
   leavePanel();const s=snapshot();if(s.version===33)s.version=31;
   delete s.exProfile.emberHeart;s.achievements.title='';
   restoreProgress(decodeProgress(JSON.stringify(s)));fullCamp();
   check(exHeartOpenExhibit()&&el('heartExhibit').innerText.includes('旧档已带回')&&
    (el('heartExhibit').innerText.match(/未记录/g)||[]).length===2,'legacy unknowns')
  });
  await step(180);await shot('C2-legacy');
  console.log('M7.5',prefix,facts.evade,facts.burst, Object.keys(facts.shots).length,'frames');
  return facts;
 },{touch}))
}
if(report)writeFileSync(join(dir,'result.json'),JSON.stringify(results,null,2)+'\n');

// Real-time supplement. Only the browser game viewport is recorded.
// The same site and bag setup are used again in a fresh context.
if(report&&process.argv.includes('--clip'))await m7Test(async page=>{
 const cdp=await page.context().newCDPSession(page);
 await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
  const c=canvas.getContext('2d'),chunks=[];
  const rec=new MediaRecorder(canvas.captureStream(25),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5000000});
  rec.ondataavailable=e=>chunks.push(e.data);
  let n=0;
  window.captureFrame=async src=>{
   const image=new Image();image.src='data:image/jpeg;base64,'+src;await image.decode();
   c.drawImage(image,0,0);if(++n===1)rec.start()
  };
  window.endClip=()=>new Promise(resolve=>{
   rec.onstop=async()=>{
    const reader=new FileReader();
    reader.onload=()=>resolve([reader.result.split(',')[1],n]);
    reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
   };rec.stop()
  });
 });
 let drawing=false;
 cdp.on('Page.screencastFrame',async({data,sessionId})=>{
  await cdp.send('Page.screencastFrameAck',{sessionId});
  if(drawing)return;
  drawing=true;
  try{await page.evaluate(data=>window.captureFrame(data),data)}finally{drawing=false}
 });

 await page.evaluate(()=>{
  const b=m7.start({seed:6004}),o=exSearchNext(b);
  check(o.key===m7.key,'wrong roll');
  p.hp=18;
  const one=DB.all('item_base').filter(o=>o.w===1&&o.h===1&&o.kind==='relic'&&o.code!==m7.key);
  for(let i=0;i<BW*BH;i++)check(insert(loot(one[i%one.length].code)),'full bag');
  exScanDrawBag();exScanSetPack(true);hudState='';hud();render();
  o.progress=Math.max(0,b.exSearch.slots[o.id].seconds-1.25)
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1});
 await page.waitForSelector('#emberHeartReveal',{timeout:5000});
 await page.waitForTimeout(470);
 await page.keyboard.press('b');
 await page.evaluate(()=>check(exSearchState&&el('exScanPack').hidden,'pack must fold'));
 await page.waitForTimeout(540);
 await page.keyboard.press('Space');
 await page.waitForFunction(()=>!exSearchState&&p.act?.k==='roll',null,{timeout:2600});
 await page.waitForTimeout(530);
 await cdp.send('Page.stopScreencast');
 const [data,frames]=await page.evaluate(()=>window.endClip());
 assert(frames>45);
 const probe=await page.evaluate(async data=>{
  const v=document.createElement('video');v.muted=true;
  v.src='data:video/webm;base64,'+data;await v.play();
  const size=[v.videoWidth,v.videoHeight];v.pause();return size
 },data);
 assert.deepEqual(probe,[1280,720]);
 writeFileSync(join(dir,'B1-roll.webm'),Buffer.from(data,'base64'));
 writeFileSync(join(dir,'capture.json'),JSON.stringify({frames,probe})+'\n');console.log('M7.5 B1',frames,probe)
});
