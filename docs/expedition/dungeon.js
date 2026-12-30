'use strict';
// M5: 5th expedition theater — 《烬月地牢》 (form='dungeon', 100% pure indoor
// anti-carved stone halls & multi-loop corridors, 3280x1560, 7-9 rooms,
// >=84px main corridors, >=74px doors, >=380x230 boss hall with r>=160 clear
// zone, 1-2 connectivity-safe cave-ins, pseudo-2.5D walls, 3-color door
// torches, and architectural blueprint SVG).

const exDungeonThemes={
 boss:{title:'中庭圣堂',floor:'#472b39',accent:'#ff4f5e',torch:'crimson'},
 armory:{title:'军械刑房',floor:'#3f4452',accent:'#ff8b4a',torch:'gold'},
 library:{title:'禁书藏经室',floor:'#3b3f5e',accent:'#78d4ff',torch:'cyan'},
 crypt:{title:'地下墓室',floor:'#343f3d',accent:'#8ee6a8',torch:'gold'},
 clinic:{title:'炼金医室',floor:'#324943',accent:'#7af0c2',torch:'cyan'},
 vault:{title:'地下密库',floor:'#4b3a52',accent:'#ffd26b',torch:'cyan'},
 shaft:{title:'月光竖井',floor:'#3b3847',accent:'#b8d8ff',torch:'gold'}
};

