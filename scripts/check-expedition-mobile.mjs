// Run from SDC-pages with playwright-core on NODE_PATH. Optional argument:
// path to an evidence JSON file. Only files under docs are served, using a
// fresh offline Chromium context. This is a browser simulation, not an APK.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),origin='https://sdc-offline.invalid',game=origin+'/index.html';
const beta='emberWatch.camp.v22.beta',stable='emberWatch.camp.v22';
const expectedPath='emberwatch/'+beta+'.json';
const scripts=Array.from(readFileSync(resolve(root,'index.html'),'utf8').matchAll(/<script src="\.\/([^"?]+)/g),m=>m[1])
 .filter(path=>path.startsWith('expedition/')||path.startsWith('u2-')||['platform.js','data/bundle.js'].includes(path));
assert(scripts.includes('expedition/world.js')&&scripts.includes('platform.js')&&scripts.includes('data/bundle.js'));
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 const viewport={width:844,height:390};
 const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,offline:true,serviceWorkers:'block'});
 const report={browser:browser.version(),viewport,
  boundary:'Chrome 横屏触控模拟。断网状态下仅从本地 docs 提供资源。注入 Capacitor Android 与内存 Filesystem，模拟 visibilitychange 和 pagehide。重启时从浏览器 localStorage 读回。未验证 APK、实际设备文件读写、系统强杀或真实更新器。',
  blocked:[]};
 let missing='',missCount=0,unexpected=[],errors=[];
 await context.route('**/*',r=>{
  const url=new URL(r.request().url()),asset=url.pathname.slice(1),path=resolve(root,asset);
  if(url.origin!==origin||!path.startsWith(root+sep)){unexpected.push(url.origin);return r.abort()}
  if(asset==='blank')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>storage</title>'});
  if(missing===asset){missCount++;return r.abort('internetdisconnected')}
  return r.fulfill({path})
 });
 await context.addInitScript(({stable,beta})=>{
  if(location.origin==='null')return;
  let seed=528642;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Stop only the automatic game clock. Touch input and render callbacks
  // use the browser as usual. Drive a repeatable number of physics steps.
  const frameRequest=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>f.name==='frame'?0:frameRequest(f);
  const test=window.mobileProbe={writes:[],keys:[],reads:[],fail:false};
  for(const method of ['setItem','removeItem','getItem','clear']){
   const original=Storage.prototype[method];
   Storage.prototype[method]=function(key,...args){
    if(this===localStorage&&(method==='clear'||String(key).startsWith('emberWatch.camp.')||String(key).startsWith('emberWatch.gm.'))){
     (method==='getItem'?test.reads:test.keys).push(key||'*')
    }
    return original.apply(this,[key,...args])
   }
  }
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{
   Filesystem:{async writeFile(file){
    test.writes.push({...file,rejected:test.fail});
    if(test.fail)throw Error('simulated DATA write rejected');
    test.disk=file.data;
    return {uri:'memory://'+file.path}
   }},App:{addListener(name,listener){if(name==='backButton')test.back=listener}}
  }};
  test.life=hidden=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
   Object.defineProperty(document,'visibilityState',{configurable:true,value:hidden?'hidden':'visible'});
   document.dispatchEvent(new Event('visibilitychange'))
  };
  test.protected=()=>localStorage[stable]==='stable-sentinel'&&
   localStorage['emberWatch.gm.v22.beta']==='gm-sentinel'&&
   localStorage[beta+'.beforeImport']==='beta-backup-sentinel'
 },{stable,beta});
 const page=await context.newPage();
 page.setDefaultTimeout(4500);
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(origin+'/blank');
 await page.evaluate(({stable,beta})=>{
  localStorage[stable]='stable-sentinel';
  localStorage['emberWatch.gm.v22.beta']='gm-sentinel';
  localStorage[beta+'.beforeImport']='beta-backup-sentinel'
 },{stable,beta});
 await page.goto(game);
 const boot=await page.evaluate(()=>{
  pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
  modeChoice=0;unlockedWorldTier=worldTierChoice=0;
  const m=exMapPrepare({size:'large',form:'lake',seed:341899});
  panel('gate');
  return {offline:!navigator.onLine,touch:mobile,env:sdcPlatform.env,channel:sdcPlatform.channel,
   key:SAVE_KEY,ready:readyToSave,seed:m.seed,mapVersion:m.version,back:typeof mobileProbe.back==='function'}
 });
 assert.deepEqual(boot,{offline:true,touch:true,env:'android',channel:'beta',key:beta,ready:true,seed:341899,mapVersion:3,back:true});
 report.boot=boot;
 await page.locator('#panel [data-do="depart"]').tap();
 const background=await page.evaluate(async()=>{
  if(home||!route?.exMap)throw Error('touch departure failed '+modal);
  begin();const m=route.exMap;
  const s=m.plots.sites.find(site=>site.tag==='plot-1'),b=chests.find(c=>c.exPlace===s.tag);
  // Isolate persistence from pathfinding. Begin the test at an indoor box.
  p.x=s.x;p.y=s.y;p.foot={x:p.x,y:p.y};uncover();render();useNearby();
  for(let i=0;i<10;i++)step(1/60);
  if(exSearchState!==b)throw Error('indoor interaction failed');
  const item=exSearchNext(b);
  if(!saveGame({verify:true}))throw Error('pending save failed');
  const before=mobileProbe.writes.length;
  for(let i=0;i<7;i++)step(1/60);
  mobileProbe.life(true);
  // A forced write drains asynchronously after the preceding per-slot writer.
  await new Promise(resolve=>setTimeout(resolve,0));
  const raw=localStorage.getItem(SAVE_KEY),saved=decodeProgress(raw);
  const files=mobileProbe.writes,latest=files.at(-1),savedBox=saved.level.chests.find(c=>c.id===b.id);
  const result={before,after:files.length,pause:modal,room:exPlotInside(m.plots,p.x,p.y),
   key:latest.path,pathOptions:[latest.directory,latest.encoding,latest.recursive],
   sameBytes:mobileProbe.disk===raw,saveBytes:new TextEncoder().encode(raw).length,
   clock:m.clock,seed:m.seed,trip:trip.id,box:b.id,item:item.id,progress:item.progress,
   sameProgress:savedBox.items.find(o=>o.id===item.id).progress===item.progress,
   protected:mobileProbe.protected(),bridgePaths:[...new Set(files.map(f=>f.path))]};
  mobileProbe.life(false);
  return result
 });
 assert.equal(background.pause,'pause');
 assert(background.after>=background.before+2,'pending and forced writes not issued');
 assert.equal(background.room,'plot-1');assert.equal(background.seed,341899);
 assert.deepEqual(background.bridgePaths,[expectedPath]);
 assert.deepEqual(background.pathOptions,['DATA','utf8',true]);
 assert(background.sameBytes&&background.sameProgress&&background.progress>0&&background.protected);
 report.background=background;

 async function resumed(){
  const actual=await page.evaluate(({box,item})=>{
   const m=route?.exMap,b=chests.find(c=>c.id===box);
   return {ready:readyToSave,field:!home,seed:m?.seed,clock:m?.clock,trip:trip.id,
    room:m&&exPlotInside(m.plots,p.x,p.y),progress:b?.items.find(o=>o.id===item)?.progress,
    protected:mobileProbe.protected(),offline:!navigator.onLine}
  },background);
  assert.deepEqual(actual,{ready:true,field:true,seed:background.seed,clock:background.clock,
   trip:background.trip,room:'plot-1',progress:background.progress,protected:true,offline:true});
  assert.deepEqual(errors,[]);return actual
 }
 await page.reload();report.resumed=await resumed();
 report.failedMirror=await page.evaluate(async()=>{
  mobileProbe.fail=true;
  const ok=saveGame({forceDisk:true,verify:true});
  window.dispatchEvent(new Event('pagehide'));
  await new Promise(resolve=>setTimeout(resolve,0));
  const files=mobileProbe.writes;
  return {ok,rejected:files.filter(f=>f.rejected).length,paths:[...new Set(files.map(f=>f.path))],
   fallback:localStorage.getItem(SAVE_KEY)===files.at(-1).data,protected:mobileProbe.protected()}
 });
 assert.deepEqual(report.failedMirror,{ok:true,rejected:2,paths:[expectedPath],fallback:true,protected:true});
 await page.reload();report.localRecovery=await resumed();
 await page.goto(origin+'/blank');
 const raw=await page.evaluate(beta=>localStorage.getItem(beta),beta);
 assert.equal(JSON.parse(raw).channel,'beta');
 const art='expedition/ember-honor-art.js';
 for(const name of scripts){
  if(name===art)continue;
  missing=name;missCount=0;errors=[];
  await page.goto(game);
  const state=await page.evaluate(({raw,beta})=>{
   mobileProbe.life(true);window.dispatchEvent(new Event('pagehide'));mobileProbe.life(false);
   const {reads,keys,writes}=mobileProbe;
   return {same:localStorage[beta]===raw,protected:mobileProbe.protected(),writes:writes.length,
    reads:reads.length,changes:keys.length,retry:!!document.querySelector('#resourceError button'),
    notice:document.body.innerText.includes('已暂停读写存档')}
  },{raw,beta});
  assert.equal(missCount,1,name);
  assert.deepEqual(errors,[name==='platform.js'?'Release channel mismatch':'Expedition resources incomplete'],name);
  assert.deepEqual(state,{same:true,protected:true,writes:0,reads:0,changes:0,retry:name!=='platform.js',notice:true},name);
  report.blocked.push({name,...state})
 }
 missing='';errors=[];
 await Promise.all([page.waitForEvent('load'),page.locator('#resourceError button').tap()]);
 report.retry=await resumed();
 // A missing optional background never disables a valid save. Verify
 // the actual fallback, the exit and the original in-progress expedition.
 {
  const name=missing=art;missCount=0;errors=[];
  await page.goto(game);
  assert.equal(missCount,1,name);
  report.optionalArt=await resumed();
  const fallback=await page.evaluate(()=>{
   panel('gallery','heart');
   const visible=el('heartStage')?.hidden&&el('heartExhibit').innerText.includes('展台暂未载入')&&
    el('heartExhibit').innerText.includes('首次带回后永久点亮');
   el('panel').querySelector('.close').click();
   return visible&&modal!=='gallery'&&mobileProbe.protected()
  });
  assert.equal(fallback,true,name);assert.deepEqual(errors,[]);
 }
 missing='';
 await page.goto(origin+'/blank');
 const bad=raw.slice(0,-9);
 await page.evaluate(({bad,beta})=>{localStorage[beta]=bad},{bad,beta});
 await page.goto(game);
 report.corrupt=await page.evaluate(({beta,bad})=>{
  mobileProbe.life(true);window.dispatchEvent(new Event('pagehide'));
  return {ready:readyToSave,save:saveGame({forceDisk:true}),changed:localStorage[beta]!==bad,
   diskWrites:mobileProbe.writes.length,changes:mobileProbe.keys.length,
   warning:el('saveWarning').textContent.includes('暂停写入'),protected:mobileProbe.protected()}
 },{beta,bad});
 assert.deepEqual(report.corrupt,{ready:false,save:false,changed:false,diskWrites:0,changes:0,warning:true,protected:true});
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 console.log(JSON.stringify({...report,blocked:report.blocked.length}));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
