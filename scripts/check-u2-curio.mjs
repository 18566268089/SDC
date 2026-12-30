// U2-E. Real curio buttons on disposable desktop and touch saves.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';
import {checkShopArt} from './shop-pixels/verify.mjs';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 const mode=touch?'touch':'desktop';
 page.setDefaultTimeout(5500);
 const button=key=>page.locator('#panel [data-curio="'+key+'"]');
 const hit=b=>touch?b.tap():b.click();
 const press=k=>hit(button(k));
 const confirm=()=>hit(page.locator('[data-market="ue-confirm"]'));
 const inventory=()=>page.evaluate(()=>JSON.stringify([p.bag,vault.items,safe.items,discoveredRelics,curios,curioRefreshes,serial]));
 const fit=async label=>{
  await checkShopArt(page);
  const errors=await page.evaluate(()=>{
   const pane=el('panel'),bad=[];
   for(const n of pane.querySelectorAll('.ue-stage,.ue-right,.uq-offer,.uq-need,.uq-reward,.uq-scroll,.uq-picks,.uq-label,.uq-tools,.uq-send,.uq-refresh,dialog[open]')){
    if(n.closest('.uq-inspect.choosing .uq-preview,.uq-inspect:not(.choosing) .uq-picks'))continue;
    const b=n.getBoundingClientRect();
    if(!n.clientWidth||n.scrollWidth>n.clientWidth+2)bad.push([n.className,'width',n.scrollWidth,n.clientWidth]);
    if(n.matches('.ue-stage,.ue-right,.uq-offer,.uq-need,.uq-picks,.uq-tools,.uq-send,.uq-refresh,dialog[open]')&&(b.top<-1||b.bottom>innerHeight+1||b.right>innerWidth+1||b.left<-1||n.scrollHeight>n.clientHeight+2))
     bad.push([n.className,'bounds',n.clientHeight,n.scrollHeight])
   }
   if(!pane.querySelector('dialog[open]')){
    for(const b of pane.querySelectorAll('.ue-stage button:enabled,.uq-inspect button:enabled')){
     const r=b.getBoundingClientRect();
     if(!r.width||!r.height||b.closest('.uq-choices'))continue;
     if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(['blocked',b.dataset.curio]);
    }
   }
   if(/undefined|NaN|<b style=/.test(pane.innerText))bad.push('invalid content');
   return bad
  });
  assert.deepEqual(errors,[],mode+' '+label+' '+JSON.stringify(errors));
  if(capture)await page.screenshot({path:join(capture,mode+'-'+label+'.png'),animations:'disabled'})
 };
 const ids=await page.evaluate(()=>{
  empty();story.rebuilt.antiquary=true;curioIndex=curioRefreshes=0;curioPicks=[];curioResult=null;
  window.addRelic=(key,toVault=false)=>{
   const o=loot(key);check(toVault?insert(o,vault.items,VW,vaultRows()):insert(o),'insert '+key);return o
  };
  const [a,b,c,d]=relicPools[0];
  const held=addRelic(a),store=addRelic(a,true),last=addRelic(b,true),lock=addRelic(c),unknown=addRelic(d);
  lock.locked=true;unknown.known=false;check(insert(loot('coin',0,500000)),'gold');
  curios=curioRoll();curios[0].needs=[a,b];curios[1].needs=[a,c,d];
  const serialBefore=serial;
  panel('antiquary');check(serialBefore===serial,'preview allocated items');
  return {held:held.id,store:store.id,last:last.id,lock:lock.id,unknown:unknown.id,reward:curios[0].o.key}
 });
 const start=await inventory();
 assert.equal(await page.locator('.uq-upper .uq-offer').count(),3);
 assert.equal(await page.locator('.uq-lower .uq-offer').count(),4);
 assert.equal(await page.locator('.uq-mat .uq-need').count(),2);
 assert.equal(await button('trade').isDisabled(),true);
 await press('offer-1');await press('autofill');
 assert.equal(await button('slotpick-1-'+ids.lock).count(),0);
 assert.equal(await button('slotpick-2-'+ids.unknown).count(),0);
 assert.match(await page.locator('.uq-mat').innerText(),/库存已锁定/);
 await press('track-2');assert.equal(await button('track-2').getAttribute('aria-pressed'),'true');
 assert.equal(await page.evaluate(()=>curioPicks[0]),ids.held);
 await fit('missing');await press('track-2');
 await press('offer-0');await press('autofill');
 assert.deepEqual(await page.evaluate(()=>curioPicks),[ids.held,ids.last]);
 await press('copies-0');await fit('sources');
 if(touch)await press('close');else await page.keyboard.press('Escape');
 assert.equal(await page.locator('.uq-inspect.choosing').count(),0);
 assert.deepEqual(await page.evaluate(()=>curioPicks),[ids.held,ids.last]);
 await press('copies-0');
 await press('slotpick-0-'+ids.store);assert.deepEqual(await page.evaluate(()=>curioPicks),[ids.store,ids.last]);
 await press('copies-0');await press('slotpick-0-'+ids.held);
 assert.equal(await inventory(),start);
 await fit('order');
 await press('trade');
 assert.equal(await inventory(),start);
 const review=page.locator('dialog[open]');
 assert.match(await review.innerText(),/最后一件/);
 assert.match(await review.innerText(),/仓库/);
 assert.match(await review.innerText(),/背包/);
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.market),'ue-cancel');
 await fit('review');
 if(touch)await hit(page.locator('[data-market="ue-cancel"]'));else await page.keyboard.press('Escape');
 assert.equal(await review.count(),0);assert.equal(await inventory(),start);
 assert.deepEqual(await page.evaluate(()=>curioPicks),[ids.held,ids.last]);
 await press('trade');
 await page.evaluate(id=>{vault.items.find(o=>o.id===id).locked=true},ids.last);
 await confirm();
 await page.evaluate(ids=>{
  check(!curios[0].sold&&p.bag.some(o=>o.id===ids.held)&&vault.items.some(o=>o.id===ids.last),'stale offer consumed');
  delete vault.items.find(o=>o.id===ids.last).locked;
  renderAntiquary()
 },ids);
 await press('autofill');await press('trade');await confirm();
 const sold=await page.evaluate(ids=>{
  check(curios[0].sold&&p.bag.some(o=>o.key===ids.reward),'reward');
  check(!p.bag.some(o=>o.id===ids.held)&&!vault.items.some(o=>o.id===ids.last)&&vault.items.some(o=>o.id===ids.store),'wrong copy');
  check(!discoveredRelics.length&&campGold()===500000,'trade affected gold or display');
  return JSON.stringify(curios[0])
 },ids);
 await fit('sold');
 assert.equal(await button('trade').isDisabled(),true);
 await press('refresh');
 assert.deepEqual(await page.evaluate(()=>[JSON.stringify(curios[0]),campGold(),curioRefreshes]),[sold,467000,1]);
 await page.evaluate(()=>{
  empty();curioIndex=curioRefreshes=0;curioResult=null;curioPicks=[];
  const [a,b]=relicPools[0];
  discoveredRelics=[a,b];addRelic(a,true);addRelic(b,true);
  while(insert(loot('ring',1))){}
  curios=curioRoll();curios[0].needs=[a,b];panel('antiquary')
 });
 const full=await inventory();
 await press('autofill');
 assert.equal(await button('trade').isDisabled(),true);
 assert.match(await page.locator('.uq-send').innerText(),/背包空间不足/);
 assert.equal(await inventory(),full);
 assert.equal(await button('refresh').isDisabled(),true);
 await page.evaluate(()=>{p.bag.pop();renderAntiquary()});
 await press('trade');assert.equal(await review.count(),0);
 assert.equal(await page.evaluate(()=>curios[0].sold),true);
 // Only one of these two bottles fits into the existing stack. The
 // second requires a free cell even though a matching stack exists.
 await page.evaluate(()=>{
  empty();curioIndex=1;curioRefreshes=0;curioPicks=[];curioResult=null;
  const needs=relicPools[0].slice(0,3);
  discoveredRelics=[...needs];for(const k of needs)addRelic(k,true);
  check(insert(loot('furyPot',0,2)),'tonic input');
  while(insert(loot('ring',1))){}
  curios=curioRoll();curios[1].needs=needs;curios[1].o=loot('furyPot',0,2);panel('antiquary')
 });
 await press('autofill');
 const capped=await inventory();
 assert.equal(await button('trade').isDisabled(),true);
 await page.evaluate(()=>curioAction());
 assert.equal(await inventory(),capped,'partial stack lost payment');
 await fit('capacity');
 await page.evaluate(()=>{p.bag.pop();renderAntiquary()});
 await press('trade');
 assert.deepEqual(await page.evaluate(()=>[curios[1].sold,vault.items.length,p.bag.filter(o=>o.key==='furyPot').map(o=>o.count)]),[true,0,[3,1]]);
 assert.match(await page.locator('.uq-reward').innerText(),/狂怒药剂 ×2/);
 await fit('tonic');
 await page.evaluate(()=>{
  empty();curioIndex=4;curioRefreshes=0;curioPicks=[];curioResult=null;
  discoveredRelics=Object.keys(relicInfo).slice(0,65);
  curios=curioRoll();check(curios.length===8&&curioRefreshCost()===0,'milestones');
  for(const k of curios[4].needs)addRelic(k,true);
  panel('antiquary')
 });
 await press('autofill');await fit('gear');
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.uq-shelf')].map(n=>n.querySelectorAll('.uq-offer').length)),[4,4]);
 assert.equal(await page.locator('.uq-mat .uq-need').count(),5);
 if(await page.locator('.uq-jump').count()){
  const before=await inventory();
  await hit(page.locator('.uq-jump'));
  assert.ok(await page.locator('.ue-right .uq-scroll').evaluate(n=>n.scrollTop>0));
  assert.equal(await inventory(),before);
 }
 await press('refresh');
 assert.deepEqual(await page.evaluate(()=>[curioRefreshes,campGold()]),[1,0]);
 await press('offer-7');
 assert.equal(await page.evaluate(()=>curioIndex),7);
 await fit('extra');
 await page.evaluate(()=>{
  empty();curioIndex=4;curioRefreshes=0;curioPicks=[];curioResult=null;
  curios=curioRoll();for(const k of curios[4].needs)addRelic(k,true);
  panel('antiquary')
 });
 await press('autofill');await fit('risks');
 await press('trade');await fit('five');
 await hit(page.locator('[data-market="ue-cancel"]'));
 // A duplicate on the same vault page is distinguished by its actual cell.
 // Open and back out of the picker using the same A/B handler as the controller.
 const copies=await page.evaluate(()=>{
  empty();curioIndex=curioRefreshes=0;curioPicks=[];curioResult=null;
  const [a,b]=relicPools[0],ids=Array.from({length:14},()=>addRelic(a,true).id);
  addRelic(b);curios=curioRoll();curios[0].needs=[a,b];panel('antiquary');
  U2UI.focus(el('panel').querySelector('[data-curio="copies-0"]'));
  U2Trade.pad(n=>n===0,false,0,0);
  check(el('panel').querySelectorAll('.uq-choices button').length===14,'unreachable copies');
  U2Trade.pad(n=>n===1,false,0,0);
  check(document.activeElement.dataset.curio==='copies-0'&&!curioPicks[0],'cancel changed copy or lost focus');
  return ids
 });
 const many=await inventory();
 await press('copies-0');
 assert.equal(new Set(await page.locator('.uq-choices button').allTextContents()).size,copies.length);
 await press('slotpick-0-'+copies.at(-1));
 assert.equal(await page.evaluate(()=>curioPicks[0]),copies.at(-1));
 assert.match(await button('copies-0').innerText(),/仓\d+·\d+行\d+列/);
 assert.equal(await inventory(),many);
 console.log(mode,'OK · 7/8 offers / locked and hidden copies / tracking / same-page duplicates / controller back / last copy / stale review / full bag / exchange / free and paid refresh')
},{touch})