function exDungeonBuild(input,entryIndex){
 const {seed,size,prefer,form,world,attempt,zones,bosses,deposits,order,surveyZone,muralZone,mapId,bounds,stages}=input;
 const dCfg=exCfg('map')?.dungeon||{rooms:[7,9],mainCorridor:84,sideCorridor:74,bossRoomMin:[380,230],bossClearRadius:160,caveIns:[1,2],noiseRadius:165};
 const mw=bounds?.w||3280,mh=bounds?.h||1560,mMaxY=MINY+mh;
 const rng=exRiverStream(seed,610+attempt*7);
 rng(32767);rng(32767);
 const unit=()=>((rng(32767)+32767)/65535);
 const rInt=(lo,hi)=>lo+Math.floor(unit()*(hi-lo+1));
 const roomTarget=(dCfg.rooms[0]||7)+Math.abs(Math.imul(seed^0x9e3779b9,2246822519))%((dCfg.rooms[1]||9)-(dCfg.rooms[0]||7)+1);

 // 3x3 architectural grid: center slot 4 is always Boss Atrium; 6-8 outer ring rooms.
 const colX=[Math.round(mw*.175),Math.round(mw*.5),Math.round(mw*.825)];
 const rowY=[Math.round(MINY+mh*.175),Math.round(MINY+mh*.5),Math.round(MINY+mh*.825)];
 const outerOrder=[0,1,2,5,8,7,6,3]; // clockwise around center slot 4
 let dropSlots=[];
 if(roomTarget===7)dropSlots=unit()<.5?[1,7]:[3,5];
 else if(roomTarget===8)dropSlots=[[1,5,7,3][rInt(0,3)]];
 const activeOuter=outerOrder.filter(s=>!dropSlots.includes(s));

 // Choose which rooms host logical districts (m.areas). Boss 0 always owns Center Atrium (slot 4).
 const primaryBoss=bosses[0]??zones[0];
 const otherZones=zones.filter(z=>z!==primaryBoss);
 // Space outer district hosts evenly around activeOuter so Voronoi zones align cleanly with rooms.
 const hostIndices=[];
 for(let i=0;i<otherZones.length;i++){
  hostIndices.push(Math.floor(i*activeOuter.length/otherZones.length))
 }
 const hostSlotToZone=new Map([[4,primaryBoss]]);
 for(let i=0;i<otherZones.length;i++){
  hostSlotToZone.set(activeOuter[hostIndices[i]],otherZones[i])
 }

 // Build rooms array (index 0 = Center Boss Atrium, indices 1..N = active outer rooms in clockwise order)
 const rooms=[];
 const makeRoom=(id,slot,isBossHall,themeHint)=>{
  const col=slot%3,row=Math.floor(slot/3);
  const jx=slot===4?0:Math.round((unit()*2-1)*24);
  const jy=slot===4?0:Math.round((unit()*2-1)*16);
  const cx=Math.max(250,Math.min(mw-250,colX[col]+jx));
  const cy=Math.max(MINY+165,Math.min(mMaxY-165,rowY[row]+jy));
  const minBW=Math.max(380,dCfg.bossRoomMin?.[0]||380),minBH=Math.max(230,dCfg.bossRoomMin?.[1]||230);
  const w=slot===4?Math.max(minBW+90,476+rInt(-10,24)):isBossHall?Math.max(minBW+40,424):rInt(336,376);
  const h=slot===4?Math.max(minBH+70,304+rInt(-6,16)):isBossHall?Math.max(minBH+30,264):rInt(214,242);
  const left=Math.round(cx-w/2),right=left+w,top=Math.round(cy-h/2),bottom=top+h;
  return {id,slot,col,row,x:cx,y:cy,w,h,left,right,top,bottom,bossHall:isBossHall,theme:themeHint||'shaft',title:''}
 };

 rooms.push(makeRoom(0,4,true,'boss'));
 const outerThemes=['armory','library','crypt','clinic','vault','shaft','armory','crypt'];
 for(let i=0;i<activeOuter.length;i++){
  const slot=activeOuter[i],hz=hostSlotToZone.get(slot);
  const isBoss=hz!=null&&!!expedition.zones[hz]?.[4];
  let theme=outerThemes[i%outerThemes.length];
  if(hz===1)theme='armory';
  else if(hz===4)theme='library';
  else if(hz===3)theme='crypt';
  else if(hz===7)theme='vault';
  else if(hz===2)theme='armory';
  if(isBoss)theme='boss';
  rooms.push(makeRoom(rooms.length,slot,isBoss,theme))
 }
 // Ensure at least one clinic, one library, one armory, one crypt, one vault among non-boss outer rooms
 const needThemes=['clinic','vault','library','crypt','armory'];
 for(const nt of needThemes){
  if(!rooms.some(r=>r.theme===nt)){
   const cand=rooms.find(r=>r.id>0&&!r.bossHall&&!needThemes.slice(0,needThemes.indexOf(nt)).includes(r.theme));
   if(cand)cand.theme=nt
  }
 }
 for(const r of rooms){
  r.title=(exDungeonThemes[r.theme]?.title||'石厅')+(r.id===0?'':' · '+['甲','乙','丙','丁','戊','己','庚','辛'][r.id-1])
 }

 // Build m.areas aligned to district host rooms in exact input.zones order
 const areas=zones.map((z,i)=>{
  const hostSlot=[...hostSlotToZone.entries()].find(([,zz])=>zz===z)?.[0]??4;
  const rm=rooms.find(r=>r.slot===hostSlot)||rooms[0];
  return {x:rm.x,y:rm.y,z,theta:rm.x<mw/2?Math.PI:0,rich:deposits.includes(z),danger:input.dangers[i],roomId:rm.id}
 });

 const m={version:3,form,size,prefer,seed,sample:false,entryIndex,areas,zones,bosses,deposits,order,input,
  ...(mapId?{mapId}:{}),...(bounds?{bounds}:{}),...(stages?{stages}:{}),
  sites:[],buildings:[],entries:[],exits:[],special:[],scouts:[],discoveries:[],intel:[],scanned:[],paid:[],clock:0,stage:0,moon:false,
  plots:{structures:[],sites:[],walls:[],doors:[]},
  land:{cx:Math.round(mw/2),cy:Math.round(MINY+mh/2),flip:1,spread:400,banks:[],walls:[],
   roadRadius:input.landforms.roadRadius,roadSpeed:input.landforms.roadSpeed},
  passes:[],bonus:null,dungeon:null};

 const point=(x,y)=>({x:Math.round(x),y:Math.round(y),z:exWorldZone(m,{x,y})});
 for(const r of rooms)r.z=exWorldZone(m,r);

 // Build corridors: complete outer perimeter ring (always open!) + 4 radial spokes to Center Atrium.
 const mainW=Math.max(92,dCfg.mainCorridor||84);
 const sideW=Math.max(84,dCfg.sideCorridor||74);
 const corridors=[];
 const makeCorridor=(a,b,ring,width)=>{
  const sameRow=a.row===b.row,sameCol=a.col===b.col;
  let pts;
  if(sameRow){
   const cy=Math.round((a.y+b.y)/2);
   pts=[{x:a.x,y:cy},{x:b.x,y:cy}]
  }else if(sameCol){
   const cx=Math.round((a.x+b.x)/2);
   pts=[{x:cx,y:a.y},{x:cx,y:b.y}]
  }else{
   // Clean orthogonal L-elbow through outer track so it never clips Center Atrium
   const elbow=(a.row===1||b.row===1)
    ?(a.row===1?{x:a.x,y:b.y}:{x:b.x,y:a.y})
    :{x:b.x,y:a.y};
   pts=[{x:a.x,y:a.y},elbow,{x:b.x,y:b.y}]
  }
  return {id:corridors.length,a:a.id,b:b.id,ring,width,pts,caved:false}
 };

 const outerRooms=rooms.slice(1);
 for(let i=0;i<outerRooms.length;i++){
  corridors.push(makeCorridor(outerRooms[i],outerRooms[(i+1)%outerRooms.length],true,mainW))
 }
 // Radial spokes: prefer cardinal neighbors (slots 1,3,5,7), fill with corners to reach 4 spokes
 const spokeOrder=[...outerRooms.filter(r=>[1,3,5,7].includes(r.slot)),...outerRooms.filter(r=>![1,3,5,7].includes(r.slot))];
 const spokeRooms=spokeOrder.slice(0,Math.min(4,outerRooms.length));
 for(const rm of spokeRooms){
  corridors.push(makeCorridor(rooms[0],rm,false,mainW))
 }

 // Select 1-2 cave-ins ONLY from radial spokes, keeping >=2 open spokes into Boss Atrium and 100% open outer ring!
 const spokeCorrs=corridors.filter(c=>!c.ring);
 const maxCaves=Math.min(dCfg.caveIns?.[1]||2,Math.max(1,spokeCorrs.length-2));
 const minCaves=Math.min(dCfg.caveIns?.[0]||1,maxCaves);
 const wantCaves=rInt(minCaves,maxCaves);
 const caveIns=[];
 const startIdx=rInt(0,Math.max(0,spokeCorrs.length-1));
 for(let k=0;k<wantCaves&&k<spokeCorrs.length;k++){
  const sc=spokeCorrs[(startIdx+k*2)%spokeCorrs.length];
  if(sc.caved)continue;
  sc.caved=true;
  const p0=sc.pts[0],p1=sc.pts[sc.pts.length-1];
  const mx=Math.round((p0.x+p1.x)/2),my=Math.round((p0.y+p1.y)/2);
  caveIns.push({corridorId:sc.id,a:sc.a,b:sc.b,x:mx,y:my})
 }

 // Passes: register 1-2 horizontal straight ring corridors so exWorldPasses verifies >=84px clear width
 for(const co of corridors){
  if(!co.ring||co.caved||co.pts.length!==2||co.pts[0].y!==co.pts[1].y)continue;
  const x0=Math.min(co.pts[0].x,co.pts[1].x),x1=Math.max(co.pts[0].x,co.pts[1].x);
  if(x1-x0<260)continue;
  const mx=Math.round((x0+x1)/2),my=co.pts[0].y;
  m.passes.push({kind:'gate',x:mx,y:my,left:mx-44,right:mx+44,radius:Math.min(44,Math.floor(co.width/2)-2)});
  if(m.passes.length>=2)break
 }
 if(!m.passes.length){
  const r0=outerRooms[0];
  m.passes.push({kind:'gate',x:r0.x,y:r0.y,left:r0.x-40,right:r0.x+40,radius:36})
 }

 // 3 Entry shafts in 3 well-spaced non-boss outer rooms + 2 Fixed exit stairs in 2 opposite outer rooms
 const nonBossOuter=outerRooms.filter(r=>!r.bossHall);
 const entryPool=nonBossOuter.length>=3?nonBossOuter:outerRooms;
 const entryRooms=[
  entryPool[0],
  entryPool[Math.floor(entryPool.length/2)],
  entryPool[entryPool.length-1]
 ];
 const entryUsed=new Set();
 for(const [idx,rm] of entryRooms.entries()){
  const ox=rm.x<mw/2?-Math.min(90,Math.floor(rm.w*.28)):Math.min(90,Math.floor(rm.w*.28));
  const oy=(idx%2?-1:1)*Math.min(44,Math.floor(rm.h*.2));
  const ex=rm.x+ox,ey=rm.y+oy;
  m.entries.push(point(ex,ey));
  entryUsed.add(rm.id);
  rm.hasEntry=idx+1
 }
 // Pick 2 exit rooms as far from entries as possible (non-boss outer rooms preferred)
 const exitCands=outerRooms.filter(r=>!r.bossHall).sort((a,b)=>{
  const da=Math.min(...m.entries.map(e=>Math.hypot(a.x-e.x,a.y-e.y)));
  const db=Math.min(...m.entries.map(e=>Math.hypot(b.x-e.x,b.y-e.y)));
  return db-da
 });
 const exitRoomList=exitCands.slice(0,Math.max(1,input.exits));
 for(const rm of exitRoomList){
  const ox=rm.x<mw/2?Math.min(84,Math.floor(rm.w*.24)):-Math.min(84,Math.floor(rm.w*.24));
  const oy=rm.y<MINY+mh/2?-Math.min(42,Math.floor(rm.h*.2)):Math.min(42,Math.floor(rm.h*.2));
  const q=point(rm.x+ox,rm.y+oy);
  m.exits.push({...q,kind:'fixed'});
  rm.hasExit=true
 }

 // Helper to pick a safe interior floor spot inside a room avoiding entries, exits, bosses, and existing spots
 const placedPts=[...m.entries,...m.exits,...rooms.filter(r=>r.bossHall).map(r=>({x:r.x,y:r.y,boss:true}))];
 const roomSpot=(rm,dxFrac=0,dyFrac=0,preferZone=null)=>{
  const padX=Math.max(46,Math.floor(rm.w*.18)),padY=Math.max(38,Math.floor(rm.h*.2));
  const baseX=Math.round(rm.x+dxFrac*(rm.w/2-padX)),baseY=Math.round(rm.y+dyFrac*(rm.h/2-padY));
  const tries=[[0,0],[46,0],[-46,0],[0,34],[0,-34],[66,28],[-66,-28],[66,-28],[-66,28],[96,0],[-96,0]];
  for(const [tx,ty] of tries){
   const x=Math.max(rm.left+36,Math.min(rm.right-36,baseX+tx));
   const y=Math.max(rm.top+34,Math.min(rm.bottom-34,baseY+ty));
   if(preferZone!=null&&exWorldZone(m,{x,y})!==preferZone)continue;
   if(placedPts.some(o=>Math.hypot(o.x-x,(o.y-y)/.63)<(o.boss?115:46)))continue;
   const pt=point(x,y);
   placedPts.push(pt);
   return pt
  }
  const fallback=point(Math.max(rm.left+36,Math.min(rm.right-36,baseX)),Math.max(rm.top+34,Math.min(rm.bottom-34,baseY)));
  placedPts.push(fallback);
  return fallback
 };

 const roomForZone=z=>{
  const a=areas.find(o=>o.z===z);
  return rooms.find(r=>r.id===a?.roomId)||rooms[0]
 };

 // Primary district containers + thematic dungeon containers + +60% locked/key/corpse density ("幽廊伏击")
 const distMap=input.plots.districts;
 for(const a of areas){
  const rm=rooms.find(r=>r.id===a.roomId)||rooms[0];
  const [,kind]=distMap[a.z];
  const pt=roomSpot(rm,rm.bossHall?.78:-.35,rm.bossHall?-.62:-.25,a.z);
  m.sites.push({x:pt.x,y:pt.y,z:a.z,kind,size:kind==='medical'?3:a.rich?5:4,rich:a.rich,danger:a.danger,
   tag:'plot-'+a.z,title:input.plots.sourceTitles[a.z]});
  // Secondary field cache per district, heavily biased toward locked/key/corpse for catacombs
  const secKind=['locked','key','corpse','locked','key'][a.z%5];
  const pt2=roomSpot(rm,rm.bossHall?-.78:.45,rm.bossHall?.58:.32,a.z);
  m.sites.push({x:pt2.x,y:pt2.y,z:a.z,kind:secKind,size:secKind==='corpse'||secKind==='locked'&&a.rich?5:3,
   rich:a.rich,danger:a.danger,tag:'field-'+a.z})
 }
 // Guarantee clinic medical cabinet + extra dungeon theme caches across non-host rooms (+60% locked/key/corpse)
 let extraIdx=0;
 const addThemeCache=(rm,kind,title,size=4)=>{
  const pt=roomSpot(rm,(extraIdx%2?1:-1)*.35,(extraIdx%3-1)*.3);
  const rich=deposits.includes(pt.z);
  m.sites.push({x:pt.x,y:pt.y,z:pt.z,kind,size:kind==='medical'?3:size,rich,danger:1,tag:'dcache-'+(extraIdx++),title})
 };
 const clinicRm=rooms.find(r=>r.theme==='clinic')||outerRooms[0];
 addThemeCache(clinicRm,'medical','地宫医柜',3);
 const vaultRm=rooms.find(r=>r.theme==='vault')||outerRooms[1];
 addThemeCache(vaultRm,'treasure','密库珍宝匣',5);
 addThemeCache(vaultRm,'locked','铸铁上锁箱',4);
 const libRm=rooms.find(r=>r.theme==='library')||outerRooms[2];
 addThemeCache(libRm,'magic','禁书秘法柜',4);
 addThemeCache(libRm,'key','藏经钥匙匣',3);
 const armRm=rooms.find(r=>r.theme==='armory')||outerRooms[0];
 addThemeCache(armRm,'military','刑房军需箱',4);
 const cryptRm=rooms.find(r=>r.theme==='crypt')||outerRooms.at(-1);
 addThemeCache(cryptRm,'corpse','地宫精锐遗骸',5);
 addThemeCache(cryptRm,'locked','墓室封锁匣',4);

 // Mandatory order & special anchors (survey, cargo, mural, scouts, special events)
 const survRm=roomForZone(surveyZone);
 m.survey={...roomSpot(survRm,-.45,.55,surveyZone),kind:'survey',tag:'survey'};
 const cargoRm=roomForZone(deposits[0]);
 m.cargo={...roomSpot(cargoRm,.45,-.55,deposits[0]),kind:'liner',size:4,tag:'liner'};
 const muralRm=roomForZone(muralZone);
 m.mural={...roomSpot(muralRm,-.55,-.5,muralZone),kind:'cargo',size:4,tag:'mural'};

 // Special events: spring (clinic), cursed (crypt), peddler (shaft/outer), rift(s), moon (boss/outer)
 const evKinds=['spring','cursed','peddler',...Array(input.rifts).fill('rift'),'moon'];
 const evRooms=[clinicRm,cryptRm,outerRooms[0],outerRooms[Math.floor(outerRooms.length/2)],outerRooms.at(-1),rooms[0]];
 m.special=evKinds.map((kind,i)=>{
  const rm=evRooms[i%evRooms.length];
  const pt=roomSpot(rm,(i%2?-1:1)*.4,(i%3-1)*.35);
  return {...pt,kind,tag:'event-'+i}
 });
 // 2 Scouts placed in outer rooms revealing opposite zones
 for(let i=0;i<2;i++){
  const rm=outerRooms[i===0?0:Math.floor(outerRooms.length/2)];
  const pt=roomSpot(rm,0,rm.bossHall?.75:.4);
  const target=zones.find(z=>z!==pt.z)??zones[0];
  m.scouts.push({...pt,kind:'scout',target})
 }

 // Curated indoor interactive terrains (strictly outside r>=160 boss clear circle!)
 const bossCenters=rooms.filter(r=>r.bossHall).map(r=>({x:r.x,y:r.y}));
 const safeFromBoss=(x,y)=>bossCenters.every(b=>Math.hypot(b.x-x,(b.y-y)/.63)>=(dCfg.bossClearRadius||160)+12);
 const interact={tallGrass:[],puddles:[],explosives:[],lowCovers:[]};
 for(const rm of rooms){
  if(rm.bossHall)continue; // keep boss clear circle completely unobstructed
  if(rm.theme==='armory'){
   interact.explosives.push({x:rm.x-72,y:rm.y-24,z:rm.z,art:'brazier'},{x:rm.x+72,y:rm.y+26,z:rm.z,art:'cask'});
   interact.lowCovers.push({x:rm.x,y:rm.y+36,z:rm.z,art:'wall'})
  }else if(rm.theme==='library'){
   interact.lowCovers.push({x:rm.x-62,y:rm.y-10,z:rm.z,art:'bookshelf'},{x:rm.x+62,y:rm.y+12,z:rm.z,art:'bookshelf'});
   interact.tallGrass.push({x:rm.x-96,y:rm.y+48,rx:32,ry:18,z:rm.z})
  }else if(rm.theme==='crypt'){
   interact.lowCovers.push({x:rm.x-54,y:rm.y,z:rm.z,art:'sarcophagus'},{x:rm.x+56,y:rm.y-14,z:rm.z,art:'sarcophagus'});
   interact.tallGrass.push({x:rm.x+88,y:rm.y+44,rx:36,ry:20,z:rm.z},{x:rm.x-88,y:rm.y-42,rx:34,ry:18,z:rm.z});
   interact.explosives.push({x:rm.x,y:rm.y-46,z:rm.z,art:'brazier'})
  }else if(rm.theme==='clinic'){
   interact.puddles.push({x:rm.x,y:rm.y,rx:42,ry:22,z:rm.z});
   interact.tallGrass.push({x:rm.x-92,y:rm.y+42,rx:30,ry:17,z:rm.z})
  }else if(rm.theme==='vault'){
   interact.explosives.push({x:rm.x-68,y:rm.y+34,z:rm.z,art:'brazier'},{x:rm.x+68,y:rm.y-34,z:rm.z,art:'brazier'});
   interact.lowCovers.push({x:rm.x,y:rm.y-28,z:rm.z,art:'wall'})
  }else{
   interact.tallGrass.push({x:rm.x+76,y:rm.y-38,rx:34,ry:18,z:rm.z});
   interact.explosives.push({x:rm.x-64,y:rm.y+28,z:rm.z,art:'brazier'})
  }
 }
 // Filter any accidental boss-circle intrusion
 for(const k of Object.keys(interact)){
  interact[k]=interact[k].filter(o=>safeFromBoss(o.x,o.y))
 }

 // 3-color door torches at every corridor-room entrance
 const torches=[];
 for(const co of corridors){
  if(co.caved)continue;
  const ra=rooms[co.a],rb=rooms[co.b];
  const colorFor=(r1,r2)=>(r1.bossHall||r2.bossHall)?'crimson':
   (r1.hasExit||r2.hasExit||r1.theme==='vault'||r2.theme==='vault'||r1.theme==='library'||r2.theme==='library')?'cyan':'gold';
  const col=colorFor(ra,rb);
  const p0=co.pts[0],p1=co.pts[1],pn=co.pts.at(-1),pn1=co.pts.at(-2);
  const addDoorTorch=(rm,toward)=>{
   const dx=toward.x-rm.x,dy=toward.y-rm.y;
   let tx,ty;
   if(Math.abs(dx)>Math.abs(dy)){
    tx=dx>0?rm.right-8:rm.left+8;ty=Math.max(rm.top+24,Math.min(rm.bottom-24,toward.y))
   }else{
    tx=Math.max(rm.left+24,Math.min(rm.right-24,toward.x));ty=dy>0?rm.bottom-10:rm.top+10
   }
   torches.push({x:Math.round(tx),y:Math.round(ty),col})
  };
  addDoorTorch(ra,p1);addDoorTorch(rb,pn1)
 }

 m.dungeon={rooms,corridors,caveIns,torches,interact,mainW,sideW};
 return m
}

