// Exercise the real dock, save validation and next map in an isolated origin.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const results=await page.evaluate(()=>{
  const report=[];
  for(const scenario of ['spear','sabre-step','sabre-return']){
   init();pendingStoryQueue=[];dialogueState=null;
   const arena=startWeaponTrial(),w=scenario==='spear'?'spear':'sabre';
   gmMode=false;phase='play';modal='';
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]='A';
   p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);arena.reset();
   camera.x=200;camera.y=50;
   const f=trip.flags;
   function hit(k,angle){
    action(k,false,{len:angle==null?0:1,angle:angle??0});
    const a=p.act;ensure(a?.k===k,scenario+' start '+k);
    playAction(a,a.total);return a
   }
   if(w==='spear'){
    // A summoned target can have a higher index than the entire next roster.
    for(let i=0;i<34;i++)arena.foe(190);
    const last=arena.foe(88);
    hit('light');ageWeaponState(f,1);
    ensure(f.spearTarget===last.id&&!f.spearMark,'return target should outlive the mark on this floor')
   }else if(scenario==='sabre-step'){
    arena.foe(40);hit('light');const a=hit('light',PI/2);
    ensure(f.moonDance>0&&f.moonDirection&&f.moonLinks===2,'active side-step missing '+a.moonReason)
   }else{
    arena.foe(66);const a=hit('heavy',0);
    ensure(a.sabrePath?.length>1&&sabreExit(f)==='return','no path to reverse')
   }
   const count=enemies.length,lastId=f.spearTarget;
   defeat(enemies.find(q=>q.boss));dock();replay();
   ensure(trip.ex.seals===1&&exAdvance(),scenario+' failed to advance '+el('toast').textContent);
   ensure(cycle===2&&trip.ex.seals===0&&trip.ex.spent===1,'one seal per night');
   if(w==='spear')ensure(lastId>=enemies.length,'fixture must lose the prior enemy index');
   const after=trip.flags;
   for(const key of ['spearTarget','spearMark','spearPerfect','returnThrust','empowerSpear',
    'moonDance','moonDirection','moonTime','moonLinks','stepCut']){
    ensure(after[key]===undefined,scenario+' kept '+key)
   }
   ensure(!p.act&&!p.link&&!sabreRoutes.has(after)&&!sabreExit(after),'stale action or route');
   const next=replay();
   ensure(next.cycle===2&&!next.hero.act,'next-night snapshot invalid');
   report.push({scenario,from:count,to:enemies.length,cycle:next.cycle})
  }
  return report
 });
 console.log('P3/P4 transitions',results)
});

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const results=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),report=[];
  gmMode=false;phase='play';modal='';
  function setup(w,branch){
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]=branch;
   p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);arena.reset();
   camera.x=200;camera.y=50;arena.foe(40);hud()
  }
  // Use the current economy tables and real field geometry for both branches.
  for(const w of ['spear','sabre'])for(const branch of ['A','B']){
   setup(w,branch);
   const empowered=f=>w==='spear'?f.empowerSpear>3:f.moonDance===WR.sabre.cap&&!f.moonLinks;
   action('dash',false,{len:1,angle:0});
   for(let n=0;n<21;n++){hitstop=0;step(.01)}
   ensure(empowered(trip.flags)&&labels.some(l=>l.str.includes('瞬充')),w+branch+' field empowerment');
   setup(w,branch);resetDummy();
   ensure(dummyHit('dash')&&empowered(dummy),w+branch+' practice empowerment');
   dummyHit('heavy');stepDummy(.2);
   ensure(dummy.dmg>0&&!trip.flags.moonDance&&!trip.flags.empowerSpear,w+branch+' practice isolation');
   report.push(w+branch+' Q')
  }
  for(const w of ['spear','sabre']){
   setup(w,'B');
   const btn=slots.heavy,r=btn.getBoundingClientRect(),center=r.left+r.width/2;
   ensure(r.width>0&&r.height>0,'heavy control hidden');
   // Captured moves go to the original button even after the finger leaves.
   const touch=(event,x,id=127)=>btn.dispatchEvent(new PointerEvent('pointer'+event,{
    pointerId:id,pointerType:'touch',buttons:event==='up'?0:1,button:event==='move'?-1:0,
    clientX:x,clientY:r.top+r.height/2,bubbles:true,cancelable:true
   }));
   touch('down',center);heroStep(.01);
   const a=p.act;ensure(a?.weapon===w&&a.k==='heavy',w+' touch start');
   playAction(a,a.hitAt-a.age);
   const beats=()=>w==='spear'?a.spearBeat:a.beatIndex;
   ensure(beats()===1,w+' missing first contact');
   touch('move',r.left-2);
   ensure(heavyHeld(a)&&p.act===a,w+' cancelled on small drift');
   touch('down',center,128);
   touch('move',r.left-200);
   ensure(heavyHeld(a)&&p.act===a,w+' cancelled the second finger');
   const budget=p.st,life=enemies.at(-1).hp;
   touch('move',r.left-200,128);touch('up',r.left-200);touch('up',r.left-200,128);
   ensure(!p.act&&!heavyHeld()&&!buffer,w+' stale touch after slide');
   p.wait=1;heroStep(.55);
   ensure(!p.act&&p.st===budget&&enemies.at(-1).hp===life&&beats()===1,w+' extra attack after slide');
   report.push(w+' slide')
  }
  setup('sabre','A');
  controlDown('heavy','KeyK');keys.add('KeyS');heroStep(.01);keys.delete('KeyS');
  const a=p.act;
  playAction(a,a.total*.8-a.age);
  ensure(sabreExit(trip.flags)==='return','no return window');
  const paid=p.st;
  keys.add('KeyW');controlDown('light','KeyJ');keys.delete('KeyW');
  heroStep(.001);controlUp('light','KeyJ');
  const back=p.act;
  ensure(back?.sabreVariant==='return','return input not consumed');
  playAction(back,back.total);heroStep(.01);
  ensure(!p.act&&!heavyHeld()&&p.st===paid,'old heavy input charged again');
  controlUp('heavy','KeyK');controlDown('heavy','KeyK');heroStep(.01);
  ensure(p.act?.k==='heavy'&&p.st<paid,'fresh heavy input failed');
  report.push('sabre return');
  for(const w of ['spear','sabre']){
   setup(w,'B');
   const f=trip.flags;
   f.pRoot=.3;
   const starting=p.st,fee=dodgeCost()+8;
   action('roll',false,{len:0,angle:0});playAction(p.act,H.dodge*.25);
   ensure(p.act?.k==='roll'&&p.act.paid===fee&&fee>H.dodgeCost&&abs(starting-p.st-fee)<1e-8,w+' rooted roll payment');
   const raw=JSON.stringify(snapshot()),read=replay();
   ensure(read.hero.act.paid===fee,w+' failed to decode rooted roll');
   const invalid=JSON.parse(raw);invalid.hero.act.paid=H.dodgeCost+8.01;
   let rejected=false;
   try{decodeProgress(JSON.stringify(invalid))}catch{rejected=true}
   ensure(rejected,w+' over-limit roll payment accepted');
   const expected=p.st;
   restoreProgress(read);
   ensure(p.act?.k==='roll'&&p.st===expected&&p.act.paid===fee,w+' lost or duplicated payment');
   report.push(w+' rooted roll '+fee)
  }
  return report
 });
 console.log('P3/P4 inputs',results)
},true);
