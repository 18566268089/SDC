// Same origin, two release paths and one disposable browser profile. No network.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
const root=resolve('docs'),origin='https://sdc-saves.invalid',errors=[];
try{
 const context=await browser.newContext({acceptDownloads:true});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin||!url.pathname.startsWith('/SDC/'))return route.abort();
  const beta=url.pathname.startsWith('/SDC/beta/'),channel=beta?'beta':'stable';
  const rel=url.pathname.slice(beta?'/SDC/beta/'.length:'/SDC/'.length)||'index.html';
  const path=resolve(root,rel);
  if(!path.startsWith(root+sep))return route.abort();
  if(rel==='index.html'||rel==='platform.js'){
   const contents=await readFile(path,'utf8');
   const body=rel==='index.html'
    ?contents.replace(/data-channel="(stable|beta)"/,'data-channel="'+channel+'"')
    :contents.replace(/const CHANNEL\s*=\s*'(stable|beta)'/,"const CHANNEL = '"+channel+"'");
   return route.fulfill({body,contentType:rel==='index.html'?'text/html; charset=utf-8':'application/javascript; charset=utf-8'})
  }
  return route.fulfill({path})
 });
 const open=async (beta,diskRaw)=>{
  const page=await context.newPage();page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  if(diskRaw)await page.addInitScript(raw=>{
   window.sdcDesktop={raw,reads:[],writes:[],
    readSaveSync(key){this.reads.push(key);return this.raw},
    writeSave(key,value){this.writes.push([key,JSON.parse(value).channel||'stable'])}
   }
  },diskRaw);
  await page.goto(origin+(beta?'/SDC/beta/':'/SDC/'));
  const channel=beta?'beta':'stable';
  assert.deepEqual(await page.evaluate(()=>[document.documentElement.dataset.channel,window.sdcPlatform.channel,readyToSave,saveError]),
   [channel,channel,true,'']);
  return page
 };
 const exportFile=async page=>{
  const [dl]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>downloadProgress())]);
  return {name:dl.suggestedFilename(),raw:await readFile(await dl.path(),'utf8')}
 };
 const stable=await open(false);
 const old=await stable.evaluate(()=>{
  const data=snapshot();data.chronicle.runs=37;data.version=28;
  delete data.exProfile;delete data.exSearchLuck;
  const raw=JSON.stringify(data);
  localStorage.removeItem(SAVE_KEY);
  localStorage.setItem('emberWatch.camp.v21',raw);
  localStorage.setItem(GM_SAVE_KEY,'archived GM');
  localStorage.setItem(BACKUP_KEY,'archived backup');
  readyToSave=false;init();loadGame();
  return [SAVE_KEY,GM_SAVE_KEY,BACKUP_KEY,chronicle.runs,readyToSave,saveError,localStorage.getItem(SAVE_KEY+'.before29')===raw]
 });
 assert.deepEqual(old,['emberWatch.camp.v22','emberWatch.gm.v22','emberWatch.camp.v22.beforeImport',37,true,'',true]);
 const original=await exportFile(stable);
 assert.match(original.name,/^Ember-v0\./);
 assert.equal(JSON.parse(original.raw).channel,undefined);
 const beta=await open(true);
 assert.deepEqual(await beta.evaluate(()=>[SAVE_KEY,GM_SAVE_KEY,BACKUP_KEY,chronicle.runs,backupExists(),
  JSON.parse(localStorage.getItem(SAVE_KEY)).channel,localStorage.getItem(SAVE_KEY+'.before29')]),
  [old[0]+'.beta',old[1]+'.beta',old[0]+'.beta.beforeImport',0,false,'beta',null]);
 const imported=await beta.evaluate(raw=>{
  const writes=[];
  window.sdcPlatform.saveFile=(key,value)=>writes.push([key,JSON.parse(value).channel]);
  chronicle.runs=9;saveGame({forceDisk:true,verify:true});
  showImport(raw,'file');
  const installed=installSave(),back=JSON.parse(localStorage.getItem(BACKUP_KEY));
  return [installed,chronicle.runs,JSON.parse(localStorage.getItem(SAVE_KEY)).channel,back.channel,back.chronicle.runs,writes]
 },original.raw);
 const fileWrite=[old[0]+'.beta','beta'];
 assert.deepEqual(imported,[true,37,'beta','beta',9,[fileWrite,fileWrite]]);
 const copied=await exportFile(beta);
 assert.match(copied.name,/^Ember-beta-v0\./);
 assert.equal(JSON.parse(copied.raw).game,'ember-watch-beta');
 const betaRaw=await beta.evaluate(raw=>{
  if(decodeProgress(raw).chronicle.runs!==37)throw Error('beta export unreadable');
  showImport(localStorage.getItem(BACKUP_KEY),'backup');
  if(!installSave()||chronicle.runs!==9)throw Error('beta backup failed');
  return localStorage.getItem(SAVE_KEY)
 },copied.raw);
 assert.equal(JSON.parse(betaRaw).channel,'beta');
 const blocked=await stable.evaluate(files=>{
  const before=localStorage.getItem(SAVE_KEY);
  for(const [source,raw] of files){
   try{showImport(raw,source);return 'accepted '+source}
   catch(e){if(!e.message.includes('测试版'))throw e}
  }
  return [readyToSave,!incoming,chronicle.runs,before===localStorage.getItem(SAVE_KEY),
   localStorage.getItem(GM_SAVE_KEY),localStorage.getItem(BACKUP_KEY)]
 },[['file',copied.raw],['cloud',betaRaw],['github',betaRaw],['backup',betaRaw]]);
 assert.deepEqual(blocked,[true,true,37,true,'archived GM','archived backup']);
 const gm=await beta.evaluate(()=>{
  localStorage.setItem(GM_SAVE_KEY,'unreadable');
  toggleGMMode();
  const archived=Object.keys(localStorage).some(k=>k.startsWith(GM_SAVE_KEY+'.unreadable.')&&localStorage.getItem(k)==='unreadable');
  const entered=gmMode&&saveGame()&&JSON.parse(localStorage.getItem(GM_SAVE_KEY)).channel==='beta';
  toggleGMMode();
  return [archived,entered,!gmMode,chronicle.runs,localStorage.getItem('emberWatch.gm.v22')]
 });
 assert.deepEqual(gm,[true,true,true,9,'archived GM']);
 await beta.reload();
 assert.deepEqual(await beta.evaluate(()=>[readyToSave,chronicle.runs,saveError]),[true,9,'']);
 assert.deepEqual(await stable.evaluate(()=>[readyToSave,chronicle.runs,saveError]),[true,37,'']);
 // A second beta tab must still trigger the same-channel conflict warning.
 const beta2=await open(true);
 await beta2.evaluate(()=>{chronicle.runs++;saveGame()});
 await beta.waitForFunction(()=>!readyToSave&&saveError.includes('另一标签页'));
 assert.deepEqual(await stable.evaluate(()=>[readyToSave,chronicle.runs,saveError]),[true,37,'']);
 await Promise.all([stable.close(),beta.close(),beta2.close()]);
 // A newer disk file from the wrong release must not replace the local slot on startup.
 for(const isBeta of [false,true]){
  const foreign=JSON.parse(isBeta?original.raw:betaRaw);
  foreign.time=Date.now()+60000;
  const page=await open(isBeta,JSON.stringify(foreign));
  const disk=await page.evaluate(()=>{
   const bridge=window.sdcDesktop,first=chronicle.runs,data=snapshot();
   data.chronicle.runs=42;data.time=Date.now()+60000;
   bridge.raw=JSON.stringify(data);
   readyToSave=false;init();loadGame();
   return [first,chronicle.runs,saveGame({verify:true,forceDisk:true}),bridge.reads,bridge.writes]
  });
  const key=old[0]+(isBeta?'.beta':'');
  assert.deepEqual(disk,[isBeta?10:37,42,true,[key,key],[[key,isBeta?'beta':'stable']]]);
  await page.close()
 }
 assert.deepEqual(errors,[]);
 console.log('Same-origin stable/beta slots, legacy load, desktop hydration, one-way import, export, backup, cloud rejection, GM recovery and tab conflicts passed.')
}finally{await browser.close()}
