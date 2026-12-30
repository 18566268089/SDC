// Run from SDC-pages with playwright-core on NODE_PATH. The compatibility test
// uses the real v29 writer in a second isolated browser context, never a player save.
// --legacy-only checks the old map. --matrix adds the 27 live start/reload cases.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';

const baseline='11ca860';
async function previousSaves(browser,origin){
 const old=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 old.on('pageerror',err=>errors.push(err.stack));
 const paths=['index.html','platform.js','data/bundle.js','assets/b35/frames.js',
  'expedition/core.js','expedition/map.js','expedition/cargo.js','expedition/search.js'];
 await old.route('**/*',r=>{
  const url=new URL(r.request().url()),path=url.pathname.slice(1);
  if(url.origin!==origin||!paths.includes(path))return r.abort();
  const body=execFileSync('git',['show',baseline+':docs/'+path],{maxBuffer:12e6});
  return r.fulfill({body,contentType:path.endsWith('.js')?'application/javascript':'text/html'})
 });
 try{
  await old.goto(origin+'/index.html');
  const fixtures=await old.evaluate(()=>{
   let state=340602;
   Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();
   const opts={size:'medium',prefer:2,seed:340602,entryIndex:2};
   const start=performance.now(),preview=JSON.stringify(exMapPrepare(opts)),planMs=performance.now()-start;
   const camp=JSON.stringify(snapshot()),depart=performance.now();
   startExpedition();
   const startMs=performance.now()-depart;
   // Carry a real uncompleted search through the upgrade, not just an empty scene.
   const box=chests.find(b=>b.exSearch?.purpose==='production');
   if(!box)throw Error('legacy production chest not found');
   Object.assign(p,{x:box.x,y:box.y,foot:{x:box.x,y:box.y}});
   uncover();exSearchBegin(box);exSearchTick(.1);exSearchStop();
   const progress=exSearchNext(box).progress;
   if(!(progress>0))throw Error('legacy search did not start');
   const save=performance.now(),field=JSON.stringify(snapshot()),encoded=new TextEncoder().encode(field).length;
   const saveMs=performance.now()-save,load=performance.now();
   restoreProgress(decodeProgress(field));
   return {opts,preview,camp,field,progress,boxId:box.id,nav:Array.from(nav.free),
    metrics:{planMs,startMs,saveMs,restoreMs:performance.now()-load,encoded}}
  });
  assert.deepEqual(errors,[]);
  for(const file of [fixtures.camp,fixtures.field])assert.equal(JSON.parse(file).version,29);
  assert.equal(JSON.parse(fixtures.field).level.route.exMap.version,1);
  return fixtures
 }finally{await old.close()}
}

await isolated(async(page,origin)=>{
 const legacy=await previousSaves(page.context().browser(),origin);
 const result=await page.evaluate(f=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();
  const flags=exCfg('map').layout,initial=flags?.enabled;
  const load=raw=>{
   readyToSave=false;localStorage.setItem(SAVE_KEY,raw);loadGame();
   ensure(readyToSave,'loadGame failed: '+saveError)
  };
  const field=JSON.parse(f.field),map=field.level.route.exMap;
  ensure(JSON.parse(f.camp).home&&!field.home,'invalid old fixtures');
  const trials=[];
  for(const enabled of flags?[false,true]:[false]){
   if(flags)flags.enabled=enabled;
   load(f.camp);
   ensure(home&&JSON.stringify(exMapPreview())===f.preview,'old preview changed');
   load(f.field);
   ensure(exActive()&&trip.id===field.trip.id&&JSON.stringify(route.exMap)===JSON.stringify(map),'old night replaced');
   ensure(nav.free.length===f.nav.length&&nav.free.every((v,i)=>v===f.nav[i]),'v1 geometry changed');
   const box=chests.find(b=>b.id===f.boxId);
   ensure(exSearchNext(box).progress===f.progress&&JSON.stringify(box.items)===JSON.stringify(field.level.chests.find(b=>b.id===f.boxId).items),'v1 search rerolled');
   ensure(readyToSave&&saveGame({forceDisk:true,verify:true}),'v1 resave failed');
   trials.push({enabled,seed:map.seed,progress:f.progress});
  }
  if(flags)flags.enabled=initial;
  return trials
 },legacy);
 console.log('legacy v29',baseline,legacy.metrics,result);
 if(process.argv.includes('--legacy-only'))return;
 await checkRiver(page);
 if(process.argv.includes('--matrix'))await checkMatrix(page)
});

