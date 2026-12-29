// Use the offline game and a fresh local profile. Optional --capture=directory
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const capture=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 const kind=touch?'touch':'desktop';
 page.setDefaultTimeout(4000);
 const click=async cmd=>{
  const button=page.locator('#panel [data-do="'+cmd+'"]').first();
  await (touch?button.tap():button.click())
 };
 const snap=async name=>{
  if(capture)await page.screenshot({path:join(capture,kind+'-'+name+'.png'),animations:'disabled'})
 };
 const fit=async name=>{
  const bad=await page.evaluate(()=>{
   const root=el('panel'),body=root.querySelector('.uc-body').getBoundingClientRect(),errors=[];
   for(const node of root.querySelectorAll('.us-branches,.us-status,.us-footer,.us-detail,.us-key,.us-copy,.us-label,.us-star,.us-slot,.us-info,.us-reset,.us-effects,.us-branch')){
    const rect=node.getBoundingClientRect(),tag=node.className;
    if(!rect.width||rect.left<body.left-2||rect.right>body.right+2||rect.top<body.top-2||rect.bottom>body.bottom+2)
     errors.push([tag,'clipped',rect.left,rect.top,rect.width,rect.height]);
    if(!node.matches('.us-star')&&(node.scrollWidth>node.clientWidth+2||node.scrollHeight>node.clientHeight+2))
     errors.push([tag,'overflow',node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight])
   }
   const region=root.querySelector('.us-key').getBoundingClientRect();
   for(const l of root.querySelectorAll('.us-label')){
    if(l.getBoundingClientRect().bottom>region.top+2)errors.push([l.innerText,'key overlap'])
   }
   if(/NaN|undefined|null/.test(root.innerText))errors.push(root.innerText);
   return errors
  });
  assert.deepEqual(bad,[],kind+' '+name+': '+JSON.stringify(bad))
 };
 const selected=()=>page.evaluate(()=>focusedTalent);
 const state=()=>page.evaluate(()=>JSON.stringify([career.ranks,career.paragon,career.cores,p.gold,p.hp]));
 await page.evaluate(()=>{
  empty();insert(loot('coin',0,300000));openGrowthPanel('tree')
 });
 assert.equal(await page.locator('.us-branch').count(),4);
 assert.equal(await page.locator('.us-branch .trackMark').count(),4);
 assert.equal(await page.locator('.us-star').count(),10);
 await fit('new');
 await snap('new');
 const before=await state();
 await click('us-3');await click('node-39');
 assert.ok(await page.locator('[data-do=invest-39]').isDisabled());
 await fit('locked tip');
 await click('us-0');await click('us-3');assert.equal(await selected(),39);
 await click('us-4');assert.equal(await page.locator('.us-star').count(),4);
 assert.ok(await page.locator('[data-do=invest-40]').isDisabled());
 assert.equal(await state(),before);
 await click('us-0');await click('node-0');
 await click('invest-0');
 assert.deepEqual(await page.evaluate(()=>[career.ranks[0],treePoints()]),[1,0]);
 assert.ok(await page.locator('[data-do=invest-0]').isDisabled());
 await page.evaluate(()=>{
  career.level=18;experienceGoal=experienceFor(career.level);
  for(const j of [0,1,2,3,4])career.ranks[j]=rankLimit(j);
  career.ranks[5]=1;career.ranks[6]=1;career.ranks[7]=2;career.cores=[5,6];
  focusedTalent=9;panel('tree')
 });
 await fit('tip');
 await snap('tip');
 await click('invest-9');await fit('replace');await snap('replace');
 assert.deepEqual(await page.evaluate(()=>career.cores),[5,6]);
 await click('slot-1');
 assert.deepEqual(await page.evaluate(()=>career.cores),[5,9]);
 await click('toggle');await click('toggle');
 assert.deepEqual(await page.evaluate(()=>career.cores),[5,9]);
 const paid=await state();
 await click('respec');assert.equal(await page.evaluate(()=>modal),'respec');
 await click('tree');assert.equal(await state(),paid);
 await page.evaluate(()=>{
  unlockedWorldTier=2;career.level=60;experienceGoal=experienceFor(60);
  career.paragonLevels=13;career.paragon[0]=11;
  focusedTalent=0;panel('tree')
 });
 const initial=await state();
 if(!touch){
  const route=[0,1,3,5,7,9];
  await page.evaluate(()=>document.activeElement?.blur());
  for(let b=0;b<4;b++){
   for(const i of route){
    assert.equal(await selected(),b*10+i);
    await page.keyboard.press('ArrowRight')
   }
  }
  assert.equal(await selected(),40);
  await page.keyboard.press('ArrowDown');assert.equal(await selected(),43);
  await page.keyboard.press('ArrowLeft');assert.equal(await selected(),40);
  await page.keyboard.press('ArrowLeft');assert.equal(await selected(),39);
  await page.keyboard.press('ArrowDown');assert.equal(await selected(),38);
  await page.keyboard.press('ArrowUp');assert.equal(await selected(),37)
 }
 for(let b=0;b<4;b++){
  await click('us-'+b);
  for(let j=0;j<10;j++){
   const i=10*b+j;
   await click('node-'+i);assert.equal(await selected(),i);
   await fit('node-'+i)
  }
 }
 await click('us-4');
 for(let i=40;i<44;i++){await click('node-'+i);await fit('paragon-'+i)}
 assert.equal(await state(),initial);
 await snap('paragon');
 await click('invest-43');
 assert.deepEqual(await page.evaluate(()=>[career.paragon,paragonPoints(),treePoints()]),[[11,0,0,1],1,42]);
 await page.evaluate(()=>{
  for(const k of [10,20,30])for(const j of [0,1,3,5])career.ranks[k+j]=rankLimit(k+j);
  career.cores=[5,9,15,25];focusedTalent=35;panel('tree')
 });
 assert.equal(await page.locator('.us-replace').count(),4);await fit('four slots');
 await snap('four-slots');
 await page.evaluate(()=>{home=false;panel('tree')});
 await fit('field');assert.ok(await page.locator('[data-do=respec]').isDisabled());
 await click('us-1');await click('node-12');await click('invest-12');
 assert.equal(await page.evaluate(()=>career.ranks[12]),1);
 console.log(kind,'stars OK, 40 talents, 4 paragon nodes, core swaps, reset cancel, field investment')
},{touch});
