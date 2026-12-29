// Visual reference fixture for the four shops. Only temporary browser state is seeded.
// Use real offers, inventory, prices and chances. Browsing must not consume anything.
import {economyTest} from './economy-fixture.mjs';
import {checkShopArt} from './shop-pixels/verify.mjs';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const capture=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 page.setDefaultTimeout(5000);
 if(!touch)await page.setViewportSize({width:1366,height:768});
 await page.evaluate(()=>{
  empty();
  story.stage='S8';story.ravenPresent=true;story.ravenHalfUsed=false;
  for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
  for(const o of [loot('home'),loot('coin',0,6000),loot('ingot',0,2),loot('bottle'),loot('spear',1)])
   check(insert(o),'bag fixture');
  check(insert(loot('coin',0,480000),vault.items,VW,vaultRows()),'vault fixture');
  // Assemble the same assortment as the style study from ordinary vendor rolls.
  const target=['home','flash','dust','leaf','knife','whetstone','bottle'];
  const chosen=new Map();
  for(let n=0;n<500&&chosen.size<target.length;n++){
   shopRoll().forEach((entry,i)=>{
    const k=entry.o.key;
    if(k===target[i] && (!chosen.has(k)||entry.o.count>chosen.get(k).o.count))chosen.set(k,entry);
   });
  }
  stock=target.map(k=>chosen.get(k));
  check(stock.every(Boolean),'missing seeded stock');
  shopIndex=0;alchemyTab='brew';camp.alchemy=1;
  unlockedWorldTier=1;curioIndex=0;curioPicks=[];curios=curioRoll();
  const rewards=[loot('bp_prismDrop',1),loot('coal',1,3),loot('sinew',2,3),
    loot('dust',0,5),loot('pendant',2),loot('prismOre',3,2),loot('spear',3)];
  curios.forEach((row,i)=>{row.o=rewards[i]});
  curios[0].needs=['harmonica','quill'];
  updateRadar();render();hud();
 });
 const state=()=>page.evaluate(()=>JSON.stringify([p.bag,p.gear,vault.items,safe.items,stock,curios,story.ravenHalfUsed]));
 const before=await state();
 const hit=s=>touch?page.locator(s).tap():page.locator(s).click();
 async function screen(name,count) {
  await page.locator('#panel[data-scene="'+name+'"]').waitFor();
  await checkShopArt(page);
  const stock=page.locator('.ue-stock');
  assert.equal(await stock.count(),count);
  assert.equal(await stock.locator('.ue-display').count(),count);
  if(count)assert.equal(await page.locator('.ue-stock[aria-pressed=true]').count(),1);
  if(name==='curio')assert.equal(await page.locator('.uq-mat .ue-relics').count(),2);
  if(name==='raven')assert.equal(await page.locator('.usv-odds b').count(),3);
  assert.equal(await state(),before,'view changes inventory '+name);
  if(capture)await page.screenshot({path:join(capture,(touch?'touch-':'')+name+'.png'),animations:'disabled'});
 }
 await hit('#campDock [data-dock=services]');
 for(const [job,scene,n] of [['merchant','buy',7],['antiquary','curio',7],['alchemy','alchemy',5],['raven','raven',5]]){
  await hit('#u2Services [data-service="'+job+'"]');
  await screen(scene,n);
  if(job==='merchant'){await hit('[data-market="umk-sell"]');await screen('sell',0)}
  await hit('#panel [data-u2-services]');
 }
 assert.equal(await state(),before);
 console.log(touch?'touch':'desktop','OK · five shop scenes, cabinet art, real price tags, display-only navigation');
},{touch});
