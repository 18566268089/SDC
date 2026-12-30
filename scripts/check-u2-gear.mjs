// Inventory presentation must not equip a preview or change the active combat sheet.
// The offline fixture intercepts all requests and supplies a disposable save.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

for(const touch of [false,true]){
 await economyTest(async page=>{
  page.setDefaultTimeout(5000);
  async function activate(selector){
   const button=page.locator('#panel '+selector);
   await (touch?button.tap():button.click())
  }
  const cmd=id=>activate('[data-cmd="'+id+'"]');
  const local=id=>activate('[data-ug="'+id+'"]');
  const state=()=>page.evaluate(()=>JSON.stringify([p.gear,p.bag,p.hp,p.gold,vault.items,safe.items,loadouts,selected?.id,d3Loaded]));
  const seed=await page.evaluate(()=>{
   empty();story.rebuilt.vault=true;story.rebuilt.smith=true;
   p.gear=['sword','mail','ring','helm','boots','gloves'].map((k,i)=>loot(k,i===0?4:1));
   const blade=loot('uEmberBlade',4,1,1);
   blade.sockets=2;blade.runes=['runeEdge','runeEmber'];
   insert(blade);insert(loot('robe',3));insert(loot('home'));insert(loot('bottle'));insert(loot('spear',3));
   panel('inventory');focusItemInCursor(blade);renderCargo();
   return {current:p.gear[0].id,blade:blade.id}
  });
  assert.equal(await page.locator('.ug-stage .ug-slot').count(),6);
  const before=await state();
  await local('details');
  assert.equal(await page.locator('.ug-details .ug-rune').count(),2);
  for(const pane of ['.ug-left','.ug-right']){
   const view=page.locator(pane+' .ug-scroll:visible');
   const arrow=pane+' .ug-flip';
   if(await view.evaluate(n=>n.scrollHeight<=n.clientHeight+1))continue;
   await activate(arrow);
   assert.ok(await view.evaluate(n=>n.scrollTop>0),'page down '+pane);
   for(let i=0;i<10&&await view.evaluate(n=>n.scrollTop>0);i++)await activate(arrow);
   assert.ok(await view.evaluate(n=>n.scrollTop===0),'return to top '+pane);
  }
  await local('preview');
  assert.equal(await state(),before,'preview mutated data');
  await cmd('equip');
  assert.deepEqual(await page.evaluate(()=>[p.gear[0].id,p.bag.find(o=>o.key==='sword').id]),[seed.blade,seed.current]);
  await local('plans');await cmd('saveLoadout-0');
  assert.equal(await page.evaluate(()=>loadouts[0].ids[0]),seed.blade);
  await page.evaluate(()=>{focusItemInCursor(p.bag.find(o=>o.key==='sword'));renderCargo()});
  await cmd('equip');
  const changed=await state();
  await local('overwrite');await local('cancel-save');
  assert.equal(await state(),changed,'cancelling overwrite mutated data');
  await cmd('applyLoadout-0');
  assert.equal(await page.evaluate(()=>p.gear[0].id),seed.blade);
  await page.evaluate(()=>{
   const item=loot('spear',4,1,1);
   insert(item,vault.items,VW,vaultRows());panel('vault');focusItemInCursor(item);renderCargo()
  });
  const stored=await state();
  await local('info');await local('info');
  assert.equal(await state(),stored,'vault comparison moved an item');
  const weapons=await page.evaluate(async()=>{
   panel('inventory');U2Gear.preview();
   const real=JSON.stringify(p.gear),sheet=d3Loaded,keys=Object.keys(d3Books);
   for(const k of keys){
    p.bag.length=0;
    const item=loot(k,3,1,1);
    insert(item);focusItemInCursor(item);renderCargo();
    document.querySelector('[data-ug="details"]').click();
    for(const node of document.querySelectorAll('.ug-left,.ug-right,.u2-person')){
     check(!/undefined|NaN/.test(node.textContent),'missing value '+k);
     check(node.scrollWidth<=node.clientWidth+2,'horizontal overflow '+k+' '+node.className)
    }
    document.querySelector('[data-ug="preview"]').click();
    const cv=document.querySelector('#u2-knight'),frame=d3Books[k].clips.idle.frames[0];
    const ready=()=>cv.width===frame.w+4&&cv.height===frame.h+4;
    for(let i=0;i<120&&!ready();i++)await new Promise(ok=>setTimeout(ok,25));
    check(ready(),'unloaded atlas '+k);
    const pixels=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
    check(pixels.some((v,i)=>i%4===3&&v>0),'empty preview '+k);
    check(real===JSON.stringify(p.gear)&&sheet===d3Loaded,'preview changed live equipment '+k)
   }
   return keys
  });
  assert.ok(weapons.length>=14);
  console.log((touch?'touch':'desktop')+' U2 gear OK, '+weapons.length+' preview atlases, comparisons, scrolling, equip and loadouts')
 },{touch})
}
