// U2-I. Real departure, selection, quote, transition and persistence in a
// disposable profile. Inventory, boss defeat and a rejected write are staged.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});

for(const input of ['desktop','touch','gamepad'])await economyTest(async page=>{
 const touch=input==='touch',pad=input==='gamepad';
 page.setDefaultTimeout(5000);
 const panel=page.locator('#panel');
 const action=cmd=>panel.locator('[data-do="'+cmd+'"]:visible');
 const hit=cmd=>touch?action(cmd).tap():action(cmd).click();
 const key=code=>pad?page.evaluate(i=>padPress(i),{ArrowDown:13,ArrowRight:15,Enter:0,Escape:1}[code]):page.keyboard.press(code);
 const shot=async name=>{
  const issues=await panel.evaluate(root=>{
   const bad=[],r=root.getBoundingClientRect();
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
   if(root.scrollWidth>root.clientWidth+2||root.scrollHeight>root.clientHeight+2)bad.push('panel overflow');
   for(const n of root.querySelectorAll('button')){
    if(!n.offsetWidth||!n.offsetHeight)continue;
    const b=n.getBoundingClientRect();
    if(n.scrollWidth>n.clientWidth+3||n.scrollHeight>n.clientHeight+3||b.right>r.right+2||b.left<r.left-2)
     bad.push([n.dataset.do,n.clientWidth,n.scrollWidth,n.clientHeight,n.scrollHeight])
   }
   const hold=root.querySelector('.ud-hold');
   if(hold){
    const grid=hold.getBoundingClientRect(),placed=[];
    for(const item of hold.querySelectorAll('[data-item]')){
     const b=item.getBoundingClientRect();
     if(!item.querySelector('canvas')?.offsetWidth||b.left<grid.left-1||b.top<grid.top-1||b.right>grid.right+1||b.bottom>grid.bottom+1)
      bad.push(['bad placement',item.dataset.item]);
     if(placed.some(o=>Math.min(o.right,b.right)>Math.max(o.left,b.left)+1&&Math.min(o.bottom,b.bottom)>Math.max(o.top,b.top)+1))
      bad.push('overlap');
     placed.push(b)
    }
   }
   if(/undefined|NaN|\[object Object\]/.test(root.innerText))bad.push('invalid text');
   return bad
  });
  if(out)await page.screenshot({path:join(out,input+'-dock-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],input+' '+name+' '+JSON.stringify(issues))
 };
 const state=()=>page.evaluate(()=>[modal,!!exDock?.shipping,exDock?.ids||[]]);
 const funds=()=>page.evaluate(()=>[trip.id,cycle,p.gold,trip.ex.seals,trip.ex.spent,trip.ex.fees,
  trip.ex.shipped.length,p.bag.map(o=>[o.id,o.count,o.w,o.h]),vault.items.length,exProfile.pending.length]);
 const fresh=async (cash,mode=0,full=false)=>page.evaluate(({cash,mode,full})=>{
  empty();readyToSave=true;resetInput();story.ravenHalfUsed=true;
  modeChoice=mode;exProfile.cargo.pick='ore';
  ensure(insert(loot('coin',0,cash)),'wallet');
  if(full)for(let gy=0;gy<vaultRows();gy++)for(let gx=0;gx<VW;gx++)vault.items.push({...loot('ring'),gx,gy});
  exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
  ensure(exActive()&&trip.ex.start===cash,'failed departure');
  for(const e of enemies)e.delay=180;
  const items={};
  for(const k of ['chess','ore','sword','mail','knife','home','ring','dust','helm','scale']){
   const o=exCargoMark(loot(k,0,k==='ore'?3:1),'search',1);
   ensure(insert(o),'bag '+k);items[k]=o.id
  }
  uncover();updateRadar();render();hud();
  return items
 },{cash,mode,full});
 const win=()=>page.evaluate(()=>{
  defeat(enemies.find(e=>e.boss));dock();
  ensure(trip.ex.seals===1,'no seal')
 });
 const openShip=async()=>{
  await hit('ud-ship');
  assert.deepEqual(await state(),['exDock',false,[]]);
  await hit('ex-ship');
  assert.deepEqual(await state(),['exDock',true,[]]);
  assert.ok(await action('ex-deep').isDisabled())
 };
 if(!pad){
  await fresh(120000);
  await page.evaluate(()=>{visit(route.exMap.exits[0]);panel('pause')});
  await hit('retreat');await shot('guide');
  await hit('ud-scroll');assert.ok(await action('ex-scroll').isEnabled());await hit('ud-start');
  await hit('ex-start');
  await page.evaluate(()=>{ensure(trip.ex.exit?.kind==='fixed','no countdown');exExitTick(10)});
  assert.deepEqual(await state(),['exDock',false,[]]);
  for(const cmd of ['deep','ship']){await hit('ud-'+cmd);assert.ok(await action('ex-'+cmd).isDisabled())}
  await shot('no-seal');
  await hit('ud-cancel');await hit('ex-cancel');
  assert.deepEqual(await state(),['',false,[]]);
  const poor=await fresh(1,1);
  await page.evaluate(()=>panel('retreat'));
  for(const cmd of ['scroll','start'])assert.equal(await action('ud-'+cmd).count(),0);
  await hit('ex-pin');assert.ok(await page.evaluate(()=>!!waypoint&&!modal));
  await win();
  const before=await funds();
  await openShip();await hit('ex-pick-'+poor.chess);
  assert.ok(await action('ex-deep').isDisabled());
  assert.match(await panel.innerText(),/还差/);
  await shot('poor');await hit('ex-reset');
  assert.deepEqual(await funds(),before)
 }
 const goods=await fresh(120000,0,touch);
 if(pad)await page.evaluate(()=>{
  const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
  gpState.nextProbe=0;
  window.padPress=i=>{
   gp.buttons[i].pressed=true;pollGamepad(performance.now());
   gp.buttons[i].pressed=false;pollGamepad(performance.now())
  }
 });
 await win();
 const initial=await funds();
 if(!touch){
  await key('ArrowDown');await key('ArrowDown');await key('ArrowRight');
  assert.deepEqual(await state(),['exDock',false,[]]);
  assert.ok(await action('ex-ship').isVisible());
  await key('Enter');assert.deepEqual(await state(),['exDock',true,[]]);
  await key('Enter');assert.deepEqual(await state(),['exDock',true,[goods.chess]]);
  await shot('keys');
  await key('Escape');assert.deepEqual(await state(),['exDock',false,[]]);
  await key('Escape');assert.deepEqual(await state(),['',false,[]]);
  assert.deepEqual(await funds(),initial);
  if(pad){console.log('U2-I gamepad preview, select and layered return passed');return}
  await page.evaluate(()=>dock())
 }
 await hit('ud-deep');assert.ok(await action('ex-deep').isEnabled());
 await hit('ud-ship');await shot('decision');await hit('ex-ship');
 assert.deepEqual(await funds(),initial);
 const ids=await page.evaluate(()=>p.bag.filter(exCargoShip).map(o=>o.id).sort((a,b)=>a-b));
 assert.deepEqual(await panel.locator('[data-do^="ex-pick-"]').evaluateAll(els=>els.map(el=>Number(el.dataset.do.slice(8))).sort((a,b)=>a-b)),ids);
 const pick=key=>hit('ex-pick-'+goods[key]);
 // The long sword only fits turned sideways. Selecting it must not rotate the original.
 await pick('sword');
 assert.ok(await action('ex-pick-'+goods.mail).isDisabled());
 assert.deepEqual(await page.evaluate(()=>{const cells=[];ensure(exPack(exQuote().items,cells),'fit');return cells.map(o=>[o.w,o.h])}),[[3,1]]);
 assert.deepEqual(await funds(),initial);
 await pick('knife');await pick('ore');
 assert.equal(await panel.locator('.ud-hold [data-item]').count(),3);
 assert.ok(await action('ex-pick-'+goods.scale).isDisabled());
 await shot('packed');
 await pick('knife');await pick('ore');await pick('sword');
 await pick('chess');await pick('ore');
 assert.ok(await action('ex-pick-'+goods.knife).isDisabled());
 assert.deepEqual(await state(),['exDock',true,[goods.chess,goods.ore]]);
 assert.match(await action('ex-pick-'+goods.ore).innerText(),/委托/);
 assert.equal(await panel.locator('.ud-hold [data-item]').count(),2);
 await pick('ore');
 const quote=await page.evaluate(()=>{
  const q=exQuote();
  ensure(q.valid&&q.items.length===1&&q.value===100000&&q.fee===16000,'value or quote changed');
  return [q.value,q.fee,p.gold-q.fee].map(n=>Econ.format(n))
 });
 const labels=await panel.locator('.ud-bill').innerText();
 for(const label of quote)assert.ok(labels.includes(label),label+' absent');
 assert.ok(await action('ex-deep').isEnabled());
 assert.deepEqual(await funds(),initial);await shot('shipping');
 // Drop the actual cross-night write. A cancelled transaction must be safe to retry.
 await page.evaluate(()=>{
  const set=Storage.prototype.setItem;
  window.restoreWriter=()=>{Storage.prototype.setItem=set};
  window.denied=false;
  Storage.prototype.setItem=function(k,v){
   if(exBusy&&k===SAVE_KEY){denied=true;throw new DOMException('Test quota','QuotaExceededError')}
   return set.call(this,k,v)
  }
 });
 try{await hit('ex-deep')}finally{await page.evaluate(()=>restoreWriter())}
 assert.ok(await page.evaluate(()=>denied&&!exBusy));
 assert.deepEqual(await funds(),initial);
 assert.deepEqual(await state(),['exDock',true,[goods.chess]]);
 assert.match(await panel.innerText(),/未能深入/);
 await shot('rollback');await hit('ex-deep');
 const result=await page.evaluate(({id,full,old})=>{
  const s=decodeProgress(localStorage.getItem(SAVE_KEY)),x=s.trip.ex;
  ensure(!home&&!modal&&cycle===2&&trip.id===old&&p.gold===104000&&trip.ex.seals===0,'night or money');
  ensure(x.fees===16000&&x.spent===1&&x.shipped.length===1&&x.shipped[0].itemId===id,'disk receipt');
  const counts=[s.hero.bag,s.vault.items,s.exProfile.pending].map(list=>list.filter(o=>o.id===id).length);
  ensure(counts.join()===(full?'0,0,1':'0,1,0'),'bad delivery '+counts);
  return {night:cycle,charged:x.fees,sealsSpent:x.spent,destination:full?'pending':'vault'}
 },{id:goods.chess,full:touch,old:initial[0]});
 console.log('U2-I '+input,result)
},{touch:input==='touch'});
