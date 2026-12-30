// Fresh local saves. Run with SDC_BROWSER=msedge and --capture=directory to keep plates.
import {economyTest} from './economy-fixture.mjs';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const capture=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true]){
 const mode=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(4500);
  const click=async cmd=>{
   const button=page.locator('#panel [data-do="'+cmd+'"]');
   await (touch?button.tap():button.click())
  };
  const state=()=>page.evaluate(()=>JSON.stringify([career,p.gear,p.bag,vault.items,p.hp,p.gold,loadouts]));
  async function fit(label,shot=true){
   const issues=await page.evaluate(()=>{
    const bad=[],root=el('panel'),box=root.getBoundingClientRect();
    for(const n of root.querySelectorAll('.um-page,.um-list,.um-detail,.um-controls,.um-pick,.um-summary,.um-page button,.um-comparison,.um-scroll,.um-confirm')){
     const rect=n.getBoundingClientRect();
     if(rect.left<box.left-2||rect.right>box.right+2||rect.top<box.top-2||rect.bottom>box.bottom+2||rect.width===0)bad.push([n.className,'outside']);
     if(n.scrollWidth>n.clientWidth+3||!n.matches('.um-scroll')&&n.scrollHeight>n.clientHeight+3)bad.push([n.dataset.do||n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight])
    }
    if(/undefined|NaN/.test(root.innerText))bad.push('broken label');
    return bad
   });
   assert.deepEqual(issues,[],label+' '+JSON.stringify(issues));
   if(capture&&shot)await page.screenshot({path:join(capture,mode+'-'+label+'.png'),animations:'disabled'})
  }
  await page.evaluate(()=>{
   empty();story.rebuilt.master=true;p.gear[0]=loot('spear',2);masterTab='weapons';panel('master')
  });
  assert.equal(await page.evaluate(()=>masterWeapon),'spear');
  assert.equal(await page.locator('#panel [data-do="weaponBranch-B"],#panel [data-do="mTab-oath"]').count(),0);
  await fit('early');
  const early=await state();
  const locked=await page.locator('.um-locked').first().getAttribute('data-do');
  await click(locked);
  assert.equal(await page.locator('.um-controls .um-warning').count(),1);
  assert.equal(await state(),early);
  await fit('locked');
  const ids=await page.evaluate(()=>{
   career.unlockedWeapons=playableWeapons();chronicle.bossKills=1;career.weaponXp.spear=120;
   panel('master');return [...career.unlockedWeapons]
  });
  const full=await state();
  assert.equal(ids.length,14);
  for(const id of ids){
   await click('weaponFamily-'+id);
   assert.equal(await page.evaluate(()=>masterWeapon),id);
   assert.equal(await state(),full,'browsing '+id+' changed the player');
   await fit(id,['spear','dualRevolvers'].includes(id))
  }
  await click('weaponFamily-sword');
  assert.ok(await page.locator('[data-do="weaponBranch-B"]').isDisabled());
  await click('weaponFamily-spear');await click('weaponBranch-B');
  assert.equal(await page.evaluate(()=>weaponBranch('spear')),'B');
  await click('weaponWish');assert.equal(await page.evaluate(()=>career.weaponWish),'spear');
  await click('mTab-oath');
  const beforeOath=await state();
  const oaths=await page.evaluate(()=>DB.all('class_oath').map(r=>r.code));
  assert.equal(oaths.length,8);
  for(const code of oaths){
   await click('umOath-'+code);
   await fit(code,false);
   assert.equal(await state(),beforeOath,'preview changed oath')
  }
  await click('umOath-tempest');await fit('oaths');await click('mOath-tempest');
  assert.equal(await page.evaluate(()=>career.oath),'tempest');
  await click('mTab-presets');await click('umPlan-1');await click('mSaveBD-1');
  assert.equal(await page.evaluate(()=>loadouts[1].oath),'tempest');
  await page.evaluate(()=>{
   p.gear[0]=loot('sword',2);career.weaponBranches.spear='A';career.oath='';
   panel('master')
  });
  const beforePlan=await state();
  await click('umPlan-0');await click('umPlan-1');
  assert.equal(await state(),beforePlan);
  assert.match(await page.locator('.um-comparison').innerText(),/缺少武器/);
  await fit('plans');
  await click('mSaveBD-1');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'umCancel');
  await fit('confirm');
  await click('umCancel');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'umPlan-1');
  await click('mSaveBD-1');await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>modal),'master');
  assert.equal(await state(),beforePlan);
  await click('mLoadBD-1');
  assert.deepEqual(await page.evaluate(()=>[currentWeapon(),weaponBranch('spear'),career.oath]),['sword','B','tempest']);
  await click('mSaveBD-1');await click('umConfirm');
  assert.ok(await page.evaluate(()=>loadouts[1].ids[0]===p.gear[0].id));
  await page.evaluate(()=>{
   loadouts[2]={ids:p.gear.map(g=>g?.id||0)};panel('master')
  });
  await click('umPlan-2');await click('mLoadBD-2');
  assert.equal(await page.evaluate(()=>weaponBranch('spear')),'B');
  await page.evaluate(()=>{
   career.weaponXp=Object.fromEntries(playableWeapons().map(w=>[w,500]));
   loadouts[2].weaponBranches=Object.fromEntries(playableWeapons().map(w=>[w,weaponBranch(w)==='A'?'B':'A']));
   panel('master')
  });
  await fit('long-plan',false);
  const flip=page.locator('.um-flip'),scroll=page.locator('.um-scroll');
  assert.equal(await flip.count(),1);
  await (touch?flip.tap():flip.click());
  assert.ok(await scroll.evaluate(n=>n.scrollTop>0));
  for(let i=0;i<8&&await flip.innerText()!=='回顶部';i++)await (touch?flip.tap():flip.click());
  assert.ok(await scroll.evaluate(n=>n.scrollTop+n.clientHeight>=n.scrollHeight-2));
  await (touch?flip.tap():flip.click());
  assert.equal(await scroll.evaluate(n=>n.scrollTop),0);
  console.log(mode,'U2 master OK, 14 weapon previews, 8 oaths, plan differences, cancel, overwrite and legacy slots')
 },{touch})
}
