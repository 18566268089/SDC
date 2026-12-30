// Run with playwright-core on NODE_PATH. Set SDC_INTERIOR_EVIDENCE to an
// output directory for an optional live-input clip and machine-readable log.
import {isolated} from './expedition-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.env.SDC_INTERIOR_EVIDENCE;
if(dir)mkdirSync(dir,{recursive:true});
await isolated(async page=>{
 const report=await page.evaluate(record=>{
  const trial={river:true,seed:340602},large={size:'large',seed:341899,form:'lake'};
  const log={trial,large,turns:0,steps:0,rooms:[],combat:[],passes:[]};
  function start(opts){
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
   modeChoice=0;unlockedWorldTier=worldTierChoice=0;
   exMapPrepare(opts);startExpedition();begin();return route.exMap
  }
  const at=(x,y)=>({x,y}),place=q=>{visit(q);p.foot=at(p.x,p.y);uncover()};
  const stepHero=()=>{hitstop=0;heroStep(1/60);stepPlayerProjectiles(1/60)};
  const ticks=(n,f=stepHero)=>{for(let i=0;i<n;i++)f()};
  function walk(q){
   const before=at(p.x,p.y);
   for(let n=0;n<180&&range(p,q)>3;n++){
    const a=dir(p,q);stick.x=Math.cos(a);stick.y=Math.sin(a);
    const prev=at(p.x,p.y);stepHero();
    ensure(range(p,prev)<7,'unexpected jump');log.steps++
   }
   stick.x=stick.y=0;uncover();
   ensure(range(p,q)<4,'blocked '+JSON.stringify([before,q,p.x,p.y]))
  }
  // Use the live nav grid, guard roster, floor heights and collision circles.
  // The player is placed at the start of each short route, then walks it.
  let m=start(large);
  const patrols=enemies.filter(e=>e.exRole==='patrol');
  ensure(patrols.length>=9,'missing patrols');
  for(const e of patrols){
   const z=zoneAt(e.x,e.y),r=e.exPatrol;
   let turns=0,still=0;
   for(let i=0;i<1800&&turns<2;i++){
    const prev=at(e.x,e.y),out=r.out,wait=r.wait;
    enemyStep(e,1/60);
    ensure(zoneAt(e.x,e.y)===z&&combatSight(prev,e)&&range(e,prev)<6,'patrol crossing '+e.type);
    if(out!==r.out){turns++;log.turns++}
    if(wait>0&&turns===1){ensure(range(prev,e)===0,'waiting patrol moved');still++}
   }
   ensure(turns===2&&still>=60*exCfg('map').patrol.turn-1,'no return '+e.type)
  }
  log.patrols=patrols.length;
  const moon=()=>[events.filter(q=>q.exMapMoon).length,enemies.filter(e=>e.exMapMoon).length];
  const reload=()=>{restoreProgress(replay());leavePanel();m=route.exMap};
  exMapTick(exCfg('map').sizes.large.stages[1]-.01);reload();
  ensure(!m.moon&&!moon().some(Boolean),'premature blood moon');
  exMapTick(.02);const count=moon();reload();exMapTick(300);reload();
  const cfg=exCfg('map').moon;
  ensure(m.moon&&count[0]===1&&count[1]===cfg.elite+cfg.escorts&&String(moon())===String(count),'duplicate moon');
  log.moon=count;
  const room=()=>m.mine?exMineInside(m.mine,p.x,p.y):exPlotInside(m.plots,p.x,p.y);
  function enter(tag,routePoints,outside=false){
   const b=chests.find(c=>c.exPlace===tag);
   place(routePoints[0]);ensure(!room(),'start indoors '+tag);
   const ground={x:b.x,y:b.y,k:'coin',age:1,wait:0,value:1};
   drops.push(ground);
   if(!outside){
    ensure(!exTrialVisible(b)&&!exSearchNear(b),'visible early '+tag);
    ensure(!exTrialVisible(ground)&&!exTrialReach(ground)&&!nearbyGroundDrops().includes(ground),'outside pickup '+tag)
   }
   for(const q of routePoints.slice(1))walk(q);
   walk(b);render();
   ensure(room()===(outside?'':tag)&&exSearchNear(b),'cannot search '+tag);
   ensure(exTrialVisible(ground)&&exTrialReach(ground)&&nearbyGroundDrops().includes(ground),'inaccessible drop '+tag);
   drops.splice(drops.indexOf(ground),1);
   const before=b.items.length;
   for(const q of [...routePoints].reverse())walk(q);
   ensure(!room()&&b.items.length===before,'exit changed item count '+tag);
   log.rooms.push({tag,outside,items:before})
  }
  for(const s of m.plots.structures.filter(s=>s.style!=='annex')){
   const micro=s.style==='micro',d=m.plots.doors.find(q=>q.tag===s.tag);
   enter(s.tag,[at(d.x,d.y+40),d,...(micro?[]:[at(d.x,s.aisle)])],micro)
  }
  function equip(w,q){
   enemies=[];fx=[];resetInput();clearPlayerProjectiles();mouse.aim=false;
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   p.gear[0]=loot(w,0);resetWeaponState();place(q);
   Object.assign(p,{hp:110,st:stamina(),act:null,guard:false,inv:0,exhaust:false,face:1,combo:0,cd:{},vx:0,vy:0})
  }
  // Same target, distance and equipment on both sides of the door jamb.
  // Only the target AI is frozen. Contact, charge, movement and missiles tick.
  function compare(label,gate,wall,angle){
   const outcomes={label};
   for(const w of ['sword','axe','spear','moonBow']){
    const d=({sword:50,axe:52,spear:84,moonBow:96})[w];
    const results=[];
    for(const pivot of [gate,wall]){
     const start=ahead(pivot,angle,-d/2),target=ahead(pivot,angle,d/2);
     equip(w,start);
     const e=Object.assign(spawn('bone',target.x,target.y),{hp:1e5,max:1e5,delay:0,r:6,alive:true,stun:45,speed:0});
     const open=pivot===gate;
     ensure(combatSight(p,e)===open,'line mismatch '+label+'/'+w);
     if(w==='axe')keys.add('KeyK');
     setAttack(w==='axe'?'heavy':'light',angle);
     const act=p.act;
     ensure(act?.weapon===w,'incorrect equipment '+w);
     ticks(160,()=>{stepHero();if(act.chargeFull)keys.delete('KeyK')});
     ensure(w!=='axe'||act.chargeFull,'axe failed to charge');
     const dmg=e.max-e.hp;results.push(dmg);
     ensure(open?dmg>0:dmg===0,'weapon mismatch '+JSON.stringify([label,w,open,dmg,start,target,p.x,p.y]))
    }
    outcomes[w]=results
   }
   log.combat.push(outcomes)
  }
  for(const s of m.plots.structures.filter(s=>['large','special'].includes(s.style))){
   compare(s.tag,at(s.entry,s.y),at(s.x+98,s.y),-PI/2)
  }
  m=start(trial);
  const door=name=>m.mine.doors.find(q=>q.tag===name);
  const side=door('side'),front=door('front'),homeDoor=door('home'),store=m.mine.structures.find(s=>s.tag==='warehouse');
  enter('home',[at(homeDoor.x,homeDoor.y+40),homeDoor,at(homeDoor.x,322)]);
  enter('warehouse',[at(side.x,side.y+40),side,at(side.x,store.aisle)]);
  enter('warehouse',[at(front.x-40,front.y),front,at(side.x,store.aisle)]);
  const sentry=enemies.find(e=>e.exRole==='guard'&&range(e,m.mine.guard)<5);
  ensure(sentry,'missing mine guard');
  const watch=(e,q)=>{place(q);ticks(10,()=>enemyStep(e,1/60));return !!e.aggro};
  ensure(!watch(sentry,ahead(sentry,0,116))&&watch(sentry,ahead(sentry,PI,104)),'guard facing');
  // Move the same live guard to the warehouse. A blind corner must not alert
  // it, then the open threshold must allow both detection and pursuit.
  function guardPoint(x,y){
   Object.assign(sentry,{x,y,home:at(x,y),aggro:false,returning:false,exHeading:-PI/2,wait:0})
  }
  guardPoint(side.x-73,side.y+30);
  ensure(!watch(sentry,at(side.x-73,side.y-30)),'alert through wall');
  guardPoint(side.x,side.y+30);
  ensure(watch(sentry,at(side.x,side.y-45)),'cannot see door');
  let closest=sentry.y;
  ticks(300,()=>{enemyStep(sentry,1/60);closest=Math.min(closest,sentry.y)});
  ensure(closest<side.y,'guard stuck outside '+JSON.stringify([sentry.type,sentry.x,sentry.y,sentry.aggro,sentry.cast,sentry.reach,closest,p.x,p.y,p.hp]));
  log.guard={type:sentry.type,entry:Math.round(side.y-sentry.y)};
  compare('front',front,at(front.x,front.y+49),0);
  compare('side',side,at(side.x-73,side.y),-PI/2);
  const centre=m.mine.origin;
  equip('sword',ahead(centre,PI,68));
  for(let i=1;i<=12;i++)walk(ahead(centre,PI+i*PI/12,68));
  ensure(p.x>centre.x+60,'cannot circle');
  equip('spear',ahead(centre,0,46));walk(ahead(centre,0,101));
  equip('moonBow',ahead(centre,0,103));walk(at(centre.x+103,centre.y-45));
  log.yard=true;
  for(const q of m.passes){
   equip('sword',at(q.left-35,q.y));stick.x=1;press('roll');stepHero();stick.x=0;
   ensure(p.act?.k==='roll','roll unavailable');
   ticks(45);ensure(p.x>q.left&&dry(tileAt(p.x,p.y)),'bridge roll '+q.kind);
   const x=p.x;hurt(2,PI,null);ticks(30);
   ensure(p.x<x&&dry(tileAt(p.x,p.y)),'knockback '+q.kind);
   log.passes.push({kind:q.kind,knockback:x-p.x})
  }
  if(record){
   // A separate staged practice reel, using the actual mine floor and
   // weapon animations. One stationary target per cut for easy comparison.
   const frames=[];
   function film(n,advance=()=>{}){
    for(let i=0;i<n;i++){
     advance();step(1/60);
     if(i%6===0){render();frames.push(c.canvas.toDataURL('image/jpeg',.92).split(',')[1])}
    }
   }
   for(const w of ['sword','axe','spear','moonBow']){
    const d=({sword:50,axe:56,spear:55,moonBow:117})[w];
    equip(w,ahead(centre,PI,d));p.face=1;
    const e=Object.assign(spawn('bone',centre.x,centre.y),{hp:1e5,max:1e5,delay:0,alive:true,stun:45,speed:0});
    if(w==='sword')film(80,()=>{
     const a=dir(centre,p)+PI/2;
     stick.x=Math.cos(a);stick.y=Math.sin(a)
    });
    if(w==='spear'||w==='moonBow')film(18,()=>{
     stick.x=w==='spear'?-1:0;stick.y=w==='moonBow'?1:0
    });
    stick.x=stick.y=0;p.face=e.x>p.x?1:-1;
    if(w==='axe')keys.add('KeyK');
    setAttack(w==='axe'?'heavy':'light',dir(p,e));
    const act=p.act;
    film(w==='axe'?130:66,()=>{if(act.chargeFull)keys.delete('KeyK')});
    ensure(e.hp<e.max,'staged shot missed '+w)
   }
   log.frames=frames
  }
  return log
 },!!dir);
 if(report.frames){
  await encode(page,report.frames,'mine-yard.webm');
  report.yardFrames=report.frames.length;delete report.frames
 }
 console.log(JSON.stringify(report));
 if(dir)writeFileSync(join(dir,'interiors.json'),JSON.stringify(report,null,2)+'\n')
});

