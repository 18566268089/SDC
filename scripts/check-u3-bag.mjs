// U3. A filtered vault page is a place to return to, not a new selection.
// Run with --capture=... to keep isolated Edge screenshots for review.
import {economyTest} from './economy-fixture.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const touch of [true,false])await economyTest(async page=>{
 page.setDefaultTimeout(5000);
 const cmd=k=>hit('#panel [data-cmd="'+k+'"]');
 const hit=selector=>touch?page.locator(selector).first().tap():page.locator(selector).first().click();
 const start=await page.evaluate(()=>{
  empty();story.rebuilt.vault=true;story.stage='S8';vault.level=VAULT_MAX_LEVEL;safe.level=2;BH=BAG_MAX_ROWS;
  const add=(key,y)=>vault.items.push(Object.assign(loot(key,3),{gx:0,gy:y}));
  add('ore',0);add('sword',2*PAGE_ROWS);add('sword',3*PAGE_ROWS);
  p.gear[0]=loot('sword',2);insert(loot('ore'));insert(loot('sword',3));
  window.state=()=>JSON.stringify([p.gear,p.bag,vault.items,safe.items,p.gold]);
  return state()
 });
 const sizes=touch?[[568,320],[667,320],[844,390]]:[[1280,720],[1920,1080]];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{panel('vault');focusItemInCursor(vault.items[0]);renderCargo();if(!U2Bag.safeOpen())command('u2-safe')});
  async function shot(name){
   await page.waitForTimeout(180);
   if(out)await page.screenshot({path:join(out,width+'-'+name+'.png'),animations:'disabled'});
   const trouble=await page.evaluate(()=>{
    const target='.u2-top,.u2-safe,.u2-field,.u2-row,.ug-tools,.ug-main,.u2-foot,.uv-tabs,.u2-field-head,.ug-right,.ug-actions,.uv-find';
    const bad=[];
    for(const e of el('panel').querySelectorAll(target)){
     if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2)bad.push([e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
    }
    for(const e of el('panel').querySelectorAll('.ug-stat,.ug-source,.uv-filter,.uv-info small,.u2-safe small,.u2-row .btn')){
     if(parseFloat(getComputedStyle(e).fontSize)<9.95)bad.push([e.className,getComputedStyle(e).fontSize])
    }
    return bad
   });
   assert.deepEqual(trouble,[],width+' '+name+' '+JSON.stringify(trouble))
  }
  await cmd('uv-find');await cmd('uv-filter-weapons');await cmd('uv-filter-w-sword');
  await page.keyboard.press('ArrowDown');
  const saved=await page.evaluate(()=>{
   check(U2Vault.searching()&&selected===vault.items[2]&&vaultPage===0,'search moved grid');
   return selected.id
  });
  await cmd('goInsure');await hit('#panel [data-do="back"]');
  const check=()=>page.evaluate(id=>{
   check(modal==='vault'&&U2Vault.searching()&&U2Bag.safeOpen()&&selected?.id===id&&vaultPage===0,'list, selection, or page lost');
   check(document.querySelector('.uv-count').textContent.includes('长剑'),'type lost')
  },saved);
  await check();await shot('filtered');
  await hit('#panel [data-u2-services]');await page.keyboard.press('Escape');await check();
  await page.keyboard.press('Escape');
  await page.evaluate(()=>check(!U2Vault.searching()&&selected===vault.items[0],'return to original grid'));
  await page.evaluate(()=>{focusItemInCursor(vault.items[1]);renderCargo()});
  await shot('vault');
  await cmd('u2-bag');
  await page.evaluate(()=>{focusItemInCursor(p.bag.at(-1));renderCargo()});
  await shot('bag');
  assert.equal(await page.evaluate(()=>state()),start);
  console.log(width+'×'+height,'selected row, filter, original cell, contents and layout OK')
 }
 await page.evaluate(()=>{
  panel('vault');focusItemInCursor(vault.items[0]);renderCargo();
  const text=s=>document.querySelector(s).textContent;
  layout.KeyT='KeyJ';layout.KeyX='KeyK';layout.KeyR='KeyP';gpState.connected=true;
  U2UI.input('pad');U2Bag.hints();
  check(text('[data-cmd="arrangeVault"]')==='整理仓库 RT'&&text('[data-cmd="sort"]')==='整理背包','wrong gamepad sort target');
  check(text('[data-cmd="turn"]')==='转向 Y'&&text('.u2-hints').includes('X 存取'),'gamepad remapped by keyboard');
  U2UI.input('keys');
  check(text('[data-cmd="arrangeVault"]')==='整理仓库 J','wrong sort key');
  focusItemInCursor(p.bag[0]);renderCargo();
  check(text('[data-cmd="sort"]')==='整理背包 J'&&text('[data-cmd="turn"]')==='转向 P','wrong bag hints');
  gpState.connected=false;U2UI.input('touch');
  check(text('[data-cmd="sort"]')==='整理背包'&&text('[data-cmd="turn"]')==='转向','touch labels');
  layout.KeyD='KeyH';U2Camp.open('vault')
 });
 await page.keyboard.press('h');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'insure');
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>state()),start);
 console.log('touch='+touch,'device swap, focus-dependent hints and remapped service navigation OK')
},{touch});
