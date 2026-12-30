// Run from SDC-pages. The fixture supplies a seeded map, isolated origin and browser.
// check-iteration-b-input.mjs also drives native mouse, keyboard and Chromium touch.
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';

await isolated(async page=>{
 // Reload once under a paused clock so only explicit heroStep advances combat.
 await page.clock.install({time:Date.UTC(2026,0,1)});
 await page.clock.pauseAt(Date.UTC(2026,0,1,0,0,1));
 await page.reload();
 const results=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;modal='';
  exMapPrepare({size:'medium',seed:340717});startExpedition();
  phase='play';modal='';el('veil').hidden=true;
  const cases=[];
  const test=(ok,label)=>cases.push([label,!!ok]);
  const button=(k,type,id)=>slots[k].dispatchEvent(new PointerEvent(type,
   {pointerId:id,pointerType:'touch',button:0,bubbles:true,cancelable:true}));
  const key=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  const pad=(...pressed)=>{
   const list=pressed[0]===null?[]:[{connected:true,index:0,axes:[0,0],
    buttons:Array.from({length:18},(_,i)=>({pressed:pressed.includes(i)}))}];
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>list});
   gpState.nextProbe=0;pollGamepad(performance.now())
  };
  const tick=(n=1)=>{for(let i=0;i<n;i++)heroStep(1/120)};
  function equip(w='axe',b='A'){
   pad();resetInput();p.gear.fill(null);p.gear[0]=loot(w,0);
   career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]=b;
   trip.flags={};enemies=[];gmMode=false;
   Object.assign(p,{act:null,st:100,cd:{},exhaust:false,combo:0,link:0,wait:60});
  }

  equip();pad(3);
  const input=combatInputs.get('heavy');
  test(input.edge==='press'&&input.sources.size===1,'first physical control starts one press');
  tick(34);
  test(input.edge==='hold'&&p.act?.charging&&heavyHeld(),'pad charging before disconnect');
  pad(null);tick();
  test(input.edge==='cancel'&&input.reason==='disconnect'&&!p.act&&!heavyHeld()&&!buffer,'missing pad interrupts instead of releasing a strike');
  pad(3);tick();test(!p.act,'reconnect with Y down does not start a second attack');
  pad();pad(3);tick();test(p.act?.charging,'new Y press after reconnect');
  const lost=new Event('gamepaddisconnected');
  Object.defineProperty(lost,'gamepad',{value:{index:0}});
  window.dispatchEvent(lost);
  test(!p.act&&!heavyHeld(),'disconnect event cancels before next poll');

  equip();key('KeyK',true);tick(18);
  const charging=p.act;
  button('heavy','pointerdown',41);pad(3);
  test(!buffer&&charging?.charging&&input.sources.size===3,'overlapping controls do not rebuffer');
  key('KeyK',false);pad(null);tick();
  test(p.act===charging&&charging.charging&&heavyHeld(),'touch keeps holding after keyup and pad disconnect');
  button('heavy','pointerup',41);button('heavy','lostpointercapture',41);tick();
  test(input.edge==='release'&&!heavyHeld()&&p.act===charging&&!charging.charging,'normal final release survives subsequent capture loss');

  equip();button('heavy','pointerdown',20);button('heavy','pointercancel',20);tick();
  test(!buffer&&!p.act&&p.st===100,'cancel before first frame clears buffered input');
  button('heavy','pointerdown',22);tick();button('heavy','pointerdown',23);
  button('heavy','pointercancel',22);tick();
  test(p.act?.charging&&heavyHeld(),'partial touch cancel keeps other finger');
  button('heavy','lostpointercapture',23);tick();
  test(input.reason==='lostpointercapture'&&!buffer&&!p.act&&!heavyHeld(),'last touch capture loss aborts');
  button('light','pointerdown',1);button('light','pointerdown',2);button('light','pointerup',1);
  test(held.has('light'),'second finger keeps light attack');
  button('light','pointercancel',2);tick();
  test(!held.has('light')&&!buffer&&!p.act,'cancelled light cannot leak out of buffer');

  equip();key('KeyK',true);tick(29);
  const first=p.act;
  key('KeyK',false);key('KeyK',true);tick();
  test(p.act===first&&!first.charging&&heavyHeld(),'release and re-press in one frame closes old hold');
  key('KeyK',false);
  equip();key('KeyK',true);tick(24);
  const original=p.act;
  p.st=0;key('Space',true);key('Space',false);tick();
  test(p.act===original&&p.act.charging&&heavyHeld(),'failed roll preserves hold');
  p.st=80;key('Space',true);key('Space',false);tick();
  test(input.edge==='consume'&&p.act?.k==='roll'&&!heavyHeld(),'successful roll consumes hold');
  tick(90);test(!p.act,'no restart from consumed input');
  key('KeyK',false);

  equip('spear','B');key('KeyK',true);button('heavy','pointerdown',24);pad(3);tick(42);
  const wind=p.act;
  test(wind?.spearPhase==='hold'&&input.sources.size===3,'spear combines keyboard, touch, pad');
  button('heavy','pointercancel',24);key('KeyK',false);tick(24);
  test(wind===p.act&&wind.spearPhase==='hold'&&heavyHeld(),'spear still held by gamepad');
  pad();tick();test(wind.spearPhase==='finish'&&!wind.hit,'spear sweeps on last release');
  tick(60);test(!p.act&&wind.hit,'spear completes once');
  equip('spear','B');pad(3);tick(35);pad(null);tick(80);
  test(!p.act&&!heavyHeld()&&!buffer,'spear disconnected during hold');
  equip('spear','B');p.st=10;pad(3);tick(60);pad(3);tick(120);
  test(!p.act&&!heavyHeld()&&!buffer,'exhaustion blocks held gamepad even after regen');
  pad();p.st=65;pad(3);tick(36);test(p.act?.spearPhase==='hold','new pad edge after exhaustion');
  equip('spear','B');button('heavy','pointerdown',25);tick(37);
  const cancelled=p.act;
  button('heavy','lostpointercapture',25);tick(100);
  test(!p.act&&cancelled.spearPhase==='hold'&&!heavyHeld(),'touch loss cannot sweep');
  equip('spear','B');key('KeyK',true);key('KeyK',false);tick(56);
  const tapped=p.act;
  key('KeyK',true);tick(50);
  test(tapped?.hit&&p.act!==tapped&&p.act?.spearPhase==='hold','new press during recovery survives');
  key('KeyK',false);

  equip('sabre','B');pad(3);tick(3);
  test(p.act?.spin&&!p.act.hit,'spin pending before disconnect');
  pad(null);tick();
  test(!p.act&&!heavyHeld()&&!buffer,'lost pad aborts held spin before first beat');
  equip('sabre','B');pad(3);tick(4);pad(3,0);tick();pad(3);tick(100);
  test(!p.act&&!heavyHeld(),'cancelled spin cannot repeat on held pad');
  equip('sword');key('KeyK',true);tick();button('heavy','pointerdown',3);
  test(!buffer,'second source does not queue another sword heavy');
  p.wait=60;key('KeyK',false);button('heavy','pointerup',3);tick(140);
  test(!p.act&&Math.abs(p.st-84.96)<.001,'one logical heavy attack paid once');

  equip();p.st=0;
  const star=p.act={k:'star',a:0,age:.37,total:1,hit:true};
  key('KeyK',true);tick();
  test(p.act===star,'failed heavy does not cancel star');
  key('KeyK',false);key('KeyC',true);tick();
  test(p.act===star&&!p.guard,'unavailable guard does not cancel star');
  p.exhaust=false;p.st=100;tick();
  test(!p.act&&p.guard,'valid guard can cancel star');

  equip();button('heavy','pointerdown',75);key('KeyK',true);pad(3);tick();
  window.dispatchEvent(new Event('blur'));
  test(input.reason==='blur'&&modal==='pause'&&!p.act&&!heavyHeld()&&!held.size&&!keys.size&&!buffer,'focus loss clears all sources');
  leavePanel();pad(3);tick();test(!p.act,'no held pad restart after pause');
  equip();render();hud();
  return cases
 });
 console.table(results.map(([scenario,ok])=>({scenario,ok})));
 assert.deepEqual(results.filter(([,ok])=>!ok),[]);

 const point=await page.evaluate(()=>{
  const r=stage.getBoundingClientRect();
  return [r.left+r.width*.68,r.top+r.height*.52];
 });
 await page.mouse.move(...point);
 await page.keyboard.down('k');
 await page.evaluate(()=>heroStep(1/60));
 await page.mouse.down({button:'right'});
 assert(await page.evaluate(()=>p.act?.charging&&!buffer&&combatInputs.get('heavy').sources.size===2),'mouse joins keyboard hold');
 await page.keyboard.up('k');
 assert(await page.evaluate(()=>{heroStep(1/60);return p.act?.charging&&heavyHeld()}),'keyboard release with mouse still held');
 await page.mouse.up({button:'right'});
 assert(await page.evaluate(()=>{
  heroStep(1/60);
  return p.act?.k==='heavy'&&!p.act.charging&&!heavyHeld()&&combatInputs.get('heavy').edge==='release';
 }),'last mouse release commits exactly one strike');
 console.log('Native K + right mouse button, partial release, final release OK');
});
