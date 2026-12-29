// Sweep locked, defeated and historian views at the legal upper kill limit.
// Use the same isolated Edge fixtures as check-u2-bestiary.mjs.
import {economyTest} from './scripts/economy-fixture.mjs';
import assert from 'node:assert/strict';
for(const touch of [true,false])await economyTest(async page=>{
 for(const [width,height] of (touch?[[667,320],[844,390],[920,414]]:[[1280,720],[1366,768],[1024,576],[1170,658],[1920,1080]])){
  await page.setViewportSize({width,height});await page.reload();
  const result=await page.evaluate(()=>{
   empty();story.stage='S8';REBUILD_KEYS.forEach(k=>story.rebuilt[k]=true);
   const root=el('panel'),query=sel=>root.querySelector(sel),all=Object.keys(F).filter(k=>!Object.hasOwn(constructs,k));
   achievements.unlocked=achievementDefs.map(a=>a.id);
   // Preserve the complete lookup used in combat, including its unused drop field.
   for(const n of [0,1,4,5,14,15,29,30,1e9]){
    bestiary.bone=n;
    const tier=n<5?0:n<15?1:n<30?2:3,bonus=ecologyBonus('bone');
    check(bonus.tier===tier&&bonus.dmg===tier*.06&&bonus.drop===tier*.1,'ecology '+n)
   }
   const click=cmd=>query('[data-do="'+cmd+'"]').click(),bad=[];
   let states=0;
   function read(key){
    states++;
    for(const n of [root,...root.querySelectorAll('header,footer,button,.up-rail,.up-detail,.up-progress,.up-tip,.up-page,.up-effect,.up-range,.up-track,.up-lead,.uf-library nav')]){
     const x=n.scrollWidth-n.clientWidth,y=n.scrollHeight-n.clientHeight;
     if(x>2||y>3)bad.push([key,n.className||n.dataset.do||n.tagName,x,y])
    }
   }
   panel('bestiary');
   for(const c of [0,1000000000]){
    for (const k of all)bestiary[k]=c;
    for(const g of ['common','elite','boss']){
     click('up-group-'+g);
     for(const n of root.querySelectorAll('[data-do^="up-foe-"]')){
      n.click();read(n.dataset.do);
     }
    }
   }
   const textSize=parseFloat(getComputedStyle(query('.up-tip p')).fontSize);
   if(textSize<12)bad.push(['body font',textSize]);
   panel('archive');click('codexSelect-research');
   for(const n of root.querySelectorAll('[data-do^="up-study-"]')){n.click();read(n.dataset.do)}
   for(const id of ['gallery','achievements','bestiary','chronicle']){
    click('codexSelect-'+id); read(id);
    const c=query('.uf-cover');
    if(c.scrollHeight-c.clientHeight>2||c.scrollWidth-c.clientWidth>2)bad.push([id,c.scrollHeight-c.clientHeight,c.scrollWidth-c.clientWidth])
   }
   return {states,bad:bad.slice(0,4),textSize}
  });
  assert.equal(result.states,127);
  assert.deepEqual(result.bad,[],width+'x'+height+' '+JSON.stringify(result.bad));
  console.log(width+'x'+height,result.states,'states, body',result.textSize+'px')
 }
},{touch})
