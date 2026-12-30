// U2-X · GM-only views, in an isolated browser with no real saves.
import {economyTest} from './economy-fixture.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const errors=[];
for(const touch of [true,false])await economyTest(async page=>{
 page.setDefaultTimeout(7000);
 const button=cmd=>page.locator('#panel button[data-gm="'+cmd+'"]');
 const hit=b=>touch?b.tap():b.click();
 const gm=cmd=>hit(button(cmd));
 const apply=cmd=>hit(page.locator('#panel button.btn[data-do="'+cmd+'"]'));
 const normal=await page.evaluate(()=>{
  empty();readyToSave=true;story.stage='S8';
  check(sdcPlatform.isBeta&&GM_ENABLED&&LOCAL_ONLY_SAVES&&!window.sdcCloud,'beta isolation');
  panel('gm');check(!gmMode&&modal!=='gm','gm blocked');
  toggleGMMode();pendingStoryQueue=[];dialogueState=null;panel('gm');
  check(gmMode&&modal==='gm'&&activeSaveKey()===GM_SAVE_KEY,'gm entry');
  return localStorage.getItem(SAVE_KEY)
 });
 for(const [width,height] of (touch?[[568,320],[667,320],[844,390],[1024,768]]:[[960,540],[1280,720],[1920,1080]])){
  await page.setViewportSize({width,height});
  const shot=async label=>{
   const failures=await page.evaluate(()=>{
    const pane=el('panel'),problems=[],frame=pane.getBoundingClientRect();
    if(frame.left< -1||frame.top< -1||frame.right>innerWidth+1||frame.bottom>innerHeight+1)problems.push('viewport');
    if(pane.scrollWidth>pane.clientWidth+2||pane.scrollHeight>pane.clientHeight+2)problems.push('frame overflow');
    if([...pane.querySelectorAll('.gmWItem b,.gmSheet b,.gmBranch b')].some(el=>parseFloat(getComputedStyle(el).fontSize)<12))problems.push('small label');
    for(const item of pane.querySelectorAll('button,.gmScroll,.gmGrid,.gmHead,.gmShellFooter,.gmCli,.gmSec,.gmRow,.gmField,.gxReview,.stats,nav')){
     if(!item.clientWidth)continue;
     if(item.scrollWidth>item.clientWidth+2)problems.push([item.dataset.gm||item.className,'width',item.scrollWidth-item.clientWidth]);
     if(item.matches('button,.gmHead,.gmNav,.gmCli,.gmShellFooter')&&item.scrollHeight>item.clientHeight+2)problems.push([item.dataset.gm||item.className,'height']);
     if(item.matches('button:not(:disabled)')&&(!item.closest('.gmScroll')||gmTraining)){
      const r=item.getBoundingClientRect();
      if(!item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push([item.innerText,'covered'])
     }
    }
    return problems.slice(0,5)
   });
   if(failures.length)errors.push([width,label,failures]);
   if(out&&[667,844,1280].includes(width))await page.screenshot({path:join(out,width+'-'+label+'.png'),animations:'disabled'})
  };
  await page.locator('#gmCmdInput').fill('help');
  for(const tab of ['main','weapon','gear','combat','luck','help','log']){
   await gm('tab:'+tab);
   assert.equal(await page.locator('#gmCmdInput').inputValue(),'help');
   assert.equal(await page.locator('.gmScroll').getAttribute('data-tab'),tab);
   await shot(tab)
  }
  await gm('run');
  assert.equal(await page.locator('.gmScroll').getAttribute('data-tab'),'help');
  await gm('tab:main');await gm('combat:still');
  await hit(page.locator('#pause'));await shot('pause');
  assert.equal(await page.locator('.gxTraining .stats div').count(),8);
  await apply('postMode');
  assert.equal(await page.evaluate(()=>gmTraining.auto),true);
  await hit(page.locator('#pause'));await shot('auto');
  await apply('postExit');
  assert.equal(await page.evaluate(()=>gmMode&&!gmTraining&&modal==='gm'&&activeSaveKey()===GM_SAVE_KEY&&localStorage.getItem(SAVE_KEY)),normal);
  console.log(width+'x'+height,'tabs, input, log, pause, switch, return',errors.some(e=>e[0]===width)?'layout errors':'OK')
 }
},{touch});
if(errors.length)throw Error(JSON.stringify(errors));
console.log('U2-X GM layout and training pause passed');