async function checkRiver(page){
 const report=await page.evaluate(()=>{
  const config=exCfg('map').layout;
  ensure(config?.enabled&&config.trialSeed===340602,'missing river configuration');
  const report={walkedCells:0,departures:[],passages:[],doors:[],restored:0};
  const opts={river:true,seed:config.trialSeed};
  const json=JSON.stringify,kind=(list,tag)=>list.find(q=>q.tag===tag);
  const mine=()=>route.exMap.mine;
  const door=tag=>kind(mine().doors,tag),site=tag=>kind(mine().sites,tag);
  const inside=q=>exMineInside(mine(),q.x,q.y);
  const roomBox=tag=>chests.find(b=>b.x===site(tag).x&&b.y===site(tag).y);
  const fresh=(d=0)=>{
   let state=340602;
   Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
   modeChoice=d;unlockedWorldTier=worldTierChoice=0
  };
  const summary=m=>json({...m,entryIndex:0});
  const assertPreview=m=>{
   ensure(m.version===2&&m.size==='medium'&&m.entries.length===3&&m.exits.length===2,'wrong trial format');
   ensure(m.zones.slice().sort().join()==='0,1,2,3,5,6'&&m.bosses.slice().sort().join()==='0,2,6','district mismatch');
   ensure(m.deposits.slice().sort().join()==='1,2','missing rich zones');
   ensure(m.passes.map(q=>q.kind).sort().join()==='ford,stone,wood','incomplete crossings')
  };
  // Select through the real planning controls. Browsing entries must not reroll the map.
  fresh();
  exMapPrepare({size:'small',prefer:3,seed:330615});
  panel('gate');commandClick('exmap-open');commandClick('exmap-river');
  const preview=exMapPreview(),before=summary(preview);
  assertPreview(preview);
  ensure(preview.seed===config.trialSeed,'trial not reproducible');
  for(const index of [1,2,0]){
   commandClick('exmap-entry-'+index);
   ensure(exMapPreview().entryIndex===index&&summary(exMapPreview())===before,'entry rerolled trial')
  }
  commandClick('exmap-theater-crossing');
  ensure(exMapPreview().version===3&&exMapPreview().mapId==='crossing'&&exMapPreview().seed===330615,'trial silently rerolled camp seed');
  commandClick('exmap-river');commandClick('exmap-entry-0');
  commandClick('exCargo-open');commandClick('exCargo-back');
  ensure(summary(exMapPreview())===before,'job board rerolled layout');
  commandClick('exmap-close');
  const camp=JSON.stringify(replay());
  restoreProgress(decodeProgress(camp));leavePanel();
  ensure(home&&summary(exMapPreview())===before,'trial preview lost on reload');
  panel('gate');commandClick('exmap-open');commandClick('depart');
  ensure(exActive()&&summary(route.exMap)===before,'departure differs from preview');
  panel('map');ensure(el('atlas')&&el('panel').textContent.includes('固定出口'),'field map missing');leavePanel();
  const damaged=edit=>{
   const copy=JSON.parse(json(snapshot()));edit(copy.level.route.exMap);
   let rejected=false;
   try{decodeProgress(json(copy))}catch{rejected=true}
   ensure(rejected,'accepted damaged map '+String(edit))
  };
  damaged(m=>m.exits=[]);
  damaged(m=>m.passes.pop());
  damaged(m=>m.mine.doors.pop());
  damaged(m=>m.mine.sites[0].x=-100);
  // Derive paths independently of the layout's self-check. This ignores combat
  // for the geometry matrix. The live route below runs with all enemies enabled.
  const flood=(q,blocked=()=>false)=>{
   const {free,cols}=nav,from=navCell(q),parents=new Int32Array(free.length).fill(-1);
   ensure(from>=0&&free[from]&&!blocked(navPoint(from)),'invalid start '+json(q));
   const queue=[from];parents[from]=from;
   for(let k=0;k<queue.length;k++){
    const i=queue[k];
    for(const j of [i-1,i+1,i-cols,i+cols]){
     if(!free[j]||parents[j]!==-1||Math.abs(i-j)===1&&Math.floor(i/cols)!==Math.floor(j/cols)||blocked(navPoint(j)))continue;
     queue.push(j);parents[j]=i
    }
   }
   return dest=>{
    const j=navCell(dest);
    ensure(j>=0&&parents[j]!==-1,'no route to '+json(dest));
    const path=[];
    for(let i=j;i!==from;i=parents[i])path.push(navPoint(i));
    return path.reverse()
   }
  };
  const walk=(dest,blocked)=>{
   const path=flood(p,blocked)(dest);
   for(const q of path){
    ensure(range(p,q)<41,'path jump '+json([p.x,p.y,q]));
    for(let n=0;n<20&&range(p,q)>.4;n++)move(p,dir(p,q),Math.min(2.5,range(p,q)));
    ensure(range(p,q)<1,'movement blocked '+json([p.x,p.y,q]));
    report.walkedCells++
   }
   ensure(range(p,dest)<22,'unusable standing point '+json(dest));
   uncover();updateRadar()
  };
  const restore=()=>{
   const before=snapshot(),geometry=nav.free.slice(),m=json(before.level.route.exMap);
   const raw=json(before),bytes=new TextEncoder().encode(raw).length;
   ensure(bytes<=MAX_SAVE_BYTES,'oversized snapshot');
   const start=performance.now();
   restoreProgress(decodeProgress(raw));leavePanel();
   const loadMs=performance.now()-start;
   ensure(json(route.exMap)===m,'restored different layout');
   ensure(geometry.length===nav.free.length&&geometry.every((v,i)=>v===nav.free[i]),'restored different collision data');
   ensure(json(snapshot().level.chests)===json(before.level.chests),'chest rerolled on restore');
   ensure(json(events)===json(before.level.events),'event rerolled on restore');
   ensure(json(enemies.map(e=>e.exPatrol))===json(before.level.enemies.map(e=>e.exPatrol)),'patrol rerolled on restore');
   ensure(range(p,before.level.position)<1,'resumed at different location');
   report.restored++;
   return {bytes,loadMs}
  };
  // Block the stone bridge away from its central marker. A plain flood can
  // still reach the marker from the other bank; the bridge itself must fail.
  const stone=route.exMap.passes[1];
  const nWalls=walls.length;
  try{
   for(let dy=-56;dy<=56;dy+=14)
    walls.push({x:stone.left+52,y:stone.y+dy,r:16,kind:'tent'});
   buildLanes();
   ensure(!exTrialConnected(route.exMap),'blocked stone bridge accepted as intact');
   const from=route.exMap.entries[0],to=route.exMap.exits[1];
   for(const keep of ['wood','ford']){
    const crossing=route.exMap.passes.find(q=>q.kind===keep);
    const path=flood(from,q=>Math.abs(q.x-crossing.x)<12&&Math.abs(q.y-crossing.y)>48||
     route.exMap.passes.some(t=>t.kind!==keep&&Math.abs(t.x-q.x)<20&&Math.abs(t.y-q.y)<70))(to);
    ensure(path.some(v=>Math.abs(v.x-crossing.x)<10&&Math.abs(v.y-crossing.y)<48),'missing detour '+keep)
   }
   report.blockedBridge='wood and ford detours'
  }finally{walls.length=nWalls;buildLanes()}
  // The west and south doors must both reach the office. Check the opposite
  // facade too, where the chest is physically close but not in line of sight.
  for(let index=0;index<3;index++){
   fresh(index);
   const start=performance.now(),planned=exMapPrepare({...opts,entryIndex:index}),prepared=performance.now();
   assertPreview(planned);startExpedition();
   const deployed=performance.now(),m=route.exMap;
   ensure(m.entryIndex===index&&range(m.entries[index],p)<1,'wrong spawn');
   ensure(mode===index&&enemies.every(e=>range(p,e)>=expedition.entryClearance),'unsafe spawn '+index);
   ensure(exExitAt()?.kind===(index===0?'entry':undefined),'wrong origin return rules');
   const pathTo=flood(p);
   for(const q of [...m.entries,...m.exits,...m.sites,...m.special,m.survey,m.mural,m.cargo,...m.mine.doors,...m.mine.sites,...events,...chests]){
    pathTo(q);
    if(q.z!==undefined)ensure(zoneAt(q.x,q.y)===q.z,'site changed district '+json(q))
   }
   for(const tag of ['home','warehouse','shed'])ensure(roomBox(tag)?.items.length,'empty or missing '+tag);
   const passage=m.passes[index];
   ensure(tileAt(passage.x,passage.y)===(passage.kind==='ford'?SHALLOW:CROSSING),'wrong crossing material '+passage.kind);
   const reverse=p.x>passage.x;
   const first=reverse?passage.right+30:passage.left-30,last=reverse?passage.left-30:passage.right+30;
   walk({x:first,y:passage.y});
   const blocked=q=>q.x>=passage.left&&q.x<=passage.right&&Math.abs(q.y-passage.y)>50;
   walk({x:last,y:passage.y},blocked);
   report.passages.push(passage.kind);
   const routeTag=index===1?'front':'side',other=routeTag==='front'?'side':'front';
   const noOtherDoor=q=>range(q,door(other))<32;
   walk(door(routeTag),noOtherDoor);
   walk(site('warehouse'),noOtherDoor);
   ensure(inside(p)==='warehouse'&&exSearchNear(roomBox('warehouse')),'cannot search via '+routeTag);
   report.doors.push(routeTag);
   const load=restore();
   ensure(inside(p)==='warehouse','lost indoor position');
   walk(door(other));
   const eastWall=kind(mine().structures,'warehouse').right;
   walk({x:eastWall+28,y:site('warehouse').y});
   const storage=roomBox('warehouse');
   ensure(!inside(p)&&range(p,storage)<expedition.chestRange,'invalid wall test point');
   ensure(!lineClear(p,storage)&&!exSearchNear(storage)&&!exSearchVisible(storage),'warehouse wall leaked loot');
   exSearchBegin(storage);
   ensure(!exSearchState,'opened chest through a wall');
   walk(door('home'));walk(site('home'));
   ensure(inside(p)==='home'&&exSearchNear(roomBox('home')),'home not searchable');
   useNearby();
   ensure(exSearchState===roomBox('home'),'wrong home interaction');
   exSearchStop();
   walk(site('shed'));
   ensure(!inside(p)&&exSearchNear(roomBox('shed')),'shed not searchable from outside');
   useNearby();ensure(!roomBox('shed').items.length,'shed pickup failed');
   walk(m.exits[index%2]);useNearby();
   ensure(trip.ex.exit?.kind==='fixed','failed to activate fixed exit');
   exExitTick(7);ensure(modal==='exDock','exit did not complete');
   commandClick('ex-home');ensure(home&&exProfile.last?.result==='extract','cannot end trip');
   report.departures.push({index,mode:index,planMs:prepared-start,startMs:deployed-prepared,...load})
  }
  // Reject the exact local write that commits a trip. Count attempted
  // writes to distinguish successful rollback from failing before commit.
  const denyCommit=action=>{
   const base=Storage.prototype.setItem,save=localStorage.getItem(SAVE_KEY);
   let writes=0;
   Storage.prototype.setItem=function(key,value){
    if(key===SAVE_KEY){writes++;throw Error('injected river test quota')}
    return base.call(this,key,value)
   };
   try{action()}finally{Storage.prototype.setItem=base}
   ensure(writes===1&&localStorage.getItem(SAVE_KEY)===save,'commit was not rolled back exactly once')
  };
  fresh();exMapPrepare({...opts,entryIndex:1});
  panel('gate');commandClick('exCargo-open');commandClick('ugOrder-survey');commandClick('exCargo-order-survey');commandClick('exCargo-back');
  leavePanel();
  ensure(saveGame({forceDisk:true,verify:true}),'cannot save prepared camp');
  const choice=json(exMapPreview()),assets=json([p.bag,p.gear,safe,vault]),runs=chronicle.runs;
  denyCommit(()=>startExpedition());
  ensure(home&&!exBusy&&chronicle.runs===runs&&exProfile.cargo.pick==='survey'&&json(exMapPreview())===choice,'failed departure changed camp');
  ensure(json([p.bag,p.gear,safe,vault])===assets,'failed departure changed assets');
  leavePanel();startExpedition();
  ensure(exActive()&&route.exMap.version===2&&chronicle.runs===runs+1,'departure retry failed');
  const surveyZone=route.exMap.survey.z;
  defeat(enemies.find(q=>q.boss));
  dock();ensure(trip.ex.seals===1,'no seal for night transition');
  const oldTrip=trip.id,oldMap=json(route.exMap),oldLoot=json(snapshot().level.chests);
  denyCommit(()=>exAdvance());
  ensure(modal==='exDock'&&!exBusy&&trip.id===oldTrip&&cycle===1&&trip.ex.seals===1&&trip.ex.spent===0,'failed night charged a seal');
  ensure(json(route.exMap)===oldMap&&json(snapshot().level.chests)===oldLoot,'failed night rerolled field');
  commandClick('ex-deep');
  ensure(trip.id===oldTrip&&cycle===2&&trip.ex.seals===0&&trip.ex.spent===1,'night retry charged twice');
  ensure(route.exMap.version===3&&route.exMap.size==='medium'&&route.exMap.survey.z===surveyZone,'night did not resume normal map or lost contract');
  restore();
  report.rollback=['camp commit','next night commit','retry v2 to v3'];

  // Exercise normal combat and movement helpers at real warehouse thresholds.
  fresh();exMapPrepare(opts);startExpedition();begin();
  const store=kind(mine().structures,'warehouse'),sideGate=door('side');
  const placeAt=(x,y)=>Object.assign(p,{x,y,foot:{x,y}});
  const through=(x,y)=>{placeAt(x,y+36);stick.y=-1;p.cd.roll=0;p.st=stamina();
   press('roll');step(1/60);stick.y=0;ensure(p.act?.k==='roll','roll did not start');
   for(let i=0;i<40&&p.act;i++)step(1/60)
  };
  const wallX=sideGate.x-73;
  through(wallX,sideGate.y);
  ensure(p.y>store.y&&!inside(p),'roll through warehouse wall');
  through(sideGate.x,sideGate.y);
  ensure(inside(p)==='warehouse','roll blocked at open doorway');
  ensure(!combatSight({x:wallX,y:store.y-36},{x:wallX,y:store.y+36})&&
    combatSight({x:sideGate.x,y:store.y-36},{x:sideGate.x,y:store.y+36}),'missile wall/gate mismatch');
  const target=roomBox('warehouse');
  placeAt(target.x,target.y);p.inv=0;useNearby();
  for(let i=0;i<9;i++)step(1/60);
  const slot=exSearchNext(target),elapsedBefore=slot.progress;
  ensure(exSearchState===target&&elapsedBefore>0,'cannot start search before hurt');
  hurt(2,0,enemies[0]);
  ensure(!exSearchState&&slot.progress===elapsedBefore,'hurt failed to interrupt and retain loot');
  report.combat=['blocked roll','door roll','projectile line','hurt interrupt'];

  // Walk from the southeast entry to the southern warehouse entrance.
  // Only the stick, interact and take controls move
  // the player and loot here. Damage, AI, search time and patrols remain live.
  fresh();exMapPrepare({...opts,entryIndex:2});startExpedition();begin();
  const liveWalk=q=>{
   const path=flood(p)(q);
   let frames=0;
   while(!home&&!modal&&range(q,p)>13&&++frames<2400){
    while(path.length&&range(p,path[0])<11)path.shift();
    const a=dir(p,path[0]||q);
    stick.x=Math.cos(a);stick.y=Math.sin(a);step(1/60)
   }
   stick.x=stick.y=0;step(1/60);
   ensure(!home&&!modal&&range(q,p)<=16,'live route blocked '+json([q,p.x,p.y,modal,p.hp]))
  };
  const side=door('side'),front=door('front'),cargo=site('warehouse');
  const aisle=kind(mine().structures,'warehouse').aisle;
  const position=(x,y)=>({x,y});
  const east=route.exMap.exits[1];
  liveWalk(position(east.x,side.y+68));liveWalk(position(side.x,side.y+40));
  liveWalk(side);liveWalk(position(side.x,aisle));liveWalk(cargo);
  ensure(inside(p)==='warehouse','missed the side door');
  useNearby();
  const box=roomBox('warehouse'),id=box.id,first=exSearchNext(box).id;
  ensure(exSearchState===box&&!modal&&!exScan.hidden,'cannot open warehouse');
  const t0=route.exMap.clock;
  for(let n=0;n<14;n++)step(1/60);
  const progress=exSearchNext(box)?.progress;
  ensure(progress>0&&route.exMap.clock>t0&&exSearchNext(box).id===first,'time frozen during live search');
  stick.x=-1;step(1/60);stick.x=0;step(1/60);
  ensure(!exSearchState&&exSearchNext(box).progress===progress,'interruption reset search');
  liveWalk(position(side.x,aisle));liveWalk(position(side.x,side.y+40));
  ensure(!inside(p)&&!exSearchState,'still in warehouse');
  liveWalk(position(side.x,aisle));liveWalk(cargo);
  ensure(inside(p)==='warehouse'&&roomBox('warehouse')===box&&exSearchNext(box).progress===progress,'leaving room reset progress');
  const prior=nav.free.slice();
  config.enabled=false;
  try{
   ensure(saveGame({forceDisk:true,verify:true}),'trial save failed');
   const raw=localStorage.getItem(SAVE_KEY);restoreProgress(decodeProgress(raw));leavePanel();
   ensure(inside(p)==='warehouse'&&route.exMap.version===2&&prior.every((v,i)=>nav.free[i]===v),'switch lost current room');
   const resumed=roomBox('warehouse');
   ensure(resumed.id===id&&exSearchNext(resumed).id===first&&exSearchNext(resumed).progress===progress,'progress changed on restore');
   useNearby();ensure(exSearchState===resumed,'cannot resume search');
   for(let n=0;n<1000&&!resumed.revealed&&exSearchState;n++)step(1/60);
   ensure(resumed.revealed>0&&exSearchState,'no loot available');
   const initial=resumed.items.length;
   el('exScanAll').click();
   ensure(resumed.items.length<initial&&!resumed.items.some(o=>o.id===first),'take failed');
   liveWalk(position(side.x,aisle));liveWalk(position(front.x+30,front.y));liveWalk(position(front.x-32,front.y));
   ensure(!inside(p),'front door blocked');
   liveWalk(position(front.x+28,front.y));liveWalk(position(side.x,aisle));liveWalk(cargo);
   ensure(inside(p)==='warehouse'&&roomBox('warehouse')===resumed&&!resumed.items.some(o=>o.id===first),'re-entry duplicated loot');
   liveWalk(position(side.x,aisle));liveWalk(position(side.x,side.y+40));liveWalk(position(east.x,side.y+68));
   liveWalk(east);useNearby();
   for(let i=0;i<400&&!modal&&!home;i++)step(1/60);
   ensure(modal==='exDock'&&p.hp>0&&!trip.kills,'did not extract from live route');
   report.live={seconds:Math.round(route.exMap.clock),progress,hp:p.hp,kills:trip.kills,loot:initial-resumed.items.length};
   commandClick('ex-home');
   ensure(home&&exProfile.last?.result==='extract','trial report missing');
   restoreProgress(decodeProgress(camp));leavePanel();
   ensure(exMapPreview().version===3,'disabled trial accepted cached preview');
   panel('gate');commandClick('exmap-open');
   ensure(!el('panel').querySelector('[data-do="exmap-river"]'),'disabled trial control still visible');
   commandClick('depart');ensure(route.exMap.version===3,'disabled trial used for a new trip')
  }finally{config.enabled=true}
  return report
 });
 console.log('river trial',report)
}

