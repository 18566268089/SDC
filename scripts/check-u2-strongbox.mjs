// U2-Q. Run in a disposable beta origin with local game assets only.
// SDC_BROWSER=msedge node scripts/check-u2-strongbox.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest,legacySnapshot} from './economy-fixture.mjs';
import {migrationSample} from './check-economy-migration.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const raw=await legacySnapshot(migrationSample);
assert.equal(JSON.parse(raw).version,29);

// Build the same shipment at several stages. Put the preferred relics in
// different containers, with a locked piece and a higher grade preceding them.
const shipment=stage=>{
 const bank=o=>{check(insert(o,vault.items,VW,vaultRows()),o.key+' bank');return o};
 const bag=o=>{check(insert(o),o.key+' bag');return o};
 const lock=o=>Object.assign(o,{locked:true});
 const cost=Econ.feeRow(exCfg('cargo').upgrade);
 check(cost.count===3&&cost.gold===320000&&cost.relicCount===2&&cost.grade===2&&cost.relicGrade===2,'unexpected cost');
 const liner=bank(loot('exLiner'));exProfile.cargo.linerId=liner.id;exProfile.cargo.liner=true;
 if(stage==='locked')lock(liner);
 const protectedRelic=bag(lock(loot('chalice'))),rare=bank(loot(relicPools[3][0]));
 const first=bank(loot('mask')),second=bag(loot('hour')),spare=bag(loot('tear'));
 const below=bag(loot('ore',1,10)),low=bag(loot('ore',2,1)),stored=bank(loot('ore',2,stage==='short'?1:4));
 const hidden=loot('bell');check(insert(hidden,safe.items,2,2),'safe item');
 bag(loot('coin',0,100000));bank(loot('coin',0,stage==='cash'?219999:250000));
 const plan=exCargoUpgradePlan();
 check(plan.relics[0]===first&&plan.relics[1]===second,'relic priority');
 check(!!plan.ready===(stage==='ready'),'setup '+stage);
 return {first:first.id,second:second.id,liner:liner.id,low:low.id,stored:stored.id,names:[itemName(first),itemName(second)],kept:[protectedRelic.id,rare.id,spare.id,below.id,hidden.id]}
};

