// U2-F. Isolated local saves and real desktop / touch actions.
// SDC_BROWSER=msedge node scripts/check-u2-codex.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 const mode=touch?'touch':'desktop',pane=page.locator('#panel');
 page.setDefaultTimeout(5500);
 const hit=b=>touch?b.tap():b.click();
 const button=cmd=>pane.locator('[data-do="'+cmd+'"]');
 const press=cmd=>hit(button(cmd).last());
 const select=k=>press('codexSelect-'+k);
 const esc=()=>page.keyboard.press('Escape');
 const back=()=>touch?press('back'):esc();
 const expectView=async wanted=>assert.equal(await page.evaluate(()=>modal),wanted,mode+' → '+wanted);
 const expectCodex=async()=>{
  await expectView('pause');
  assert.equal(await page.evaluate(()=>pauseView),'codex');
  assert.equal(await pane.locator('[data-do^="codexSelect-"]').count(),4)
 };
 const openService=key=>hit(page.locator('#u2Services [data-service="'+key+'"]'));
 const expectService=async key=>{
  await expectView('u2Services');
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.service),key)
 };
 const inventory=()=>page.evaluate(()=>JSON.stringify([p.bag,vault.items,safe.items,discoveredRelics,exProfile.returned,campGold(),serial]));
 const fit=async label=>{
  await pane.locator('.uf-room').evaluateAll(rooms=>Promise.all(rooms.map(async n=>{
   const img=new Image();
   img.src=getComputedStyle(n).backgroundImage.match(/url\("([^"]+)"\)/)[1];await img.decode();
   if(img.naturalWidth!==240||img.naturalHeight!==100)throw Error('reading room');
   if(!n.querySelector('canvas'))throw Error('missing exhibit')
  })));
  const errors=await pane.evaluate(panel=>{
   const bad=[];
   for(const n of [panel,...panel.querySelectorAll('.relicIndex,.relicRows,.specimen,.uf-select,.uf-info,.uf-cover,.up-study,.up-items,.up-page,.up-detail,.uRelicDetail,.donateCopyRow,.milestoneBar,.relicFilters,.relicFoot')]){
    if(n.scrollWidth>n.clientWidth+2)bad.push([n.className,'width',n.clientWidth,n.scrollWidth]);
    if(n.matches('.up-study,.up-items,.up-page,.uf-cover,.uf-info,.uf-spread section:has(.relicStory) .relicRows')&&n.scrollHeight>n.clientHeight+2)
     bad.push([n.className,'height',n.clientHeight,n.scrollHeight]);
    if(n===panel){
     const r=n.getBoundingClientRect();
     if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1||n.scrollHeight>n.clientHeight+2)
      bad.push([n.className,'bounds',r.toJSON(),n.clientHeight,n.scrollHeight])
    }
   }
   if(/undefined|NaN|\[object Object\]/.test(panel.innerText))bad.push('invalid text');
   return bad
  });
  assert.deepEqual(errors,[],mode+' '+label+' '+JSON.stringify(errors));
  if(capture)await page.screenshot({path:join(capture,mode+'-'+label+'.png'),animations:'disabled'})
 };
 const detail=pane.locator('.uRelicDetail');
 const sample=await page.evaluate(()=>{
  empty();story.stage='S8';for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
  const i=relicSets.findIndex(g=>g.keys.includes('magmaEgg')),set=relicSets[i];
  discoveredRelics=[...relicSets[0].keys,'flint','mirror','whistle',...set.keys.filter(k=>k!=='magmaEgg'),'scope','marshReed'];
  exProfile.returned=[...discoveredRelics,'exRoyalCoffer','exMural','exClockworkStage'];
  bestiary={bone:32,hound:16,archer:7,knight:2};
  updateRadar();render();hud();pauseView='root';panel('pause');
  const large=exCustodyTabs(false).find(g=>g.keys.includes('exMural')),last=large.keys.at(-2);
  return {i,name:set.name,story:set.story,large:large.name,last,title:catalog[last][1]}
 });
 const original=await inventory();
 await press('pview-codex');await expectCodex();
 await select('gallery');await press('gallery');await expectView('gallery');
 await press('relicFilter-ready');
 assert.equal(await pane.locator('.specimen').count(),0);
 await press('relicFilter-all');
 await press('relicGroup-'+sample.i);await press('relicSelect-magmaEgg');
 assert.equal(await pane.locator('.specimen.owned').count(),4);
 assert.equal(await pane.locator('.relicStory').count(),0);
 assert.match(await detail.innerText(),/熔核龙卵/);
 assert.equal(await button('donatePick-magmaEgg').count(),0);
 await fit('missing');
 await back();await expectCodex();
 assert.ok((await pane.innerText()).includes(sample.name));
 assert.match(await pane.innerText(),/熔核龙卵/);
 await fit('codex');
 await press('gallery');
 assert.equal(await page.evaluate(()=>galleryGroup),sample.name);
 assert.match(await detail.innerText(),/熔核龙卵/);
 // A long list must reopen at the actual item, even without a tracked relic.
 await press('relicView-types');await press('relicGroup-4');await press('relicSelect-exMural');
 assert.equal(await pane.locator('.specimen').count(),38);
 await fit('types');
 await press('relicSelect-'+sample.last);
 const scroll=()=>pane.locator('.relicRows').evaluate(n=>n.scrollTop);
 const top=await scroll();assert.ok(top>0,'fixture did not reach the bottom of the large relic list');
 await press('back');await expectCodex();await press('gallery');
 assert.deepEqual(await page.evaluate(()=>[galleryView,galleryGroup]),['types',sample.large]);
 assert.ok((await detail.innerText()).includes(sample.title));
 assert.ok(Math.abs(await scroll()-top)<3,'lost catalogue scroll');
 // Reading without moving selection should preserve the visible page too.
 await pane.locator('.relicRows').evaluate(n=>{n.scrollTop=0});
 await back();await expectCodex();await press('gallery');
 assert.equal(await scroll(),0);
 assert.equal(await detail.getAttribute('data-key'),sample.last);
 await press('relicView-milestones');await fit('milestones');
 assert.equal(await pane.locator('.milestoneBar>div.lit').count(),1);
 assert.equal(await inventory(),original);
 await press('relicView-sets');await press('relicGroup-'+sample.i);await press('relicSelect-magmaEgg');
 await press('relicTrack-magmaEgg');
 assert.equal(await page.evaluate(()=>trackedRelicKey()),'magmaEgg');
 await fit('tracking');
 await press('relicGroup-0');await press('relicLocate');
 assert.equal(await detail.getAttribute('data-key'),'magmaEgg');
 await press('relicView-types');await press('relicSet-magmaEgg');
 assert.deepEqual(await page.evaluate(()=>[galleryView,galleryGroup]),['sets',sample.name]);
 assert.equal(await inventory(),original);
 await back();await expectCodex();
 for(const k of ['bestiary','chronicle','achievements']){
  await select(k);await press(k);await expectView(k);await back();await expectCodex();
  assert.ok(await button(k).last().isVisible(),'lost paused category '+k)
 }
 await esc();await esc();await expectView('');

 // Return with three real copies, including one locked item. Only the chosen copy may be consumed.
 const id=await page.evaluate(()=>{
  const a=loot('magmaEgg'),b=loot('magmaEgg'),c=loot('magmaEgg');
  a.locked=true;safe.level=2;
  check(insert(a)&&insert(b,vault.items,VW,vaultRows())&&insert(c,safe.items,exCargoSafeWidth(),safeRows()),'three sources');
  exProfile.returned.push(a.key);return b.id
 });
 await hit(page.locator('[data-dock="services"]'));await openService('archive');await expectView('archive');
 await page.evaluate(()=>{for(const k of Object.keys(F).filter(k=>!Object.hasOwn(constructs,k)).slice(0,12))bestiary[k]??=4});
 await select('research');
 const records=await page.evaluate(()=>Object.keys(F).filter(k=>!Object.hasOwn(constructs,k)&&bestiary[k]>0).sort((a,b)=>bestiary[b]-bestiary[a]));
 assert.ok(records.length>=12);
 assert.deepEqual(await pane.locator('.up-list button').evaluateAll(rows=>rows.map(b=>b.dataset.do.slice(9))),records);
 await fit('research');
 await select('gallery');await fit('archive');
 await press('arcGo-gallery');await expectView('gallery');await press('relicFilter-ready');
 await press('relicSelect-magmaEgg');
 const before=await inventory();
 await fit('held');
 await press('donatePick-magmaEgg');
 assert.equal(await pane.locator('.donateCopyRow').count(),3);
 assert.equal(await pane.locator('.donateCopyRow button:disabled').count(),1);
 await fit('copies');
 if(touch)await press('donateCancel');else await esc();
 await expectView('gallery');assert.equal(await inventory(),before);
 assert.match(await detail.innerText(),/熔核龙卵/);
 await press('donatePick-magmaEgg');await press('donateConfirm-'+id);
 assert.deepEqual(await page.evaluate(()=>[
  trackedRelicKey(),findRelicCopies('magmaEgg').map(c=>c.where),campGold(),
  discoveredRelics.filter(k=>k==='magmaEgg').length,galleryView,galleryFilter,galleryGroup
 ]),[null,['bag','safe'],0,1,'sets','all',sample.name]);
 assert.equal(await pane.locator('.relicStory').textContent(),sample.story);
 assert.equal(await pane.locator('.specimen.owned').count(),5);
 if(capture)await page.locator('#weaponUnlock').waitFor({state:'hidden'});
 await fit('story');await back();await expectView('archive');
 for(const k of ['achievements','bestiary','chronicle']){
  await select(k);await press('arcGo-'+k);await expectView(k);await back();await expectView('archive');
  assert.ok(await button('arcGo-'+k).last().isVisible(),'lost archive category '+k)
 }
 await hit(pane.locator('[data-u2-services]'));await openService('gallery');
 await back();await expectService('gallery');
 await openService('archive');await back();await expectService('archive');
 await openService('gallery');await expectView('gallery');await back();await expectService('gallery');
 await esc();await expectView('');

 // Inspect every item without changing its ownership or presentation state.
 const prior=await inventory();
 const coverage=await page.evaluate(()=>{
  panel('gallery');
  const click=cmd=>el('panel').querySelector('[data-do="'+cmd+'"]').click();
  click('relicFilter-all');click('relicView-types');
  const found=new Set(),overflow=[];
  for(const [i,g] of exCustodyTabs(false).entries()){
   click('relicGroup-'+i);
   for(const k of g.keys){
    click('relicSelect-'+k);
    const detail=el('panel').querySelector('.uRelicDetail');
    check(detail.dataset.key===k&&detail.innerText.includes(catalog[k][1]),'catalogue '+k);
    if(!exCustodyDisplay(k))check(!detail.querySelector('.relicDonate'),'non-displayable '+k);
    for(const node of el('panel').querySelectorAll('.uf-info,.uf-select[aria-pressed=true],.uf-actions,.uf-actions button')){
     if(node.scrollWidth>node.clientWidth+2||node.scrollHeight>node.clientHeight+2)overflow.push([k,node.className])
    }
    found.add(k)
   }
  }
  leavePanel();return [found.size,overflow]
 });
 assert.deepEqual(coverage,[114,[]]);
 assert.equal(await inventory(),prior);
 if(!touch){
  await page.evaluate(()=>{pauseView='codex';panel('pause')});
  await select('gallery');await button('gallery').focus();
  await page.keyboard.press('Enter');await expectView('gallery');
  await page.keyboard.press('ArrowLeft');
  assert.ok(await pane.locator('button:focus').count(),'keyboard lost focus');
  const pad=await page.evaluate(()=>{
   const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
   gpState.nextProbe=0;let now=performance.now();
   function press(i){
    g.buttons[i].pressed=true;pollGamepad(now+=40);g.buttons[i].pressed=false;pollGamepad(now+=40);
    return [modal,pauseView]
   }
   const steps=[press(1),press(1),press(1)];
   delete navigator.getGamepads;return steps
  });
  assert.deepEqual(pad,[['pause','codex'],['pause','root'],['','root']])
 }

 // Field pause permits tracking but never presents a donation, even for a known, unlocked copy.
 await page.evaluate(()=>{
  empty();check(insert(loot('flint')),'field sample');
  exMapPrepare({form:'river',size:'medium',seed:340629});startExpedition();check(!home,'departure');
  pendingStoryQueue=[];dialogueState=null;pauseView='root';panel('pause')
 });
 await press('pview-codex');await select('gallery');await press('gallery');
 await press('relicGroup-1');await press('relicSelect-flint');
 assert.equal(await pane.locator('[data-do^="donate"]').count(),0);
 await fit('field');
 await press('relicSelect-compass');await press('relicTrack-compass');
 assert.equal(await page.evaluate(()=>trackedRelicKey()),'compass');
 await back();await expectCodex();
 assert.equal(await page.evaluate(()=>pausedFromMenu),false);
 console.log('U2-F',mode,{set:sample.name,scroll:top,large:sample.title,donated:id,field:'compass'})
},{touch});