async function checkMatrix(page){
 const summary=await page.evaluate(()=>{
  const details={cases:0,maxBytes:0,planMs:[],startMs:[],loadMs:[]};
  const phases=exCfg('map').sizes.medium.stages;
  for(let entry=0;entry<3;entry++)for(let difficulty=0;difficulty<3;difficulty++)for(let tier=0;tier<3;tier++){
   const key=[entry,difficulty,tier].join('/');
   init();leavePanel();pendingStoryQueue=[];dialogueState=null;
   modeChoice=difficulty;unlockedWorldTier=worldTierChoice=tier;
   const t=performance.now();
   exMapPrepare({river:true,entryIndex:entry,seed:340602});
   const start=performance.now();startExpedition();
   details.planMs.push(start-t);details.startMs.push(performance.now()-start);
   ensure(exActive()&&route.exMap.version===2&&route.exMap.entryIndex===entry&&worldTier===tier&&mode===difficulty,'start '+key);
   ensure(enemies.every(e=>range(p,e)>=expedition.entryClearance),'unsafe entry '+key);
   ensure(enemies.filter(e=>e.boss).every(e=>e.zone===e.exSeat),'boss mismatch '+key);
   ensure(exTrialConnected(route.exMap),'bad paths '+key);
   exMapTick(phases.at(-1)+1);
   const raw=JSON.stringify(snapshot()),count=events.length;
   details.maxBytes=Math.max(details.maxBytes,new TextEncoder().encode(raw).length);
   const read=performance.now();restoreProgress(decodeProgress(raw));details.loadMs.push(performance.now()-read);
   ensure(route.exMap.moon&&count===events.length&&events.filter(e=>e.exMapMoon).length===1,'lost moon '+key);
   exMapTick(phases.at(-1)+1);
   ensure(events.length===count,'duplicated moon '+key);
   details.cases++
  }
  for(const key of ['planMs','startMs','loadMs']){
   const values=details[key].sort((a,b)=>a-b);
   details[key]={median:values[Math.floor(values.length/2)],p95:values[Math.ceil(values.length*.95)-1],max:values.at(-1)}
  }
  return details
 });
 assert.equal(summary.cases,27);
 console.log('river start and reload matrix',summary)
}
