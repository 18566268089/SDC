// Run from SDC-pages with playwright-core on NODE_PATH. Keep saves and network isolated.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 const origin='https://sdc-c3-ranged.invalid',root=resolve('docs');
 page.on('pageerror',e=>errors.push(e.message));
 const local=route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  return route.fulfill(url.pathname==='/favicon.ico'?{status:204}:{path})
 };
 await page.route('**/*',local);
 await page.goto(origin+'/index.html');
 const report=await page.evaluate(()=>{
  const check=(value,msg)=>{if(!value)throw Error(msg)};
  const eq=(a,b,msg)=>check(abs(a-b)<1e-6,msg+' '+a+' ≠ '+b);
  const trace=name=>gmCombat.hits.filter(h=>h.label===name);
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const invalid=s=>{try{decodeProgress(JSON.stringify(s));return false}catch{return true}};
  let seed=712;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;
  const bow='moonBow',staff='eclipseStaff',report={};
  for(const key of [bow,staff])if(!career.unlockedWeapons.includes(key))career.unlockedWeapons.push(key);
  function equip(key,branch='A',xp=0){
   phase='play';modal=null;enemies=[];walls=[];relief.fill(LAND);fx=[];labels=[];particles=[];orbs=[];drops=[];stains=[];dummy=null;
   trip.flags={};career.skills=newSkillState();gmCombatReset();gmCombat.crit='off';mouse.aim=false;
   career.weaponXp[key]=xp;career.weaponBranches[key]=branch;p.gear.fill(null);p.gear[0]=loot(key,0);
   resetHero(W/2,341);resetInput();clearPlayerProjectiles();
   Object.assign(p,{hp:110,st:100,face:1,combo:0,wait:30,inv:0,cd:{},vx:0,vy:0});
   updateZone();check(weaponBranch()===branch,'branch');return trip.flags
  }
  function foe(x,y=0){
   return Object.assign(spawn('bone',p.x+x,p.y+y),{hp:1e5,max:1e5,baseR:0,face:-1,delay:0,r:6,alive:true,stun:45,speed:0})
  }
  function fire(k='light',combo=0){
   p.combo=combo;setAttack(k,0);playAction(p.act,p.act.total);return playerProjectiles.at(-1)
  }
  function tick(seconds){
   while(seconds>1e-7){hitstop=0;const dt=min(.01,seconds);step(dt);seconds-=dt}
  }
  function light(n){fire('light',n-1);stepPlayerProjectiles(1)}
  for(const [d,op] of [[89,.70],[90,1],[209,1],[210,1],[316,1]]){
   equip(bow);const e=foe(d);gmCombat.crit=d>=210?'on':'off';light(1);
   eq(gmCombat.hits[0].operation,op*(d>=210?stat('critDmg')+.35*1.15:1),'distance '+d);
   check(e.silverCount===1&&e.silverTime===8,'light marks once')
  }
  equip(bow);let e=foe(120);
  for(let i=0;i<4;i++)light(1);
  eq(e.silverCount,3,'normal cap');render();
  const badMarks=save();badMarks.level.enemies[0].silverCount=5;check(invalid(badMarks),'reject invalid silver count');
  statusStep(e,8,()=>{});check(!e.silverCount,'mark expiry');
  equip(bow,'B',500);e=foe(130);light(1);eq(e.silverCount,2,'silver branch');light(1);eq(e.silverCount,4,'mastery cap');
  for(const branch of ['A','B']){
   equip(bow,branch);foe(150);const offset=foe(150,53*depth);
   light(1);fire('heavy');stepPlayerProjectiles(1);
   check((offset.hp<offset.max)===(branch==='B'),'only B extends shard radius')
  }
  equip(bow,'A',500);trip.flags.sniperStance=3;keys.add('KeyK');setAttack('heavy',0);
  eq(p.act.chargeRate,stat('speed')*1.4,'sniper draw speed');tick(.6);
  eq(attackWalkFactor(p.act),.625,'mastery halves perfect-window movement penalty');
  keys.clear();heroStep(.01);eq(playerProjectiles[0].pierce,.65,'sniper pierce stacks with perfect');
  for(const w of [bow,staff]){
   equip(w);const enemy=foe(40),hp=p.hp;
   keys.add('KeyC');press('guard');tick(.02);check(p.guard&&!p.parryTime,'ranged guard without parry');keys.clear();
   hurt(40,0,enemy);eq(hp-p.hp,round(40*(1-stat('armor'))*.65),'35% ranged block');
   eq(enemy.hp,enemy.max,'no parry damage')
  }
  equip(bow);const far=foe(245),near=foe(112);near.silverTime=far.silverTime=8;near.silverCount=far.silverCount=2;
  keys.add('KeyK');const old=p.st;gmCombat.crit='auto';tick(.01);
  const a=p.act;check(a.charging,'draw start');eq(attackWalkFactor(a),.25,'draw movement');
  tick(WR.moonBow.full/a.chargeRate);render();save();keys.clear();heroStep(.01);
  const arrow=playerProjectiles[0];check(arrow.shape===6&&arrow.sureCrit,'perfect arrow');
  eq(p.st,old-a.paid/2,'half stamina');eq(arrow.pierce,.4,'perfect pierce');
  stepPlayerProjectiles(135/arrow.speed);
  check(!near.silverCount&&far.silverCount===2,'travel order');
  const restored=save();restorePlayerProjectiles(restored.playerProjectiles);stepPlayerProjectiles(1);
  check(!far.silverCount&&trace('银光连锁').length>=2&&trace('碎银').length===2,'shatter + chain after restore');
  const hits=gmCombat.hits.filter(h=>h.type==='weapon').reverse();
  eq(hits.length,2,'piercing ledger');eq(hits[1].mul/hits[0].mul,1.2,'branch A step');
  check(hits.every(h=>h.crit&&h.pierce===.4),'guaranteed crit');
  check(gmCombat.hits.every(h=>h.type==='extra'||hits.includes(h)),'silver secondary type');
  restored.playerProjectiles[0].silverFrom={x:'NaN',y:0};check(invalid(restored),'reject malformed chain');
  equip(bow);e=foe(65);keys.add('KeyK');setAttack('heavy',0);tick(WR.moonBow.full+WR.moonBow.perfect+.04);keys.clear();heroStep(.02);
  check(!playerProjectiles[0].sureCrit,'late release');
  equip(bow);press('roll');tick(H.dodge+.44);e=foe(60);press('heavy');heroStep(.016);
  check(p.act.follow&&p.act.charge===.5&&!p.act.charging,'roll follow');stepPlayerProjectiles(.2);check(e.vx>0,'retreat push');
  equip(bow);trip.flags.swiftCast=2;setAttack('heavy',0);eq(p.act.chargeRate,stat('speed'),'speed conversion');
  report.bow=['89/90/209/210/316px','marks 3/4','A/B radius','mastery + sniper','perfect/late','silver chain save','roll','speed'];
  report.guard='both ranged weapons block 35%, no parry';
  let f=equip(staff);e=foe(125);const oldSt=p.st;action('heavy',false,walkVector());check(!p.act&&p.st===oldSt,'no free unmarked cast');
  p.cd={dash:3,wheel:4,star:5};light(1);eq(p.cd.star,4.75,'longest cooldown');check(e.burn>0&&f.element1===1,'fire');
  light(2);check(e.frostSlow>0&&f.element2===2,'ice');light(3);check(e.shock>0&&f.element1===2&&f.element2===3,'thunder FIFO');
  check(gmCombat.hits.every(h=>h.type==='weapon'),'element shots are weapon hits');
  drawWeaponResHUD();check(!el('weaponRes').hidden,'element HUD');
  const badSeal=save();badSeal.trip.flags.element2=4;check(invalid(badSeal),'reject invalid seal');
  for(const pair of [12,13,23,11,22,33]){
   f=equip(staff);e=foe(125);light(floor(pair/10));light(pair%10);
   const zone=fire('heavy');check(zone.shape===8&&(pair===22?zone.r>66:zone.r===66)&&!f.element1&&!f.element2,'consume two '+pair);
   eq(zone.delay,.35,'delay');gmCombatReset();gmCombat.crit='off';stepPlayerProjectiles(.34);check(!gmCombat.hits.length,'delayed damage');
   render();const pending=save();restorePlayerProjectiles(pending.playerProjectiles);stepPlayerProjectiles(.02);
   pending.playerProjectiles[0].reaction=99;check(invalid(pending),'reject invalid reaction');
   const arcs=gmCombat.hits.filter(h=>h.type==='arcane');eq(arcs.length,1,'single arcane '+pair);
   if(pair===12)check(arcs[0].mul>weaponMove(staff,3).mul,'melt amplification');
   if(pair===13)check(e.vx>0&&gmCombat.totals.extra>0,'overload');
   if(pair===23){
    check(e.freeze>0&&e.eclipseBreak===.15&&e.eclipseBreakTime===4,'frozen fracture');
    statusStep(e,4,()=>{});check(!e.eclipseBreak,'fracture expiry')
   }
   if(pair===11)check(e.burnMul>1,'double fire');
   if(pair===22)check(e.freeze>0&&zone.r>66,'double ice');
   if(pair===33){save();stepPlayerProjectiles(1);check(gmCombat.hits.filter(h=>h.type==='extra').length>=3,'repeated thunder')}
  }
  f=equip(staff,'B',500);e=foe(125);light(1);light(1);check(!f.element2,'B rejects duplicate');
  p.cd={dash:1,wheel:5,star:2};light(2);eq(p.cd.wheel,4.65,'mastery cooldown');foe(145);
  const circle=fire('heavy');eq(circle.r,66*1.2,'mastery radius');stepPlayerProjectiles(.36);
  eq(p.cd.dash,0,'cooldown floor');eq(p.cd.wheel,3.15,'B refund once per zone');eq(p.cd.star,.5,'B all cooldowns');
  f=equip(staff,'B');e=foe(125);p.gear[0].mods=[{key:'haste',value:.20}];setAttack('light',0);
  eq(p.act.total,weaponMove(staff,0).duration*(1-.85*.20)/1.15,'B rotation + haste');
  f.element1=1;f.element2=2;eq(fire('heavy').delay,.35*(1-.85*.20),'delay haste');clearPlayerProjectiles();
  f=equip(staff,'B');e=foe(125);recordPerfectDodge();const warp=fire();
  check(warp.targetId===e.id&&f.element1&&!f.element2,'instant seal & lock');stepPlayerProjectiles(1);check(f.element2,'tracking hit');
  resetDummy();dummy.cd={dash:4,wheel:5,star:6};const keep=JSON.stringify(trip.flags);
  dummyWeaponHit('light');dummyWeaponHit('light');dummyWeaponHit('heavy');
  eq(dummy.dummyStats.arcane,0,'dummy delay');stepDummy(.36);
  check(dummy.dummyStats.arcane>0&&JSON.stringify(trip.flags)===keep,'isolated staff training');
  equip(bow);resetDummy();dummy.distance=.2;dummyWeaponHit('light');dummyWeaponHit('heavy');
  check(dummy.dummyStats.weapon>0&&dummy.dummyStats.extra>0&&!dummy.target.silverCount,'isolated bow training');
  report.staff=['FIFO','weapon/arcane/extra','12,13,23,11,22,33','delay save','B refund','haste 85%','dodge','dummy'];
  function mirror(w){
   const f=equip(w);career.skills.equipped.star='mirrorEcho';career.skills.owned.mirrorEcho=3;
   career.skills.glyphs.mirrorEcho='A';setAttack('star',0);return f
  }
  f=mirror(staff);f.element1=f.element2=3;
  foe(51);foe(194);Object.assign(mouse,{aim:true,x:p.x+camera.x+194,y:p.y+camera.y});
  action('heavy',true,walkVector());playAction(p.act,p.act.total);
  check(save().effects.filter(o=>o.k==='mirrorBolt').length===1,'exactly one queued spell echo');
  tick(1.2);eq(trace('镜影复刻').length,2,'delayed circle echoes only its footprint and never the bolts');
  eq(trace('天雷').length,WR.eclipseStaff.strikes,'four secondary strikes');
  check(!eclipseReady(f),'thunder must not refill seals');
  mirror(bow);e=foe(190);e.silverTime=8;e.silverCount=2;fire('heavy');tick(.9);
  eq(trace('镜影复刻').length,2,'shards must not echo');eq(trace('碎银').length,1,'shards once');
  check(trace('镜影复刻').every(h=>h.type==='extra'),'echo type');
  report.echo=['delayed circle footprint','no bolt or silver recursion'];
  return report
 });
 assert.deepEqual(errors,[]);console.log('C-3 ranged',report);
 for(const touch of [false,true]){
  const input=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  input.on('pageerror',e=>errors.push(e.message));
  await input.route('**/*',local);
  await input.clock.install({time:Date.UTC(2026,0,1)});
  await input.clock.pauseAt(Date.UTC(2026,0,1,0,0,1));
  await input.goto(origin+'/index.html');
  const point=await input.evaluate(()=>{
   init();pendingStoryQueue=[];dialogueState=null;modal=null;
   for(const k of ['moonBow','eclipseStaff'])if(!career.unlockedWeapons.includes(k))career.unlockedWeapons.push(k);
   p.gear.fill(null);p.gear[0]=loot('eclipseStaff',0);
   startExpedition();enemies=[];walls=[];relief.fill(LAND);phase='play';modal=null;el('veil').hidden=true;
   resetHero(W/2,341);resetInput();updateZone();p.st=stamina();p.hp=stat('hp');
   Object.assign(spawn('bone',p.x+108,p.y),{delay:0,alive:true});
   trip.flags.element1=1;trip.flags.element2=2;render();hud();
   const b=stage.getBoundingClientRect();
   return {x:b.left+(camera.x+p.x-123)/640*b.width,y:b.top+(camera.y+p.y-22)/360*b.height}
  });
  const cdp=await input.context().newCDPSession(input);
  const heavy=await input.evaluate(()=>{
   const b=slots.heavy.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
   if(document.elementFromPoint(x,y)?.closest('button')?.dataset.pad!=='heavy')throw Error('blocked heavy');
   return {x,y,id:1}
  });
  const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[heavy]:[]});
  const settle=()=>input.evaluate(()=>{
   for(let i=0;i<65;i++)heroStep(.01);
   const q=playerProjectiles.at(-1);
   if(q?.kind!=='eclipseZone')throw Error('missing staff circle');
   const pos={x:q.x-p.x,y:q.y-p.y};
   clearPlayerProjectiles();resetInput();p.act=null;trip.flags.element1=1;trip.flags.element2=2;return pos
  });
  if(touch){await send('touchStart');await send('touchEnd')}
  else{
   await input.mouse.click(point.x,point.y,{button:'right'});
   const at=await settle();
   assert(Math.abs(at.x+123)<1&&Math.abs(at.y+22)<1,'mouse ground point '+JSON.stringify(at));
   await input.keyboard.press('k')
  }
  assert.deepEqual(await settle(),{x:108,y:0},'nearest target for keyboard/touch');
  await input.evaluate(()=>{p.gear[0]=loot('moonBow',0);resetWeaponPose();p.st=stamina();hud()});
  const wind=()=>input.evaluate(()=>{
   for(let i=0;i<83;i++)heroStep(.01);
   render();return !!p.act?.chargeFull
  });
  if(touch){
   await send('touchStart');assert(await wind());await send('touchCancel');
   assert(await input.evaluate(()=>!p.act&&!playerProjectiles.length),'cancel touch clears draw');
   await send('touchStart')
  }else await input.mouse.down({button:'right'});
  assert(await wind(),'held heavy reached release window');
  if(touch)await send('touchEnd');else await input.mouse.up({button:'right'});
  const released=await input.evaluate(()=>{heroStep(.01);return playerProjectiles[0]?.sureCrit});
  assert(released,'physical release fires perfect arrow');
  assert.deepEqual(errors,[]);console.log(touch?'844x390 touch':'1280x720 keyboard/mouse','staff targeting and bow release OK')
 }
}finally{await browser.close()}