function exDungeonRoute(m){
 const pt=(x,y)=>({x:Math.round(x),y:Math.round(y)}),copy=q=>pt(q.x,q.y);
 const d=m.dungeon,main=m.areas.map(copy),arms=[],links=[],hubs=[];
 function road(nodes,mode){
  const knots=nodes.map(copy),samples=[];
  for(let k=1;k<knots.length;k++){
   const a=knots[k-1],b=knots[k],n=Math.max(1,Math.ceil(range(a,b)/10));
   for(let i=0;i<n;i++)samples.push(pt(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))
  }
  samples.push(knots.at(-1));
  return {knots,samples,width:mode==='spine'?86:64,mode}
 }
 // Spine runs along all open outer ring corridors
 const ringNodes=[];
 const outerRooms=d.rooms.slice(1);
 for(const co of d.corridors){
  if(co.caved)continue;
  if(co.ring){
   if(!ringNodes.length)ringNodes.push(...co.pts);
   else ringNodes.push(...co.pts.slice(1))
  }else{
   links.push(road(co.pts,'loop'))
  }
 }
 const spine=road(ringNodes.length>=2?ringNodes:[d.rooms[0],outerRooms[0]],'spine');
 for(const r of d.rooms)hubs.push(copy(r));
 for(const e of m.entries){
  const rm=d.rooms.reduce((v,q)=>range(q,e)<range(v,e)?q:v);
  arms.push(road([e,rm],'arm'))
 }
 for(const e of m.exits){
  const rm=d.rooms.reduce((v,q)=>range(q,e)<range(v,e)?q:v);
  arms.push(road([e,rm],'arm'))
 }
 return {exMap:m,terrainSeed:m.seed,propSeed:m.seed,main,spine,arms,links,all:[spine,...arms,...links],
  hubs,anchors:m.areas.map(a=>({...copy(a),zone:a.z})),crossings:[],entry:copy(m.entries[m.entryIndex]),number:0}
}

