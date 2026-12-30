// Local Edge / Chromium. Only test characters inside economyTest's isolated browser context.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true]){
 const device=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(4500);
  const click=async key=>{
   const button=page.locator('[data-work="'+key+'"]:visible').first();
   await(touch?button.tap():button.click())
  };
  const state=()=>page.evaluate(()=>JSON.stringify([serial,p.bag,vault.items,p.gear,career.forgePity,services.insuredIds]));
  const fit=async label=>{
   const bad=await page.evaluate(()=>{
    const failures=[];
    if(/undefined|NaN/.test(el('panel').textContent))failures.push('missing values');
   for(const el of document.querySelectorAll('.uw-grid>section,.uf-submit,.uf-scroll,.uf-preview,.uf-picker,.uf-rail,.uf-review,.uf-modes,.uf-columns,.salvageQuote')){
     const rect=el.getBoundingClientRect(),dw=el.scrollWidth-el.clientWidth;
     if(dw>2||!rect.height||rect.right>innerWidth+2||rect.left<-2)failures.push([el.className,dw,rect.toJSON()]);
     if(el.matches('.uf-submit,.uf-picker,.uf-rail,.salvageQuote')&&rect.bottom>innerHeight+2)failures.push([el.className,'bottom'])
    }
    return failures
   });
   assert.deepEqual(bad,[],device+' '+label+' '+JSON.stringify(bad));
   if(capture)await page.screenshot({path:join(capture,device+'-'+label+'.png'),animations:'disabled'})
  };

  await page.evaluate(()=>{
   window.newSmith=(tab='craft')=>{
    empty();story.rebuilt.smith=true;smithTab=tab;smithTier=0;bulkSalvageMode='';
    chosenGear=chosenMat=chosenPlan=forgeResult=null
   };
   window.give=(key,grade=0,n=1,tier=0,store=false)=>{
    const o=loot(key,grade,n,tier);
    ensure(store?insert(o,vault.items,VW,vaultRows()):insert(o),'insert '+key);
    return o
   };
   window.tally=key=>[...p.bag,...vault.items].filter(o=>o.key===key).reduce((n,o)=>n+o.count,0);
   window.fillSmith=()=>{
    for(const [items,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
     while(locate(items,{w:1,h:1,turned:false},w,h))ensure(insert(loot('uGreedRing',4,1,2),items,w,h),'fill')
    }
   };
   newSmith();panel('smith');
   ensure(document.querySelector('[data-work="tier-1"]').disabled&&document.querySelector('[data-work="apply"]').disabled,'empty / locked')
  });

  const pick=await page.evaluate(()=>{
   newSmith();unlockedWorldTier=2;career.forgePity=5;
   give('coin',0,1000000);give('bp_sabre',1,2);give('scale',1,4);p.gear[0]=loot('knife',2,1,1);
   const short=give('gem',1,1),plan=give('bp_sword',1,3,0,true),metal=give('ingot',2,8,0,true);
   give('nightCore',3,2);
   panel('smith');
   return {short:short.id,plan:plan.id,mat:metal.id}
  });
  const start=await state();
  await click(pick.plan);await click(pick.short);
  assert.equal(await page.locator('.uf-submit button').isDisabled(),true);
  await click(pick.mat);
  await page.evaluate(()=>{
   const values=[...document.querySelectorAll('.uf-odds b')].map(b=>parseInt(b.innerText));
   ensure(values.join()===craftOddsFor(chosenMat.grade,0).join()&&!values[4],'tier-I odds')
  });
  await click('tier-1');
  assert.equal(await page.locator('.uf-submit button').isDisabled(),true);
  await click('tier-2');
  assert.equal(await state(),start,'selection and preview only');
  const cost=await page.evaluate(()=>{
   ensure(document.querySelector('.uf-odds').textContent.includes('100%'),'guaranteed mythic');
   ensure(document.querySelector('.uw-right').textContent.includes('仓库'),'source attribution');
   return Econ.gold(max(1,round(gearTiers[2].craftGold*(1-campBonus().forgeDisc))))
  });
  await fit('craft');
  await click('apply');
  await page.evaluate(cost=>{
   ensure(forgeResult.key==='sword'&&forgeResult.grade===4&&forgeResult.tier===2&&!career.forgePity,'pity');
   ensure(campGold()===1000000-cost&&tally('ingot')===6&&tally('nightCore')===1&&tally('bp_sword')===2,'exact debit');
   ensure(tally('bp_sabre')===2&&tally('scale')===4&&tally('gem')===1,'other stacks unchanged')
  },cost);
  await fit('result');
  const made=await state();
  await click('apply');
  assert.equal(await state(),made,'continue returned to selection');
  await page.evaluate(({plan,mat})=>ensure(chosenPlan.id===plan&&chosenMat.id===mat&&smithTier===2&&!forgeResult,'keep recipe'),pick);
  await fit('repeat');
  await click('apply');
  await page.evaluate(cost=>ensure(campGold()===1000000-2*cost&&tally('sword')===2&&!tally('nightCore'),'repeat debit'),cost);
  await page.evaluate(()=>{
   newSmith();give('coin',0,1000000);give('bp_sword',1,3);give('ingot',2,8);
   fillSmith();panel('smith')
  });
  const fullCraft=await state();
  await click('apply');
  assert.equal(await state(),fullCraft,'no room for result, recipe and gold retained');
  assert.match(await page.locator('#feedback').innerText(),/空间/);

  const batches=await page.evaluate(()=>{
   newSmith('salvage');vault.level=10;
   p.gear[0]=loot('sword',4,1,2);
   const bag=give('sword'),blue=give('knife',1),epic=give('sword',2,1,1,true);
   epic.gy=PAGE_ROWS;setTemper(epic,4);epic.runes=[runesOf(2)[0]];
   const locked=give('knife',0,1,0,true);locked.locked=true;
   const high=give('sword',3,1,2,true),unique=give('uGreedRing',4,1,2,true);
   chosenGear=epic;panel('smith');
   const targets=[bag,blue,epic];
   return {white:[bag.id],blue:[bag.id,blue.id],purple:targets.map(o=>o.id),lower:bulkSalvageList('lower').map(o=>o.id),
    skip:[locked.id,high.id,unique.id],total:bulkSalvageTotals(targets),single:epic.id}
  });
  const ready=await state();
  await fit('single');
  await click('apply');
  assert.deepEqual(await page.locator('.uf-review [data-uf-loss]').evaluateAll(els=>els.map(e=>+e.dataset.ufLoss)),[batches.single]);
  await click('uw-cancel');
  assert.equal(await state(),ready,'cancel single');
  await click(batches.skip[0]);
  assert.equal(await page.locator('.uf-submit button').isDisabled(),true);
  assert.match(await page.locator('.uf-submit').innerText(),/已锁定/);
  await click(batches.single);
  for(const mode of ['white','blue','lower','purple']){
   await click('bulk-'+mode);
   assert.deepEqual(await page.locator('.uw-center [data-uf-loss]').evaluateAll(els=>els.map(e=>+e.dataset.ufLoss)),batches[mode],mode)
  }
  await fit('batch');
  await click('apply');
  const list=page.locator('.uf-review');
  assert.deepEqual(await list.locator('[data-uf-loss]').evaluateAll(els=>els.map(e=>+e.dataset.ufLoss)),batches.purple);
  assert.match(await list.innerText(),/仓库.*2.*页/);
  assert.equal(await state(),ready,'review only');
  await fit('confirm');
  await click('uw-cancel');
  assert.equal(await state(),ready,'cancel batch');
  const back=page.locator('.uf-modes [data-work="salvage"]');
  await(touch?back.tap():back.click());
  await page.evaluate(()=>ensure(!bulkSalvageMode,'back to single'));
  await click('bulk-purple');await click('apply');
  await page.evaluate(()=>{p.bag[0].locked=true});
  const stale=await state();
  await click('uw-confirm');
  assert.equal(await state(),stale,'lock changed during review, no stale commit');
  await page.evaluate(()=>{p.bag[0].locked=false;renderSmith()});
  await click('apply');await click('uw-confirm');
  await page.evaluate(({purple,skip,total})=>{
   const all=[...p.bag,...vault.items];
   ensure(all.every(o=>!purple.includes(o.id))&&skip.every(id=>all.some(o=>o.id===id)),'exact items');
   ensure(campGold()===total.coin&&tally('dust')===total.dust&&tally(total.runes[0])===1,'coins, stones, rune');
   for(const m of total.mats)ensure(all.filter(o=>o.key===m.key&&o.grade===m.grade).reduce((a,o)=>a+o.count,0)===m.count,'material '+m.key)
  },batches);

  await page.evaluate(()=>{
   newSmith('salvage');
   const g=give('sword',3,1,2);g.runes=[runesOf(2)[0]];
   fillSmith();
   chosenGear=g;panel('smith')
  });
  const full=await state();
  await click('apply');await click('uw-confirm');
  assert.equal(await state(),full,'no room for outputs, original and rune retained');
  await page.evaluate(()=>{
   newSmith('salvage');vault.level=10;
   for(let i=0;i<24;i++)give('ring',i%3,1,0,true);
   panel('smith')
  });
  const long=await state();
  await click('bulk-purple');await click('apply');
  assert.equal(await list.locator('[data-uf-loss]').count(),24,'long review includes all items');
  await page.keyboard.press('PageDown');
  assert.ok(await page.locator('dialog .uw-check').evaluate(o=>o.scrollTop>0),'can scroll review');
  await page.keyboard.press('Escape');
  assert.equal(await list.count(),0);
  assert.equal(await state(),long,'closing long review leaves inventory intact');
  console.log('U2-D craft',device,'tier & pity, recipe reuse, all filters, exact returns and rollback OK')
 },{touch})
}
