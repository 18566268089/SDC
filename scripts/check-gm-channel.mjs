// Exercise the same source in both release channels without changing the working tree.
import {readFileSync} from 'node:fs';
import {isolated} from './expedition-fixture.mjs';

const html=readFileSync('docs/index.html','utf8');
const platform=readFileSync('docs/platform.js','utf8');
await isolated(async(page,origin)=>{
 let channel;
 await page.route(url=>url.origin===origin&&url.pathname==='/index.html',r=>r.fulfill({
  contentType:'text/html; charset=utf-8',
  body:html.replace(/data-channel="(?:stable|beta)"/,'data-channel="'+channel+'"')
 }));
 await page.route(url=>url.origin===origin&&url.pathname==='/platform.js',r=>r.fulfill({
  contentType:'application/javascript; charset=utf-8',
  body:platform.replace(/const CHANNEL\s*=\s*'(?:stable|beta)'/,"const CHANNEL = '"+channel+"'")
 }));
 for(channel of ['stable','beta']){
  await page.goto(origin+'/index.html');
  await page.evaluate(channel=>{
   const beta=channel==='beta';
   ensure(document.documentElement.dataset.channel===channel&&window.sdcPlatform.channel===channel,'wrong build channel');
   init();pendingStoryQueue=[];dialogueState=null;
   panel('pause');
   ensure(!!document.querySelector('[data-do="gmconsole"]')===beta,'pause GM entry');
   ensure(window.sdcPlatform.localOnly===beta,'wrong local save policy');
   ensure(!!document.querySelector('[data-do="cloud"]')===!beta,'wrong cloud entry');
   if(beta){
    panel('github');
    const stale=document.createElement('button');
    stale.dataset.do='cloud';el('panel').append(stale);stale.click();stale.remove();
    ensure(modal==='pause'&&!window.sdcCloud,'stale cloud command opened a panel')
   }
   ensure(!!el('gmBadge')===beta&&!!el('trainingBar')===beta,'GM overlays');
  },channel);
  if(channel==='stable'){
   await page.keyboard.press('F8');
   await page.keyboard.press('x');
   await page.evaluate(()=>{
    ensure(!gmMode&&modal==='pause','stable shortcuts enabled GM');
    const forged=document.createElement('button');
    forged.dataset.do='gmconsole';el('panel').append(forged);forged.click();
    ensure(!gmMode&&modal==='pause','stable accepted a stale GM menu');
    commandClick('pview-settings');
    commandClick('uk-storage');
    ensure(!document.querySelector('[data-do="gmconsole"]')&&document.querySelector('[data-do="cloud"]'),'stable settings');
    const profile=()=>JSON.stringify([p.gold,p.hp,p.bag.length,localStorage.getItem(GM_SAVE_KEY)]);
    const before=profile();
    toggleGMMode();gmMode=true;panel('gm');runGMCommand('god');dispatchGMCommand('onehit');
    gmGiveItem('sword');gmCombatHP(1);gmLuckSet(1);startGMTraining(false);
    ensure(!gmMode&&!gmFlags.god&&!gmFlags.oneHit&&!gmTraining&&gmLuckOverride==null,'stable GM tools active');
    ensure(modal==='pause'&&!el('gmCmdInput')&&activeSaveKey()===SAVE_KEY,'stable profile switched');
    ensure(profile()===before,'stable profile mutated');
   });
  }else{
   await page.evaluate(()=>{
    commandClick('gmconsole');
    ensure(gmMode&&modal==='gm'&&el('gmCmdInput')&&activeSaveKey()===GM_SAVE_KEY,'beta GM console');
    runGMCommand('god');ensure(gmFlags.god,'beta GM command');
    startGMTraining(false);ensure(!!gmTraining,'beta GM training');
    exitGMTraining();
   });
   await page.keyboard.press('F8');
   await page.evaluate(()=>ensure(!gmMode&&!gmFlags.god&&activeSaveKey()===SAVE_KEY,'beta GM exit'));
   await page.keyboard.press('F8');
   await page.keyboard.press('x');
   await page.evaluate(()=>{
    ensure(gmMode&&modal==='gm','beta GM shortcuts');
    const raw=localStorage.getItem(SAVE_KEY);
    runGMCommand('vault 2');
    const b=chests.find(q=>q.exVault),v=exVaultLock(b);
    ensure(!home&&!modal&&worldTier===1&&b?.exVault.other?.items[0].key==='exUltimateCurio'&&v.clue&&!v.ready,'double display trial');
    useNearby();
    const proof=exSearchState;
    ensure(proof?.exPlace===v.proof,'wrong trial position');
    for(let i=0;!proof.searched&&i<proof.total;i++)exSearchTick(10);
    exSearchStop();
    ensure(v.ready&&saveGame({verify:true})&&!exCfg('treasure').treasureVaultEnabled&&localStorage.getItem(SAVE_KEY)===raw,'GM leaked or trial failed');
    toggleGMMode();ensure(!gmMode&&home&&!exCfg('treasure').treasureVaultEnabled,'ordinary slot after trial')
   });
  }
  console.log(channel+' GM channel checks passed');
 }
});
