// Pure browser layout and long-list keyboard tests, with the actual relic catalogue.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const sizes=[[667,320],[844,390],[920,414],[1024,576],[1170,658],[1280,720],[1366,768],[1920,1080]];
await economyTest(async page=>{
 const faults=[];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const shot=async name=>{
   if(out&&[667,1280].includes(width))await page.screenshot({path:join(out,width+'-'+name+'.png'),animations:'disabled'})
  };
  const checkFit=async label=>{
   const bad=await page.evaluate(()=>{
    const errors=[],root=el('panel');
    check(root.matches('.ur'),'screen');
    for(const n of [root,...root.querySelectorAll('aside,nav,header,footer,article,section,.ur-stage,.ur-desc,.ur-bill,.ur-cap,.ur-select,.ur-options,.ur-new,button')]){
     if(n.scrollWidth>n.clientWidth+2||(!n.matches('.ur-options')&&n.scrollHeight>n.clientHeight+3)){
      errors.push([n.dataset.expand||n.className||n.tagName,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight])
     }
    }
    return errors
   });
   if(bad.length)faults.push([width,label,bad.slice(0,4)])
  };
  const hit=id=>page.locator('#panel [data-expand="'+id+'"]').click();
  await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;
   for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   vault.level=8;worldBubbles=[];BH=10;
   const piece=(k,n=1)=>check(insert(loot(k,0,n),vault.items,VW,vaultRows()),k);
   piece('coin',2450123);
   panel('vault');openExpandContract('vault','vault');
  });
  await checkFit('missing');await shot('missing');
  await hit('back');
  await page.evaluate(()=>{
   const req=ensureExpandReq('vault');
   const names=req.slots.filter(s=>s.fixed).map(s=>s.key);
   const keys=relicPools[4].filter(exCustodyOrder).sort((a,b)=>catalog[b][1].length-catalog[a][1].length);
   const push=k=>check(insert(loot(k),vault.items,VW,vaultRows()),k);
   for(const key of names)push(key);
   for(let i=0;i<18;i++)push(keys[i%keys.length]);
   openExpandContract('vault','vault');
  });
  await hit('slot-2');await checkFit('list');await shot('options');
  const items=page.locator('.ur-options button');
  assert.equal(await items.count(),18);
  const last=items.last(),id=await last.getAttribute('data-expand');
  await last.click();await hit('slot-2');await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.expand),id);
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.expand),'slot-2');
  await hit('autofill');await checkFit('matched');
  await hit('steps');await checkFit('steps');await shot('steps');
  await hit('return');await hit('review');await checkFit('review');await shot('review');
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>modal),'vault');
 }
 // A contract may be opened while looking at filtered results. Keep that list,
 // the chosen instance and the viewport of a long search when going back.
 await page.locator('[data-cmd=uv-find]').click();
 await page.locator('[data-cmd=uv-filter-rest]').click();
 await page.locator('.uv-list [data-cmd^=uv-row-]').last().click();
 const search=()=>page.evaluate(()=>[selected?.id,bagCursor.area,document.querySelector('.uv-list').scrollTop]);
 const pos=await search();
 assert.ok(pos[0]&&pos[1]==='uvResults'&&pos[2]>0);
 await page.locator('[data-cmd=openExpandVault]').click();await page.keyboard.press('Escape');
 assert.deepEqual(await search(),pos);
 await page.evaluate(()=>{leavePanel();empty();story.stage='S8';insert(loot('coin',0,120000));panel('merchant')});
 await page.keyboard.press('Shift+Tab');await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>modal),'expand');
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.cmd),'expand');
 await page.keyboard.press('Enter');
 await page.evaluate(()=>check(spend(1),'stale gold'));
 await page.locator('[data-expand=commit]').click();
 assert.deepEqual(await page.evaluate(()=>[modal,BH,campGold(),document.activeElement.dataset.expand]),['expand',6,119999,'cancel']);
 await page.keyboard.press('Escape');
 assert.deepEqual(faults,[],JSON.stringify(faults));
 console.log('U2-R layout OK',sizes.length,'sizes · missing, 18 candidates, selected focus, 5 stages, 4 items')
})
