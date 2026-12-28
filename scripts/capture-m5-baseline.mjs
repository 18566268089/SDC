// M5.0. Only the committed 3501 client runs here, in fresh Chromium contexts.
// Run from SDC-pages. Keep fixture keys stable for check-m5-save.mjs.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const ref='ce793f74d5f86997c0269fa62bf9feb6c2f04813';
const origin='https://sdc-m5-old.invalid';
const out=resolve('../docs/reviews/C3-M5/baseline');
const git=(args,input)=>execFileSync('git',args,{input,maxBuffer:80e6});
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifestBlob=git(['show',ref+':docs/version.json']);
const manifest=JSON.parse(manifestBlob);
assert.equal(manifest.channel,'beta');
assert.equal(manifest.build,3501);
const files=new Map([['version.json',manifestBlob]]);
const objects=git(['cat-file','--batch'],manifest.files.map(f=>ref+':docs/'+f.path+'\n').join(''));
let offset=0;
for(const file of manifest.files){
 const start=objects.indexOf(10,offset)+1,body=objects.subarray(start,start+file.size);
 assert.equal(sha(body),file.sha256,file.path);
 files.set(file.path,body);
 offset=start+file.size+1;
}
assert.equal(offset,objects.length);
const types={js:'application/javascript',html:'text/html',css:'text/css',json:'application/json',png:'image/png'};
const artifacts=new Map();
const result={ref,branch:'beta',version:manifest.version,build:manifest.build,verifiedBlobs:manifest.files.length,devices:[]};

// Capture real page frames without requiring the optional Playwright ffmpeg binary.
async function webm(browser,frames){
 const page=await browser.newPage();
 try{
  const {bytes,width,height,codec}=await page.evaluate(async input=>{
   const frames=await Promise.all(input.map(async url=>{const im=new Image();im.src=url;await im.decode();return im}));
   const canvas=document.createElement('canvas');
   canvas.width=frames[0].width;canvas.height=frames[0].height;
   const ctx=canvas.getContext('2d'),stream=canvas.captureStream(12);
   const codec='video/webm;codecs=vp8',rec=new MediaRecorder(stream,{mimeType:codec,videoBitsPerSecond:2400000});
   const chunks=[],done=new Promise((resolve,reject)=>{
    rec.ondataavailable=e=>chunks.push(e.data);
    rec.onstop=resolve;rec.onerror=reject;
   });
   rec.start();
   for(const frame of frames){
    ctx.drawImage(frame,0,0);
    await new Promise(resolve=>setTimeout(resolve,125));
   }
   rec.stop();await done;
   stream.getTracks().forEach(t=>t.stop());
   const blob=new Blob(chunks,{type:'video/webm'});
   const url=URL.createObjectURL(blob),vid=document.createElement('video');
   await new Promise((resolve,reject)=>{vid.onloadeddata=resolve;vid.onerror=reject;vid.src=url});
   const bytes=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)});
   return {bytes,width:vid.videoWidth,height:vid.videoHeight,codec}
  },frames);
  assert.ok(width&&height);
  return {data:Buffer.from(bytes,'base64'),capture:{width,height,codec,frames:frames.length}}
 }finally{await page.close()}
}

