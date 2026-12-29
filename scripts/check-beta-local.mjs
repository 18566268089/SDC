// Real beta entry point with disposable browser storage. Every HTTP request is intercepted.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'msedge',headless:true});
const root=resolve('docs'),base='https://sdc-local.invalid/SDC/beta/';
const errors=[],blocked=[],cloudAccess=[];
const sentinels={
 'sdc.pages.sync.v1.beta':JSON.stringify({id:'fixture',revision:7,time:1,dirty:true}),
 'sdc.pages.auth.v1.beta':JSON.stringify({user:{id:'fixture'}}),
 'sdc.github.sync.v1.beta':JSON.stringify({automatic:true,anchor:{dirty:true}}),
 'sdc.pages.sync.v1':'stable link',
 'sdc.pages.auth.v1':'stable account',
 'sdc.github.sync.v1':'stable settings',
 'emberWatch.camp.v22':'stable progress'
};
try{
 const context=await browser.newContext({acceptDownloads:true,serviceWorkers:'block'});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  const file=decodeURIComponent(url.pathname.slice('/SDC/beta/'.length))||'index.html';
  const path=resolve(root,file);
  if(!url.href.startsWith(base)||!path.startsWith(root+sep)||file==='config.json'||/^supabase.*\.js$/i.test(file)){
   blocked.push(url.origin===new URL(base).origin?file:url.hostname);return route.abort()
  }
  return route.fulfill({path})
 });
 await context.routeWebSocket('**/*',ws=>{blocked.push('websocket');ws.close()});
 const page=await context.newPage();
 page.setDefaultTimeout(10000);
 page.on('pageerror',err=>errors.push(err.message));
 await page.exposeFunction('cloudTouched',k=>cloudAccess.push(k));
 await page.addInitScript(values=>{
  if(!sessionStorage.getItem('seeded')){
   for(const [key,value] of Object.entries(values))localStorage.setItem(key,value);
   sessionStorage.setItem('seeded','1')
  }
  const read=Storage.prototype.getItem;
  window.originalBindings=()=>Object.keys(values).map(k=>read.call(localStorage,k));
  for(const op of ['getItem','setItem','removeItem']){
   const original=Storage.prototype[op];
   Storage.prototype[op]=function(k,...args){
    if(String(k).startsWith('sdc.pages.')||String(k).startsWith('sdc.github.'))window.cloudTouched(op+':'+k);
    return original.call(this,k,...args)
   }
  }
  const open=indexedDB.open.bind(indexedDB);
  indexedDB.open=(name,...args)=>{
   if(String(name).startsWith('sdc.ember.credentials'))window.cloudTouched('credentials');
   return open(name,...args)
  }
 },sentinels);
 const button=cmd=>page.locator('#panel [data-do="'+cmd+'"]');
 const checkSlot=async runs=>{
  assert.deepEqual(await page.evaluate(()=>[window.sdcPlatform.channel,window.sdcPlatform.localOnly,
   typeof window.sdcCloud,readyToSave,saveError,SAVE_KEY,chronicle.runs,originalBindings()]),
   ['beta',true,'undefined',true,'','emberWatch.camp.v22.beta',runs,Object.values(sentinels)]);
 };
 const noCloud=async()=>assert.equal(await page.locator('[data-do=cloud],[data-do=github],#cloudBody').count(),0);
 await page.goto(base);
 await checkSlot(0);
 await page.evaluate(()=>{
  pendingStoryQueue=[];dialogueState=null;chronicle.runs=27;panel('pause')
 });
 await noCloud();
 assert.ok(await button('gmconsole').isVisible());
 await button('save').click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).chronicle.runs),27);
 await page.reload();
 await checkSlot(27);
 await page.evaluate(()=>{pendingStoryQueue=[];dialogueState=null;panel('pause')});
 const pause=await page.locator('#panel').innerText();
 await button('pview-settings').click();
 await noCloud();
 assert.match(pause+await page.locator('#panel').innerText(),/仅本地存档/);
 await button('uk-storage').click();
 await noCloud();
 const [download]=await Promise.all([page.waitForEvent('download'),button('export').click()]);
 const raw=await readFile(await download.path());
 assert.equal(JSON.parse(raw).channel,'beta');
 assert.equal(JSON.parse(raw).chronicle.runs,27);
 await page.evaluate(()=>{chronicle.runs=28;if(!saveGame())throw Error('save failed')});
 const [picker]=await Promise.all([page.waitForEvent('filechooser'),button('import').click()]);
 await picker.setFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer:raw});
 await button('applysave').click();
 await checkSlot(27);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(BACKUP_KEY)).chronicle.runs),28);
 await page.evaluate(()=>{pauseView='settings';panel('pause')});
 await button('controls').click();
 await noCloud();
 await page.evaluate(()=>{pauseView='root';panel('pause')});
 await button('gmconsole').click();
 assert.deepEqual(await page.evaluate(()=>[gmMode,activeSaveKey(),saveGame()]),[true,'emberWatch.gm.v22.beta',true]);
 await page.evaluate(()=>{toggleGMMode();window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('focus'))});
 await page.reload();
 await checkSlot(27);
 await page.close();
 assert.deepEqual(errors,[]);
 assert.deepEqual(blocked,[]);
 assert.deepEqual(cloudAccess,[]);
 console.log('OK beta local only: real save/reload, export/import with backup, GM isolation, zero cloud requests or credential access.');
}finally{await browser.close()}
