// U3 · First-screen briefing and reversible gate / entry / commission navigation.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const dir=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(dir)await mkdir(dir,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 const capture=async name=>{
  if(dir)await page.screenshot({path:join(dir,page.viewportSize().width+'-'+name+'.png'),animations:'disabled'})
 };
 const hit=cmd=>{
  const b=page.locator('#panel [data-do="'+cmd+'"]').first();
  return touch?b.tap():b.click()
 };
 const key=k=>page.keyboard.press(k);
 const focus=async cmd=>assert.deepEqual(await page.evaluate(()=>[home,document.activeElement.dataset.do]),[true,cmd]);
 const inventory=()=>page.evaluate(()=>JSON.stringify([p.bag,p.gear,vault,safe,campGold(),serial,chronicle.runs]));
 const check=async name=>{
  await page.waitForTimeout(250);
  await capture(name);
  const issues=await page.evaluate(()=>{
   const root=el('panel'),bad=[],bounds=root.getBoundingClientRect();
   if(bounds.left<0||bounds.right>innerWidth||bounds.bottom>innerHeight||bounds.top<0)bad.push('viewport');
   for(const e of root.querySelectorAll('button,.ug-mcard b,.ug-mcard small,.ugo-detail,.ug-chart')){
    if(!e.clientWidth)continue;
    if(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)bad.push([e.dataset.do||e.className,e.innerText.slice(0,10),e.clientWidth,e.clientHeight,e.scrollWidth,e.scrollHeight])
   }
   if(root.querySelector('.ug-mapstrip')){
    const band=root.querySelector('.ug-read').getBoundingClientRect();
    for(const s of ['.ug-warn','.exRiskQuote summary']){
     const b=root.querySelector(s).getBoundingClientRect();
     if(b.top<band.top-1||b.bottom>band.bottom+1)bad.push([s,b.top,b.bottom,band.top,band.bottom])
    }
    for(const e of root.querySelectorAll('.ug-mcard b,.ug-mcard small,.ug-ftip,.ug-warn')){
     if(parseFloat(getComputedStyle(e).fontSize)<11)bad.push([e.className,'too small'])
    }
   }
   return bad
  });
  assert.deepEqual(issues,[],page.viewportSize().width+' '+name+' '+JSON.stringify(issues))
 };
 const views=touch?[[568,320],[667,320],[844,390],[1024,768]]:[[960,540],[1280,720],[1920,1080]];
 for(const [width,height] of views){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{
   empty();worldBubbles=[];readyToSave=true;
   exMapPrepare({mapId:'citadels',seed:340803,form:'lake',bonus:true});
   panel('gate')
  });
  const before=await inventory();
  await check('altar');
  await hit('exmap-open');await check('plan');
  await hit('exmap-entry-1');
  await hit('exCargo-open');await check('orders');
  await hit('ugOrder-survey');
  await hit('exCargo-back');
  assert.deepEqual(await page.evaluate(()=>[home,exMapPanel,exMapPreview().mapId,exMapPreview().entryIndex,exProfile.cargo.pick||'']),[true,true,'citadels',1,'']);
  await key('Escape');await focus('exmap-open');
  await key('Enter');await focus('exmap-entry-1');
  await key('ArrowRight');await key('Enter');await focus('exmap-entry-2');
  await key('Enter');await focus('exmap-entry-2');
  await key('ArrowDown');await focus('depart');
  await key('Escape');await focus('exmap-open');
  assert.equal(await inventory(),before);
  console.log(width+'x'+height+' gate, map, orders, risk, reversible selection and repeated confirm OK')
 }
},{touch});