function scene(){
 let seed=528648;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
 modeChoice=0;unlockedWorldTier=worldTierChoice=0;
 exMapPrepare({river:true,seed:340602,entryIndex:2});startExpedition();begin();
 const {doors,structures}=route.exMap.mine;
 const side=doors.find(q=>q.tag==='side'),front=doors.find(q=>q.tag==='front');
 const aisle=structures.find(q=>q.tag==='warehouse').aisle;
 const box=()=>chests.find(b=>b.exPlace==='warehouse');
 const room=()=>exMineInside(route.exMap.mine,p.x,p.y);
 const start={x:side.x,y:side.y+55},corner={x:side.x,y:aisle},west={x:front.x-12,y:front.y};
 visit(start);p.foot={...start};uncover();render();hud();
 const paths={south:[corner,box()],out:[corner,west],back:[corner,box()],leave:[corner,start]};
 let path=[];
 function run(op){
  if(op){path=[...paths[op]];if(op==='back'||op==='out')keys.add('ShiftLeft')}
  for(let i=0;i<12;i++){
   while(path.length&&range(p,path[0])<=4)path.shift();
   if(!path.length)keys.delete('ShiftLeft');
   const angle=path.length?dir(p,path[0]):0;
   stick.x=path.length?Math.cos(angle):0;stick.y=path.length?Math.sin(angle):0;step(1/120)
  }
  render();hud();
  ensure(!home&&!modal&&p.hp>0,'interrupted route '+modal);
  return {busy:path.length>0,room:room(),hp:p.hp,clock:route.exMap.clock,x:p.x,y:p.y,search:exSearchState===box(),revealed:box().revealed,done:box().searched}
 }
 window.interiorTest={paths,run,box,room}
}

