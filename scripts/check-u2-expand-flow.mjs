// U2-R · Actual camp entry points and independent expectations for each cash tier.
// SDC_BROWSER=msedge node scripts/check-u2-expand-flow.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const capture=process.argv.find(arg=>arg.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});

// Do not derive expected costs or sizes from the quote being tested.
const tiers=[
 ['merchant',6,94000],['merchant',7,215000],
 ['vault',0,66000],['vault',1,121000],['vault',2,187000],['vault',3,264000],['vault',4,352000]
];
const funds=(source,level,left,stored)=>[
 source==='merchant'?level:6,source==='vault'?level:0,left,stored
];

// The money is split between containers. A surviving marker on
// page 2 makes accidental jumps back to page 1 detectable.
function prepare({source,level,fee,short,relic}){
 empty();story.stage='S8';story.ravenHalfUsed=true;
 for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
 worldBubbles=[];checkWeaponUnlocks(true);p.bag.length=0;vault.items=[];
 check(home&&readyToSave&&Econ.active&&LOCAL_ONLY_SAVES&&!window.sdcCloud&&
  activeSaveKey()==='emberWatch.camp.v22.beta','beta local fixture');
 const bank=source==='vault',shop=source==='merchant';
 if(bank)vault.level=level;else BH=level;
 const put=(o,stored)=>{
  check(stored?insert(o,vault.items,VW,vaultRows()):insert(o),'place '+o.key);
  return o.id
 };
 const paid=Math.floor(fee/3),change=short?-1:11000;
 put(loot('coin',0,paid),false);put(loot('coin',0,fee-paid+change),true);
 const second=!shop&&(bank?vaultRows():BH)>PAGE_ROWS;
 const marker=loot('ore',1,2);
 marker.gx=2;marker.gy=second?PAGE_ROWS:0;
 (bank?vault.items:p.bag).push(marker);
 const picks=[];
 if(relic){
  const req=ensureExpandReq(bank?'vault':'bag'),used=new Set(req.slots.map(s=>s.key));
  check(req.spec.gold===fee,'unexpected relic fee');
  for(const [i,s] of req.slots.entries()){
   const key=s.key||relicPools[s.grade].find(k=>!used.has(k)&&exCustodyOrder(k));
   check(!!key,'relic');used.add(key);
   picks.push(put(loot(key),!!(i%2)))
  }
 }
 check(campGold()===fee+change,'wallet');updateRadar();render();hud();
 return {paid,stored:fee-paid+change,marker:marker.id,second,picks}
}