function exDungeonSurface(r){
 const m=r.exMap,d=m.dungeon,mw=exMapW(m),mMaxY=exMapMaxY(m),s=bankSize;
 const cols=Math.ceil(mw/s),rows=Math.ceil((mMaxY+80)/s),size=cols*rows;
 // Anti-carve: fill entire canvas with solid stone wall mass (ABYSS), then carve rooms & active corridors!
 const floorMap=new Uint8Array(size);floorMap.fill(ABYSS);
 const roads=new Uint8Array(size);
 const carveRect=(arr,val,x0,y0,x1,y1)=>{
  const c0=Math.max(0,Math.floor(x0/s)),c1=Math.min(cols-1,Math.ceil(x1/s));
  const r0=Math.max(0,Math.floor(y0/s)),r1=Math.min(rows-1,Math.ceil(y1/s));
  for(let rr=r0;rr<=r1;rr++)arr.fill(val,rr*cols+c0,rr*cols+c1+1)
 };
 for(const rm of d.rooms){
  carveRect(floorMap,LAND,rm.left,rm.top,rm.right,rm.bottom)
 }
 for(const co of d.corridors){
  if(co.caved)continue;
  const hw=Math.ceil(co.width/2);
  for(let i=1;i<co.pts.length;i++){
   const a=co.pts[i-1],b=co.pts[i];
   const x0=Math.min(a.x,b.x)-hw,x1=Math.max(a.x,b.x)+hw;
   const y0=Math.min(a.y,b.y)-hw,y1=Math.max(a.y,b.y)+hw;
   carveRect(floorMap,LAND,x0,y0,x1,y1);
   if(co.ring){
    const rw=Math.min(26,Math.floor(hw*.55));
    carveRect(roads,1,Math.min(a.x,b.x)-rw,Math.min(a.y,b.y)-rw,Math.max(a.x,b.x)+rw,Math.max(a.y,b.y)+rw)
   }
  }
 }
 return {cols,floorMap,roads}
}

