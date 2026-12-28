// Use the real Pages URL with all traffic intercepted. No profile, network or disk saves.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),stable='https://18566268089.github.io/SDC/',beta=stable+'beta/';
const platform=readFileSync('docs/platform.js','utf8'),html=readFileSync('docs/index.html','utf8');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 for(const env of ['web','electron','android']){
  const touch=env==='android';
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{});
  const errors=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(!url.href.startsWith(stable))return route.abort();
   const channel=url.href.startsWith(beta)?'beta':'stable';
   const rel=url.pathname.replace(/^\/SDC\/(beta\/)?/,'')||'index.html';
   const path=resolve(root,rel);
   if(!path.startsWith(root+sep))return route.abort();
   if(rel==='index.html')return route.fulfill({contentType:'text/html; charset=utf-8',
    body:html.replace(/data-channel="(stable|beta)"/,'data-channel="'+channel+'"')});
   if(rel==='platform.js')return route.fulfill({contentType:'text/javascript',
    body:platform.replace(/const CHANNEL = '(stable|beta)'/,"const CHANNEL = '"+channel+"'")});
   if(rel==='config.json')return route.fulfill({json:{}});
   return route.fulfill({path})
  });
  if(env!=='web')await page.addInitScript(({env,beta})=>{
   window.actions=[];
   const local={build:3404,version:'0.34.4',source:'hot'};
   const check=baseUrl=>{
    actions.push(['check',baseUrl]);
    const channel=baseUrl===beta?'beta':'stable';
    return {ok:true,hasUpdate:true,remote:{channel:window.wrong?'other':channel,baseUrl,
     version:channel==='beta'?'0.34.5-beta.1':'0.34.4',build:window.newer?8800:channel==='beta'?3405:3404,
     files:['index.html','platform.js','cloud.js'].map(path=>({path}))}}
   };
   const apply=url=>{actions.push(['apply',url]);return window.offline?{ok:false,error:'offline'}:{ok:true,version:'fixture'}};
   const reloadApp=()=>actions.push(['reload']);
   if(env==='electron')window.sdcDesktop={getVersionSync:()=>local,checkUpdate:check,applyUpdate:apply,reloadApp};
   else{
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};
    window.sdcAndroidUpdater={getVersionSync:()=>JSON.stringify(local),reloadApp,
     checkUpdateAsync:(id,url)=>sdcPlatform._resolveAndroid(id,check(url)),
     applyUpdateAsync:(id,url)=>sdcPlatform._resolveAndroid(id,apply(url))}
   }
  },{env,beta});
  const btn=cmd=>page.locator('[data-do="'+cmd+'"]');
  const click=cmd=>touch?btn(cmd).tap():btn(cmd).click();
  for(const current of [stable,beta]){
   const other=current===stable?beta:stable;
   if(current===stable||env!=='web')await page.goto(current+'?channel=beta&gm=1');
   assert.equal(await page.evaluate(()=>GM_ENABLED),current===beta);
   assert.equal(await page.evaluate(()=>getComputedStyle(el('game'),'::before').content.includes('测试版')),current===beta);
   await page.evaluate(()=>{init();pendingStoryQueue=[];dialogueState=null;panel('pause')});
   await click('pview-settings');await click('checkupdate');
   await btn('updSwitch').waitFor();
   await page.evaluate(()=>{home=false;panel('update')});
   assert.equal(await btn('updSwitch').isDisabled(),true);
   await page.evaluate(()=>{home=true;panel('update')});
   await click('updSwitch');await click('updCancel');
   if(env!=='web'){
    assert.deepEqual(await page.evaluate(()=>actions),[['check',current]]);
    await page.evaluate(()=>{window.wrong=true});
    await click('updSwitch');await click('updConfirm');
    await page.waitForFunction(()=>updateState.status==='error');
    assert.deepEqual(await page.evaluate(()=>actions.at(-1)),['check',other]);
    assert.equal(await page.evaluate(()=>actions.some(a=>a[0]==='apply')),false);
    await page.evaluate(()=>{window.wrong=false;window.offline=true});
    await click('updSwitch');await click('updConfirm');
    await page.waitForFunction(()=>updateState.msg==='offline');
    assert.deepEqual(await page.evaluate(()=>actions.at(-1)),['apply',other]);
    await page.evaluate(()=>{window.offline=false});
   }
   await click('updSwitch');await click('updConfirm');
   if(env==='web')await page.waitForURL(other);
   else{
    await page.waitForFunction(()=>actions.at(-1)[0]==='reload');
    assert.deepEqual(await page.evaluate(()=>actions.slice(-3)),[['check',other],['apply',other],['reload']]);
    assert.equal(await page.evaluate(async()=>{window.newer=true;return (await sdcPlatform.applyUpdate()).ok}),true);
    assert.deepEqual(await page.evaluate(()=>actions.slice(-2)),[['check',current],['apply',current]])
   }
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(env,'channel switch, confirmation, update routing passed')
 }
}finally{await browser.close()}
