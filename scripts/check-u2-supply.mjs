// U2-E · Disposable inventories and the live buttons for alchemy and the visiting market.
import {economyTest} from './economy-fixture.mjs';
import {checkShopArt} from './shop-pixels/verify.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const capture=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 const mode=touch?'touch':'desktop';
 page.setDefaultTimeout(4500);
 const btn=k=>page.locator('#panel [data-'+(k.startsWith('usv-')||k.startsWith('ue-')?'market':'do')+'="'+k+'"]');
 const click=k=>touch?btn(k).tap():btn(k).click();
 const pick=id=>click('usv-pick-'+id);
 const state=()=>page.evaluate(()=>JSON.stringify([p.bag,vault.items,services.potionMod,services.tabooRun,story.ravenHalfUsed,exProfile.cargo.raven,serial]));
 const text=sel=>page.locator(sel).innerText();
 async function fit(name){
  await checkShopArt(page);
  const bad=await page.evaluate(()=>{
   const root=el('panel'),issues=[];
   for(const n of root.querySelectorAll('.ue-grid>section,.usv-choice,.usv-quote,.usv-hero,.usv-line,.usv-take,.usv-go,.usv-price,.usv-body,.ue-balance,.ue-dialog,.ue-foot')){
    const r=n.getBoundingClientRect();
    if(!r.width||r.top< -1||r.left< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push([n.className,'outside',r.toJSON()]);
    if(n.scrollWidth>n.clientWidth+3)issues.push([n.className,'width',n.scrollWidth,n.clientWidth]);
    if(n.scrollHeight>n.clientHeight+3)issues.push([n.className,'height',n.scrollHeight,n.clientHeight])
   }
   const goods=[...root.querySelectorAll('.ue-stage .usv-choice')];
   if(goods.filter(o=>o.getAttribute('aria-pressed')==='true').length!==1)issues.push('selection');
   if(!root.querySelector('dialog[open]'))for(const o of goods){
    const r=o.getBoundingClientRect();
    for(const y of [.45,.88])if(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*y)?.closest('button')!==o)
     issues.push([o.dataset.market,'obscured',y])
   }
   if(/NaN|undefined|\[object/.test(root.innerText))issues.push(root.innerText);
   return issues
  });
  assert.deepEqual(bad,[],mode+' '+name+' '+JSON.stringify(bad));
  if(capture)await page.screenshot({path:join(capture,mode+'-'+name+'.png'),animations:'disabled'})
 }
 await page.evaluate(()=>{
  empty();story.rebuilt.alchemy=true;alchemyTab='brew';camp.alchemy=1;
  const add=(o,v=false)=>check(v?insert(o,vault.items,VW,vaultRows()):insert(o),o.key);
  add(loot('coin',0,5000));add(loot('coin',0,995000),true);
  add(Object.assign(loot('sinew',0,5),{locked:true}));add(loot('gem',2,3));add(loot('ingot',0,1));
  add(loot('scale',0,4),true);
  panel('alchemy')
 });
 const start=await state();
 for(const id of [32002,32003,32004,32009,32001]){
  await pick(id);
  assert.equal(await btn('alcCraft-'+id).count(),1)
 }
 assert.equal(await state(),start);
 await btn('usv-pick-32001').focus();
 await page.keyboard.press('ArrowRight');
 assert.equal(await btn('usv-pick-32002').getAttribute('aria-pressed'),'true');
 await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'alcCraft-32003');
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.market),'usv-pick-32003');
 await pick(32001);
 assert.match(await text('.ue-right'),/狂怒药剂.*×1/);
 assert.match(await text('.ue-right'),/24,000/);
 assert.equal(await page.locator('.ue-stage .usv-choice').count(),5);
 const input=await page.locator('.usv-take').allInnerTexts();
 assert.equal(input.length,2);
 assert.match(input[0],/背包/);assert.match(input[1],/仓库/);
 await fit('recipe');
 const target=await btn('alcCraft-32001').boundingBox();
 await click('usv-detail');
 assert.match(await text('.ue-right'),/5,000.*19,000/);
 await fit('inputs');
 assert.deepEqual(await btn('alcCraft-32001').boundingBox(),target,'material breakdown must not move the buy button under the pointer');
 await page.keyboard.press('Escape');
 assert.equal(await btn('usv-detail').getAttribute('aria-expanded'),'false');
 assert.equal(await state(),start);
 await click('alcCraft-32001');
 await page.evaluate(()=>{
  check(campGold()===976000&&countCampItem('furyPot')===1,'brew');
  check(countCampItem('ingot')===0&&countCampItem('scale')===3&&countCampItem('gem')===3&&countCampItem('sinew')===5,'material order');
  check(p.bag.find(o=>o.key==='sinew').locked,'locked protection')
 });
 await click('alcTab-trans');
 for(const id of [32005,32006,32007,32008]){
  await pick(id);assert.equal(await btn('alcCraft-'+id).count(),1)
 }
 await fit('transmute');await click('usv-detail');await fit('material-costs');await click('usv-detail');
 await click('alcCraft-32008');
 await page.evaluate(()=>check(campGold()===880000&&p.bag.some(o=>o.key==='gem'&&o.grade===3)&&countCampItem('gem')===1,'transmute'));
 assert.equal(await btn('alcCraft-32008').isDisabled(),true);
 assert.match(await text('.ue-right'),/还缺 2/);
 await click('alcTab-mod');await pick(32103);
 assert.equal(await btn('alcMod-fury').isDisabled(),true);
 await pick(32104);
 assert.equal(await btn('alcMod-cleanse').isDisabled(),true);
 await pick(32101);await click('alcMod-ward');
 assert.equal(await btn('alcMod-ward').isDisabled(),true);
 await pick(32102);await fit('effect');await click('alcMod-haste');
 await page.evaluate(()=>check(services.potionMod==='haste'&&campGold()===835000,'flask effects'));
 await click('alcTab-brew');await pick(32009);await fit('tome');await click('alcCraft-32009');
 await page.evaluate(()=>check(countCampItem('tomePlague')===1&&campGold()===655000,'tome'));
 await page.evaluate(()=>{
  p.bag=[];vault.items=[];insert(loot('coin',0,11000));insert(loot('coin',0,1000000),vault.items,VW,vaultRows());
  insert(loot('scale',0,1));insert(loot('ingot',0,1),vault.items,VW,vaultRows());insert(loot('sinew',1,1),vault.items,VW,vaultRows());panel('alchemy')
 });
 await click('alcTab-trans');await pick(32006);
 assert.equal(await page.locator('.usv-take').count(),3);
 await fit('three-stacks');await click('usv-detail');await fit('all-sources');await click('alcTab-brew');
 assert.equal(await btn('usv-detail').getAttribute('aria-expanded'),'false');
 await page.evaluate(()=>{
  p.bag=[];vault.items=[];insert(loot('coin',0,1000000));insert(loot('scale',0,4));
  for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]])
   while(locate(bag,{w:1,h:1},w,h))check(insert(loot('uGreedRing',4,1,1),bag,w,h),'fill');
  panel('alchemy')
 });
 await pick(32001);const full=await state();await click('alcCraft-32001');
 assert.equal(await state(),full,'full inventory keeps inputs, money and serial');

 await page.evaluate(()=>{
  story.ravenHalfUsed=false;story.ravenPresent=true;services.tabooRun=false;exProfile.cargo.raven={};
  unlockedWorldTier=0;panel('raven')
 });
 assert.equal(await btn('rvBuy-32301').isDisabled(),true);
 assert.match(await text('.ue-right'),/空间不足/);
 await page.evaluate(()=>{
  p.bag=[];vault.items=[];insert(loot('coin',0,1000000));panel('raven')
 });
 const before=await state();
 await page.evaluate(()=>{
  gpState.connected=true;
  U2UI.focus(el('panel').querySelector('[data-market=usv-pick-32301]'));
  const pad=(dx,dy)=>U2Trade.pad(()=>false,true,dx,dy);
  pad(1,0);pad(1,0);
  U2Trade.pad(i=>i===0,true,1,0); // direction + A must not confirm the newly focused purchase
  check(gpState.focusEl?.dataset.do==='rvBuy-32303','right edge to buy');
  pad(-1,0);pad(0,1);
  check(gpState.focusEl?.dataset.market==='usv-pick-32305','second tray');
  gpState.connected=false;
 });
 assert.equal(await state(),before,'gamepad preview never spends');
 await pick(32304);
 assert.match(await text('.ue-right'),/84\.19%/);
 assert.match(await page.evaluate(()=>ravenHTML()),/史诗 84\.19%/);
 assert.doesNotMatch(await text('.ue-right'),/神话/);
 await page.evaluate(()=>{unlockedWorldTier=1;panel('raven')});
 assert.match(await text('.ue-right'),/90\.01%/);
 await pick(32301);
 assert.equal(await state(),before,'preview never rolls the result');
 assert.match(await text('.ue-right'),/135,000/);
 assert.match(await text('.ue-right'),/68,000/);
 assert.match(await btn('usv-pick-32302').innerText(),/60,000/);
 await fit('offer');
 await click('usv-detail');assert.match(await text('.ue-right'),/67,000/);await click('usv-detail');
 assert.equal(await state(),before);
 await click('rvBuy-32301');
 await page.evaluate(()=>{
  check(campGold()===932000&&story.ravenHalfUsed&&exCargoRavenSold(DB.get('raven_offer',32301)),'first discount');
  check(p.bag.filter(o=>o.kind==='gear'&&o.type===0&&o.grade>=2).length===1,'weapon')
 });
 assert.equal(await btn('rvBuy-32301').isDisabled(),true);
 assert.match(await text('.ue-right'),/补货/);
 assert.match(await btn('usv-pick-32302').innerText(),/120,000/);
 assert.match(await btn('usv-pick-32301').innerText(),/售罄/);
 await fit('sold');
 await pick(32302);await click('rvBuy-32302');
 await page.evaluate(()=>check(campGold()===812000&&p.bag.some(o=>o.kind==='gear'&&o.type>0),'regular price'));
 await pick(32305);const pending=await state();await click('rvBuy-32305');
 assert.equal(await state(),pending);
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.market),'ue-cancel');
 await fit('warning');await click('ue-cancel');assert.equal(await state(),pending);
 await click('rvBuy-32305');await click('ue-confirm');
 await page.evaluate(()=>check(campGold()===727000&&services.tabooRun,'blood flask'));
 assert.equal(await btn('rvBuy-32305').isDisabled(),true);
 await page.evaluate(()=>{p.bag=[];vault.items=[];panel('raven')});
 await pick(32303);assert.equal(await btn('rvBuy-32303').isDisabled(),true);
 assert.match(await text('.ue-right'),/还差 110,000/);
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>modal),'');
 console.log(mode,'OK · material order, costs, locked stacks, effects, tome, transmutation, capacity, rarity odds, first purchase, stock, taboo cancel and confirmation')
},{touch})

// Simulate an interrupted artwork download on a fresh visit. All five price
// tags must remain identifiable, including the sealed boxes with no bag icon.
await economyTest(async page=>{
 await page.route('**/assets/shops/**',r=>r.abort());
 const gold=await page.evaluate(()=>{
  empty();story.ravenPresent=true;story.ravenHalfUsed=false;exProfile.cargo.raven={};
  insert(loot('coin',0,1000000));panel('raven');return campGold()
 });
 assert.equal(await page.locator('.ue-stock .ue-loading').count(),5);
 const slot=page.locator('.ue-stock[data-market=usv-pick-32302]');
 const label=(await slot.locator('.ue-loading').innerText()).trim();
 assert(label.length>=2);await slot.click();
 assert((await page.locator('.ue-right').innerText()).includes(label));
 assert.equal(await page.evaluate(()=>campGold()),gold);
 console.log('offline artwork · product names remain selectable, preview spends nothing')
});