function exDungeonDeploy(m){
 const d=m.dungeon,choose=nightRoster(),cfg=exCfg('map'),rows=DB.all('enemy_spawn');
 const safeEntry=pt=>m.entries.every(e=>range(e,pt)>=expedition.entryClearance);
 function put(q,type,role,angle){
  const u=spawn(type,q.x,q.y);u.exRole=role;u.exHeading=angle;
  if(!safeEntry(u))throw Error('地宫入口不安全 '+u.zone);
  return u
 }
 function walk(q,to,type,role){
  const e=put(q,type,role,dir(q,to));
  if(e.zone===zoneAt(to.x,to.y)&&safeFoot(to.x,to.y,11)&&lineClear(q,to)){
   e.exPatrol={from:{...e.home},to,out:true,wait:role==='patrol'?0:cfg.patrol.turn}
  }
  return e
 }
 // 1. Bosses at center of boss-bearing district areas
 for(const a of m.areas){
  const king=expedition.zones[a.z][4];
  if(king)put(a,choose(a,king),'king',Math.PI/2).exSeat=a.z
 }
 // 2. Room patrols & guards across non-boss rooms (strictly >= entryClearance from all 3 entries)
 for(const rm of d.rooms){
  if(rm.bossHall)continue;
  const centerPt=shorePoint(rm.x,rm.y,11);
  if(!safeEntry(centerPt))continue;
  const area=m.areas.find(a=>a.z===rm.z)||m.areas[0];
  const elite=area.danger===2||hasCovenant('eliteSwarm')&&Math.random()<.35;
  const count=elite?3:2,squadId=enemies.length;
  const pack=rollSquad(rows.find(row=>row.zone===rm.z),count,+elite,area.danger>0);
  const spanX=Math.min(82,Math.floor(rm.w*.24));
  const pFrom=shorePoint(rm.x-spanX,rm.y,11),pTo=shorePoint(rm.x+spanX,rm.y,11);
  for(let j=0;j<count;j++){
   const st=shorePoint(pFrom.x,pFrom.y+(j-(count-1)/2)*18,11);
   const en=shorePoint(pTo.x,pTo.y+(j-(count-1)/2)*18,11);
   if(!safeEntry(st))continue;
   const u=walk(st,en,pack?.[j]||choose(st,elite&&!j?'elite':'regular'),'patrol');
   u.squadId=squadId
  }
 }
 // 3. Corridor sentries along open straight ring corridors
 for(const co of d.corridors){
  if(co.caved||!co.ring||co.pts.length!==2)continue;
  const a=co.pts[0],b=co.pts[1];
  const mid={x:Math.round((a.x+b.x)/2),y:Math.round((a.y+b.y)/2)};
  const p0=shorePoint(mid.x,mid.y,11);
  if(!safeEntry(p0))continue;
  const z0=zoneAt(p0.x,p0.y);
  const horiz=a.y===b.y;
  const p1=shorePoint(mid.x+(horiz?70:0),mid.y+(horiz?0:46),11);
  const u=walk(p0,zoneAt(p1.x,p1.y)===z0?p1:p0,choose(p0,'regular'),'wander');
  u.exRole='wander'
 }
 // 4. Mimic in a rich or vault room
 const vaultRm=d.rooms.find(r=>r.theme==='vault'||(!r.bossHall&&m.deposits.includes(r.z)));
 if(vaultRm){
  const mp=shorePoint(vaultRm.x+56,vaultRm.y+36,12);
  if(safeEntry(mp)&&safeFoot(mp.x,mp.y,12))spawn('mimic',mp.x,mp.y)
 }
}

