// U2-R. Exercise the live expansion commands on a disposable, local-only origin.
// SDC_BROWSER=msedge node scripts/check-u2-expand.mjs
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

// Costs and slot order in 3521. Negative grades mean a fixed item by name.
const steps=[
 ['vault',5,440000,[3,3]],
 ['vault',6,605000,[-3,3,3]],
 ['vault',7,825000,[-3,-3,4]],
 ['vault',8,1100000,[-3,-3,4,4]],
 ['vault',9,1650000,[-4,-4,4]],
 ['bag',8,660000,[-3,-3,4]],
 ['bag',9,1100000,[-3,-3,-4,4]],
 ['bag',10,1980000,[-4,-4,4,4]]
];

function prepare({kind,level,fee,grades}){
 empty();story.stage='S8';story.ravenHalfUsed=true;
 for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
 checkWeaponUnlocks(true);worldBubbles=[];p.bag.length=0;vault.items=[];
 safe.level=1;
 if(kind==='bag')BH=level;else vault.level=level;
 const req=ensureExpandReq(kind);
 check(req.curLv===level&&req.spec.gold===fee,'fee or level');
 check(req.slots.map(s=>s.fixed?-s.grade:s.grade).join()===grades.join(),'slot requirements');
 const fixed=req.slots.filter(s=>s.fixed).map(s=>s.key),used=new Set(fixed);
 check(fixed.length===used.size,'distinct fixed keys');
 const fresh=(grade,small=false)=>{
  const key=relicPools[grade].find(k=>!used.has(k)&&exCustodyDisplay(k)&&(!small||catalog[k][2]<=2&&catalog[k][3]<=2));
  check(key,'fixture relic');used.add(key);return key
 };
 const add=(key,bank=false,count=1)=>{
  const o=loot(key,0,count);
  check(bank?insert(o,vault.items,VW,vaultRows()):insert(o),'fixture placement '+key);return o
 };
 // Put the unregistered alternative first. All preferred matches are on display.
 const spare=add(fresh(grades.at(-1),level===5));
 const targets=req.slots.map((s,i)=>add(s.fixed?s.key:fresh(s.grade),i>0));
 discoveredRelics=targets.map(o=>o.key);
 const duplicate=add(targets[0].key,true),locked=add(spare.key,true);locked.locked=true;
 if(level===5){
  // Keep the sole other copy in the safe, outside the payment pool.
  removeItem(vault.items,locked);
  check(insert(locked,safe.items,2,2),'safe copy')
 }
 add('coin',false,1000);add('coin',true,fee+2000);
 check(saveGame({forceDisk:true}),'save initial demand');
 return {fixed,targets:targets.map(o=>o.id),spare:spare.id,duplicate:duplicate.id,locked:locked.id,
  rows:BH,bank:vault.level,capacity:kind==='bag'?8*(level+1):48+16*(level+1)}
}

