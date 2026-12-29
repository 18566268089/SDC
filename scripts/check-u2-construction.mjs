// U2-N · Run against an isolated offline beta save. Optional --capture=directory.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async page=>{
  if(device==='small')await page.setViewportSize({width:667,height:320});
  page.setDefaultTimeout(5000);
  const press=sel=>touch?page.locator(sel).tap():page.locator(sel).click();
  const action=id=>'#panel [data-do="'+id+'"]';
  const hit=id=>press(action(id));
  const blocked=async id=>assert.equal(await page.locator(action(id)+':visible:enabled:not([aria-disabled=true])').count(),0,id+' unexpected action');
  const view=()=>page.evaluate(()=>modal);
  const costs=()=>page.locator('#panel .un-detail .un-cost:not(.un-head)').evaluateAll(rows=>
   rows.map(row=>Array.from(row.querySelectorAll('span'),s=>s.textContent))
  );
  const enter=async key=>{
   await press('[data-dock=services]');
   await press('#u2Services [data-service="'+key+'"]');
   await page.waitForSelector('#panel.un.un-'+(key==='camp'?'camp':'rebuild'))
  };
  const returned=async key=>{
   assert.deepEqual(await page.evaluate(()=>[modal,document.activeElement.dataset.service]),['u2Services',key]);
   await press('#u2Services [data-close]');assert.equal(await view(),'')
  };
  const frame=async name=>{
   const bad=await page.evaluate(name=>{
    const panel=el('panel'),r=panel.getBoundingClientRect(),issues=[];
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push(['bounds',r.toJSON()]);
    if(/undefined|NaN|\[object Object\]/.test(panel.innerText))issues.push('invalid text');
    if(name==='camp-review'){
     const area=panel.querySelector('article').getBoundingClientRect();
     const table=panel.querySelector('.un-costs').getBoundingClientRect();
     if(table.top<area.top-1||table.bottom>area.bottom+1)issues.push(['review clipped',area.toJSON(),table.toJSON()])
    }
    for(const n of [panel,...panel.querySelectorAll('button,section,article,header,footer,nav,aside,main,.un-cost>span')]){
     if(!n.clientWidth||!n.clientHeight)continue;
     const label=n.dataset.do||n.className;
     if(n.scrollWidth>n.clientWidth+3)issues.push([label,'width',n.clientWidth,n.scrollWidth]);
     if(n.scrollHeight>n.clientHeight+3&&(n===panel||!['scroll','auto'].includes(getComputedStyle(n).overflowY)))
      issues.push([label,'height',n.clientHeight,n.scrollHeight])
     if(!n.matches('button:enabled'))continue;
     const rect=n.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
     let offscreen=false;
     for(let a=n.parentElement;a!==panel;a=a.parentElement){
      if(!/auto|scroll/.test(getComputedStyle(a).overflowY))continue;
      const box=a.getBoundingClientRect();
      if(y<box.top||y>box.bottom){offscreen=true;break}
     }
     if(!offscreen&&!n.contains(document.elementFromPoint(x,y)))issues.push([label,'covered'])
    }
    return issues
   },name);
   if(out)await page.screenshot({path:join(out,device+'-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(bad,[],device+' '+name+' '+JSON.stringify(bad))
  };
  const stock=(bag,store,step)=>page.evaluate(({bag,store,step})=>{
   if(step==='start'){
    empty();story.stage='S6';story.rebuilt.merchant=true;
    check(LOCAL_ONLY_SAVES&&activeSaveKey()==='emberWatch.camp.v22.beta','expected local beta slot');
    const locked=loot('ore',0,2);locked.locked=true;
    check(insert(locked)&&insert(loot('dust',0,2),safe.items,exCargoSafeWidth(),safeRows()),'protected stock')
   }
   if(step==='facilities'){camp.forge=3;camp.watchtower=5}
   for(const [k,n] of Object.entries(bag))check(insert(loot(k,0,n)),'bag '+k);
   for(const [k,n] of Object.entries(store))check(insert(loot(k,0,n),vault.items,VW,vaultRows()),'vault '+k);
   worldBubbles=[];hud();render()
  },{bag,store,step});
  const materials=()=>page.evaluate(()=>{
   const sum=(items,k)=>items.filter(o=>o.key===k).reduce((n,o)=>n+o.count,0);
   const amount=k=>[sum(p.bag,k),sum(vault.items,k)];
   check(p.bag.find(o=>o.key==='ore'&&o.locked)?.count===2&&sum(safe.items,'dust')===2,'spent locked or insured items');
   return {gold:[p.gold,vaultGold()],mats:amount('ingot'),dust:amount('dust'),core:amount('erodeCore'),plan:amount('bp_sabre')}
  });
  const progress=()=>page.evaluate(()=>[story.contributed.smith,story.rebuilt.smith,story.stage]);
  const level=()=>page.evaluate(()=>camp.forge);
  const reload=async()=>{await page.reload();await page.waitForSelector('#game.inCamp #campDock')};

  // Smith site needs 5 materials, 2 tempering stones and 70,000 gold.
  await stock({coin:17000,ingot:2},{coin:8000,ingot:1},'start');
  await enter('smith');await blocked('rb-dust');await frame('rebuild');
  await hit('un-sources');await frame('rebuild-sources');
  assert.deepEqual(await costs(),[
   ['基础材料','3','2','1','缺 2'],['淬火石','0','0','0','缺 2'],['金币','25,000','17,000','8,000','缺 45,000']
  ]);
  await hit('un-back');assert.equal(await view(),'rebuild');
  await hit('un-site-vault');assert.equal(await page.evaluate(()=>rebuildTarget),'vault');
  await press('#panel [data-u2-services]');
  await press('#u2Services [data-service=smith]');
  assert.equal(await page.evaluate(()=>rebuildTarget),'smith');
  await hit('rb-mats');
  assert.deepEqual(await progress(),[{mats:3,dust:0,gold:0},false,'S6']);
  await hit('rb-all');await blocked('rb-all');await frame('rebuild-short');
  await hit('un-back');await returned('smith');await reload();
  assert.deepEqual(await progress(),[{mats:3,dust:0,gold:25000},false,'S6']);
  assert.deepEqual(await materials(),{gold:[0,0],mats:[0,0],dust:[0,0],core:[0,0],plan:[0,0]});
  await stock({ingot:2,dust:1,coin:20000},{dust:1,coin:26000});
  await enter('smith');await hit('rb-dust');await hit('rb-gold');
  assert.deepEqual(await progress(),[{mats:3,dust:2,gold:70000},false,'S6']);
  await hit('rb-all');
  for(const stage of ['smith_intro','camp_tier2']){
   assert.equal(await page.evaluate(()=>dialogueState?.stage.code),stage);
   for(let i=0;i<12&&await page.evaluate(()=>dialogueState?.stage.code)===stage;i++)await hit('dlgNext')
  }
  assert.equal(await view(),'');await reload();
  assert.deepEqual(await progress(),[{mats:5,dust:2,gold:70000},true,'S7']);
  assert.deepEqual(await materials(),{gold:[0,1000],mats:[0,0],dust:[2,0],core:[0,0],plan:[1,0]});

  // Lv.3 → Lv.4 upgrade. The engine must spend 616,000 gold, 12 ingots,
  // 6 stones and 1 eroded core, including the carried smith's gift.
  await stock({coin:126000,ingot:5,dust:1},{coin:539000,ingot:9,dust:4},'facilities');
  await enter('camp');
  await hit('un-facility-watchtower');await blocked('un-review');
  await hit('un-facility-forge');await blocked('un-review');await frame('camp-short');
  await hit('un-back');await returned('camp');
  await stock({},{erodeCore:1});
  const before=await materials();
  assert.deepEqual(before,{gold:[126000,540000],mats:[5,9],dust:[3,4],core:[0,1],plan:[1,0]});
  await enter('camp');await hit('un-facility-forge');await frame('camp');
  const deductions=[
   ['基础材料','12','5','7','充足'],['淬火石','6','3','3','充足'],
   ['金币','616,000','126,000','490,000','充足'],['侵蚀晶核','1','0','1','充足']
  ];
  await hit('un-sources');await frame('camp-sources');
  assert.deepEqual(await costs(),deductions);
  await hit('un-sources');
  await hit('un-review');await frame('camp-review');
  assert.deepEqual(await costs(),deductions);
  assert.equal(await level(),3);assert.deepEqual(await materials(),before);
  if(!touch){
   const pad=(...keys)=>page.evaluate(keys=>{
    const pad={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    gpState.nextProbe=0;
    let now=performance.now();pollGamepad(now);
    const trace=[];
    for(const key of keys){
     for(const value of [true,false]){pad.buttons[key].pressed=value;pollGamepad(now+=80)}
     trace.push([modal,document.activeElement.dataset.do||gpState.focusEl?.dataset.do])
    }
    delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(now+80);
    return trace
   },keys);
   const chain=await pad(15,14,1,5,4,1);
   assert.deepEqual(chain[0],['camp','campUp-forge']);
   assert.deepEqual(chain[1],['camp','un-cancel']);
   assert.deepEqual(chain[3],['camp','un-facility-alchemy']);
   assert.deepEqual(chain[4],['camp','un-facility-forge']);
   await returned('camp');await enter('camp');await hit('un-facility-forge')
  }else await hit('un-cancel');
  assert.equal(await level(),3);assert.deepEqual(await materials(),before);
  await hit('un-review');await hit('campUp-forge');
  await blocked('campUp-forge');assert.equal(await level(),4);
  const after={gold:[0,50000],mats:[0,2],dust:[0,1],core:[0,0],plan:[1,0]};
  assert.deepEqual(await materials(),after);
  await hit('un-back');await returned('camp');await reload();
  assert.equal(await level(),4);assert.deepEqual(await materials(),after);
  if(!touch){
   await press('#pause');await hit('camp');assert.equal(await view(),'camp');
   await page.keyboard.press('Escape');assert.equal(await view(),'pause');
   await page.keyboard.press('Escape');assert.equal(await view(),'');
   // A double click must not pay for Lv.2 even with enough stock for both.
   await stock({coin:300000,ingot:10,dust:2},{});
   await enter('camp');await hit('un-facility-bonfire');await hit('un-review');
   await page.locator(action('campUp-bonfire')).dblclick({delay:25});
   assert.deepEqual(await page.evaluate(()=>{
    const h=campResourceCounts();
    return [camp.bonfire,h.gold,h.mats,h.dust]
   }),[1,262000,9,3])
  }
  // The herb threshold applies on entry. Spending those two materials
  // cannot invalidate the next contribution while this site is open.
  await reload();
  await page.evaluate(()=>{empty();story.stage='S6';story.rebuilt.merchant=true});
  await stock({coin:80000,ingot:2},{});
  await enter('alchemy');await hit('rb-mats');
  assert.equal(await page.evaluate(()=>campResourceCounts().mats),0);
  await hit('rb-gold');
  assert.deepEqual(await page.evaluate(()=>[story.contributed.alchemy,story.rebuilt.alchemy,campGold()]),
   [{mats:2,dust:0,gold:80000},false,0]);
  await hit('un-back');await returned('alchemy');
  // Picking a locked worksite in the rail must never admit contributions.
  await enter('vault');await hit('un-site-astrologer');
  assert.equal(await page.evaluate(()=>rebuildTarget),'astrologer');
  for(const k of ['gold','dust','mats','all'])await blocked('rb-'+k);
  await hit('un-back');await returned('vault');
  console.log('U2-N construction',device,'OK',page.viewportSize(),touch?'tap':'mouse + simulated pad')
 },{touch})
}
