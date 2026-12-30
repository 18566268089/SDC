// Capture just the test game's compositor. No desktop, microphone or profile.
import {m7Test,auditDir} from './m7-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const honors=process.argv.includes('--honors');
const folder=honors?join(auditDir,'../exhibit'):auditDir;
mkdirSync(folder,{recursive:true});
await m7Test(async page=>{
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
 let duration;
 if(honors){
  await page.evaluate(()=>{
   // Use a genuine returned copy, then sell it before recording the museum.
   const item=m7.take(m7.start({seed:6004,cash:1}));m7.finish();exHeartDismiss();
   pendingStoryQueue=[];dialogueState=null;leavePanel();panel('merchant');
   check(!sellItem(item)&&sellItem(item)&&campGold()===13140001,'sale');
   leavePanel();story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   worldBubbles=[];notice=0;el('toast').hidden=true;begin();updateRadar();hud();render()
  });
  await page.waitForTimeout(350);
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1});
  await page.waitForTimeout(1950);
  await page.mouse.click(1156,284);
  await page.waitForSelector('#heartExhibit',{timeout:2900});
  await page.waitForTimeout(2500);
  await page.locator('[data-do=heartReplay]').click();
  const started=Date.now();
  await page.waitForSelector('#emberHeartShow',{state:'detached',timeout:7600});
  duration=Date.now()-started;
  assert(duration>4450&&duration<6400);
  await page.evaluate(()=>check(el('heartExhibit')&&document.activeElement.dataset.do==='heartReplay'&&
   !findRelicCopies(m7.key).length&&exProfile.emberHeart.returnTrips===1&&campGold()===13140001,'replay changed settlement'));
  await page.waitForTimeout(1300);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>check(!modal&&home,'camp return'));
  await page.waitForTimeout(1000)
 }else{
  await page.evaluate(()=>{
   const b=window.captureBox=m7.start({seed:6004});exScanSetPack(true);
   const first=exSearchNext(b);
   check(first.key===m7.key,'expected initial slot');
   first.progress=Math.max(0,b.exSearch.slots[first.id].seconds-.55)
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1});
  await page.waitForSelector('#emberHeartReveal',{timeout:6000});
  await page.waitForTimeout(1520);
  await page.evaluate(()=>{
   m7.take(captureBox,'safe');m7.finish('death');check(emberShow,'not first')
  });
  const started=Date.now();
  await page.waitForSelector('#emberHeartShow',{state:'detached',timeout:7600});
  duration=Date.now()-started;
  assert(duration>4450&&duration<6400);
  await page.evaluate(()=>check(modal==='summary'&&!el('veil').inert&&exProfile.emberHeart.returnTrips===1,'natural completion'));
  await page.waitForTimeout(900);
 }
 await cdp.send('Page.stopScreencast');
 const [data,frames]=await page.evaluate(()=>window.endClip());
 assert(frames>45);
 const probe=await page.evaluate(async data=>{
  const v=document.createElement('video');v.muted=true;
  v.src='data:video/webm;base64,'+data;await v.play();
  const size=[v.videoWidth,v.videoHeight];v.pause();return size
 },data);
 assert.deepEqual(probe,[1280,720]);
 writeFileSync(join(folder,honors?'m7-honors.webm':'m7-discovery.webm'),Buffer.from(data,'base64'));
 console.log('M7 clip',JSON.stringify({duration,frames,probe}))
});