function exDungeonPaint(m){
 const d=m.dungeon,mw=exMapW(m),mMaxY=exMapMaxY(m);
 // 1. Fill dark stone vault backdrop across entire canvas
 rect(0,0,mw,mMaxY+80,'#120e1b');
 // Subtle carved ceiling block texture on solid wall mass
 for(let y=126;y<mMaxY+70;y+=22){
  for(let x=(y%44?0:16);x<mw;x+=32){
   if(tileAt(x+8,y+8)!==ABYSS)continue;
   rect(x,y,31,21,'#181323');
   rect(x+1,y+1,29,1,'#29223866');
   rect(x+1,y+1,1,19,'#261e3455')
  }
 }
 // 2. Paint carved stone floors for corridors first, then rooms with distinct themes
 const paintTiles=(x0,y0,w,h,base,alt,trim)=>{
  rect(x0,y0,w,h,base);
  for(let y=y0;y<y0+h;y+=16){
   for(let x=x0+((y-y0)%32?0:12);x<x0+w;x+=24){
    const bw=Math.min(23,x0+w-x),bh=Math.min(15,y0+h-y);
    if(bw<3||bh<3)continue;
    rect(x,y,bw,bh,(x+y)%5?base:alt);
    rect(x,y,bw,1,trim);rect(x,y,1,bh,'#0b081444')
   }
  }
 };
 for(const co of d.corridors){
  if(co.caved)continue;
  const hw=Math.ceil(co.width/2);
  for(let i=1;i<co.pts.length;i++){
   const a=co.pts[i-1],b=co.pts[i];
   const x0=Math.min(a.x,b.x)-hw,y0=Math.min(a.y,b.y)-hw;
   const w=Math.abs(b.x-a.x)+hw*2,h=Math.abs(b.y-a.y)+hw*2;
   paintTiles(x0,y0,w,h,'#2e2a3a','#353042','#635a7538');
   if(co.ring){
    // Center inlaid guiding runner strip
    const rw=18;
    rect(Math.min(a.x,b.x)-rw,Math.min(a.y,b.y)-rw,Math.abs(b.x-a.x)+rw*2,Math.abs(b.y-a.y)+rw*2,'#463d5248')
   }
  }
 }
 for(const rm of d.rooms){
  const th=exDungeonThemes[rm.theme]||exDungeonThemes.shaft;
  paintTiles(rm.left,rm.top,rm.w,rm.h,th.floor,'#2c2638','#9e92a82e');
  // Theme floor emblems & rugs
  if(rm.theme==='boss'){
   // Royal crimson carpet & ritual circle (safe, flat floor art)
   rect(rm.x-44,rm.top+16,88,rm.h-32,'#6e1b30');
   rect(rm.x-40,rm.top+18,80,rm.h-36,'#8a233d');
   rect(rm.x-40,rm.top+18,2,rm.h-36,'#e3b55a');rect(rm.x+38,rm.top+18,2,rm.h-36,'#e3b55a');
   ring(rm.x,rm.y,86,54,'#ff666644',0,TAU,2);ring(rm.x,rm.y,48,30,'#ffd26b55',0,TAU,1.5);
   // Wall-hugging corner decorative pillars (purely near far corners outside boss circle)
   for(const sx of [-1,1])for(const sy of [-1,1]){
    const px=rm.x+sx*(rm.w/2-22),py=rm.y+sy*(rm.h/2-22);
    rect(px-10,py-10,20,20,'#261e2e');rect(px-8,py-8,16,16,'#625268');rect(px-8,py-8,16,3,'#b59ea8')
   }
  }else if(rm.theme==='armory'){
   rect(rm.x-36,rm.y-22,72,44,'#222630');
   for(let i=-30;i<=30;i+=10)rect(rm.x+i,rm.y-22,2,44,'#60687a')
  }else if(rm.theme==='library'){
   ring(rm.x,rm.y,58,36,'#78d4ff4c',0,TAU,2);ring(rm.x,rm.y,26,16,'#e5be6a66',0,TAU,1.5)
  }else if(rm.theme==='vault'){
   rect(rm.left+12,rm.top+12,rm.w-24,rm.h-24,'#4d365933');
   ring(rm.x,rm.y,48,30,'#ffd26b66',0,TAU,2);
   poly('#ffd26b55',rm.x,rm.y-22,rm.x+24,rm.y,rm.x,rm.y+22,rm.x-24,rm.y)
  }else if(rm.theme==='clinic'){
   rect(rm.x-54,rm.y-28,108,56,'#27423e77');
   rect(rm.x-48,rm.y-24,96,48,'#3a6e6a44')
  }
 }

 // 3. Pseudo-2.5D masonry wall faces wherever ABYSS sits immediately north of carved LAND!
 const stepX=12,wallH=18;
 for(let y=MINY-24;y<mMaxY+20;y+=6){
  for(let x=12;x<mw-12;x+=stepX){
   if(tileAt(x,y)===ABYSS&&tileAt(x,y+6)===LAND){
    rect(x,y-wallH+6,stepX,wallH,'#362f45');
    rect(x,y-wallH+6,stepX,3,'#786c8c'); // bright top rim distinguishes wall edge from floor
    rect(x,y-wallH+12,stepX,1,'#221c2e');
    rect(x,y+4,stepX,4,'#0a071477') // foot shadow on stone floor
   }
  }
 }
 // Side edges (west/east rims where ABYSS meets LAND horizontally)
 for(let y=MINY-12;y<mMaxY+12;y+=12){
  for(let x=12;x<mw-12;x+=6){
   const k=tileAt(x,y);
   if(k===ABYSS&&(tileAt(x+6,y)===LAND||tileAt(x-6,y)===LAND)){
    rect(x,y,6,12,'#504661');rect(x,y,2,12,'#827596')
   }
  }
 }

 // 4. Cave-in rubble piles & broken timber supports on blocked corridors
 for(const cv of d.caveIns){
  oval(cv.x,cv.y,44,24,'#140f1eaa');
  for(let i=-3;i<=3;i++){
   const rx=cv.x+i*11,ry=cv.y+(i%2)*8-4;
   poly(ink,rx-10,ry+6,rx-6,ry-10,rx+8,ry-8,rx+12,ry+6);
   poly('#5c5163',rx-8,ry+4,rx-4,ry-8,rx+6,ry-6,rx+10,ry+4);
   line(rx-4,ry-8,rx+5,ry-6,'#9e8f9e',2)
  }
  line(cv.x-26,cv.y+8,cv.x+24,cv.y-14,'#8c5638',4);
  line(cv.x-18,cv.y-12,cv.x+26,cv.y+10,'#6e412c',4)
 }

 // 5. Entry moonlight shafts & Exit cyan staircases
 for(const en of m.entries){
  oval(en.x,en.y,34,18,'#9bcfff2c');oval(en.x,en.y,20,10,'#d4eeff42');
  glow(en.x,en.y-10,46,'#9ad6ff',.32)
 }
 for(const ex of m.exits){
  for(let i=0;i<4;i++){
   rect(ex.x-22+i*3,ex.y-16+i*6,44-i*6,5,'#25404f');
   rect(ex.x-21+i*3,ex.y-16+i*6,42-i*6,1,'#7df2ff')
  }
  glow(ex.x,ex.y-6,44,'#59f0ff',.38)
 }

 // 6. 3-color door guide torches (warm gold main / cyan exit & vault / crimson boss)
 const torchHex={gold:'#ffad3b',cyan:'#66ebff',crimson:'#ff4a5c'};
 for(const tc of d.torches){
  const col=torchHex[tc.col]||torchHex.gold;
  rect(tc.x-3,tc.y-12,6,12,'#261e2e');
  rect(tc.x-2,tc.y-14,4,4,col);
  glow(tc.x,tc.y-12,26,col,.44);glow(tc.x,tc.y-12,10,'#fff5d6',.45)
 }
}