async function gamepad(page,keys){
 return page.evaluate(keys=>{
  const pad={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  let now=performance.now();gpState.nextProbe=0;
  try{
   pollGamepad(now);
   return keys.map(key=>{
    for(const down of [true,false]){pad.buttons[key].pressed=down;pollGamepad(now+=80)}
    return [modal,document.activeElement?.dataset.expand||'']
   })
  }finally{delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(now+100)}
 },keys)
}

for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  page.setDefaultTimeout(7000);
  if(device==='small')await page.setViewportSize({width:667,height:320});
  const unexpected=[];
  page.on('request',r=>{
   const u=new URL(r.url());
   if(!['data:','blob:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))
    unexpected.push(u.pathname)
  });
  const panel=page.locator('#panel');
  const hit=b=>touch?b.tap():b.click();
  const click=s=>hit(page.locator(s));
  const command=k=>panel.locator('[data-cmd="'+k+'"]:visible');
  const button=k=>panel.locator('[data-expand="'+k+'"]:visible');
  const use=k=>hit(button(k));
  const view=async k=>assert.equal(await page.evaluate(()=>modal),k,device+' '+k);
  const money=()=>page.evaluate(()=>[BH,vault.level,p.gold,vaultGold()]);
  const assets=()=>page.evaluate(()=>JSON.stringify([p.bag,p.gear,vault.items,safe.items,stock,BH,vault.level,serial]));
  const location=()=>page.evaluate(()=>modal==='merchant'?[modal,bagCursor.area,shopIndex]:
   [modal,bagCursor.area,modal==='vault'?vaultPage:bagPage,selected?.id]);
  const fit=async(label,review=false)=>{
   const issues=await panel.evaluate((root,review)=>{
    const failures=[],box=root.getBoundingClientRect();
    if(modal!=='expand'||!root.matches('.ur'))failures.push('wrong panel');
    if(box.left< -1||box.top< -1||box.right>innerWidth+1||box.bottom>innerHeight+1)failures.push('bounds');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))failures.push('text');
    if(review&&document.activeElement?.dataset.expand!=='cancel')failures.push('unsafe initial focus');
    for(const n of [root,...root.querySelectorAll('header,main,footer,[data-expand]')]){
     if(!n.clientWidth||!n.clientHeight)continue;
     const key=n.dataset.expand||n.tagName;
     if(n.scrollWidth>n.clientWidth+3)failures.push([key,'width',n.scrollWidth-n.clientWidth]);
     if(n.scrollHeight>n.clientHeight+3&&!/scroll|auto/.test(getComputedStyle(n).overflowY))
      failures.push([key,'height',n.scrollHeight-n.clientHeight]);
     if(!n.dataset.expand||key.startsWith('pick-'))continue;
     const r=n.getBoundingClientRect();
     if(r.top<box.top-1||r.left<box.left-1||r.right>box.right+1||r.bottom>box.bottom+1)failures.push([key,'outside']);
     if(n.matches(':enabled')&&!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))failures.push([key,'covered'])
    }
    return failures
   },review);
   if(capture&&label)await page.screenshot({path:join(capture,device+'-'+label+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],device+' '+label+' '+JSON.stringify(issues))
  };
  const open=async(source,level,fee,short=false,relic=false)=>{
   const setup=await page.evaluate(prepare,{source,level,fee,short,relic});
   if(source==='inventory')await click('[data-dock=inventory]');
   else{
    await click('[data-dock=services]');
    await click('#u2Services [data-service="'+source+'"]')
   }
   await view(source);
   if(source==='merchant')await hit(command('stock-4'));
   else{
    if(setup.second)await hit(command(source==='vault'?'vaultNext':'bagNext'));
    await hit(panel.locator('.tile[data-item="'+setup.marker+'"]'))
   }
   const expected=source==='merchant'?[source,'shop',4]:
    [source,source==='vault'?'vault':'bag',Number(setup.second),setup.marker];
   assert.deepEqual(await location(),expected,'initial selection');
   const entry=command(source==='vault'?(relic?'openExpandVault':'upgradeVault'):(relic?'openExpandBag':'expand'));
   assert.equal(await entry.count(),1,'visible '+source+' entry');
   return {...setup,entry,expected}
  };
  const close=async source=>{
   await page.keyboard.press('Escape');
   if(source!=='inventory'){
    await view('u2Services');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),source);
    await click('#u2Services [data-close]')
   }
   await view('')
  };

  for(const [source,level,fee] of tiers){
   const poor=await open(source,level,fee,true);
   const before=await assets();
   await hit(poor.entry);await fit(level===6?'short':'',true);
   assert.ok(await button('commit').isDisabled());
   assert.match(await panel.innerText(),/还差\s*1 金/);
   await use('cancel')
   assert.deepEqual(await money(),funds(source,level,poor.paid,poor.stored));
   assert.equal(await assets(),before);await close(source);

   const {entry,expected}=await open(source,level,fee);
   const quote=await assets();
   await hit(entry);await fit('gold-'+source+'-'+level,true);
   const text=(await panel.innerText()).replace(/[,，\s]/g,'');
   assert.ok(text.includes(String(fee)),'amount '+fee);
   assert.ok(text.includes('11000'),'remaining coins');
   assert.ok(await button('commit').isEnabled());
   if(touch)await use('cancel');
   else if(level===6)assert.deepEqual(await gamepad(page,[1]),[[source,'']]);
   else await page.keyboard.press('Escape');
   assert.deepEqual(await location(),expected,'cancel '+source+' '+level);
   assert.equal(await assets(),quote,'cancel modified assets');
   await hit(entry);
   if(!touch&&level===7){
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.expand),'commit');
    await page.keyboard.press('Enter')
   }else await use('commit');
   assert.deepEqual(await money(),funds(source,level+1,0,11000),'payment '+level);
   assert.deepEqual(await location(),expected,'commit '+source+' '+level);
   if(level===7||level===4)assert.equal(await command(source==='merchant'?'openExpandBag':'openExpandVault').count(),1);
   await close(source)
  }

  // Re-enter a material contract from all three actual sources. Cancel the
  // review first, ensuring the chosen objects survive until explicit payment.
  for(const source of ['inventory','merchant','vault']){
   const bank=source==='vault',fee=bank?440000:660000,level=bank?5:8;
   const {entry,expected,picks,marker}=await open(source,level,fee,false,true);
   const before=await assets();
   await hit(entry);await fit('select-'+source);
   if(!touch&&source==='vault'){
    const trace=await gamepad(page,[13,12,1]);
    assert.deepEqual(trace,[['expand','slot-1'],['expand','slot-0'],[source,'']])
   }
   else await use('back');
   assert.deepEqual(await location(),expected);assert.equal(await assets(),before);
   await hit(entry);
   await use('slot-0');await use('pick-0-'+picks[0]);
   assert.equal(await page.evaluate(()=>expandModal.picks[0]),picks[0]);
   await use('autofill');await fit('matched-'+source);
   const selection=()=>page.evaluate(()=>expandModal.picks);
   assert.deepEqual((await selection()).sort(),[...picks].sort());
   await use('review');await fit('review-'+source,true);
   if(!touch&&source==='inventory')assert.equal((await gamepad(page,[1]))[0][0],'expand');
   else await use('cancel');
   assert.deepEqual((await selection()).sort(),[...picks].sort());
   assert.equal(await assets(),before);
   await use('review');
   if(!touch&&bank)assert.deepEqual(await gamepad(page,[15,0]),[['expand','commit'],[source,'']]);
   else await use('commit');
   assert.deepEqual(await location(),expected,'relic return '+source);
   assert.deepEqual(await money(),[bank?6:9,bank?6:0,0,11000]);
   assert.deepEqual(await page.evaluate(()=>[...p.bag,...vault.items].filter(o=>o.kind!=='currency').map(o=>o.id)),[marker]);
   await close(source)
  }
  // Largest four-row contract, and both caps. Opening the progression
  // reference mid-selection must not discard the pending choices.
  for(const [source,level,fee] of [['inventory',10,1980000],['vault',8,1100000],['vault',9,1650000]]){
   const bank=source==='vault',name=source+'-'+level;
   const {entry,expected,picks}=await open(source,level,fee,false,true);
   await hit(entry);await use('autofill');await use('slot-'+(picks.length-1));
   await fit('last-'+name);await use('steps');await fit('steps-'+name);
   assert.equal(await panel.locator('.ur-stage').count(),bank?5:3);
   if(touch)await use('return');
   else{await page.keyboard.press('PageDown');await page.keyboard.press('Escape')}
   assert.equal(await button('slot-'+(picks.length-1)).getAttribute('aria-pressed'),'true');
   assert.deepEqual((await page.evaluate(()=>expandModal.picks)).sort(),[...picks].sort());
   await use('review');await fit('review-'+name,true);
   await use('commit');
   assert.deepEqual(await location(),expected);
   assert.deepEqual(await money(),[bank?6:11,bank?level+1:0,0,11000]);
   if(level===10)assert.equal(await command('openExpandBag').count(),0);
   if(level===9)assert.equal(await command('upgradeVault').isDisabled(),true);
   await close(source)
  }
  assert.deepEqual(unexpected,[]);
  console.log('U2-R',device,'7 gold tiers, one short, split payment, 3 relic entry points, roadmap, 4 slots and both caps OK')
 },{touch})
}
