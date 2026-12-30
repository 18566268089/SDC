// U2-D. Disposable saves, real workbench commands and prices, no writes to player profiles.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const capture=process.argv.find(x=>x.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true]){
 const mode=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(5000);
  const cmd=key=>page.locator('#panel [data-work="'+key+'"]');
  const click=async key=>{await (touch?cmd(key).tap():cmd(key).click())};
  const state=()=>page.evaluate(()=>JSON.stringify([p.gear,p.hp,p.bag,vault.items]));
  const fit=async(label,shot=true)=>{
   const errors=await page.evaluate(()=>{
    const root=el('panel'),bounds=root.getBoundingClientRect(),bad=[];
    for(const n of root.querySelectorAll('.ut-details,.ut-line,.ut-quote,.ut-actions,.ut-other,.ut-flag,.ut-actions button,.ut-review-title')){
     const r=n.getBoundingClientRect();
     if(!r.width||r.left<bounds.left-2||r.right>bounds.right+2||r.top<bounds.top-2||r.bottom>bounds.bottom+2)bad.push([n.className,'outside']);
     if(n.scrollWidth>n.clientWidth+3)bad.push([n.className,'width',n.scrollWidth-n.clientWidth]);
     if(!n.matches('.ut-details,.ut-quote')&&n.scrollHeight>n.clientHeight+3)bad.push([n.className,'height',n.scrollHeight-n.clientHeight])
    }
    if(/undefined|NaN|<b style=/.test(root.innerText))bad.push('bad value');
    return bad
   });
   assert.deepEqual(errors,[],mode+' '+label+' '+JSON.stringify(errors));
   if(capture&&shot)await page.screenshot({path:join(capture,mode+'-'+label+'.png'),animations:'disabled'})
  };
  const fixture=await page.evaluate(touch=>{
   empty();unlockedWorldTier=2;camp.forge=touch?5:0;
   story.rebuilt.smith=story.rebuilt.enchanter=true;
   const g=p.gear[0]=loot('spear',3,1,1);
   for(let i=0;i<5;i++)temperGear(g);
   const twin=loot('spear',3,1,1);
   check(insert(loot('coin',0,850000))&&insert(loot('dust',0,2))&&insert(loot('sword',2)),'bag');
   vault.items.push(Object.assign(twin,{gx:0,gy:0}),Object.assign(loot('dust',0,8),{gx:3,gy:0}),Object.assign(loot('erodeCore',2,2),{gx:5,gy:0}));
   const before={gold:campGold(),id:g.id,twin:JSON.stringify(twin),attack:g.val,stars:g.mods.map(m=>m.stars)};
   chosenGear=g;smithTab='temper';panel('smith');
   return before
  },touch);
  assert.equal(await cmd('apply').innerText(),'强化至 +6');
  assert.match(await page.locator('.ut-details').innerText(),/突破.*随机/);
  assert.match(await page.locator('.ut-quote').innerText(),/背包.*2.*仓库.*4/);
  assert.match(await page.locator('.ut-quote').innerText(),/持有 10 → 4/);
  assert.match(await page.locator('.ut-quote').innerText(),touch?/850,000 → 739,000/:/850,000 → 702,000/);
  assert.equal(await page.locator('.ut-details .ut-up').count(),2);
  assert.equal(await page.locator('.ut-details .ut-stars').count(),1);
  await fit('before');
  await click('apply');
  await page.evaluate(({fixture,touch})=>{
   const g=p.gear[0];
   check(g===chosenGear&&g.id===fixture.id&&g.plus===6&&g.val===fixture.attack+2&&g.sockets===2,'target, level, attack or second socket');
   check(g.mods.filter((m,i)=>m.stars===fixture.stars[i]+1).length===1,'one breakthrough');
   check(campGold()===fixture.gold-(touch?111000:148000)&&countCampItem('dust')===4&&countCampItem('erodeCore')===1,'wrong debit');
   check(!p.bag.some(o=>o.key==='dust')&&vault.items.find(o=>o.key==='dust').count===4,'spend bag first');
   check(JSON.stringify(vault.items.find(o=>o.key==='spear'))===fixture.twin,'same-name item changed')
  },{fixture,touch});
  assert.equal(await cmd('apply').isDisabled(),true);
  assert.match(await page.locator('.ut-info').innerText(),/突破成功/);
  assert.match(await page.locator('.ut-quote').innerText(),/下次消耗/);
  await fit('after');
  const before=await state();
  await click('resetTemper');
  assert.match(await page.locator('#panel').innerText(),/清除全部突破星/);
  await click('uw-cancel');
  assert.equal(await state(),before);
  await click('reforge');
  assert.equal(await page.evaluate(()=>chosenGear.id),fixture.id);
  assert.equal(await cmd('lock-0').count(),0);
  assert.equal(await cmd('lock-2').count(),1);
  await click('lock-1');
  assert.equal(await cmd('lock-1').getAttribute('aria-pressed'),'true');
  assert.equal(await cmd('lock-2').count(),0);
  assert.match(await page.locator('.ut-details').innerText(),/将重洗/);
  assert.match(await page.locator('.ut-hint').innerText(),/保留加价/);
  assert.equal(await state(),before);
  await fit('held');
  await click('apply');
  assert.match(await page.locator('#panel').innerText(),/结果直接生效/);
  await fit('review');
  await click('uw-cancel');
  assert.equal(await cmd('lock-1').getAttribute('aria-pressed'),'true');
  assert.equal(await state(),before);
  await click('lock-1');
  await click('lock-2');
  const snapshot=await page.evaluate(()=>({gold:campGold(),mods:chosenGear.mods}));
  await click('apply');await click('uw-confirm');
  await page.evaluate(({touch,snapshot})=>{
   check(campGold()===snapshot.gold-(touch?43000:57000)&&countCampItem('dust')===2,'locked reroll cost');
   const same=i=>JSON.stringify(snapshot.mods[i])===JSON.stringify(chosenGear.mods[i]);
   check(same(0)&&same(2)&&!same(1)&&chosenGear.mods[1].stars===snapshot.mods[1].stars,'locked slot or stars changed')
  },{touch,snapshot});
  await fit('rerolled');
  await click('temper');
  assert.equal(await page.evaluate(()=>chosenGear.id),fixture.id);
  const price=await page.evaluate(()=>campGold());
  await click('resetTemper');await click('uw-confirm');
  await page.evaluate(price=>{
   const g=chosenGear;
   check(campGold()===price-20000&&countCampItem('dust')===1,'reset debit');
   check(g.plus===0&&!g.m3&&!g.m6&&!g.m9&&g.mods.every(m=>!m.stars)&&g.sockets===2,'reset lost socket or retained stars')
  },price);
  await fit('reset',false);
  const myth=await page.evaluate(()=>{
   const g=p.gear[0]=loot('spear',4,1,2);
   check(insert(loot('nightCore',3)),'night core');
   chosenGear=g;smithTab='reforge';panel('enchanter');
   return {gold:campGold(),mod:g.mythicMod,ordinary:JSON.stringify(g.mods)}
  });
  const beforeMyth=await state();
  await click('rerollMythic');await click('uw-cancel');
  assert.equal(await state(),beforeMyth);
  await click('rerollMythic');await click('uw-confirm');
  await page.evaluate(myth=>{
   check(myth.mod!==chosenGear.mythicMod&&JSON.stringify(chosenGear.mods)===myth.ordinary,'mythic reroll affected ordinary mods');
   check(campGold()===myth.gold-72000&&!countCampItem('nightCore'),'mythic debit')
  },myth);
  await fit('mythic');
  await page.evaluate(()=>{
   chosenGear=p.gear[0]=loot('sword',1);smithTab='reforge';panel('enchanter')
  });
  assert.equal(await cmd('apply').isDisabled(),true);
  assert.equal(await cmd('lock-1').count(),0);
  await page.evaluate(()=>{
   chosenGear=p.gear[0]=loot('sword',2);smithTab='reforge';panel('enchanter')
  });
  assert.equal(await cmd('lock-1').count(),0);
  assert.match(await page.locator('.ut-details').innerText(),/将重洗/);
  await page.evaluate(()=>{setTemper(chosenGear,5);smithTab='temper';panel('smith')});
  assert.equal(await cmd('apply').isDisabled(),true);
  assert.match(await page.locator('.ut-details').innerText(),/上限.*5/);
  console.log(mode,'OK · +5 to +6 / costs / retained affix / reset / mythic / caps')
 },{touch})
}