async function record(browser,touch){
 const name=touch?'touch':'desktop';
 const viewport=touch?{width:844,height:390}:{width:1280,height:720};
 const context=await browser.newContext({viewport,isMobile:touch,hasTouch:touch,serviceWorkers:'block'});
 const errors=[],frames=[];
 try{
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),key=decodeURIComponent(url.pathname.slice(1));
   if(url.origin!==origin)return route.abort();
   if(key==='writer.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Peer</title>'});
   return files.has(key)?route.fulfill({body:files.get(key),contentType:types[key.split('.').at(-1)]}):route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/index.html');
  const click=async selector=>{const button=page.locator(selector);if(touch)await button.tap();else await button.click()};
  const sample=async n=>{
   for(let i=0;i<n;i++){
    const shot=await page.screenshot({type:'jpeg',quality:88});
    frames.push('data:image/jpeg;base64,'+shot.toString('base64'));
    await page.waitForTimeout(75)
   }
  };
  const camp=await page.evaluate(()=>{
   let seed=3501;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   init();
   p.bag=p.bag.filter(o=>o.kind==='currency'||o.key==='knife');
   const sword=loot('sword');
   if(!insert(sword)||!equip(sword))throw Error('failed to equip primary');
   exMapPrepare({form:'river',size:'small',seed:340629,entryIndex:0,bonus:false});
   if(!saveGame({forceDisk:true}))throw Error(saveError);
   panel('gate');
   return localStorage.getItem(SAVE_KEY)
  });
  const s=JSON.parse(camp);
  assert.deepEqual([s.version,s.economyVersion,s.home,s.hero.gear[0].key],[30,1,true,'sword']);
  const primary=s.hero.gear[0].id,spare=s.hero.bag.find(o=>o.key==='knife').id;
  assert.equal(s.hero.bag.find(o=>o.key==='coin').count,120000);
  await sample(6);
  await click('#panel [data-do="depart"]');
  const field=await page.evaluate(()=>{
   if(!exActive()||!saveGame({forceDisk:true}))throw Error('departure failed '+saveError);
   return localStorage.getItem(SAVE_KEY)
  });
  const f=JSON.parse(field);
  assert.deepEqual([f.version,f.economyVersion,f.home,f.trip.ex.gold,f.trip.ex.gear],[30,1,false,120000,[primary]]);
  assert.ok(f.hero.bag.some(o=>o.id===spare));
  await sample(7);
  const rejected=await page.evaluate(()=>{
   const read=()=>localStorage.getItem(SAVE_KEY),raw=read();
   const invalid=mutate=>{
    const s=JSON.parse(raw);mutate(s);
    try{decodeProgress(JSON.stringify(s));throw Error('accepted')}
    catch(e){if(e.message==='accepted')throw e;return e.message}
   };
   const overLimit=invalid(s=>{s.hero.bag.find(o=>o.key==='coin').count=ECO_GOLD_LIMIT+1});
   const duplicateId=invalid(s=>{s.hero.bag.find(o=>o.key==='knife').id=s.hero.gear[0].id});
   if(read()!==raw)throw Error('bad input overwrote field save');
   const put=Storage.prototype.setItem;
   // Keep the same write failure active until the retry screen is captured.
   Storage.prototype.setItem=function(key,value){
    if(key===SAVE_KEY)throw new DOMException('M5.0 quota','QuotaExceededError');
    return put.call(this,key,value)
   };
   window.releaseWrite=()=>{Storage.prototype.setItem=put};
   lastHit='狼王';p.hp=0;endRun(false);
   const blocked=exRetry&&modal==='summary'&&home;
   exAction('ex-again');
   return {overLimit,duplicateId,refusedWrite:{blocked,departureBlocked:home&&exRetry,fieldUnchanged:read()===raw,error:saveError}}
  });
  assert.ok(rejected.overLimit&&rejected.duplicateId);
  assert.ok(rejected.refusedWrite.blocked&&rejected.refusedWrite.departureBlocked&&rejected.refusedWrite.fieldUnchanged);
  await sample(14);
  await page.locator('#b35Death').waitFor({state:'detached'});
  await sample(4);
  await page.evaluate(()=>window.releaseWrite());
  await click('#panel [data-do="ex-retry"]');
  const {death,repeated}=await page.evaluate(()=>{
   const raw=localStorage.getItem(SAVE_KEY);
   exAction('ex-retry');exAction('ex-retry');
   const duplicate=exFinish(false,'重复阵亡');
   decodeProgress(raw);
   return {death:raw,repeated:{duplicate,deaths:chronicle.deaths,unchanged:raw===localStorage.getItem(SAVE_KEY),retry:exRetry}}
  });
  assert.deepEqual(repeated,{duplicate:false,deaths:1,unchanged:true,retry:false});
  const d=JSON.parse(death),report=d.exProfile.last;
  assert.deepEqual([d.home,d.version,d.economyVersion,d.hero.gear[0].id,report.result,report.gold,report.cashDelta],[true,30,1,primary,'death',0,-120000]);
  assert.ok(report.lost.some(o=>o.itemId===spare)&&report.lost.some(o=>o.key==='coin'&&o.count===120000));
  assert.equal(report.net,-report.loss);
  await sample(11);
  await click('#panel .btn[data-do="back"]');
  await sample(6);
  const peer=await context.newPage();
  await peer.goto(origin+'/writer.html');
  const newer=await peer.evaluate(key=>{
   const next=JSON.parse(localStorage.getItem(key));
   next.time+=10000;
   const raw=JSON.stringify(next);localStorage.setItem(key,raw);return raw
  },await page.evaluate(()=>SAVE_KEY));
  const conflict=await page.evaluate(raw=>{
   const saved=saveGame({forceDisk:true});
   return {saved,staleWriterBlocked:!readyToSave,peerPreserved:localStorage.getItem(SAVE_KEY)===raw}
  },newer);
  assert.deepEqual(conflict,{saved:false,staleWriterBlocked:true,peerPreserved:true});
  assert.deepEqual(errors,[]);
  if(!touch){
   for(const [file,raw] of Object.entries({camp,field,death}))artifacts.set(file+'.json',raw);
   artifacts.set('report.json',JSON.stringify(report,null,2)+'\n');
  }
  const ledger={primary,spare,gold:f.trip.ex.gold,loss:report.loss,net:report.net,cashDelta:report.cashDelta};
  if(touch)assert.deepEqual(ledger,result.devices[0].ledger);
  const {data,capture}=await webm(browser,frames);
  artifacts.set(name+'.webm',data);
  result.devices.push({name,viewport,ledger,negative:{...rejected,repeated,conflict},capture,errors});
  console.log(name,ledger,capture)
 }finally{await context.close()}
}
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 result.browser=browser.version();
 for(const touch of [false,true])await record(browser,touch);
}finally{await browser.close()}
result.artifacts=Object.fromEntries([...artifacts].map(([file,data])=>[file,{bytes:Buffer.byteLength(data),sha256:sha(data)}]));
const {primary,spare,loss}=result.devices[0].ledger;
artifacts.set('capture.json',JSON.stringify(result,null,2)+'\n');
artifacts.set('README.md',`# C3-M5.0 · 3501 旧行为冻结

[原始结果与文件摘要](capture.json) · [桌面鼠标录像](desktop.webm) · [横屏触控模拟录像](touch.webm)

基线为 beta 提交 ${ref}，版本 ${manifest.version}。脚本从 Git 读取并核对清单内 ${files.size-1} 个文件，隔离站点只接受本地响应。运行时 Chrome ${result.browser}。两端均在独立浏览器上下文中用固定种子生成装备，直接打开出征面板，点击或触控出发。脚本触发阵亡和模拟拒写，再点击重试与回营。录像取自实际页面的连续采样帧，以每秒约 8 帧编码，无音轨。横屏使用移动视口与触摸事件模拟，非 Android 真机。没有读取玩家存档或访问云服务。

## 兼容样本

- [营地](camp.json) → [在途](field.json) → [死亡归营](death.json) 均为桌面版实际写入的 v30、经济版本 1 原文。[旧战报](report.json) 单独取自归营快照。
- 随身 120,000 金，长剑 ID ${primary} 穿戴，双匕 ID ${spare} 在行囊。旧出征只登记长剑。阵亡时保留原剑，金币和双匕损失合计 ${loss.toLocaleString('en-US')} 金。两端按同一身份与金额校验。
- 两端均测试金额越界与背包重号的解码拒绝、拒写时在途存档不被覆盖、重复提交仅一次死亡、同源另一页更新后阻止本页覆盖。具体异常和布尔结果见 capture.json。
- 受影响的旧断言见 scripts/check-expedition-summary.mjs 第 6～34 行、check-expedition-cargo.mjs 第 40～58 行、check-economy-settlement.mjs 第 120～140 行、check-economy-choices.mjs 第 9～43 行。旧在途按原规则结算，新出发另验 M5。

在 SDC-pages 运行 \`node scripts/capture-m5-baseline.mjs\`。需能加载 playwright-core 并有 Chrome，或设置 SDC_BROWSER=msedge。首次写入本目录，重跑在同目录下按时间另存，不覆盖已冻结样本。时间戳、运行中帧位置与视频压缩字节可能变化。
`);
const dest=existsSync(out)?resolve(out,'replay-'+Date.now()):out;
mkdirSync(dest,{recursive:true});
for(const [file,data] of artifacts)writeFileSync(resolve(dest,file),data,{flag:'wx'});
console.log('C3-M5.0',dest)