await economyTest(async(page,origin)=>{
 page.setDefaultTimeout(8000);
 const unexpected=[];
 page.on('request',r=>{
  const u=new URL(r.url());
  if(!['blob:','data:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))
   unexpected.push(u.pathname)
 });
 const panel=page.locator('#panel');
 const button=id=>panel.locator('[data-expand="'+id+'"]:visible');
 const press=id=>button(id).click();
 const read=()=>page.evaluate(()=>JSON.stringify([p.bag,vault.items,safe,serial,BH,bagReq,vault.level,vault.req,discoveredRelics,campGold()]));
 const picks=()=>page.evaluate(()=>expandModal.picks);
 const reload=async()=>{
  await page.reload();await page.waitForSelector('#game.inCamp #campDock');
  assert.deepEqual(await page.evaluate(()=>[LOCAL_ONLY_SAVES,!!window.sdcCloud,activeSaveKey(),readyToSave]),
   [true,false,'emberWatch.camp.v22.beta',true])
 };
 for(const [kind,level,fee,grades] of steps){
  const bag=kind==='bag',back=bag?'inventory':'vault',cmd=bag?'openExpandBag':'openExpandVault';
  const setup=await page.evaluate(prepare,{kind,level,fee,grades});
  const open=async()=>{
   await page.evaluate(k=>panel(k),back);
   await panel.locator('[data-cmd="'+cmd+'"]:visible').click();
   assert.equal(await page.locator('#panel.ur').count(),1);
   assert.deepEqual(await page.evaluate(()=>[modal,expandModal.kind,expandModal.back]),['expand',kind,back]);
   assert.deepEqual(await page.evaluate(k=>(k==='bag'?bagReq:vault.req).keys,kind),setup.fixed)
  };
  // Demand must survive both a page reload and closing the contract without payment.
  if(level===9){
   await reload();
   assert.deepEqual(await page.evaluate(k=>(k==='bag'?bagReq:vault.req).keys,kind),setup.fixed)
  }
  if(level===7){
   await page.evaluate(()=>check(spend(3001),'leave one gold short'));
   await open();await press('autofill');
   assert.deepEqual(await picks(),setup.targets);
   assert.equal(await button('review').isDisabled(),true);
   await press('back');
   await page.evaluate(()=>check(insert(loot('coin',0,3001)),'restore payment'))
  }
  await open();
  const before=await read();
  assert.equal(await button('review').isDisabled(),true);
  await press('autofill');
  assert.deepEqual(await picks(),setup.targets,'prefer on-display copies, reserve named demands');
  if(level===5){
   await press('slot-1');
   assert.equal(await button('pick-1-'+setup.duplicate).count(),0,'same kind twice');
   await press('pick-1-'+setup.spare);
   assert.deepEqual(await picks(),[setup.targets[0],setup.spare]);
   await press('review');
   assert.doesNotMatch(await panel.innerText(),/未陈列的最后一件/);
   await press('cancel');assert.equal(await read(),before);
   const other=await page.evaluate(()=>safe.items.pop());
   await press('review');
   assert.match(await panel.innerText(),/未陈列的最后一件/);
   await press('cancel');await page.evaluate(o=>safe.items.push(o),other);
   await press('back');assert.equal(await page.evaluate(()=>modal),back);
   assert.equal(await read(),before);
   await open();await press('autofill')
  }
  if(level===6){
   await press('slot-0');
   await press('pick-0-'+setup.duplicate);
   const manual=[setup.duplicate,...setup.targets.slice(1)];
   assert.deepEqual(await picks(),manual);
   await press('review');
   await page.evaluate(id=>{vault.items.find(o=>o.id===id).locked=true},setup.duplicate);
   const changed=await read();
   await press('commit');
   assert.equal(await read(),changed,'must not silently consume another matching copy');
   assert.deepEqual(await picks(),[0,...manual.slice(1)]);
   await page.evaluate(id=>{vault.items.find(o=>o.id===id).locked=false},setup.duplicate);
   await press('autofill')
  }
  if(bag&&level===8){
   await press('review');
   await page.evaluate(()=>check(spend(1),'alter funds while keeping enough to pay'));
   const changed=await read();
   await press('commit');
   assert.equal(await read(),changed,'re-quote when the balance changes');
   assert.deepEqual(await picks(),setup.targets)
  }
  if(bag&&level===9){
   await press('slot-3');
   assert.equal(await button('pick-3-'+setup.locked).count(),0,'locked copy');
   await press('pick-3-'+setup.spare);
   setup.targets[3]=setup.spare;
   assert.deepEqual(await picks(),setup.targets)
  }
  const chosen=await picks();
  const expected=await page.evaluate(ids=>[p.bag,vault.items,safe.items].map(items=>
   items.filter(o=>o.kind!=='currency'&&!ids.includes(o.id)).map(o=>o.id).sort((a,b)=>a-b)),chosen);
  const ready=await read();
  await press('steps');
  const current=panel.locator('.ur-current');
  assert.equal(await current.count(),1);
  assert.ok((await current.innerText()).includes(setup.capacity+' 格'));
  await press('return');
  assert.equal(await read(),ready);assert.deepEqual(await picks(),chosen);
  await press('review');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.expand),'cancel');
  const receipt=await panel.locator('.ur-order').innerText();
  assert.deepEqual([...receipt.matchAll(/#(\d+)/g)].map(m=>Number(m[1])),chosen);
  assert.ok(receipt.includes('背包')&&receipt.includes('仓库'));
  assert.match((await panel.innerText()).replace(/[,，\s]/g,''),new RegExp(String(fee)));
  await press('cancel');assert.equal(await read(),ready);assert.deepEqual(await picks(),chosen);
  await press('review');await press('commit');
  assert.equal(await page.evaluate(()=>modal),back);
  const final=async()=>{
   const actual=await page.evaluate(bag=>({
    levels:[BH,vault.level],size:bag?BW*BH:VW*vaultRows(),cash:[p.gold,vaultGold()],
    cleared:!(bag?bagReq:vault.req),items:[p.bag,vault.items,safe.items].map(items=>
     items.filter(o=>o.kind!=='currency').map(o=>o.id).sort((a,b)=>a-b))
   }),bag);
   assert.deepEqual(actual,{levels:[setup.rows+Number(bag),setup.bank+Number(!bag)],size:setup.capacity,
    cash:[0,bag&&level===8?2999:3000],cleared:true,items:expected},kind+' '+level)
  };
  await final();
  if(level===(bag?10:9))assert.equal(await panel.locator('[data-cmd="'+cmd+'"]:enabled').count(),0);
  await reload();await final();
  console.log('U2-R',kind,level,'→',level+1,'capacity',setup.capacity,'paid',fee,'reload OK')
 }
 assert.deepEqual(unexpected,[])
})
