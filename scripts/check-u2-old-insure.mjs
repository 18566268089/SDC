// U2-X. The non-expedition fallback is isolated in disposable beta tabs.
// Select the classic rule set only in the fixture. Production routing stays intact.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const out=process.argv.find(x=>x.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
function setup(){
 readyToSave=false;empty();Econ.switchMode(false);exLegacy=true;story.stage='S8';
 check(!exEnabled()&&LOCAL_ONLY_SAVES&&!window.sdcCloud&&sdcPlatform.isBeta,'isolated classic');
 p.gear=['sword','mail','ring','crownHelm','greaves','gauntlets'].map((k,i)=>loot(k,(i+2)%4));
 services.insuredIds=[p.gear[1].id];
 services.salvageMail=Array.from({length:16},(_,i)=>loot(['sword','ring','mail','greaves'][i%4],i%4));
 check(insert(loot('coin',0,8))&&insert(loot('coin',0,1000),vault.items,VW,vaultRows()),'cash');
 panel('insure');
 return [p.gear[0].id,services.salvageMail.at(-1).id]
}
function compare(legacy){
 const cases={};
 const button=k=>el('panel').querySelector('[data-do="'+k+'"]');
 const tap=k=>{const b=button(k);check(b&&!b.disabled,'missing '+k);b.click()};
 const state=()=>JSON.stringify([p.gear,p.bag,vault.items,services,campGold(),serial,seed]);
 const record=k=>{cases[k]=state()};
 const fill=(items,w,h)=>{
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(items.some(o=>x>=o.gx&&x<o.gx+o.w&&y>=o.gy&&y<o.gy+o.h))continue;
   check(insert(loot('ring'),items,w,h,{gx:x,gy:y}),'fill grid')
  }
 };
 const cover=p.gear[0],start=campGold(),fee=insureFee(cover);
 check(fee===Math.max(Econ.gold(12),Math.round(price(cover)*.15)),'original cover formula');
 tap('insBuy-'+cover.id);
 check(services.insuredIds.includes(cover.id)&&campGold()===start-fee&&p.gold===0,'cross vault cost');
 record('cover');
 insureGear(cover.id);check(state()===cases.cover,'no duplicate cover');
 if(!legacy)tap('uq-tab-rescue');
 for(const [where,target] of [['bag',p.bag],['vault',vault.items]]){
  if(where==='vault')fill(p.bag,BW,BH);
  const o=services.salvageMail[0],fee=salvageFee(o),cash=campGold();
  check(fee===Math.max(Econ.gold(16),Math.round(price(o)*.2)),'original recovery formula');
  if(!legacy){
   tap('uq-old-'+o.id);
   check(el('panel').innerText.includes('取回后放入'+(where==='bag'?'背包':'仓库')),'predicted '+where)
  }
  tap('insRedeem-0');
  check(campGold()===cash-fee&&target.includes(o)&&!services.salvageMail.includes(o),'placement '+where);
  record(where)
 }
 fill(vault.items,VW,vaultRows());panel('insure');const full=state();
 if(legacy)tap('insRedeem-0');else check(button('insRedeem-0')?.disabled&&el('panel').innerText.includes('均无空位'),'blocked');
 check(full===state(),'full inventory');record('full');
 vault.items=[];p.bag=[];panel('insure');
 check(button('insRedeem-0')?.disabled,'short fee');
 if(!legacy)tap('uq-tab-worn');
 if(!legacy)tap('uq-old-'+p.gear[2].id);
 check(button('insBuy-'+p.gear[2].id)?.disabled,'short premium');record('short');
 return cases
}
const before='9ce9c04c941e9bdd6b89865abf6315dfb57ddbf4';
const replay=revision=>economyTest(async page=>{
 await page.evaluate(()=>{window.requestAnimationFrame=()=>0;Date.now=()=>1798588800000});
 await page.waitForTimeout(100);
 await page.evaluate(setup);
 return page.evaluate(compare,!!revision)
},{revision});
const reference=await replay(before),live=await replay(null);
for(const [name,state] of Object.entries(reference)){
 assert.equal(live[name]===state,true,name+' inventory, coverage, cash, serial and RNG');
 console.log('parity '+name)
}
for(const touch of [false,true])await economyTest(async page=>{
 await page.evaluate(()=>{window.requestAnimationFrame=()=>0});
 await page.waitForTimeout(100);
 const press=cmd=>{const btn=page.locator('#panel [data-do="'+cmd+'"]');return touch?btn.tap():btn.click()};
 const sizes=touch?[[844,390],[667,320]]:[[1280,720],[1920,1080]];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const [id,last]=await page.evaluate(setup);
  const shot=async name=>{
   const issues=await page.locator('#panel.uq-old').evaluate(async panel=>{
    await Promise.all(panel.getAnimations().filter(a=>a.animationName==='panelGlide').map(a=>a.finished));
    const f=[],p=panel.getBoundingClientRect();
    if(getComputedStyle(panel).opacity!=='1')f.push('hidden');
    if(p.left<0||p.right>innerWidth+1||p.bottom>innerHeight+1||p.top<0)f.push('viewport');
    for(const a of [panel,...panel.querySelectorAll('header,main,footer,aside,section,.uo-work,article,nav,.uo-items,button')]){
     if(a.scrollWidth>a.clientWidth+2||a.scrollHeight>a.clientHeight+2&&!a.matches('article,nav,.uo-items'))f.push(a.dataset.do||a.tagName)
    }
    if(panel.querySelector('[data-do^="exCargo-"]')||/undefined|NaN|金\s*金币/.test(panel.innerText))f.push('mixed');
    return f
   });
   assert.deepEqual(issues,[],width+' '+name+' '+issues);
   if(out&&width<1920)await page.screenshot({path:join(out,width+'-'+name+'.png')})
  };
  await shot('worn');
  await press('insBuy-'+id);await shot('insured');
  await press('uq-tab-rescue');await press('uq-old-'+last);await shot('salvage');
  await page.evaluate(()=>{services.salvageMail.reverse()});
  await press('insRedeem-15');
  assert.equal(await page.evaluate(()=>services.salvageMail.length===16&&el('panel').innerText.includes('重新核对')),true);
  await press('insRedeem-0');
  assert.equal(await page.evaluate(id=>p.bag.some(o=>o.id===id),last),true);
  await page.evaluate(()=>{services.salvageMail=[];panel('insure')});await shot('empty');
  await press('vault');assert.equal(await page.evaluate(()=>modal),'vault')
 }
 if(!touch){
  await page.evaluate(setup);
  await page.keyboard.press('ArrowRight');assert.match(await page.evaluate(()=>document.activeElement.dataset.do),/^insBuy-/);
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>modal),'');
  await page.evaluate(setup);
  await page.evaluate(()=>{
   const g={index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});gpState.nextProbe=0;
   const hit=i=>{g.buttons[i].pressed=true;pollGamepad(performance.now());g.buttons[i].pressed=false;pollGamepad(performance.now())};
   hit(3);check(el('panel').querySelector('[data-do="uq-tab-rescue"][aria-pressed=true]'),'pad tab');
   hit(1);check(!modal,'pad back')
  })
 }
 await page.evaluate(()=>{empty();Econ.switchMode(true);exLegacy=false;panel('insure');
  check(el('panel').matches('.uq:not(.uq-old)')&&!el('panel').querySelector('[data-do^="insBuy-"]'),'modern isolation')
 });
 console.log(touch?'touch':'desktop','layout, stale selection, controls and modern route OK')
},{touch});