function exDungeonSketch(m,interactive=false){
 const d=m.dungeon,mw=exMapW(m),mMaxY=exMapMaxY(m),svgH=mMaxY+147;
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const label=(a,txt,dy,col,size)=>'<text x="'+a.x+'" y="'+(a.y+dy)+'" font-size="'+size+'" fill="'+col+'" stroke="#0f1220" stroke-width="13" paint-order="stroke">'+esc(txt)+'</text>';
 let s='<rect width="'+mw+'" height="'+svgH+'" fill="#111626"/>';
 // Subtle architectural blueprint grid
 for(let x=200;x<mw;x+=240)s+='<line x1="'+x+'" y1="100" x2="'+x+'" y2="'+svgH+'" stroke="#23304d" stroke-width="3"/>';
 for(let y=220;y<svgH;y+=220)s+='<line x1="0" y1="'+y+'" x2="'+mw+'" y2="'+y+'" stroke="#23304d" stroke-width="3"/>';
 // Corridors (open vs red dashed cave-in)
 for(const co of d.corridors){
  const pts=co.pts.map(q=>q.x+','+q.y).join(' ');
  if(co.caved){
   s+='<polyline points="'+pts+'" fill="none" stroke="#80323c" stroke-width="24" stroke-dasharray="28 20"/>'
  }else{
   s+='<polyline points="'+pts+'" fill="none" stroke="'+(co.ring?'#4c6c94':'#695a88')+'" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/>';
   s+='<polyline points="'+pts+'" fill="none" stroke="'+(co.ring?'#8cb7e6':'#b39be0')+'" stroke-width="10" stroke-dasharray="18 14"/>'
  }
 }
 // Rooms
 for(const rm of d.rooms){
  const th=exDungeonThemes[rm.theme]||exDungeonThemes.shaft;
  const stroke=rm.bossHall?'#ff5c6c':rm.theme==='vault'?'#ffd26b':rm.hasExit?'#66ebff':'#7a9bc4';
  s+='<rect x="'+rm.left+'" y="'+rm.top+'" width="'+rm.w+'" height="'+rm.h+'" rx="12" fill="#1a243b" stroke="'+stroke+'" stroke-width="10"/>';
  s+=label(rm,rm.title,-26,th.accent,54)
 }
 // Red X cave-in markers
 for(const cv of d.caveIns){
  s+='<path d="M'+(cv.x-34)+','+(cv.y-34)+' L'+(cv.x+34)+','+(cv.y+34)+' M'+(cv.x+34)+','+(cv.y-34)+' L'+(cv.x-34)+','+(cv.y+34)+'" stroke="#ff5263" stroke-width="18" stroke-linecap="round"/>';
  s+=label(cv,'塌方',58,'#ff8c96',48)
 }
 // District intel pills (clickable just like outdoor maps)
 for(const a of m.areas){
  const known=exMapIntelligence(m,a.z),col=known.known&&a.rich?'#ffd480':'#dce6f7';
  if(interactive&&!known.known)s+='<g data-do="exmap-peek-'+a.z+'" style="cursor:pointer">';
  s+='<rect x="'+(a.x-196)+'" y="'+(a.y+4)+'" width="392" height="122" rx="14" fill="#101524e6" stroke="'+col+'" stroke-width="5"/>';
  s+=label(a,exMapSector(a.z),54,col,60)+label(a,known.known?known.loot+' · '+known.risk:'情报未知',106,'#c9d4e6',44);
  if(interactive&&!known.known)s+='</g>'
 }
 // Entry shafts (1, 2, 3) & Exit stairs (cyan diamonds)
 for(const [i,q] of m.entries.entries()){
  const col=i===m.entryIndex?'#ffd282':'#a7b7cc';
  s+='<circle cx="'+q.x+'" cy="'+q.y+'" r="56" fill="'+col+'" stroke="#101524" stroke-width="8"/><text x="'+q.x+'" y="'+(q.y+28)+'" font-size="84" fill="#101524">'+(i+1)+'</text>'
 }
 for(const q of m.exits){
  s+='<path d="M'+q.x+','+(q.y-58)+' L'+(q.x+58)+','+q.y+' L'+q.x+','+(q.y+58)+' L'+(q.x-58)+','+q.y+'Z" fill="#68f2e8" stroke="#101524" stroke-width="8"/>'
 }
 const title='烬月地牢平面图 · '+d.rooms.length+' 厅 · '+d.caveIns.length+' 处塌方';
 return '<svg role="img" aria-label="'+esc(title).replaceAll('"','&quot;')+'" style="display:block;width:100%;height:24cqw" text-anchor="middle" font-weight="700" viewBox="-12 100 '+(mw+24)+' '+(mMaxY-53)+'">'+s+'</svg>'
}
