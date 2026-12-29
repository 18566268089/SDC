// U2-O · Isolated Edge, actual contract generation, claim and inventory placement.
// SDC_BROWSER=msedge node scripts/check-u2-bounties.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  const unexpected=[];
  page.on('request',r=>{
   const u=new URL(r.url());
   if(['data:','blob:'].includes(u.protocol))return;
   if(u.origin!==origin||r.method()!=='GET'||/config\.json|supabase/i.test(u.pathname))unexpected.push(r.url())
  });
  if(device==='small')await page.setViewportSize({width:667,height:320});
  await page.reload();
  page.setDefaultTimeout(6000);
  const panel=page.locator('#panel');
  const hit=b=>touch?b.tap():b.click();
  const button=k=>panel.locator('[data-do="'+k+'"]:visible');
  const press=k=>hit(button(k));
  const view=async k=>assert.equal(await page.evaluate(()=>modal),k,device+' '+k);
  const selected=async k=>assert.equal(await button(k).getAttribute('aria-pressed'),'true',k);
  const filter=k=>press('uo-filter-'+k);
  const enabled=()=>panel.locator('[data-do^="claim-"]:visible:enabled').evaluateAll(list=>list.map(n=>n.dataset.do));
  const notice=async pattern=>{
   const message=panel.locator('.uo-notice:visible');
   assert.match(await message.innerText(),pattern);
   assert.ok(await message.evaluate(n=>{
    const r=n.getBoundingClientRect(),box=el('panel').getBoundingClientRect();
    return r.top>=box.top&&r.bottom<=box.bottom&&r.left>=box.left&&r.right<=box.right&&
     n.scrollHeight<=n.clientHeight+2&&n.scrollWidth<=n.clientWidth+2
   }),'claim message must fit on screen')
  };
  const list=()=>panel.locator('[data-do^="uo-contract-"]:visible').evaluateAll(rows=>rows.map(n=>Number(n.dataset.do.split('-').pop())).sort());
  const choose=i=>press('uo-contract-'+i);
  const badge=async()=>{
   const n=await page.evaluate(()=>contracts.filter(c=>!c.claimed&&c.progress>=c.target).length);
   assert.deepEqual(await page.locator('#u2Services [data-service=board] small').allTextContents(),n?['待领 '+n]:[])
  };
  const open=async()=>{
   await hit(page.locator('[data-dock=services]'));await badge();
   await hit(page.locator('#u2Services [data-service=board]'));await view('board')
  };
  const close=async()=>{
   if(touch)await press('back');else await page.keyboard.press('Escape');
   await view('u2Services');await badge();assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'board');
   await hit(page.locator('#u2Services [data-close]'));await view('')
  };
  const inventory=()=>page.evaluate(()=>JSON.stringify([p.bag,vault.items,safe.items,serial,campGold(),contracts,chronicle.contractsDone]));
  const balances=()=>page.evaluate(()=>[p.gold,vaultGold(),chronicle.contractsDone,...contracts.map(c=>c.claimed)]);
  const frame=async key=>{
   const errors=await panel.evaluate(root=>{
    const r=root.getBoundingClientRect(),bad=[];
    if(!root.matches('.uo.uo-board')||!home||!LOCAL_ONLY_SAVES||window.sdcCloud)bad.push('invalid screen');
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('bounds');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))bad.push('invalid text');
    for(const n of [root,...root.querySelectorAll('header,section,aside,main,article,nav,footer,button')]){
     if(!n.clientWidth||!n.clientHeight)continue;
     const id=n.dataset.do||n.className||n.tagName;
     if(n.scrollWidth>n.clientWidth+3)bad.push([id,'width',n.scrollWidth,n.clientWidth]);
     if(n.scrollHeight>n.clientHeight+3&&(n===root||!['auto','scroll'].includes(getComputedStyle(n).overflowY)))
      bad.push([id,'height',n.scrollHeight,n.clientHeight]);
     if(!n.matches('button:enabled'))continue;
     const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
     let off=false;
     for(let a=n.parentElement;a!==root;a=a.parentElement){
      if(!['auto','scroll'].includes(getComputedStyle(a).overflowY))continue;
      const rect=a.getBoundingClientRect();
      if(y<rect.top||y>rect.bottom){off=true;break}
     }
     if(!off&&!n.contains(document.elementFromPoint(x,y)))bad.push([id,'covered'])
    }
    return bad
   });
   if(out)await page.screenshot({path:join(out,device+'-bounties-'+key+'.png'),animations:'disabled'});
   assert.deepEqual(errors,[],device+' '+key+' '+JSON.stringify(errors))
  };
  const seed=()=>page.evaluate(()=>{
   empty();story.stage='S8';story.rebuilt.board=true;worldBubbles=[];
   check(activeSaveKey()==='emberWatch.camp.v22.beta'&&LOCAL_ONLY_SAVES&&Econ.active,'local beta');
   const seen={};
   for(let n=0;n<32&&(!seen.zoneKill||!seen.chest||!seen.extractRelic);n++)
    for(const c of rollContracts(false))seen[c.kind]??=c;
   contracts=['zoneKill','chest','extractRelic'].map(k=>seen[k]);
   advanceContract('zoneKill',2,contracts[0].zone);advanceContract('chest',3);advanceContract('extractRelic',1);
   check(chronicle.contractsDone===2&&contracts[0].progress===2,'contract setup');
   check(saveGame({forceDisk:true}),'seed '+saveError);
   updateRadar();render();hud();
   return contracts.map(c=>[c.title,c.rewardGold,c.rewardKey,c.rewardCount,c.rewardGrade])
  });
  const pad=(...keys)=>page.evaluate(keys=>{
   const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
   let now=performance.now();gpState.nextProbe=0;pollGamepad(now);
   const trace=[];
   for(const key of keys){
    for(const value of [true,false]){g.buttons[key].pressed=value;pollGamepad(now+=80)}
    trace.push([modal,document.activeElement?.dataset.do||gpState.focusEl?.dataset.do])
   }
   delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(now+80);
   return trace
  },keys);

  // Keep the original index when presentation order differs from contract order.
  const rewards=await seed(),original=await inventory();
  assert.deepEqual(rewards[1],['迷雾摸金',45000,'dust',2,0]);assert.equal(rewards[2][1],55000);
  await open();await selected('uo-filter-all');await selected('uo-contract-1');
  assert.deepEqual(await list(),[0,1,2]);assert.deepEqual(await enabled(),['claim-1']);
  assert.match(await panel.innerText(),/45,000/);await frame('all');
  // The parent on return is still exOrders while the board selection is restored.
  await choose(2);await press('exCargo-open');await press('exCargo-back');
  await view('board');await selected('uo-filter-all');await selected('uo-contract-2');
  await filter('active');assert.deepEqual(await list(),[0]);assert.deepEqual(await enabled(),[]);
  await selected('uo-contract-0');assert.match(await panel.innerText(),/2\s*\/\s*6/);await frame('progress');
  await filter('claimed');assert.deepEqual(await list(),[]);assert.deepEqual(await enabled(),[]);
  await filter('ready');assert.deepEqual(await list(),[1,2]);
  await choose(2);await selected('uo-contract-2');assert.deepEqual(await enabled(),['claim-2']);
  await press('exCargo-open');await view('exOrders');
  assert.match(await button('exCargo-back').innerText(),/返回悬赏板/);
  await press('ugOrder-survey');await press('exCargo-back');await view('board');
  await selected('uo-filter-ready');await selected('uo-contract-2');
  assert.equal(await inventory(),original,'browsing changed inventory or progress');
  assert.equal(await page.evaluate(()=>exProfile.cargo.pick||''),'');
  await close();

  // Filtering completed jobs moves to the remaining one, never a second grant.
  await open();await filter('ready');await choose(1);
  await press('claim-1');await selected('uo-filter-ready');await selected('uo-contract-2');
  await notice(/已领取.*(行囊|背包)/);
  assert.deepEqual(await list(),[2]);assert.deepEqual(await enabled(),['claim-2']);
  assert.deepEqual(await balances(),[45000,0,2,false,true,false]);
  const received=await inventory();await page.evaluate(()=>claimContract(1));
  assert.equal(await inventory(),received);
  await press('claim-2');await selected('uo-filter-ready');assert.deepEqual(await list(),[]);
  assert.deepEqual(await enabled(),[]);await frame('empty');
  assert.deepEqual(await balances(),[100000,0,2,false,true,true]);
  await filter('claimed');assert.deepEqual(await list(),[1,2]);await choose(2);
  assert.deepEqual(await enabled(),[]);await frame('claimed');
  assert.deepEqual(await page.evaluate(()=>p.bag.filter(o=>o.kind!=='currency').map(o=>[o.key,o.count,o.grade])),rewards.slice(1).map(r=>r.slice(2)));
  await close();assert.ok(await page.evaluate(()=>saveGame({forceDisk:true})));await page.reload();
  await page.waitForSelector('#game.inCamp #campDock');
  assert.deepEqual(await balances(),[100000,0,2,false,true,true]);
  const saved=await inventory();await page.evaluate(()=>{claimContract(0);claimContract(1);claimContract(2)});
  assert.equal(await inventory(),saved,'progress or rewards duplicated after reload');

  // A pending expedition order has its own receipt. It does not replace or
  // consume an earned contract even if both can be collected at the same time.
  await seed();
  const pending=await page.evaluate(()=>{
   const [code,,,reward,key,n]=exCargoOrder('ore');
   exProfile.cargo.pending={code,gold:Econ.gold(reward),key,n};
   return {gold:Econ.gold(reward),key,n}
  });
  await open();await filter('ready');await choose(2);
  assert.match(await button('exCargo-open').innerText(),/待领|可领/);
  await frame('commission');
  await press('exCargo-open');await view('exOrders');await press('exCargo-claim');
  if(touch)await press('exCargo-back');else await page.keyboard.press('Escape');
  await view('board');await selected('uo-filter-ready');await selected('uo-contract-2');
  assert.deepEqual(await page.evaluate(key=>[!!exProfile.cargo.pending,campGold(),p.bag.filter(o=>o.key===key).reduce((n,o)=>n+o.count,0)],pending.key),
   [false,pending.gold,pending.n]);
  assert.deepEqual(await balances(),[pending.gold,0,2,false,false,false]);
  await close();

  // A single free cell will fit the stones but cannot hold their accompanying gold.
  await seed();
  await page.evaluate(()=>{
   for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]])
    while(locate(bag,{w:1,h:1,turned:false},w,h))check(insert(loot('uGreedRing',4,1,2),bag,w,h),'fill')
  });
  await open();await filter('all');await choose(1);
  for(let free=0;free<2;free++){
   const before=await inventory();await press('claim-1');
   await notice(/空间不足.*仍可领取/);
   assert.equal(await inventory(),before,'partial grant with '+free+' free cells');
   await selected('uo-contract-1');assert.deepEqual(await enabled(),['claim-1']);
   if(!free)await frame('full');
   await page.evaluate(()=>{vault.items.pop();panel('board')})
  }
  await press('claim-1');await selected('uo-filter-all');await selected('uo-contract-1');
  await notice(/已领取.*仓库/);await frame('vault');
  assert.deepEqual(await enabled(),[]);assert.deepEqual(await balances(),[0,45000,2,false,true,false]);
  assert.deepEqual(await page.evaluate(()=>vault.items.slice(-2).map(o=>[o.key,o.count])),[['dust',2],['coin',45000]]);
  await close();

  // Going to the signpost on the street has no service drawer to resume.
  await seed();
  await page.evaluate(()=>callResident(campResidents().find(a=>a.job==='board')));
  await view('board');await selected('uo-contract-1');
  if(touch)await press('back');
  else{
   await page.keyboard.press('ArrowDown');await selected('uo-contract-2');
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'claim-2');
   await page.keyboard.press('Escape')
  }
  await view('');assert.deepEqual(await balances(),[0,0,2,false,false,false]);
  if(!touch){
   await open();await filter('all');await choose(1);
   const before=await inventory();
   const trace=await pad(13,12,3,2,0);
   assert.equal(trace[0][1],'uo-contract-2');assert.equal(trace[1][1],'uo-contract-1');
   await selected('uo-filter-all');assert.equal(trace[4][1],'claim-1');
   assert.equal(await inventory(),before,'first A must only focus the action');
   const paid=await pad(0);
   assert.deepEqual(paid,[['board','uo-contract-1']]);
   assert.deepEqual(await balances(),[45000,0,2,false,true,false]);
   await pad(1);await view('u2Services');await page.keyboard.press('Escape');await view('')
  }
  assert.deepEqual(unexpected,[]);
  console.log('U2-O bounties',device,'OK',page.viewportSize(),touch?'tap':'mouse, keyboard and simulated pad')
 },{touch})
}
