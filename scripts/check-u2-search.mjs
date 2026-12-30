// U2-H. Only the inventory and timing of this synthetic box change. Use real
// scan, pointer, keyboard and controller handlers in a fresh offline profile.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {isolated} from './expedition-fixture.mjs';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});

for(const input of ['desktop','touch','gamepad'])await isolated(async page=>{
 const touch=input==='touch',pad=input==='gamepad';
 page.setDefaultTimeout(5000);
 const snap=async name=>{
  if(capture)await page.screenshot({path:join(capture,input+'-search-'+name+'.png'),animations:'disabled'})
 };
 const hit=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
 const control=button=>page.evaluate(b=>window.padInput(b),button);
 const open=()=>pad?control(13):touch?hit('#interact'):page.keyboard.press('g');
 const live=async expanded=>assert.deepEqual(await page.evaluate(()=>[
  !modal&&exSearchState===window.box&&!exScan.hidden,!el('exScanPack').hidden,
  el('exScanBag').getAttribute('aria-expanded'),!!el('exScanSafe').offsetWidth
 ]),[true,expanded,String(expanded),true]);
 const reveal=()=>page.evaluate(()=>{
  exSearchTick(60);labels.length=0;render();hud()
 });
 const item=key=>'#exScanGrid .known[data-item="'+sample[key]+'"]';
 const owner=key=>page.evaluate(id=>[box.items,p.bag,safe.items].map(list=>list.filter(o=>o.id===id).length),sample[key]);
 const sample=await page.evaluate(pad=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
  exCfg('map').world.enabled=false;
  p.gear[0]=loot('sword',1);p.bag=[];safe.level=2;safe.items=[];
  exMapPrepare({size:'small',seed:364});startExpedition();
  for(const e of enemies)e.delay=180;
  events=[];orbs=[];chests=[];notice=hitstop=0;
  const site=route.exMap.sites[7];
  visit({x:site.x-53,y:site.y});p.foot={x:p.x,y:p.y};resetInput();
  exCfg('search').times.fill(40);
  window.addSample=()=>{
   const at=(key,grade,gx,gy)=>Object.assign(loot(key,grade),{gx,gy});
   const items=[at('sword',3,0,0),at('ore',0,3,0),at('mail',2,2,2)];
   window.box=exSearchPrepare({x:site.x,y:site.y,size:4,kind:'chest',chest:true,prop:true,
    id:chests.length,revealed:0,searched:false,items},{fixed:true,purpose:'production'});
   chests.push(box);uncover();updateRadar();render();hud();
   ensure(visibleChest===box,'fixture out of range');
   return Object.fromEntries(items.map(o=>[o.key,o.id]))
  };
  if(pad){
   const gp={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
   gpState.nextProbe=0;
   window.padInput=key=>{
    if(Array.isArray(key))gp.axes=[0,0,...key];
    else gp.buttons[key].pressed=true;
    pollGamepad(performance.now());
    gp.axes=[0,0,0,0];if(!Array.isArray(key))gp.buttons[key].pressed=false;
    pollGamepad(performance.now())
   }
  }
  return addSample()
 },pad);
 await open();await live(false);
 await page.waitForFunction(()=>exSearchNext(box).progress>0);
 const area=()=>page.evaluate(()=>['exScanGrid','exScanSafeGrid'].map(id=>{
  const b=el(id).getBoundingClientRect();return [b.left,b.top,b.width,b.height].map(Math.round)
 }));
 const bounds=await area();
 const privateCheck=()=>page.evaluate(()=>{
  const unknown=box.items.filter(o=>!o.known);
  const nodes=exScan.querySelectorAll('#exScanGrid .unknown');
  ensure(nodes.length===unknown.length,'unknown count');
  for(const node of nodes){
   ensure(node.innerText.trim()==='?'&&!node.querySelector('canvas,img,[data-sprite]'),'placeholder leaked');
   ensure(!node.title&&!node.style.getPropertyValue('--stroke'),'unknown title or rarity');
   const meta=unknown.find(o=>o.id===Number(node.dataset.item));
   ensure(meta&&!node.outerHTML.includes(meta.name),'unknown identity')
  }
  ensure(exScan.querySelectorAll('[role=progressbar]').length===1,'missing or duplicated progress');
  ensure(!exScan.querySelector('.unknown.uh-focus,.unknown.picked'),'unknown selected')
 });
 const visible=()=>page.evaluate(()=>{
  const root=el('game').getBoundingClientRect();
  const pane=exScan.getBoundingClientRect();
  for(const node of document.querySelectorAll('#heroPanel,#potion,#stick,#bar .slot,#bag,#radar')){
   if(!node.offsetWidth||!node.offsetHeight)continue;
   const b=node.getBoundingClientRect();
   ensure(b.right<=pane.left+1||b.left>=pane.right-1||b.bottom<=pane.top+1||b.top>=pane.bottom-1,
    'search covers '+(node.id||node.dataset.pad)+' '+JSON.stringify(b))
  }
  const hero=root.left+(p.x+camera.x)*root.width/640;
  ensure(hero>pane.right,'player hidden under search');
  for(const node of exScan.querySelectorAll('button,.board,#exScanTip,.uh-reason')){
   if(!node.offsetWidth||!node.offsetHeight)continue;
   const b=node.getBoundingClientRect(),label=node.id||node.className;
   ensure(b.left>=root.left-1&&b.right<=root.right+1&&b.top>=root.top-1&&b.bottom<=root.bottom+1,'outside game '+label+' '+JSON.stringify(b));
   if(node.tagName==='BUTTON')ensure(node.scrollWidth<=node.clientWidth+3&&node.scrollHeight<=node.clientHeight+3,'clipped '+label)
  }
  for(const tile of exScan.querySelectorAll('.tile:not(.locked)')){
   if(tile.offsetWidth)ensure(tile.querySelector('canvas')?.offsetWidth,'missing item art in '+tile.parentElement.id)
  }
 });
 await privateCheck();await visible();
 assert.ok(await page.locator('#exScanAll').isDisabled());
 assert.ok(await page.locator('#exScanSpace').isVisible());
 assert.equal(await page.locator('#exScanSpace').innerText(),'0/48');
 assert.equal(await page.locator('#exScanCount').innerText(),'0/3');
 await reveal();await reveal();
 await page.evaluate(()=>exSearchTick(box.exSearch.slots[exSearchNext(box).id].seconds*.4));
 await privateCheck();
 assert.equal(await page.locator('#exScanCount').innerText(),'2/3');
 await snap('open');
 if(pad){
  // R3 selects a whole item. It never transfers on the same press.
  await control([1,0]);
  assert.ok(await page.locator(item('sword')+'.uh-focus').isVisible());
  await control([1,0]);
  assert.ok(await page.locator(item('ore')+'.uh-focus').isVisible());
  await control([-1,0]);
  assert.ok(await page.locator(item('sword')+'.uh-focus').isVisible());
  await control(11);
  assert.ok(await page.locator(item('sword')+'.picked').isVisible());
  assert.ok(await page.locator('#exScanToBag.uh-focus').isVisible());
  assert.deepEqual(await owner('sword'),[1,0,0]);
  await control([.09,.04]);
  assert.ok(await page.locator('#exScanToBag.uh-focus').isVisible());
  await control([1,0]);
  assert.ok(await page.locator('#exScanToSafe.uh-focus').isVisible());
  await snap('confirm');
  await control(11);await live(false);
  assert.deepEqual(await owner('sword'),[0,0,1]);
  await control(13);await live(true);
  await control(13);await live(false);
  await control(15);await live(false);
  assert.deepEqual(await owner('ore'),[0,1,0]);
  assert.deepEqual(await owner('mail'),[1,0,0]);
  await control(0);
  assert.ok(await page.evaluate(()=>!modal&&!exSearchState&&exScan.hidden),'combat did not preempt controller focus');
  await page.waitForFunction(()=>p.cd.roll>0);
  await control(11);
  assert.equal(await page.evaluate(()=>modal),'inventory','R3 must open inventory outside a scan');
  console.log({input,selection:true,deadZone:true,quickTake:true,evade:true});
  return
 }
 await hit('#exScanGrid .unknown');assert.equal(await page.locator('#exScanTip button:visible').count(),0);
 await hit(item('sword'));await live(false);await visible();
 const tip=page.locator('#exScanTip');
 const gear=await page.evaluate(()=>itemName(box.items[0]));
 assert.ok((await tip.innerText()).includes(gear));
 assert.match(await tip.innerText(),/对比当前/);
 assert.ok(await tip.locator('.uh-up,.uh-down').count()>0);
 assert.match(await tip.innerText(),/1\s*×\s*3/);
 for(const id of ['exScanToBag','exScanToSafe','exScanTurn'])assert.ok(await tip.locator('#'+id).isEnabled(),id);
 assert.ok(await page.locator(item('sword')+'.picked').isVisible());
 assert.deepEqual(await owner('sword'),[1,0,0]);
 await snap('comparison');
 await hit('#exScanTurn');
 assert.deepEqual(await page.evaluate(()=>[box.items[0].w,box.items[0].h]),[3,1]);
 if(!await page.isVisible('#exScanToSafe'))await hit(item('sword'));
 await hit('#exScanToSafe');await live(false);
 assert.deepEqual(await owner('sword'),[0,0,1]);
 assert.equal(await page.locator('#exScanSafeCount').innerText(),'3/6');
 await hit(item('ore'));await hit('#exScanToBag');await live(false);
 assert.deepEqual(await owner('ore'),[0,1,0]);
 assert.equal(await page.locator('#exScanSpace').innerText(),'1/48');
 await hit('#exScanBag');await live(true);await visible();
 assert.equal(await page.locator('#exScanCapacity').innerText(),'1/48');
 assert.ok(!await page.locator('#exScanSpace').isVisible());
 assert.deepEqual(await area(),bounds,'opening the bag moved the box or safe');
 await snap('expanded');
 const before=await page.evaluate(()=>[elapsed,exSearchNext(box).progress]);
 await page.waitForFunction(([t,p])=>elapsed>t&&exSearchNext(box).progress>p,before);
 if(!touch){
  // A held item stays at its source when movement interrupts the gesture.
  const from=await page.locator('#exScanBagGrid .tile[data-item="'+sample.ore+'"]').boundingBox();
  const to=await page.locator('#exScanSafeGrid .cell').last().boundingBox();
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();
  await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:6});
  assert.ok(await page.evaluate(()=>drag?.live&&drag.moved&&!!el('carry')));
  await page.keyboard.down('d');await page.waitForFunction(()=>!exSearchState);await page.keyboard.up('d');
  await page.mouse.up();
  assert.ok(await page.evaluate(()=>!p.act&&!modal&&!drag&&!el('carry')&&exScan.hidden),'interrupted drag leaked an attack');
  assert.deepEqual(await owner('ore'),[0,1,0])
 }else await hit('#exScanClose');
 const progress=await page.evaluate(()=>{updateRadar();return exSearchNext(box).progress});
 await open();await live(true);
 assert.ok(await page.evaluate(n=>exSearchNext(box).progress>=n,progress));
 await reveal();
 const searched=await page.evaluate(()=>trip.ex.searched);
 await hit('#exScanAll');
 assert.deepEqual(await owner('mail'),[0,1,0]);
 assert.ok(await page.evaluate(n=>!exSearchState&&exScan.hidden&&!modal&&trip.ex.searched===n,searched));
 // A different box starts folded. An insufficient safe and full pack must
 // never silently redirect a chosen item. A larger safe can accept it directly.
 await page.evaluate(()=>{
  safe.level=0;safe.items=[];p.bag=[];notice=0;
  for(let i=0;i<BW*BH;i++)ensure(insert(loot('ring')),'full pack');
  addSample()
 });
 await open();await live(false);await reveal();
 await hit('#exScanGrid .known');await visible();
 assert.ok(await page.locator('#exScanToSafe').isDisabled());
 assert.match(await page.locator('#exScanTip .uh-reason').innerText(),/尺寸/);
 await hit('#exScanToBag');
 assert.match(await page.locator('#exScanTip .uh-reason').innerText(),/空间|空位|已满|整理|不足|放不/);
 assert.doesNotMatch(await page.locator('#exScanTip .uh-reason').innerText(),/可.*放入保险匣/);
 assert.deepEqual(await page.evaluate(()=>[box.items[0].key,safe.items.length,p.bag.length]),['sword',0,48]);
 await snap('blocked');
 await hit('#exScanClose');
 await page.evaluate(()=>{safe.level=2;updateRadar()});
 await open();await hit('#exScanGrid .known');await hit('#exScanToSafe');
 assert.deepEqual(await page.evaluate(()=>[p.bag.length,safe.items.map(o=>o.key),box.items.length]),[48,['sword'],2]);
 assert.equal(await page.evaluate(()=>exSearchNext(box).key),'ore');
 console.log({input,firstOpen:true,comparison:true,rotate:true,expanded:true,resume:true,directSafe:true,bounds})
},input==='touch')
