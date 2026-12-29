// Local U2-H field menus. Isolation and screenshot routing match the release tests.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const touch of [false,true])await economyTest(async page=>{
 const device=touch?'touch':'desktop';
 const panel=page.locator('#panel');
 page.setDefaultTimeout(5000);
 const hit=node=>touch?node.tap():node.click();
 const action=(cmd,type='do')=>panel.locator('[data-'+type+'="'+cmd+'"]:visible');
 const click=(cmd,type)=>hit(action(cmd,type));
 const modalIs=async expected=>assert.equal(await page.evaluate(()=>modal),expected);
 const shot=async name=>{
  const issues=await panel.evaluate(p=>{
   const bad=[],r=p.getBoundingClientRect();
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
   if(p.scrollWidth>p.clientWidth+2||p.scrollHeight>p.clientHeight+2)bad.push(['overflow',p.scrollHeight,p.clientHeight]);
   for(const n of p.querySelectorAll('button,.uhf-split,.uhf-inspect,.uhf-preview,.uhf-chart')){
    if(!n.clientWidth||!n.clientHeight)continue;
    const b=n.getBoundingClientRect();
    if(n.scrollWidth>n.clientWidth+3||n.scrollHeight>n.clientHeight+3||b.right>r.right+2||b.left<r.left-2)
     bad.push([n.dataset.do||n.dataset.cmd||n.className,n.clientWidth,n.scrollWidth,n.clientHeight,n.scrollHeight])
   }
   if(/undefined|NaN|\[object Object\]/.test(p.innerText))bad.push('invalid text');
   return bad
  });
  if(out)await page.screenshot({path:join(out,device+'-field-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
 };
 await page.evaluate(()=>{
  empty();readyToSave=true;exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});
  startExpedition();
  for(const e of enemies)e.delay=100;
  updateRadar();render();hud();panel('map')
 });
 await modalIs('map');
 const exits=await page.evaluate(()=>route.exMap.exits.length);
 assert.equal(await panel.locator('.uhf-pins button').count(),exits);
 await click('ufPin-0');
 assert.ok(await page.evaluate(()=>range(waypoint,route.exMap.exits[0])===0));
 await shot('map');
 await click('ufPin-0');assert.equal(await page.evaluate(()=>waypoint),null);
 await click('ufPin-1');assert.ok(await page.evaluate(()=>range(waypoint,route.exMap.exits[1])===0));
 if(!touch){
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');
  assert.ok(await page.evaluate(()=>range(waypoint,route.exMap.exits[0])===0))
 }
 await click('back');await modalIs('');
 const originalHP=await page.evaluate(()=>{
  const hp=p.hp;p.hp=6;
  activeEvent={kind:'altar',used:false,x:p.x,y:p.y,z:region};panel('event');return hp
 });
 assert.ok(await action('ev-altarHp').isDisabled());
 await click('ufEvent-1');assert.ok(await action('ev-altarGold').isDisabled());
 await click('back');
 await page.evaluate(hp=>{p.hp=hp},originalHP);
 await page.evaluate(()=>{
  drops.length=0;drop(p,'gear',loot('sword',3,1,1));drop(p,'coin',65);drop(p,'flask',1);drop(p,'gear',loot('dust',0,2));
  p.pots=0;panel('ground')
 });
 const ids=await page.evaluate(()=>[drops[0].value.id,drops[1].value]);
 await shot('ground');await click('ufSwap');await shot('bag');
 await click('ufSwap');
 await click('ground-0','cmd');await click('pickGround','cmd');
 assert.equal(await page.evaluate(id=>p.bag.filter(o=>o.id===id).length,ids[0]),1);
 await click('ufSwap');await shot('gear');
 await click('ufSwap');
 const dust=await page.evaluate(()=>drops.findIndex(g=>g.k==='gear'&&g.value.key==='dust'));
 await click('ground-'+dust,'cmd');await click('pickGroundSafe','cmd');
 assert.ok(await page.evaluate(()=>safe.items.some(o=>o.key==='dust'&&o.count===2)));
 await click('pickAllGround','cmd');
 assert.deepEqual(await page.evaluate(()=>[nearbyGroundDrops().length,p.gold,p.pots]),[0,ids[1],1]);
 await click('back');await modalIs('');
 const open=kind=>page.evaluate(kind=>{
  activeEvent={kind,used:false,x:p.x,y:p.y,z:region};panel('event')
 },kind);
 await open('altar');
 const before=await page.evaluate(()=>[p.hp,p.gold,trip.pending]);
 await click('ufEvent-1');
 assert.match(await panel.locator('.uhf-preview:visible').innerText(),/获得 1 次祝福选择/);
 assert.ok(await action('ev-altarGold').isEnabled());
 await click('ufEvent-0');
 if(!touch){
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'ev-altarHp')
 }
 await shot('altar');await click('back');
 assert.deepEqual(await page.evaluate(()=>[p.hp,p.gold,trip.pending]),before);
 for(const kind of ['cursed','rift','spring','survey','peddler']){
  await open(kind);await shot(kind);
  if(kind==='peddler'){
   await click('ufEvent-1');
   assert.equal(await page.evaluate(()=>p.gold),before[1]);
   const cmd=await panel.locator('.uhf-preview:visible button').getAttribute('data-do');
   assert.ok(cmd.startsWith('ev-peddler'))
  }
  await click('back');await modalIs('')
 }
 await open('altar');
 await click('ev-altarHp');
 const expected=before[0]-Math.max(1,Math.floor(before[0]*.3));
 assert.deepEqual(await page.evaluate(()=>[p.hp,p.gold,trip.pending,activeEvent.used]),[expected,before[1],before[2]+1,true]);
 await page.evaluate(()=>{if(modal!=='reward'){rollChoices();panel('reward')}});
 const stacks=await page.evaluate(()=>trip.stacks);
 await click('ufChoice-2');await page.keyboard.press('Escape');await modalIs('reward');
 assert.deepEqual(await page.evaluate(()=>trip.stacks),stacks);
 await shot('reward');
 const old=await page.evaluate(()=>offers.slice());await click('banish-1');
 assert.ok(await page.evaluate(old=>trip.banished.includes(PERKS[old[1]].key)&&offers[0]===old[0]&&offers[1]!==old[1],old));
 const cost=await page.evaluate(()=>refreshPrice());await click('refresh');
 assert.equal(await page.evaluate(()=>p.gold),before[1]-cost);
 assert.deepEqual(await page.evaluate(()=>trip.stacks),stacks);
 await click('ufChoice-1');
 const index=await page.evaluate(()=>offers[1]);await click('pick-1');
 await modalIs('');
 assert.equal(await page.evaluate(i=>trip.stacks[i],index),stacks[index]+1);
 assert.equal(await page.evaluate(()=>trip.pending),before[2]);
 await page.evaluate(()=>{
  if(!bonusIds.some(i=>!attribute(i)&&trip.stacks[i]<B.maxTier))grantPerk(PERKS.findIndex((r,i)=>!attribute(i)&&!trip.stacks[i]))
 });
 await open('altar');await click('ufEvent-1');
 assert.match(await panel.locator('.uhf-preview:visible').innerText(),/随机进化 1 项祝福/);
 await click('back');
 if(!touch)await page.evaluate(()=>{
  const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0]};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[gp]});gpState.nextProbe=0;
  const key=i=>{
   gp.buttons[i].pressed=true;pollGamepad(performance.now());
   gp.buttons[i].pressed=false;pollGamepad(performance.now())
  };
  key(1);trip.pending++;trip.triggered++;rollChoices();panel('reward');
  const i=offers[1],n=trip.stacks[i];
  key(1);ensure(modal==='reward','controller B skipped a mandatory blessing');
  key(15);key(0);
  ensure(modal==='reward'&&trip.stacks[i]===n&&gpState.focusEl.dataset.do==='pick-1','controller preview '+modal+' '+gpState.focusEl?.dataset.do);
  key(0);ensure(!modal&&trip.stacks[i]===n+1,'controller confirmation')
 });
 console.log('U2-H field',device,{exits,pickup:ids,encounters:6,altarHP:expected,blessing:index})
},{touch});
