// All traffic stays inside a disposable browser context. No user profile, server or cloud access.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'), baseline='d5eae60';
const types={js:'application/javascript',html:'text/html',css:'text/css',json:'application/json'};
export async function economyTest(fn,{legacy=false,history=false,revision=history?baseline:null,touch=false,raw=null,headed=false,seed=41305,modify,m6=false}={}){
 const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:!headed});
 const origin='https://sdc-economy'+(history?'-history':legacy?'-old':'')+'.invalid', errors=[];
 try {
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  page.on('pageerror',e=>errors.push(e.stack));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),rel=decodeURIComponent(url.pathname.slice(1)),file=resolve(root,rel);
   if(url.origin!==origin||!file.startsWith(root+sep))return route.abort();
   try{
    const contentType=types[rel.split('.').at(-1)];
    if(!contentType){
     // Historical clients can reference images absent from the current tree.
     if(revision&&rel.endsWith('.webp'))return route.fulfill({contentType:'image/webp',
      body:execFileSync('git',['show',revision+':docs/'+rel],{maxBuffer:16e6})});
     return route.fulfill({path:file})
    }
    let data=revision?execFileSync('git',['show',revision+':docs/'+rel],{maxBuffer:16e6}):readFileSync(file);
    // Exercise the actual legacy channel policy in the same source tree.
    if(legacy&&!history){
     if(rel==='index.html')data=data.toString().replace('data-channel="beta"','data-channel="stable"');
     if(rel==='platform.js')data=data.toString().replace("const CHANNEL = 'beta'","const CHANNEL = 'stable'")
    }
    return route.fulfill({contentType:contentType+'; charset=utf-8',body:modify?modify(rel,data.toString()):data});
   }catch{return route.abort()}
  });
  await page.addInitScript(({raw,seed,m6})=>{
   if(m6)window.SDC_M6_TEST=true;
   if(raw&&!sessionStorage.getItem('seeded')){
    localStorage.setItem('emberWatch.camp.v22.beta'+(m6?'.m6':''),typeof raw==='string'?raw:JSON.stringify(raw));
    sessionStorage.setItem('seeded','1');
   }
   if(seed!==null)Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   window.check=window.ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
   window.replay=()=>decodeProgress(JSON.stringify(snapshot()));
   window.empty=()=>{
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();p.bag.length=0;vault.items=[];safe.items=[];discoveredRelics=[];exLegacy=false
   };
   window.visit=q=>{p.x=q.x;p.y=q.y};
   window.dock=()=>{visit(route.exMap.exits[0]);useNearby();ensure(trip.ex.exit,'exit');exExitTick(7);ensure(modal==='exDock','dock')};
  },{raw,seed,m6});
  await page.goto(origin+'/index.html');
  if(!modify)assert.deepEqual(errors,[]);
  const out=await fn(page,origin);
  if(!modify)assert.deepEqual(errors,[]);
  return out
 }finally{await browser.close()}
}
export async function legacySnapshot(make=()=>snapshot()){
 return economyTest(page=>page.evaluate(make),{history:true})
}