for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  page.setDefaultTimeout(7000);
  if(device==='small')await page.setViewportSize({width:667,height:320});
  const panel=page.locator('#panel'),unexpected=[];
  page.on('request',r=>{
   const u=new URL(r.url());
   if(!['data:','blob:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))unexpected.push(u.pathname)
  });
  const reload=async()=>{
   await page.reload();await page.waitForSelector('#game.inCamp #campDock');
   assert.deepEqual(await page.evaluate(()=>[readyToSave,LOCAL_ONLY_SAVES,!!window.sdcCloud,activeSaveKey(),Econ.active]),
    [true,true,false,'emberWatch.camp.v22.beta',true])
  };
  const hit=b=>touch?b.tap():b.click();
  const btn=k=>panel.locator('[data-do="'+k+'"]:visible'),press=k=>hit(btn(k));
  const tab=k=>press('uq-tab-'+k);
  const back=()=>touch?press('back'):page.keyboard.press('Escape');
  const cmd=k=>hit(panel.locator('[data-cmd="'+k+'"]:visible'));
  const view=async k=>assert.equal(await page.evaluate(()=>modal),k,device+' '+k);
  const state=()=>page.evaluate(()=>JSON.stringify([p.bag,vault.items,safe,services.salvageMail,exProfile.cargo,exProfile.priest,campGold(),serial]));
  const totals=()=>page.evaluate(()=>[safe.level,exCargoSafeWidth()*safeRows(),p.gold,vaultGold(),!!exProfile.cargo.liner]);
  const text=async()=> (await panel.innerText()).replace(/[,，\s]/g,'');
  const fit=async label=>{
   const errors=await panel.evaluate(root=>{
    const r=root.getBoundingClientRect(),issues=[];
    if(!root.matches('.uq')||modal!=='insure')issues.push('wrong screen');
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push('bounds');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))issues.push('bad text');
    const grid=root.querySelector('.uq-grid');
    if(grid){
     // Occupied squares must overlay the old slots without pushing a gold
     // expansion square into a spurious third row.
     const cols=safe.level===0?2:3,box=grid.getBoundingClientRect();
     const positions=[...grid.querySelectorAll('.uq-plus')].map(n=>{
      const b=n.getBoundingClientRect();
      return [Math.floor((b.x+b.width/2-box.x)*cols/box.width),Math.floor((b.y+b.height/2-box.y)*2/box.height)]
     });
     const expected=[[[0,1],[1,1]],[[2,0],[2,1]],[]][safe.level];
     if(JSON.stringify(positions)!==JSON.stringify(expected)||getComputedStyle(grid).gridTemplateRows.split(' ').length!==2)
      issues.push(['expansion slots',positions])
    }
    for(const n of [root,...root.querySelectorAll('header,footer,main,aside,article,section,nav,button')]){
     if(!n.clientWidth||!n.clientHeight)continue;
     const id=n.dataset.do||n.className||n.tagName;
     if(n.scrollWidth>n.clientWidth+2)issues.push([id,'width',n.scrollWidth,n.clientWidth]);
     if(n.scrollHeight>n.clientHeight+3&&(n===root||!/auto|scroll/.test(getComputedStyle(n).overflowY)))issues.push([id,'height',n.scrollHeight,n.clientHeight]);
     if(!n.matches('button:enabled'))continue;
     const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
     let off=false;
     for(let p=n.parentElement;p!==root;p=p.parentElement){
      if(!/auto|scroll/.test(getComputedStyle(p).overflowY))continue;
      const a=p.getBoundingClientRect();if(y<a.top||y>a.bottom){off=true;break}
     }
     if(!off&&!n.contains(document.elementFromPoint(x,y)))issues.push([id,'covered'])
    }
    return issues
   });
   if(out&&label)await page.screenshot({path:join(out,device+'-strongbox-'+label+'.png'),animations:'disabled'});
   assert.deepEqual(errors,[],device+' '+label+' '+JSON.stringify(errors))
  };
  const fresh=level=>page.evaluate(level=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   worldBubbles=[];safe.level=level;updateRadar();render();hud()
  },level);
  const open=async()=>{
   await hit(page.locator('[data-dock=services]'));await hit(page.locator('#u2Services [data-service=insure]'));await view('insure')
  };
  const close=async()=>{
   await back();await view('u2Services');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),'insure');
   await hit(page.locator('#u2Services [data-close]'));await view('')
  };
  await reload();

  // Open a v29 save upgraded by the game. Redeem the last of 16 letters at
  // the frozen historical fee. A full bag and vault must leave each item intact.
  const old=await page.evaluate(()=>{
   pendingStoryQueue=[];dialogueState=null;leavePanel();story.stage='S8';
   for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   worldBubbles=[];updateRadar();render();hud();
   const mail=services.salvageMail;
   check(mail.length===16&&campGold()===123000&&mail[15].legacyRecoveryFee===17000,'mail migration');
   return mail[15].id
  });
  // Leave only isolated holes. A sword fits in the bag only via auto-repack.
  await page.evaluate(()=>{
   for(let gx=0;gx<BW;gx++)for(let gy=0;gy<BH;gy++){
    if((gx+gy)%2)continue;
    const o=loot('ring');
    if(fits(p.bag,o,gx,gy,BW,BH))p.bag.push(Object.assign(o,{gx,gy}))
   }
   const item=services.salvageMail[15];
   check(!locate(p.bag,item)&&sortPack([...p.bag,item].map(o=>({...o})),BW,BH),'fragmented layout')
  });
  await open();await tab('mail');await press('uq-mail-'+old);await fit('mail');
  const mail=await state();
  await press('uq-redeem');await fit('redeem');assert.match(await text(),/17000/);
  assert.match(await text(),/放入背包/);
  await press('uq-cancel');assert.equal(await state(),mail);
  await press('uq-redeem');await press('insRedeem-15');
  assert.deepEqual(await page.evaluate(id=>[services.salvageMail.length,campGold(),p.bag.filter(o=>o.id===id&&o.legacyRecoveryFee===undefined).length],old),[15,106000,1]);
  await close();await reload();
  assert.deepEqual(await page.evaluate(id=>[services.salvageMail.length,campGold(),p.bag.filter(o=>o.id===id).length],old),[15,106000,1]);
  const ring=await page.evaluate(()=>{
   for(const [items,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
    while(insert(loot('ring'),items,w,h))check(items.length<=w*h,'overflow')
   }
   return services.salvageMail[0].id
  });
  await open();await tab('mail');await press('uq-mail-'+ring);
  const full=await state();await press('uq-redeem');await fit('full');
  assert.ok(await btn('insRedeem-0').isDisabled());await press('uq-cancel');assert.equal(await state(),full);
  await close();
  await page.evaluate(()=>vault.items=[]);
  await open();await tab('mail');await press('uq-mail-'+ring);await press('uq-redeem');await press('insRedeem-0');
  assert.deepEqual(await page.evaluate(id=>[services.salvageMail.length,campGold(),vault.items.filter(o=>o.id===id).length],ring),[14,90000,1]);
  await close();

  // Four slots. First check insufficient funds, then a payment split across
  // inventory and vault. Esc and B must not consume the quote or its contents.
  await fresh(0);
  await page.evaluate(()=>check(insert(loot('coin',0,153999)),'wallet'));
  await open();await fit('short-four');assert.ok(await btn('uq-four').isDisabled());await close();
  await fresh(0);
  await page.evaluate(()=>{
   check(insert(loot('coin',0,24000))&&insert(loot('coin',0,140000),vault.items,VW,vaultRows()),'split funds');
   check(insert(loot('tear'),safe.items,2,1),'protected relic')
  });
  await open();await fit('two');const before=await state();
  await press('uq-four');await fit('four-review');assert.match(await text(),/154000/);
  if(touch)await press('uq-cancel');else await page.keyboard.press('Escape');
  await view('insure');assert.equal(await state(),before);
  await press('uq-four');await press('exCargo-four');await fit('four');
  assert.deepEqual(await totals(),[1,4,0,10000,false]);
  assert.equal(await page.evaluate(()=>safe.items[0].key),'tear');
  await press('exCargo-liner');await fit('accepted');
  assert.deepEqual(await totals(),[1,4,0,10000,true]);
  await press('exCargo-go');await view('gate');
  assert.deepEqual(await page.evaluate(()=>[home,gateTab,modeChoice]),[true,'expedition',0]);
  await back();await view('insure');await close();
  await page.evaluate(()=>panel('exOrders'));await press('ugOrder-survey');
  await press('exCargo-barton');await view('insure');await back();await view('exOrders');
  assert.equal(await btn('ugOrder-survey').getAttribute('aria-pressed'),'true');
  await reload();assert.deepEqual(await totals(),[1,4,0,10000,true]);
  for(const source of ['vault','inventory']){
   await page.evaluate(k=>panel(k),source);await cmd('goInsure');await view('insure');
   await back();await view(source);await page.evaluate(()=>leavePanel())
  }
  await page.evaluate(()=>panel('insure'));await press('exCargo-vault');await view('vault');
  await page.evaluate(()=>leavePanel());
  await fresh(0);
  await page.evaluate(()=>{discoveredRelics=[...relicSetFor.keys()].slice(0,48);check(relicMilestones().freeSafe,'milestone')});
  await open();await press('uq-four');await fit('free');assert.match(await text(),/免费|0金/);
  await press('exCargo-four');assert.deepEqual(await totals(),[1,4,0,0,false]);await close();

  // Six slots. No inventory, lock or cash change while viewing a rejected plan.
  for(const stage of ['locked','short','cash']){
   await fresh(1);await page.evaluate(shipment,stage);const unchanged=await state();
   await open();await tab('materials');await fit(stage);assert.ok(await btn('uq-upgrade').isDisabled(),stage);
   if(stage==='locked')assert.match(await text(),/锁定/);
   await close();assert.equal(await state(),unchanged)
  }
  // A stale quote must not silently consume a replacement relic.
  if(!touch){
   await fresh(1);const oldPlan=await page.evaluate(shipment,'ready');
   await open();await press('uq-upgrade');
   await page.evaluate(({first})=>{
    vault.items.find(o=>o.id===first).locked=true;
    check(exCargoUpgradePlan().ready,'alternative must be payable')
   },oldPlan);
   const changed=await state();await press('exCargo-upgrade');await fit('changed');
   assert.equal(await state(),changed);assert.match(await text(),/变化|重新核对/);await close()
  }
  await fresh(1);const ids=await page.evaluate(shipment,'ready');
  await open();const quote=await state();
  await tab('escort');await fit('escort');await tab('materials');await fit('materials');
  await press('uq-upgrade');await fit('review');
  const detail=await text();
  for(const name of [...ids.names,'320000','赤铜矿','内胆'])assert.ok(detail.includes(name),'missing '+name);
  await press('uq-cancel');assert.equal(await state(),quote);
  await tab('expand');await press('uq-upgrade');await press('exCargo-upgrade');await fit('six');
  const verify=async()=>{
   assert.deepEqual(await totals(),[2,6,0,30000,false]);
   await page.evaluate(ids=>{
    const all=[...p.bag,...vault.items,...safe.items],get=id=>all.find(o=>o.id===id);
    check(!exProfile.cargo.linerId,'stale delivery');
    for(const id of ids.kept)check(get(id),'consumed unrelated item '+id);
    for(const id of [ids.liner,ids.first,ids.second,ids.low])check(!get(id),'delivery incomplete '+id);
    check(get(ids.stored).count===2&&get(ids.kept[0]).locked,'partial stack or lock lost');
    check(safe.items.length===1&&safe.items[0].id===ids.kept.at(-1),'safe changed');
    check(!exCargoUpgrade(),'duplicate delivery')
   },ids)
  };
  await verify();await close();await reload();await verify();
  if(!touch){await open();await pad(page);await hit(page.locator('#u2Services [data-close]'))}
  assert.deepEqual(unexpected,[]);
  console.log('U2-Q',device,'local v29 mail, full storage, paid/free four, escort, locked/short delivery, six slots and reload OK')
 },{touch,raw})
}

async function pad(page){
 const trace=await page.evaluate(()=>{
  const g={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
  let now=performance.now();gpState.nextProbe=0;pollGamepad(now);
  const result=[];
  for(const key of [3,2,4,1,1]){
   for(const down of [true,false]){g.buttons[key].pressed=down;pollGamepad(now+=80)}
   result.push([modal,modal==='insure'?el('panel').querySelector('[data-do^="uq-tab-"][aria-pressed=true]')?.dataset.do:''])
  }
  delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(now+100);return result
 });
 assert.deepEqual(trace,[['insure','uq-tab-escort'],['insure','uq-tab-expand'],['u2Services',''],['insure','uq-tab-expand'],['u2Services','']])
}
