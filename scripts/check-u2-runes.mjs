// U2-D · Exercise the real camp buttons on the offline beta, with empty temporary saves.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const output=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(output)await mkdir(output,{recursive:true});
for(const touch of [false,true]){
 const mode=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(4500);
  const button=key=>page.locator('#panel [data-work="'+key+'"]');
  const press=key=>touch?button(key).tap():button(key).click();
  const state=()=>page.evaluate(()=>JSON.stringify([p.gear,p.bag,vault.items,p.hp,campGold(),serial]));
  const text=()=>page.locator('#panel').innerText();
  const fit=async name=>{
   const bad=await page.evaluate(()=>{
    const issues=[],root=el('panel');
    for(const n of root.querySelectorAll('.uw-grid>section,.ur-row,.ur-list,.ur-slot,.ur-bottom,.ur-tools,.ur-entry,.ur-used,.ur-head,.ur-center,.ur-hint,.ur-result,.ur-preview,.ur-pool')){
     if(!n.clientWidth||n.scrollWidth>n.clientWidth+3)issues.push([n.className,n.clientWidth,n.scrollWidth]);
     if(n.scrollHeight>n.clientHeight+3&&(!n.matches('.ur-list')||getComputedStyle(n).overflowY!=='auto'))issues.push([n.className,n.clientHeight,n.scrollHeight])
    }
    if(/undefined|NaN/.test(root.innerText))issues.push('broken output');
    return issues
   });
   if(output)await page.screenshot({path:join(output,mode+'-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(bad,[],mode+' '+name+' '+JSON.stringify(bad))
  };
  const ids=await page.evaluate(()=>{
   empty();story.rebuilt.enchanter=story.rebuilt.smith=true;unlockedWorldTier=1;
   p.gear.fill(null);
   const weapon=p.gear[0]=loot('spear',3,1,1);
   setTemper(weapon,6);weapon.sockets=2;weapon.runes=['runeEmber'];
   const add=(k,n=1,vaulted=false)=>{
    const o=loot(k,0,n);
    check(vaulted?insert(o,vault.items,VW,vaultRows()):insert(o),'give '+k);
    return o.id
   };
   add('coin',1000000);
   const edge=add('runeEdge',2),ember=add('runeEmber',5),bolt=add('runeThunder',2);
   const other=add('runeThunder',1,true),flame=add('runeEmber',4,true),plain=add('spear',1,true);
   check(insert(loot('spear',3,1,1))&&insert(loot('spear',2),vault.items,VW,vaultRows()),'two similar weapons');
   smithTab='socket';panel('enchanter');chosenGear=weapon;chosenRune=forgeResult=null;renderSmith();
   return {edge,ember,bolt,other,flame,plain}
  });
  const before=await state();
  const first=()=>page.locator('.ur-row').first().getAttribute('data-work');
  assert.equal(await first(),String(ids.bolt));
  assert.equal(await button('apply').isDisabled(),true);
  assert.match(await button(ids.ember).innerText(),/双嵌/);
  assert.match(await button(ids.other).innerText(),/仓库.*共鸣.*超载炎雷/);
  await press(ids.bolt);await fit('pair');
  await press('ur-order');assert.equal(await first(),String(ids.edge));
  await press('ur-book');await fit('codex');
  await press('ur-back');await press(ids.other);
  assert.equal(await state(),before,'preview and sorting did not consume');
  await press('apply');
  await page.evaluate(()=>{
   check(hasRuneword('overload'),'resonance');
   check(!vault.items.some(q=>q.key==='runeThunder')&&p.bag.find(q=>q.key==='runeThunder').count===2,'selected vault stack');
   check(chosenRune===null,'clear after install')
  });
  await press('ur-slot-1');await press(ids.ember);
  assert.match(await text(),/失去.*超载炎雷/);assert.match(await text(),/赤焰双嵌/);
  await fit('replace');
  await press('unsocket-1');
  await page.evaluate(()=>{
   check(chosenGear.runes.length===1&&chosenRune?.key==='runeEmber'&&chosenRune.count===5,'candidate preserved');
   check(p.bag.find(q=>q.key==='runeThunder').count===3,'returned to backpack')
  });
  await press('apply');assert.equal(await page.evaluate(()=>runeProcCount('burn')),2);
  await press('temper');await press(ids.plain);await press('socket');
  assert.equal(await page.evaluate(()=>chosenGear.id),ids.plain);
  assert.match(await text(),/尚未开孔/);assert.equal(await button('apply').isDisabled(),true);
  await page.evaluate(()=>{unlockedWorldTier=0;renderSmith()});
  assert.equal(await button('ur-book').count(),0);
  await page.evaluate(()=>{unlockedWorldTier=1;renderSmith()});
  await press('fuse');
  await press(ids.flame);await press(ids.flame);await press(ids.flame);
  assert.match(await text(),/锋刃符文/);await fit('fuse');
  await press('apply');
  await page.evaluate(()=>{
   check(forgeResult?.key==='runeEdge'&&campGold()===940000,'directed output and fee');
   check(vault.items.find(q=>q.key==='runeEmber').count===1,'use only vault stack')
  });
  const more=await page.evaluate(()=>{
   const add=(k,n=1)=>{const o=loot(k,0,n);check(insert(o),'give '+k);return o.id};
   const frost=add('runeFrost',2),one=add('runeAegis'),two=add('runePlague');
   renderSmith();return {frost,one,two}
  });
  await press(more.frost);await press(ids.ember);await press('clearRunes');
  assert.equal(await page.evaluate(()=>runeInputs.length),0);
  await press(more.frost);await press(more.frost);await press(ids.ember);await fit('random');
  await press('apply');
  await page.evaluate(()=>check(forgeResult.grade===3&&campGold()===880000,'mixed result and fee'));
  await press(more.one);await press(more.two);
  const red=await state();
  await press('apply');await fit('choose');await press('cancelRune');
  assert.equal(await state(),red,'cancel did not spend');
  await press('apply');await press('selectRune-runeEclipse');
  assert.equal(await state(),red,'selection is only a preview');
  await press('uw-confirm');
  await page.evaluate(()=>check(countCampItem('runeEclipse')===1&&campGold()===750000,'chosen result and fee'));
  await page.evaluate(()=>{
   for(const k of ['ingot','ingot','dust','erodeCore','nightCore'])check(insert(loot(k)),'craft material '+k);
   renderSmith()
  });
  await press('ur-craft');await fit('make');
  await press('craftRune');
  await page.evaluate(()=>check(campGold()===700000&&!countCampItem('dust')&&!countCampItem('ingot'),'regular craft'));
  await press('craftHiRune');
  await page.evaluate(()=>check(campGold()===601000&&!countCampItem('nightCore')&&countCampItem('erodeCore')===1,'night first'));
  await press('craftHiRune');
  await page.evaluate(()=>check(campGold()===502000&&!countCampItem('erodeCore'),'erode fallback'));
  assert.equal(await button('craftRune').isDisabled(),true);
  assert.equal(await button('craftHiRune').isDisabled(),true);
  await press('ur-back');await press('socket');
  await page.evaluate(()=>{
   p.bag=[];vault.items=[];
   chosenGear=p.gear[0];chosenGear.runes=['runeEmber','runeThunder'];chosenRune=forgeResult=null;
   check(insert(loot('runeEdge')),'candidate');
   for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
    while(locate(bag,{w:1,h:1},w,h))check(insert(loot('uGreedRing',4,1,1),bag,w,h),'fill grid')
   }
   renderSmith()
  });
  const full=await state();
  await press(await first());await press('ur-slot-1');await fit('full');
  assert.equal(await button('unsocket-1').isDisabled(),true);
  assert.equal(await state(),full,'no room kept both inventories and sockets');
  await page.evaluate(()=>{vault.items.pop();renderSmith()});
  assert.match(await text(),/退回仓库/);
  await press('unsocket-1');
  await page.evaluate(()=>check(chosenGear.runes.length===1&&vault.items.some(q=>q.key==='runeThunder'),'return to vault'));
  console.log('U2-D runes '+mode+' OK · ordering / stacks / full / no socket / book / fuse / craft')
 },{touch})
}
