// Run from SDC-pages with playwright-core on NODE_PATH and a local Chrome or Edge.
// Offline, isolated browsers. Desktop uses actual keyboard and mouse events. The
// mobile profile dispatches native Chromium multitouch events, including cancel.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const root=resolve('docs'),origin='https://sdc-test.invalid';
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
   return route.fulfill({path})
  });
  await page.clock.install({time:Date.UTC(2026,0,1)});
  await page.clock.pauseAt(Date.UTC(2026,0,1,0,0,1));
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal='';home=true;
   p.gear.fill(null);p.gear[0]=loot('axe',0,1,0);
   // Both the aim point and sparring target are to the right. A v3 east
   // entry would put the mouse behind the hero, with the foe against the edge.
   const map=exMapPrepare({size:'medium',seed:340717});
   map.entryIndex=exProfile.map.entryIndex=map.entries.findIndex(a=>a.x<W/2);
   startExpedition();enemies=[];phase='play';modal='';el('veil').hidden=true;render();hud();
  });
  const cdp=await page.context().newCDPSession(page);
  const position=async k=>page.evaluate(k=>{
   const box=(k==='stage'?stage:slots[k]).getBoundingClientRect();
   const x=box.left+box.width*(k==='stage'?.68:.5),y=box.top+box.height*(k==='stage'?.52:.5);
   return {x,y,pad:document.elementFromPoint(x,y)?.closest('button')?.dataset.pad};
  },k);
  const mouse=await position('stage'),heavy=await position('heavy'),roll=await position('roll');
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:touchPoints.map(({x,y},i)=>({x,y,id:i+1}))});
  const down=()=>touch?send('touchStart',[heavy]):page.mouse.down({button:'right'});
  const up=()=>touch?send('touchEnd',[]):page.mouse.up({button:'right'});
  await page.mouse.move(mouse.x,mouse.y);
  const reset=()=>page.evaluate(()=>{
   resetHero(route.entry.x,route.entry.y);p.cd={};p.face=1;updateZone();
   enemies=[];const e=spawn('bone',p.x+48,p.y);e.hp=e.max=1e5;
   render();hud()
  });
  // Advance only the player's combat clock so the target stays put. Browser
  // events, action buffering, weapon strikes, rendering and HUD remain live.
  const advance=seconds=>page.evaluate(seconds=>{
   const hz=mobile?60:120;
   for(let i=0;i<Math.round(seconds*hz);i++)heroStep(1/hz);
   render();hud();
   const a=p.act,e=enemies[0];
   return {k:a?.k,held:heavyHeld(),charging:!!a?.charging,progress:a?.charge||0,full:!!a?.chargeFull,
    time:a?.chargeTime||0,armored:!!a?.armored,damage:e.max-e.hp,shred:e.shred||0}
  },seconds);
  assert.equal(heavy.pad,'heavy');assert.equal(roll.pad,'roll');
  assert.equal(await page.evaluate(()=>mobile),touch);
  // Also exercise the real requestAnimationFrame loop with a held button.
  await reset();await page.evaluate(()=>{enemies=[]});
  await down();await page.clock.runFor(500);
  const during=await page.evaluate(()=>[heavyHeld(),p.act?.charging,p.act?.armored,p.act?.charge]);
  assert(during[0]&&during[1]&&during[2]&&during[3]>0&&during[3]<1,'in-frame charge');
  await up();await page.clock.runFor(100);
  assert(await page.evaluate(()=>!p.act?.charging&&!heavyHeld()),'in-frame release');
  await reset();
  const idle=await advance(.5);
  assert(!idle.held&&!idle.k&&!idle.damage,'no unintended attack without input');
  await down();
  if(touch)await send('touchMove',[{x:heavy.x-135,y:heavy.y-80}]);
  else{
   await page.keyboard.press('w');await page.keyboard.up('k');
   await page.mouse.move(mouse.x+12,mouse.y-10);
  }
  const wind=await advance(.2),middle=await advance(.3),full=await advance(.2);
  assert(wind.held&&wind.charging&&!wind.armored&&wind.progress===0,'wind-up');
  assert(middle.armored&&middle.charging&&Math.abs(middle.progress-.5)<.1,'mid charge');
  assert(full.charging&&full.armored&&full.full&&full.progress===1&&!full.damage,'full charge before release');
  const reduced=await page.evaluate(()=>{
   p.inv=0;
   const hp=p.hp;
   hurt(40,0,enemies[0]);
   return p.act?.charging&&p.vx===0&&p.vy===0&&hp-p.hp===Math.round(40*.75*(1-stat('armor')))
  });
  assert(reduced,'held axe reduces damage by 25% and prevents knockback');
  await up();
  const smash=await advance(1);
  assert(!smash.held&&!smash.charging&&smash.damage>0&&smash.shred===5,'full damage and 5 s shred');
  await reset();await down();await up();
  const tap=await advance(1);
  assert(tap.damage>0&&!tap.shred&&!tap.charging,'buffered quick tap');
  await reset();await down();await advance(.5);
  if(touch)await send('touchStart',[heavy,roll]);else await page.keyboard.press('Space');
  const cancel=await advance(.05);
  assert.equal(cancel.k,'roll','dodge interrupted charge');
  // Keep the original button physically down past dodge recovery.
  const after=await advance(1.25);
  assert(!after.k&&!after.held&&!after.damage,'no unintended restart after roll');
  await up();
  await reset();await down();
  assert((await advance(.85)).charging,'no auto release before 0.90s');
  assert(!(await advance(.10)).charging,'auto release at 0.90s');
  const automatic=await advance(1);
  assert(!automatic.charging&&!automatic.held&&automatic.damage>0&&automatic.shred===5,'auto release once');
  await up();
  await reset();await down();await advance(.4);
  if(touch){
   await send('touchCancel',[]);
   const interrupted=await advance(1);
   assert(!interrupted.k&&!interrupted.damage&&!interrupted.held,'touch cancellation');
  }else{
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
   assert(await page.evaluate(()=>modal==='pause'&&!p.act&&!heavyHeld()),'lost focus');
   await up();await page.evaluate(()=>leavePanel());
   await reset();await page.evaluate(()=>layout.KeyK='KeyI');
   await page.keyboard.down('i');assert((await advance(.5)).armored,'remapped keyboard hold');
   await page.keyboard.up('i');assert(!(await advance(.1)).charging,'remapped keyboard release');
   await reset();
   const pad=async pressed=>page.evaluate(pressed=>{
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[
     {index:0,connected:true,buttons:Array.from({length:18},(_,i)=>({pressed:pressed.includes(i)})),axes:[0,0]}]});
    gpState.nextProbe=0;pollGamepad(performance.now())
   },pressed);
   await pad([3]);assert((await advance(.5)).armored,'gamepad heavy');
   await pad([3,0]);assert.equal((await advance(.05)).k,'roll','gamepad dodge');
   await pad([3]);assert(!(await advance(1)).k,'gamepad must release after dodge');
   await pad([]);await pad([3]);assert((await advance(.5)).charging,'gamepad rearmed');
   await pad([]);assert(!(await advance(.05)).charging,'gamepad released');
  }
  await reset();await page.evaluate(()=>{p.gear[0]=loot('sword',0)});
  await down();
  const sword=await advance(.1);
  assert(sword.k==='heavy'&&!sword.charging,'ordinary heavy attacks retain their timing');
  await up();
  await reset();await page.evaluate(()=>{
   p.gear[0]=loot('axe',0);career.weaponXp.axe=120;career.weaponBranches.axe='B';
  });
  await down();await advance(.1);
  assert(await page.evaluate(()=>p.act?.twin&&!p.act.charging),'branch B bypasses charging');
  await up();
  assert.deepEqual(errors,[]);
  console.log(touch?'mobile touch':'mouse, keyboard and simulated gamepad',
   {progress:[wind.progress,middle.progress,full.progress],reduced,shred:smash.shred,roll:cancel.k,auto:automatic.damage>0,errors:errors.length});
  await page.close();
 }
}finally{await browser.close()}
