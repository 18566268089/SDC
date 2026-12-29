// U2-D. Exercise the two station entry points and the same physical item across services.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const capture=process.argv.find(x=>x.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 page.setDefaultTimeout(4500);
 const mode=touch?'touch':'desktop',work=k=>page.locator('#panel [data-work="'+k+'"]').first();
 const click=async k=>touch?work(k).tap():work(k).click();
 const state=()=>page.evaluate(()=>JSON.stringify([p.gear,p.hp,p.bag,vault.items,services.insuredIds]));
 const shot=async k=>{
  const bad=await page.evaluate(()=>{
   const panel=el('panel');
   const outside=[...panel.querySelectorAll('.uw-grid,.uw-grid>section,.uw-scroll,.uw-costs,.uw-check,.uw-review,.uw-foot,.uw-right>.primary')].filter(n=>{
    const b=n.getBoundingClientRect();
    return n.scrollWidth>n.clientWidth+2||b.left<0||b.right>innerWidth+1||b.bottom>innerHeight+1
   });
   check(!/undefined|NaN|<b style/.test(panel.innerText),'unexpected value in '+smithTab);
   return outside.map(n=>[n.className,n.clientWidth,n.scrollWidth])
  });
  assert.deepEqual(bad,[],k);
  if(capture)await page.screenshot({path:join(capture,mode+'-'+k+'.png'),animations:'disabled'})
 };
 const ids=await page.evaluate(()=>{
  empty();unlockedWorldTier=0;story.rebuilt.smith=true;story.rebuilt.enchanter=false;
  const g=p.gear[0]=loot('spear',4,1,0);g.runes=['runeEmber'];g.origRollRatio=.78;rebuildMain(g);
  const twin=loot('spear',4,1,1),other=loot('sword',0);
  other.sockets=0;twin.locked=false;twin.origRollRatio=.88;twin.runes=['runeThunder','runeFrost'];
  const blocked=loot('spear',4,1,2);blocked.locked=true;
  check(insert(loot('coin',0,3000000))&&insert(loot('dust',0,40))&&insert(other)&&insert(blocked),'bag');
  const add=(o,x,y=0)=>vault.items.push(Object.assign(o,{gx:x,gy:y}));
  add(twin,0,PAGE_ROWS);add(loot('erodeCore',2,5),2);add(loot('nightCore',3,4),3);
  chosenGear=g;smithTab='temper';panel('smith');
  return {g:g.id,twin:twin.id,other:other.id,locked:blocked.id}
 });
 const start=await state();
 assert.equal(await work('socket').isDisabled(),true);
 await page.evaluate(()=>{story.rebuilt.enchanter=true;renderSmith()});
 await click('uw-filter');await click('uw-cat-w-spear');
 assert.equal(await work(ids.other).count(),0);
 await click(ids.twin);await click('uw-compare');
 assert.equal(await page.locator('.uw-review .cmpBox').count(),1);
 await click('uw-cancel');await click('reforge');
 assert.equal(await page.evaluate(()=>modal+' '+chosenGear.id+' '+U2Forge.source(chosenGear)),'enchanter '+ids.twin+' 仓库 · 第 2 页');
 assert.equal(await work('ascend').count(),0);
 await click('lock-1');await click('temper');
 assert.deepEqual(await page.evaluate(()=>[modal,chosenGear.id,reforgeLocks.size]),['smith',ids.twin,0]);
 await click(ids.other);await click('socket');
 assert.equal(await work('apply').isDisabled(),true);
 assert.equal(await page.evaluate(()=>chosenGear.id),ids.other);
 await click('reforge');assert.equal(await page.evaluate(()=>chosenGear.id),ids.other);
 await click('temper');await click(ids.g);
 assert.equal(await state(),start);
 await page.evaluate(()=>{unlockedWorldTier=2;camp.forge=0});
 await click('socket');await click('ascend');
 await shot('ascend');assert.equal(await state(),start);
 await click('apply');
 await page.evaluate(()=>{
  const g=p.gear[0];check(g===chosenGear&&g.ascendFactor===.70&&g.ascendCap===.95&&g.tier===1,'tier');
  check(campGold()===2868000&&countCampItem('erodeCore')===3&&g.runes.join()==='runeEmber','tier costs or runes')
 });
 await click('inherit');await shot('restore');
 for(const n of [.8,.9,.95]){
  await click('restoreRoll');assert.equal(await page.evaluate(()=>chosenGear.ascendFactor),n)
 }
 assert.deepEqual(await page.evaluate(()=>[countCampItem('erodeCore'),campGold()]),[0,2010000]);
 assert.equal(await work('donor-'+ids.locked).count(),0);
 await click('donor-'+ids.twin);await shot('inherit');
 const offered=await state();await click('apply');await shot('confirm');
 assert.equal(await state(),offered);
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.work),'uw-cancel');
 await page.keyboard.press('Escape');assert.equal(await state(),offered);
 await click('apply');
 await page.evaluate(()=>U2Forge.pad(i=>i===1,false,0,0));
 assert.equal(await state(),offered);assert.equal(await work('uw-confirm').count(),0);
 await click('apply');
 await page.evaluate(()=>{fusionSacrifice.locked=true});
 await click('uw-confirm');
 assert.equal(await page.evaluate(()=>p.gear[0].origRollRatio),.78);
 await page.evaluate(id=>{vault.items.find(o=>o.id===id).locked=false;renderSmith()},ids.twin);
 assert.equal(await state(),offered);
 await click('donor-'+ids.twin);await click('apply');await click('uw-confirm');
 await page.evaluate(ids=>{
  check(chosenGear===p.gear[0]&&p.gear[0].origRollRatio===.88&&p.gear[0].runes.join()==='runeEmber','retained host');
  check(!vault.items.some(o=>o.id===ids.twin)&&p.bag.some(o=>o.id===ids.locked)&&countCampItem('runeThunder')===1&&countCampItem('runeFrost')===1,'donor and returns');
  check(campGold()===2010000,'extra cost')
 },ids);
 await click('temper');await click(ids.other);
 await page.evaluate(()=>{removeItem(p.bag,chosenGear);renderSmith()});
 assert.equal(await page.evaluate(()=>chosenGear),null);
 assert.match(await page.locator('#feedback').innerText(),/重新选择/);
 await click('salvage');assert.equal(await page.evaluate(()=>chosenGear),null);
 await click('temper');assert.equal(await page.evaluate(()=>chosenGear),null);
 await click(ids.g);assert.equal(await page.evaluate(()=>chosenGear.id),ids.g);
 await page.evaluate(()=>U2Forge.pad(i=>i===5,false,0,0));
 assert.equal(await page.evaluate(()=>smithTab),'salvage');
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>modal),'');
 const donorId=await page.evaluate(()=>{
  p.bag=[];vault.items=[];
  const main=chosenGear=p.gear[2]=loot('uGreedRing',4,1,1),gift=loot('uGreedRing',4,1,1);
  gift.runes=['runeEmber','runeThunder'];
  check(insert(gift),'ring donor');
  for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
   while(locate(bag,{w:1,h:1},w,h))check(insert(loot('ring',1),bag,w,h),'fill');
  }
  smithTab='inherit';panel('enchanter');
  check(canSacrifice(gift,main),'sacrifice');
  return gift.id
 });
 const full=await state();
 await click('donor-'+donorId);
 assert.equal(await work('apply').isDisabled(),true);
 assert.match(await page.locator('.uw-right').innerText(),/没有空间/);
 assert.equal(await state(),full);
 console.log(mode,'OK · gear identity / filter / locks / inaccessible tabs / ascension / polish / fusion / stale review / cancel / pad')
},{touch})
