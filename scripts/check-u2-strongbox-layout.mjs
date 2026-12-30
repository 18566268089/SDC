// Check the complete U2-Q decision area, including a three-stack delivery.
import {m5Test} from './m5-fixture.mjs';
import assert from 'node:assert/strict';

await m5Test(async page=>{
 const sizes=[[667,320],[844,390],[920,414],[1024,576],[1170,658],[1280,720],[1366,768],[1920,1080]];
 const issues=[];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const result=await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;
   for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
   career.unlockedWeapons=playableWeapons();unlockedWorldTier=2;
   const bad=[],panelNode=el('panel');
   const click=k=>panelNode.querySelector('[data-do="'+k+'"]:enabled').click();
   function fit(screen){
    const nodes=[...panelNode.querySelectorAll('article,button,.uq-piece,.uq-line,.m5LoanTerms,.m5Detail,.m5LoanPreview,nav,header,footer')];
    for(const node of [panelNode,...nodes]){
     // The active U2 tab's decorative diamond extends below the tab and nav.
     const bleed=node.matches('nav,.u2-tab')?Math.ceil(innerWidth*.003):3;
     if(node.scrollHeight-node.clientHeight>Math.max(3,bleed)||node.scrollWidth-node.clientWidth>2){
      bad.push([screen,node.className||node.tagName,node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight])
     }
    }
   }
   for(const key of ['bell','coin','mask','hour','exLiner']){
    const o=key==='coin'?loot(key,0,500000):loot(key);
    if(key==='bell')check(insert(o,safe.items,2,1),'in safe');
    else check(insert(o),key);
    if(key==='exLiner'){exProfile.cargo.liner=true;exProfile.cargo.linerId=o.id}
   }
   for(const grade of [2,3,4])check(insert(loot('ore',grade,1)),'ore');
   panel('insure');fit('four');click('uq-four');fit('four-review');click('uq-cancel');
   safe.level=1;panel('insure');fit('capacity');click('uq-tab-escort');fit('escort');
   click('uq-tab-materials');fit('materials');click('uq-upgrade');fit('six-review');
   check(panelNode.querySelectorAll('.uq-piece').length===6,'three stacks');
   click('uq-cancel');panel('priest');click('m5-loan');
   for(const w of playableWeapons()){click('m5-pick-'+w);fit(w)}
   click('m5-take');fit('relief-review');
   return bad
  });
  if(result.length)issues.push([width,height,result])
 }
 assert.deepEqual(issues,[],JSON.stringify(issues));
 console.log('U2-Q layout',sizes.length,'sizes, 6-item delivery and 14 weapon previews')
})
