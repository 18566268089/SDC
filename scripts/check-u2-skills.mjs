// Open only the local game with a fresh profile. All inventory and skill
// changes are confined to economyTest's offline context.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const output=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(output)await mkdir(output,{recursive:true});
for(const touch of [false,true]){
 const type=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(4800);
  const btn=name=>page.locator('.uk-book [data-do="'+name+'"]');
  const act=async name=>touch?btn(name).tap():btn(name).click();
  const snap=()=>page.evaluate(()=>JSON.stringify([career.skills,p.bag,vault.items,p.cd,p.gold]));
  const shot=async name=>{
   if(output)await page.screenshot({path:join(output,type+'-'+name+'.png'),animations:'disabled'})
  };
  async function fits(stage){
   const issues=await page.evaluate(()=>{
    const bounds=document.querySelector('.uc-body').getBoundingClientRect(),bad=[];
    for(const n of document.querySelectorAll('.uk-book,.uk-slot,.uk-choice,.uk-title,.uk-rows,.uk-meta,.uk-actions,.uk-glyph,.uk-cost,.uk-inspect,.uk-main,.uk-list,.uk-actions button')){
     const r=n.getBoundingClientRect();
     if(!r.width||r.left<bounds.left-2||r.right>bounds.right+2||r.top<bounds.top-2||r.bottom>bounds.bottom+2)bad.push([n.className,'out of bounds']);
     if(n.scrollWidth>n.clientWidth+3||(!n.matches('.uk-rows')&&n.scrollHeight>n.clientHeight+3))bad.push([n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight])
    }
    const scroll=document.querySelector('.uk-rows');
    if(scroll.scrollHeight>scroll.clientHeight+2&&!document.querySelector('.uk-more:not([hidden])'))bad.push('unreachable text');
    if(/undefined|NaN/.test(document.querySelector('.uk-book').textContent))bad.push('bad output');
    return bad
   });
   assert.deepEqual(issues,[],stage+' '+JSON.stringify(issues))
  }
  await page.evaluate(()=>{
   empty();career.level=1;career.skills=newSkillState();
   openGrowthPanel('tree','skills')
  });
  await page.locator('.uk-book').waitFor();
  assert.equal(await page.locator('.uk-slot').count(),3);
  assert.equal(await page.locator('.uk-choice').count(),4);
  assert.equal(await btn('ukView-glyphs').count(),0);
  const start=await snap();
  await act('ukSlot-wheel');await act('skPick-thunderChain');
  await shot('locked');await fits('locked');
  assert.equal(await btn('skEquip-thunderChain').count(),0);
  assert.equal(await snap(),start);
  await page.evaluate(()=>{
   career.level=25;
   for(const id of Object.keys(skillDefs))career.skills.owned[id]=2;
   layout.KeyE='KeyV';
   panel('tree')
  });
  if(!touch){
   assert.equal(await btn('ukSlot-wheel').locator('.uk-key').innerText(),'V');
   await act('skPick-plagueNova');
   assert((await page.locator('.uk-rows').innerText()).includes(' V '),'text follows rebound E');
  }
  await page.evaluate(()=>{
   layout.KeyE='KeyE';
   const cost=skillUpgradeCost('thunderChain');
   insert(loot('coin',0,cost.gold));insert(loot('dust',1,cost.dust));insert(loot('erodeCore',1,cost.erode));
   panel('tree')
  });
  const before=await snap();
  for(const [slot,list] of await page.evaluate(()=>Object.entries(skillBySlot))){
   await act('ukSlot-'+slot);
   assert.equal(await page.locator('.uk-choice').count(),list.length);
   for(const id of list){
    await act('skPick-'+id);
    assert.equal(await page.evaluate(()=>focusedSkill),id);
    await fits(id);
    if(id==='thunderChain')await shot('compare');
    if(await btn('ukMore').isVisible()){
     await act('ukMore');assert(await page.locator('.uk-rows').evaluate(n=>n.scrollTop>0))
    }
    await act('ukView-glyphs');
    await act('ukGlyph-B');
    assert.equal(await btn('ukGlyph-B').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.uk-glyph').count(),2);
    await fits(id+' glyph');
    if(id==='thunderChain')await shot('glyphs')
   }
  }
  assert.equal(await snap(),before,'inspection should not write to the player');
  await act('ukSlot-wheel');await act('skPick-thunderChain');
  await act('ukView-glyphs');await act('ukGlyph-B');await act('skGlyph-B');
  assert.deepEqual(await page.evaluate(()=>[skillGlyph('thunderChain'),equippedSkill('wheel').id]),['B','wheel']);
  await fits('after glyph');
  await act('skEquip-thunderChain');
  assert.equal(await page.evaluate(()=>equippedSkill('wheel').id),'thunderChain');
  await fits('after equip');
  await page.evaluate(()=>{
   p.bag.length=0;career.skills.owned.shieldCharge=0;
   insert(loot('tomeShield'));panel('tree')
  });
  await act('ukSlot-dash');await act('skPick-shieldCharge');
  await act('skUp-shieldCharge');
  assert.deepEqual(await page.evaluate(()=>[skillRank('shieldCharge'),countCampItem('tomeShield'),equippedSkill('dash').id]),[1,0,'dash']);
  await page.evaluate(()=>{
   career.skills.owned.backstepTrap=0;
   const cost=Econ.gold(skillDefs.backstepTrap.goldUnlock);
   check(insert(loot('coin',0,cost)),'gold fixture');panel('tree')
  });
  await act('skPick-backstepTrap');await act('skUp-backstepTrap');
  assert.deepEqual(await page.evaluate(()=>[skillRank('backstepTrap'),p.gold,equippedSkill('dash').id]),[1,0,'dash']);
  assert.equal(await btn('skUp-backstepTrap').isDisabled(),true);
  await page.evaluate(()=>{
   const cost=skillUpgradeCost('backstepTrap');
   insert(loot('coin',0,cost.gold));insert(loot('dust',1,cost.dust));panel('tree')
  });
  await act('skUp-backstepTrap');
  assert.deepEqual(await page.evaluate(()=>[skillRank('backstepTrap'),p.gold,countCampItem('dust')]),[2,0,0]);
  await page.evaluate(()=>{home=false;panel('tree')});
  const field=await snap();
  await act('ukSlot-wheel');await act('skPick-wheel');await act('ukView-glyphs');await act('ukGlyph-B');
  await fits('field');await shot('field');
  assert.equal(await page.locator('.uk-book [data-do^="skEquip-"],.uk-book [data-do^="skUp-"],.uk-book [data-do^="skGlyph-"]').count(),0);
  assert.equal(await snap(),field);
  console.log(type,'12 skills, 24 glyphs, inspection, activation, equip, tome, gold, upgrade and field checked')
 },{touch})
}
