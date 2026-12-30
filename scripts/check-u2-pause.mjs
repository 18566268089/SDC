// U2-K · Real commands, DOM input and storage in a disposable profile.
// Only the initial inventory, gamepad, second tab and failed write are staged.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const device of ['desktop','touch','small'])await economyTest(async page=>{
 const touch=device!=='desktop';
 if(device==='small')await page.setViewportSize({width:667,height:320});
 page.setDefaultTimeout(6000);
 const box=page.locator('#panel');
 const button=k=>box.locator('[data-do="'+k+'"]:visible').first();
 const hit=n=>touch?n.tap():n.click();
 const press=k=>hit(button(k));
 const status=async (name,view)=>{
  assert.equal(await page.evaluate(()=>modal),name);
  if(view)assert.equal(await page.evaluate(()=>pauseView),view)
 };
 const pause=async()=>{await hit(page.locator('#pause'));await status('pause','root')};
 const settings=async()=>{await press('pview-settings');await status('pause','settings')};
 const focus=()=>page.evaluate(()=>document.activeElement?.dataset.do||gpState.focusEl?.dataset.do);
 const slider=async(id,n)=>{
  const ctrl=page.locator('#'+id);
  assert.ok(await ctrl.isVisible(),id);
  await ctrl.fill(String(n));
  assert.equal(await ctrl.inputValue(),String(n))
 };
 const shot=async(name,root=box)=>{
  const issues=await root.evaluate(node=>{
   const r=node.getBoundingClientRect(),bad=[];
   if(['pause','controls','help'].includes(modal)&&!node.matches('.uk'))bad.push('wrong page');
   if(/NaN|undefined|\[object Object\]/.test(node.innerText))bad.push('invalid text');
   if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
   if(node.matches('.uk')&&node.scrollHeight>node.clientHeight+2)bad.push('whole panel scroll');
   if(document.querySelector('[data-do=cloud],[data-do=github],#cloudBody'))bad.push('online control');
   const keys=Array.from(node.querySelectorAll('button[data-do^="bind-"]'),n=>n.getBoundingClientRect());
   for(let i=0;i<keys.length;i++)for(let j=0;j<i;j++){
    const a=keys[i],b=keys[j];
    if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)
     bad.push(['key overlap',i,j])
   }
   for(const n of [node,...node.querySelectorAll('nav,header,footer,button,input[type=range]')]){
    if(!n.clientWidth)continue;
    if(n.scrollWidth>n.clientWidth+2)bad.push(['overflow',n.dataset.do||n.className,n.scrollWidth,n.clientWidth]);
    if(!n.matches('button:enabled,input[type=range]'))continue;
    const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    // A page can contain a separate scroller, e.g. the list of bindable keys.
    let clipped=false;
    for(let a=n.parentElement;a&&a!==node;a=a.parentElement){
     if(!['auto','scroll'].includes(getComputedStyle(a).overflowY))continue;
     const area=a.getBoundingClientRect();
     if(y<area.top||y>area.bottom){clipped=true;break}
    }
    if(clipped)continue;
    const top=document.elementFromPoint(x,y);
    if(!n.contains(top))bad.push(['covered',n.dataset.do||n.dataset.edit||n.id,top?.id||top?.className]);
   }
   return bad
  });
  if(out)await page.screenshot({path:join(out,device+'-pause-'+name+'.png'),animations:'disabled'});
  assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
 };
 const fresh=()=>page.evaluate(()=>{
  empty();story.ravenHalfUsed=true;readyToSave=true;
  check(insert(loot('sword',1))&&equip(p.bag[0]),'sword');
  check(saveGame({forceDisk:true}),'camp save '+saveError);
  updateRadar();render();hud()
 });
 await fresh();
 await pause();await shot('camp');
 await press('save');
 assert.ok(await page.evaluate(()=>!saveError&&JSON.parse(localStorage.getItem(SAVE_KEY)).home));
 await settings();await shot('audio');
 const original=await page.evaluate(()=>[audioSettings.motion,gfxSettings.showFps]);
 await slider('musicVolume',33);await slider('volume',67);
 await hit(page.locator('#vibrate'));await hit(page.locator('#showFps'));
 await press('gfxq-low');await press('gfxfps-30');
 assert.deepEqual(await page.evaluate(()=>{
  const a=JSON.parse(localStorage.getItem('emberFx02')),g=JSON.parse(localStorage.getItem('emberGfx01'));
  return [a.music,a.volume,a.motion,g.quality,g.fpsCap,g.showFps,el('musicNum').textContent,el('volNum').textContent]
 }),[.33,.67,!original[0],'low',30,!original[1],'33%','67%']);
 assert.equal(await button('gfxq-low').getAttribute('aria-pressed'),'true');
 assert.equal(await button('gfxfps-30').getAttribute('aria-pressed'),'true');
 await press('controls');await status('controls');await shot('keys');
 assert.equal(await box.locator('[data-do^="bind-"]').count(),await page.evaluate(()=>Object.keys(keySlots).length));
 const readKeys=()=>page.evaluate(()=>[layout.KeyJ,layout.KeyK,logicalKey('KeyJ'),logicalKey('KeyK'),waitingKey]);
 if(!touch){
  await press('bind-KeyJ');await page.keyboard.press('k');
  assert.deepEqual(await readKeys(),['KeyK','KeyJ','KeyK','KeyJ','']);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(layoutKey)).KeyK),'KeyJ');
  await press('bind-Space');await shot('listening');await page.keyboard.press('Escape');
  await status('controls');
  assert.deepEqual(await readKeys(),['KeyK','KeyJ','KeyK','KeyJ','']);
  await press('defaults');assert.deepEqual(await readKeys(),['KeyJ','KeyK','KeyJ','KeyK',''])
 }
 await press('pause');await status('pause','settings');
 await press('help');await status('help');
 await press('uk-gamepad');await shot('guide-gamepad');
 assert.match(await box.innerText(),/轻击/);
 await press('uk-touch');await shot('guide-touch');
 await press('uk-keyboard');await shot('guide-keyboard');
 await press('back');await status('pause','settings');
 await press('checkupdate');await status('update');
 assert.ok(await button('updSwitch').isVisible());
 await shot('version');
 await page.keyboard.press('Escape');await status('pause','settings');
 await press('uk-storage');await shot('storage');
 assert.match(await box.innerText(),/仅本地存档/);
 for(const key of ['export','import','confirm'])assert.ok(await button(key).isEnabled(),key);
 const saveBefore=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
 await press('confirm');await status('confirm');await shot('reset');
 assert.equal(await focus(),'pause');
 await page.keyboard.press('Escape');await status('pause','settings');
 assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saveBefore);
 await press('uk-audio');await status('pause','settings');
 assert.equal(await page.locator('#musicVolume').inputValue(),'33');

 // Drag the real HUD button. Verify the default layout, cancellation and persisted copy separately.
 const studio=page.locator('#layoutStudio');
 const edit=k=>hit(studio.locator('[data-edit="'+k+'"]'));
 const layoutState=()=>page.evaluate(()=>[JSON.stringify(padPrefs),localStorage.getItem(padStorage)]);
 const beforeLayout=await layoutState();
 await press('pad');await status('pads');await shot('layout',studio);
 await hit(page.locator('#hud [data-pad=heavy]'));
 assert.equal(await page.evaluate(()=>padFocus),'heavy');
 await edit('mirror');assert.equal(await page.evaluate(()=>draftPads.mirror),true);
 await edit('reset');assert.equal(await page.evaluate(()=>draftPads.mirror),false);
 await slider('padAlpha',60);await edit('cancel');await status('pause','settings');
 assert.deepEqual(await layoutState(),beforeLayout);
 await press('pad');
 const light=page.locator('#hud [data-pad=light]'),rect=await light.boundingBox();
 const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
 const start=await page.evaluate(()=>boxes.light.y);
 if(touch){
  const session=await page.context().newCDPSession(page);
  const send=(type,dy)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:dy==null?[]:[{x,y:y-dy}]});
  await send('touchStart',0);
  for(let i=1;i<=6;i++)await send('touchMove',rect.height*i/5);
  await send('touchEnd');await session.detach();
  // Chromium suppresses a synthetic tap immediately after a fast swipe.
  await page.waitForTimeout(450)
 }else{
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-rect.height*1.2,{steps:6});await page.mouse.up()
 }
 assert.ok(await page.evaluate(start=>!padDrag&&boxes.light.y<start-10,start),'drag did not move');
 await slider('padSize',110);await slider('padAlpha',80);await shot('layout-moved',studio);
 await edit('save');await status('pause','settings');
 assert.deepEqual(await page.evaluate(()=>[padPrefs.alpha,readPads().items.light.s,readPads().items.light.y===padPrefs.items.light.y]),[80,110,true]);
 await press('pview-root');await status('pause','root');
 if(!touch)assert.equal(await focus(),'pview-settings');
 if(touch)await press('uk-resume');else await page.keyboard.press('Escape');
 await status('');

 if(!touch){
  await page.evaluate(()=>{
   const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
   gpState.nextProbe=0;
   window.padPress=i=>{
    g.buttons[i].pressed=true;pollGamepad(performance.now());
    g.buttons[i].pressed=false;pollGamepad(performance.now())
   };
   pollGamepad(performance.now())
  });
  const pad=i=>page.evaluate(i=>padPress(i),i);
  await pad(9);await status('pause','root');
  for(let i=0;i<8&&await focus()!=='pview-settings';i++)await pad(13);
  assert.equal(await focus(),'pview-settings');
  await pad(0);await status('pause','settings');await shot('gamepad');
  await pad(15);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'musicVolume');
  const music=await page.evaluate(()=>audioSettings.music);
  await pad(15);
  assert.ok(await page.evaluate(()=>audioSettings.music)>music);
  await pad(14);
  assert.equal(await page.evaluate(()=>audioSettings.music),music);
  await pad(1);await status('pause','root');
  assert.equal(await focus(),'pview-settings');
  await pad(1);await status('');
  await page.evaluate(()=>{delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(performance.now())})
 }

 // No shortcut to camp or progress writes while choosing a route, handling a challenge or editing.
 await fresh();
 await page.evaluate(()=>{startAbyss();for(const e of enemies)e.delay=60});
 await pause();await shot('challenge');
 assert.ok(await button('save').isDisabled());
 assert.ok(await button('quitabyss').isVisible());
 assert.equal(await button('retreat').count(),0);
 const frozen=await page.evaluate(()=>[abyss.elapsed,localStorage.getItem(SAVE_KEY)]);
 await settings();await press('uk-storage');await shot('suspended');
 for(const key of ['export','import'])assert.ok(await button(key).isDisabled(),key);
 await page.keyboard.press('Escape');await status('pause','root');
 assert.deepEqual(await page.evaluate(()=>[abyss.elapsed,localStorage.getItem(SAVE_KEY)]),frozen);
 await press('quitabyss');await status('abyssEnd');await press('back');await status('');

 await fresh();
 await page.evaluate(()=>{
  exMapPrepare({size:'small',form:'river',seed:340651});startExpedition();
  check(exActive()&&insert(exCargoMark(loot('ore',0,2),'search',1)),'expedition');
  for(const e of enemies)e.delay=60
 });
 await pause();await shot('expedition');
 const time=await page.evaluate(()=>elapsed);
 await settings();await page.keyboard.press('Escape');await status('pause','root');
 assert.equal(await page.evaluate(()=>elapsed),time);
 await press('retreat');await status('retreat');
 assert.match(await box.innerText(),/标记出口/);
 assert.ok(await page.evaluate(()=>!home&&exActive()&&!exProfile.last));
 await page.keyboard.press('Escape');await status('pause','root');
 assert.equal(await page.evaluate(()=>elapsed),time);
 await press('retreat');await press('back');await status('pause','root');
 assert.equal(await page.evaluate(()=>elapsed),time);
 await press('back');await status('');
 // The same guide opened directly in the field returns to the field.
 await page.evaluate(()=>panel('retreat'));await press('back');await status('');
 await page.evaluate(()=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('quota');return write.call(this,k,v)};
  try{lastHit='霜冕女王';p.hp=0;endRun(false)}finally{Storage.prototype.setItem=write}
  check(exRetry&&modal==='summary','expected blocked report')
 });
 const layer=page.locator('#b35Death');
 if(await layer.count())await layer.dispatchEvent('pointerdown');
 await shot('retry');await page.keyboard.press('Escape');await status('summary');
 assert.ok(await button('ex-download').isVisible());
 assert.equal(await button('ex-again').count(),0);
 const result=()=>page.evaluate(()=>[exProfile.last.id,chronicle.deaths,exProfile.last.held.length,campGold()]);
 const first=await result();
 await press('ex-retry');
 assert.equal(await page.evaluate(()=>exRetry),false);
 assert.deepEqual(await result(),first);

 // Write a second valid snapshot in a second same-origin document to trigger a real storage event.
 await fresh();await pause();
 await page.evaluate(()=>{
  const frame=document.createElement('iframe');frame.hidden=true;document.body.append(frame);
  const other=JSON.parse(localStorage.getItem(SAVE_KEY));other.chronicle.runs+=12;
  window.expectedOther=JSON.stringify(other);
  frame.contentWindow.localStorage.setItem(SAVE_KEY,expectedOther);frame.remove()
 });
 await page.waitForFunction(()=>!readyToSave&&saveError);
 await status('pause','root');await shot('conflict');
 assert.match(await box.innerText(),/已停止保存/);
 assert.ok(await button('save').isDisabled());
 await press('uk-sync');await shot('sync');
 assert.match(await box.innerText(),/刷新/);
 await press('uk-dismiss');await status('pause','root');
 assert.ok(await page.evaluate(()=>!saveGame()&&localStorage.getItem(SAVE_KEY)===expectedOther));
 console.log('U2-K',device,{settings:true,gamepad:!touch,rebind:!touch,layout:'drag, cancel, save',suspended:true,settlement:'once',conflict:'other preserved'})
},{touch:device!=='desktop'});