async function encode(page,frames,name='mine-doors.webm'){
 const recorder=await page.context().browser().newPage();
 const encoded=await recorder.evaluate(async frames=>{
  const canvas=Object.assign(document.createElement('canvas'),{width:1280,height:720});
  const ctx=canvas.getContext('2d'),stream=canvas.captureStream(0),track=stream.getVideoTracks()[0];
  const media=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3200000});
  const chunks=[];
  media.ondataavailable=e=>chunks.push(e.data);
  const done=new Promise(resolve=>media.onstop=()=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result.split(',')[1]);
   reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
  });
  media.start();
  for(const data of frames){
   const start=performance.now(),image=new Image();
   image.src='data:image/jpeg;base64,'+data;await image.decode();
   ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,1280,720);track.requestFrame();
   await new Promise(r=>setTimeout(r,Math.max(20,100+start-performance.now())))
  }
  media.stop();return done
 },frames);
 await recorder.close();
 writeFileSync(join(dir,name),Buffer.from(encoded,'base64'))
}

// Independent scene so the combat fixtures and their RNG cannot affect loot.
// Only replace automatic frame scheduling. Each recorded frame advances by
// twelve normal desktop physics ticks. No pauses, enemy edits or GM commands.
await isolated(async page=>{
 await page.evaluate(()=>{
  const request=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>f===frame?0:request(f)
 });
 await page.waitForTimeout(90);
 await page.evaluate(scene);
 const frames=[],log={seed:340602,entryIndex:2};
 const capture=async()=>{
  if(dir)frames.push((await page.screenshot({type:'jpeg',quality:84})).toString('base64'))
 };
 const until=async(op,finished,limit=100)=>{
  for(let i=0;i<limit;i++){
   const r=await page.evaluate(name=>interiorTest.run(name),i===0?op:null);
   await capture();
   if(finished(r))return r
  }
  throw Error('live walk timeout '+op)
 };
 const stop=r=>!r.busy;
 const open=async()=>page.evaluate(()=>{
  useNearby();ensure(exSearchState===interiorTest.box(),'live open');render();hud()
 });
 const still=async name=>{
  if(dir)await page.screenshot({path:join(dir,'mine-'+name+'.png')})
 };
 await still('side');
 log.entry=await until('south',stop);
 await open();
 log.search=await until(null,r=>r.revealed===1);
 await still('scan');
 await page.locator('#exScanBag').click({timeout:2000});
 const known=page.locator('#exScanGrid .exScanTile.known').first();
 const cell=page.locator('#exScanBagGrid .cell').last();
 const point=async target=>{const b=await target.boundingBox({timeout:1800});return [b.x+b.width/2,b.y+b.height/2]};
 const first=await page.evaluate(()=>interiorTest.box().items.find(o=>o.known).id);
 await page.mouse.move(...await point(known));await page.mouse.down();
 await page.mouse.move(...await point(cell),{steps:5});await page.mouse.up();
 const progress=await page.evaluate(id=>{
  const b=interiorTest.box();
  ensure(!b.items.some(o=>o.id===id)&&p.bag.some(o=>o.id===id)&&b.items.length>0,'partial drag');
  return exSearchNext(b).progress
 },first);
 log.front=await until('out',stop);
 await still('front');
 await page.evaluate(progress=>{
  const {room,box}=interiorTest;
  ensure(!room()&&!exSearchState&&progress>0&&exSearchNext(box()).progress===progress,'lost progress')
 },progress);
 log.back=await until('back',stop);
 log.resume=await page.evaluate(({progress,first})=>{
  const {room,box}=interiorTest;
  ensure(saveGame({forceDisk:true,verify:true}),'save failed');
  restoreProgress(decodeProgress(localStorage.getItem(SAVE_KEY)));leavePanel();begin();
  ensure(room()==='warehouse'&&exSearchNext(box()).progress===progress&&p.bag.some(o=>o.id===first),'save changed items');
  return {progress,first,searched:trip.ex.searched,remaining:box().items.map(o=>o.id)}
 },{progress,first});
 await open();
 log.done=await until(null,r=>r.done,200);
 await still('revealed');
 await page.locator('#exScanAll').click({timeout:2000});
 log.exit=await until('leave',stop);
 log.again=await until('south',stop);
 await page.evaluate(before=>{
  const {box,room}=interiorTest;
  ensure(room()==='warehouse'&&!box().items.length&&trip.ex.searched===before.searched+1,'duplicate completion');
  for(const id of [...before.remaining,before.first]){
   const n=p.bag.flatMap(o=>o.exLots||[]).filter(l=>l.id===id).length;
   ensure(n===1,'lot conservation '+id+'/'+n)
  }
  exSearchBegin(box());ensure(!exSearchState&&trip.ex.searched===before.searched+1,'empty search paid again')
 },log.resume);
 console.log(JSON.stringify(log));
 if(dir){
  writeFileSync(join(dir,'mine-route.json'),JSON.stringify({...log,frames:frames.length},null,2)+'\n');
  await encode(page,frames)
 }
});
