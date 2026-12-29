// Verify the same physical item, quotes and receipts through real desktop and touch input.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const capture=process.argv.find(x=>x.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 page.setDefaultTimeout(4800);
 const mode=touch?'touch':'desktop';
 const find=k=>page.locator(k.startsWith('#')?k:'#panel :is([data-market="'+k+'"],[data-cmd="'+k+'"])');
 const press=k=>touch?find(k).tap():find(k).click();
 const state=()=>page.evaluate(()=>JSON.stringify([p.bag,p.gear,vault.items,stock,safe.items,BH]));
 const shot=async key=>{
  const errors=await page.evaluate(async()=>{
   const root=el('panel'),bad=[];
   // CSS art can still be decoding after a touch changes the scene.
   const urls=new Set();
   for(const n of root.querySelectorAll('.ue-stage,.ue-display')){
    const url=getComputedStyle(n).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    if(url)urls.add(url);else bad.push(['missing artwork',n.className])
   }
   await Promise.all([...urls].map(src=>{const im=new Image();im.src=src;return im.decode()}));
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   if(/undefined|NaN|<b style/.test(root.innerText))bad.push('value');
   for(const n of root.querySelectorAll('.ue-grid>section,.umk-slot,.umk-head,.umk-entry,.ue-balance,.umk-line,.umk-end button,.umk-detail,.umk-list,.ue-foot,.board,.umk-capacity,.umk-pack,.umk-tools,.umk-counter,.umk-quote')){
    const r=n.getBoundingClientRect();
    // Leather strap pseudo-elements deliberately sit outside the bag's border.
    if(n.matches('.umk-pack,.umk-counter')){
     if(r.x<0||r.y<0||r.bottom>innerHeight||r.right>innerWidth)bad.push([n.className,'outside'])
    }else if(n.scrollWidth>n.clientWidth+3)bad.push([n.className,'width',n.scrollWidth-n.clientWidth]);
    if(n.matches('.ue-grid>section,.umk-end button,.umk-head,.board')&&(r.bottom>innerHeight+1||n.scrollHeight>n.clientHeight+3))bad.push([n.className,'height',n.scrollHeight-n.clientHeight])
   }
   const controls=root.querySelector('dialog[open]')?'dialog[open] button:enabled':'.umk-slot,.umk-tools button:enabled,.umk-capacity button:enabled,.umk-end .primary:enabled,.umk-filter button:enabled,.umk-pack button.tile:enabled,[data-cmd="batchBack"]';
   for(const n of root.querySelectorAll(controls)){
    const r=n.getBoundingClientRect(),p=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    if(!n.contains(p))bad.push([n.dataset.cmd||n.dataset.market,'obstructed',p?.className])
   }
   return bad
  });
  if(capture)await page.screenshot({path:join(capture,mode+'-'+key+'.png'),animations:'disabled'});
  assert.deepEqual(errors,[],mode+' '+key+' '+JSON.stringify(errors))
 };
 const start=await page.evaluate(()=>{
  empty();story.stage='S8';story.rebuilt.merchant=true;
  for(const [k,g,n] of [['home',0,1],['coin',0,6000],['spear',3,1],['ingot',0,2],['bottle',0,1],['dust',0,4]])check(insert(loot(k,g,n)),'fixture '+k);
  check(insert(loot('coin',0,480000),vault.items,VW,vaultRows()),'vault');
  const s=loot('sword',3);s.birthQuality=0;
  stock[4]={o:s,cost:Econ.shopPrice(69,60000),sold:false};
  shopIndex=0;updateRadar();render();hud();
  return {fee:shopPrice(stock[0].cost,stock[0].o),id:p.bag[0].id}
 });
 await press('#campDock [data-dock=services]');await press('#u2Services [data-service=merchant]');
 assert.equal(await find('sell').count(),0);
 assert.match(await page.locator('.ue-right').innerText(),/仓库/);await shot('buy');
 const before=await state();
 assert.equal(await page.locator('.umk-shelf .ue-stock').count(),7);
 assert.equal(await page.locator('.umk-shelf .ue-art').count(),7);
 const index=()=>page.evaluate(()=>shopIndex);
 await page.keyboard.press('ArrowRight');assert.equal(await index(),1);
 await page.keyboard.press('ArrowDown');assert.equal(await index(),5);
 await page.keyboard.press('a');assert.equal(await index(),4);
 await page.evaluate(()=>U2Trade.pad(()=>false,true,0,-1));assert.equal(await index(),0);
 await page.evaluate(()=>U2Trade.pad(()=>false,true,1,0));assert.equal(await index(),1);
 await press('#panel [data-cmd="stock-0"] .ue-price');
 await press('stock-0');assert.equal(await index(),0);assert.equal(await state(),before);
 await press('umk-more');assert.match(await page.locator('.umk-detail').innerText(),/背包 6,000.*仓库 12,000/);
 await shot('fee');await page.keyboard.press('Escape');assert.equal(await page.locator('.umk-detail.open').count(),0);
 await press('umk-sell');assert.equal(await find('purchase').count(),0);
 assert.equal(await page.evaluate(()=>selected.id),start.id);
 await shot('sell');await press('umk-buy');assert.equal(await state(),before);
 await press('purchase');
 assert.deepEqual(await page.evaluate(()=>[campGold(),vaultGold(),countCampItem('home'),stock[0].sold]),[486000-start.fee,486000-start.fee,2,false]);
 await page.keyboard.press('f');
 assert.equal(await page.evaluate(()=>countCampItem('home')),3);
 await page.evaluate(()=>{discoveredRelics=Object.keys(relicInfo).slice(0,8)});
 await press('stock-4');assert.match(await page.locator('.ue-right').innerText(),/92,340/);
 await shot('discount');
 await press('umk-more');assert.match(await page.locator('.umk-detail').innerText(),/图鉴减免/);
 await shot('equipment');
 await page.keyboard.press('Shift+Tab');
 await page.evaluate(()=>U2Trade.pad(()=>false,true,0,1));
 assert.ok(await page.locator('.umk-detail.open').evaluate(n=>n.scrollTop>0));
 await page.evaluate(()=>U2Trade.pad(i=>i===1,false,0,0));
 assert.equal(await page.locator('.umk-detail.open').count(),0);
 assert.equal(await index(),4);
 const gold=await page.evaluate(()=>campGold());
 await press('purchase');assert.equal(await page.evaluate(()=>campGold()),gold-92340);
 assert.equal(await find('purchase').isDisabled(),true);await shot('sold');
 assert.equal(await index(),4);assert.match(await find('stock-4').innerText(),/售罄/);
 await page.keyboard.press('f');assert.equal(await page.evaluate(()=>campGold()),gold-92340);
 await press('expand');await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>BH),6);
 await press('expand');await press('ue-confirm');assert.equal(await page.evaluate(()=>BH),7);
 await page.keyboard.press('Tab');
 await page.evaluate(()=>check(bagCursor.area==='bag'&&p.bag.includes(selected),'switched bag'));
 await page.keyboard.press('ArrowLeft');assert.equal(await find('purchase').count(),0);
 await press('toggleLock');assert.equal(await find('sell').isDisabled(),true);
 await press('toggleLock');assert.equal(await find('sell').isEnabled(),true);
 const [quoted,id,left]=await page.evaluate(()=>[campGold()+price(selected),selected.id,countCampItem('home')-selected.count]);
 assert.equal(id,start.id);
 await press('sell');assert.equal(await page.evaluate(()=>campGold()),quoted);
 assert.equal(await page.evaluate(()=>countCampItem('home')),left);
 assert.equal(await page.evaluate(id=>p.bag.some(o=>o.id===id),id),false);
 await press('bagNext');assert.equal(await page.evaluate(()=>bagPage),1);
 await press('bagPrev');assert.equal(await page.evaluate(()=>bagPage),0);
 await press('sort');
 await page.evaluate(()=>U2Trade.pad(i=>i===4,false,0,0));
 assert.equal(await find('purchase').count(),1);
 await page.evaluate(()=>U2Trade.pad(i=>i===5,false,0,0));
 assert.equal(await find('purchase').count(),0);
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>modal),'u2Services');
 await page.keyboard.press('Escape');
 const bulk=await page.evaluate(()=>{
  empty();BH=8;
  const give=(k,g=0,n=1)=>{const o=loot(k,g,n);check(insert(o),'bag '+k);return o};
  const a=give('ingot',0,2),b=give('bottle'),c=give('home'),locked=give('dust'),rare=give('exUltimateCurio'),socket=give('sword',4);
  locked.locked=true;socket.runes=['runeEmber'];c.gy=6;c.gx=3;
  check(insert(loot('ingot',0,2),vault.items,VW,vaultRows()),'excluded vault');
  panel('merchant');
  return {a:a.id,b:b.id,c:c.id,locked:locked.id,socket:socket.id,rare:rare.id,quote:price(a)+price(b)+price(c)}
 });
 const unchanged=await state();await press('umk-sell');await press('batch');await press('mark-material');
 assert.equal(await page.evaluate(()=>batch.ids.size),1);
 for(const id of [bulk.rare,bulk.locked,bulk.socket])assert.equal(await find('umk-pick-'+id).isDisabled(),true);
 await press('umk-bagNext');assert.equal(await page.evaluate(()=>bagPage),1);
 await press('umk-pick-'+bulk.c);assert.equal(await find('umk-pick-'+bulk.c).getAttribute('aria-pressed'),'true');
 await shot('page2');await press('umk-pick-'+bulk.c);await press('umk-bagPrev');
 await press('umk-pick-'+bulk.b);await shot('batch');
 await press('umk-pick-'+bulk.b);await press('mark-all');
 assert.deepEqual(await page.evaluate(()=>[...batch.ids]),[bulk.a,bulk.b,bulk.c]);
 const old=await find('review').boundingBox();
 await press('review');await shot('review');
 const confirm=await find('review').boundingBox();
 assert.ok(confirm.y+confirm.height<old.y,'a rapid second click would sell');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.cmd),'batchBack');
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>batch.ids.size),3);
 await press('clearMarks');assert.equal(await find('review').isDisabled(),true);
 await press('batchBack');assert.equal(await state(),unchanged);
 await press('batch');await press('mark-all');await press('review');
 await page.evaluate(id=>{p.bag.find(o=>o.id===id).locked=true},bulk.b);
 await press('review');
 assert.deepEqual(await page.evaluate(()=>[batch.review,campGold(),p.bag.length]),[false,0,6]);
 await page.evaluate(id=>{p.bag.find(o=>o.id===id).locked=false},bulk.b);
 await press('review');await press('review');
 assert.deepEqual(await page.evaluate(()=>[campGold(),vault.items[0].count,p.bag.filter(o=>o.kind!=='currency').length]),[bulk.quote,2,3]);
 await press('#bagGrid [data-item="'+bulk.rare+'"]');await shot('rare');
 const guarded=await state();
 await press('sell');assert.equal(await state(),guarded);
 await press('umk-buy');await press('umk-sell');await press('sell');assert.equal(await state(),guarded);
 await press('sell');assert.equal(await page.evaluate(()=>campGold()),bulk.quote+13140000);
 await page.evaluate(()=>{
  empty();check(insert(loot('coin',0,200000)),'gold');
  while(locate(p.bag,{w:1,h:1},BW,BH))check(insert(loot('ring',1)),'fill');
  shopIndex=0;panel('merchant')
 });
 const full=await state();await press('purchase');assert.equal(await state(),full);
 assert.match(await page.locator('#feedback').innerText(),/未扣款/);
 await page.evaluate(()=>{p.bag[0].count=shopPrice(stock[0].cost,stock[0].o);renderCargo()});
 await press('purchase');assert.deepEqual(await page.evaluate(()=>[campGold(),countCampItem('home')]),[0,1]);
 assert.equal(await find('purchase').isDisabled(),true);await shot('short');
 await page.evaluate(()=>{
  empty();const relic=loot(relicPools[0][0]);check(insert(relic),'last displayable relic');
  check(!Econ.special(relic.key)&&undisplayedLastRelics([relic]).length===1,'ordinary last');
  panel('merchant')
 });
 await press('umk-sell');const last=await state();
 await press('sell');await shot('last');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.market),'ue-cancel');
 await press('ue-cancel');assert.equal(await state(),last);
 await page.keyboard.press('f');await press('ue-confirm');
 assert.equal(await page.evaluate(()=>p.bag.every(o=>o.kind==='currency')&&campGold()>0),true);
 await page.evaluate(()=>{
  empty();BH=11;
  for(let i=0;i<44;i++)check(insert(loot('ring',1)),'sale list');
  panel('merchant')
 });
 await press('umk-sell');await page.keyboard.press('Shift+Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.cmd),'batch');
 await page.keyboard.press('Enter');await press('mark-all');await press('review');
 assert.equal(await page.locator('.umk-entry').count(),44);
 await page.keyboard.press('ArrowDown');
 assert.ok(await page.locator('.ue-center .umk-list').evaluate(n=>n.scrollTop>0));
 await page.locator('.umk-entry').last().scrollIntoViewIfNeeded();await shot('long');
 await page.evaluate(()=>U2Trade.pad(n=>n===1,false,0,0));
 assert.equal(await page.evaluate(()=>!batch.review&&batch.ids.size===44),true);
 console.log(mode,'OK · merchant / buy / discount / sold / grid / lock / cross-page sales / stale review / protected items / full bag')
},{touch})
