'use strict';
// Map 3.0 Multi-Floor Vertical Exploration Engine (B1/B2 + 1F + 2F/3F):
// Seamless 0.25s fade floor switching, full live entity/loot/drop persistence
// across floors, cross-floor de-aggro isolation, one-way high-floor window/ledge
// escape drops (<=5% HP non-lethal), dark subterranean lantern aura (+20%/+35%
// loot bonus), HUD floor badge, and layered atlas map tabs.
const exFloors=(()=>{
 let fadeTimer=0,fadeDur=0.25,atlasViewFloor='';

 function mainFloorId(m){
  return m?.form==='dungeon'?'B1':'1F'
 }

 function list(m){
  return Array.isArray(m?.floors)&&m.floors.length?m.floors:[]
 }

 function currentId(m=route?.exMap){
  if(!m||!list(m).length)return mainFloorId(m);
  const cur=trip?.ex?.curFloor;
  return list(m).some(f=>f.id===cur)?cur:mainFloorId(m)
 }

 function current(m=route?.exMap){
  const id=currentId(m);
  return list(m).find(f=>f.id===id)||null
 }

 function byId(m,id){
  return list(m).find(f=>f.id===id)||null
 }

 function isSubFloor(m=route?.exMap){
  const f=current(m);
  return !!f&&!f.main
 }

 function cacheRoot(){
  if(!trip?.ex)return null;
  if(!trip.ex.floorCache||typeof trip.ex.floorCache!=='object')trip.ex.floorCache={};
  return trip.ex.floorCache
 }

 function cloneUnit(u){return JSON.parse(JSON.stringify(u))}

 function saveCurrentToCache(m){
  const root=cacheRoot(),id=currentId(m);
  if(!root||!id)return;
  // Cross-floor de-aggro isolation: enemies on the left floor disengage cleanly
  const savedEnemies=enemies.map(e=>{
   const c=cloneUnit(e);
   c.aggro=false;c.alertMeter=0;c.cast=null;c.wait=Math.max(c.wait||0,.25);
   return c
  });
  root[id]={
   enemies:savedEnemies,
   chests:chests.map(b=>{
    const c=cloneUnit(b);delete c.recent;return c
   }),
   events:events.map(cloneUnit),
   drops:drops.map(cloneUnit),
   stains:stains.map(cloneUnit),
   brokenProps:Array.isArray(trip?.ex?.brokenProps)?trip.ex.brokenProps.slice():[],
   exitsVisited:true
  }
 }

 function buildSubFloorSurface(f){
  const mw=f.w,mMaxY=MINY+f.h,s=bankSize;
  const cols=Math.ceil(mw/s),rows=Math.ceil((mMaxY+80)/s),size=cols*rows;
  const floorMap=new Uint8Array(size);floorMap.fill(ABYSS);
  const roads=new Uint8Array(size);
  const carve=(arr,val,x0,y0,x1,y1)=>{
   const c0=Math.max(0,Math.floor(x0/s)),c1=Math.min(cols-1,Math.ceil(x1/s));
   const r0=Math.max(0,Math.floor(y0/s)),r1=Math.min(rows-1,Math.ceil(y1/s));
   for(let rr=r0;rr<=r1;rr++)arr.fill(val,rr*cols+c0,rr*cols+c1+1)
  };
  for(const rm of f.rooms||[])carve(floorMap,LAND,rm.left,rm.top,rm.right,rm.bottom);
  for(const co of f.corridors||[]){
   if(co.caved)continue;
   const hw=Math.ceil((co.width||88)/2);
   for(let i=1;i<co.pts.length;i++){
    const a=co.pts[i-1],b=co.pts[i];
    carve(floorMap,LAND,Math.min(a.x,b.x)-hw,Math.min(a.y,b.y)-hw,Math.max(a.x,b.x)+hw,Math.max(a.y,b.y)+hw);
    if(co.ring)carve(roads,1,Math.min(a.x,b.x)-20,Math.min(a.y,b.y)-20,Math.max(a.x,b.x)+20,Math.max(a.y,b.y)+20)
   }
  }
  return {cols,floorMap,roads}
 }

 function paintSubFloor(m,f){
  const mw=f.w,mMaxY=MINY+f.h;
  const isUpper=f.id==='2F'||f.id==='3F';
  const isB2=f.id==='B2';
  // Backdrop: upper floors show dark dimmed exterior void below; basements show deep stone bedrock
  rect(0,0,mw,mMaxY+80,isUpper?'#0b0d14':'#0d0a14');
  if(isUpper){
   // Subtle exterior depth grid/roofline hint below balcony edges
   for(let y=126;y<mMaxY+60;y+=28)for(let x=0;x<mw;x+=44){
    if(tileAt(x+12,y+12)!==ABYSS)continue;
    rect(x,y,42,26,'#111520');rect(x+2,y+2,38,1,'#242d4044')
   }
  }else{
   for(let y=126;y<mMaxY+60;y+=20)for(let x=(y%40?0:14);x<mw;x+=28){
    if(tileAt(x+8,y+8)!==ABYSS)continue;
    rect(x,y,27,19,'#14101e');rect(x+1,y+1,25,1,'#27203866')
   }
  }
  const texPat=typeof exMapAssets==='object'?exMapAssets.pattern(c,isUpper?'groundCitadels':'groundDungeon'):null;
  const fillStone=(x0,y0,w,h,tint,trim)=>{
   if(texPat){
    c.save();c.fillStyle=texPat;c.fillRect(x0,y0,w,h);
    c.fillStyle=tint;c.fillRect(x0,y0,w,h);c.restore()
   }else{
    rect(x0,y0,w,h,tint);
    for(let y=y0;y<y0+h;y+=16)for(let x=x0+((y-y0)%32?0:10);x<x0+w;x+=22){
     const bw=Math.min(21,x0+w-x),bh=Math.min(15,y0+h-y);
     if(bw<3||bh<3)continue;
     rect(x,y,bw,bh,(x+y)%5?tint:'#342e42');
     rect(x,y,bw,1,trim);rect(x,y,1,bh,'#0b081444')
    }
   }
  };
  for(const co of f.corridors||[]){
   if(co.caved)continue;
   const hw=Math.ceil((co.width||88)/2);
   for(let i=1;i<co.pts.length;i++){
    const a=co.pts[i-1],b=co.pts[i];
    fillStone(Math.min(a.x,b.x)-hw,Math.min(a.y,b.y)-hw,Math.abs(b.x-a.x)+hw*2,Math.abs(b.y-a.y)+hw*2,
     isUpper?'#453c48aa':'#2b2838aa','#8c829e38')
   }
  }
  for(const rm of f.rooms||[]){
   const tint=rm.theme==='boss'?'#4a2436aa':rm.theme==='vault'?'#473552aa':rm.theme==='clinic'?'#294240aa':
    rm.theme==='canal'?'#223642aa':isUpper?'#4a3e48aa':'#302c3daa';
   fillStone(rm.left,rm.top,rm.w,rm.h,tint,'#a89cb833');
   if(rm.theme==='boss'||rm.theme==='bell'){
    rect(rm.x-38,rm.top+16,76,rm.h-32,'#6e1a2e');rect(rm.x-34,rm.top+18,68,rm.h-36,'#8c213b');
    rect(rm.x-34,rm.top+18,2,rm.h-36,'#e8b85a');rect(rm.x+32,rm.top+18,2,rm.h-36,'#e8b85a');
    ring(rm.x,rm.y,68,42,'#ff666644',0,TAU,2)
   }else if(rm.theme==='canal'){
    // Wet drainage stream channel along edge of B1 smuggler/sewer canal
    rect(rm.left+12,rm.y-12,rm.w-24,24,'#183f4d88');
    rect(rm.left+14,rm.y-8,rm.w-28,16,'#2a6b7d66')
   }else if(rm.theme==='vault'){
    ring(rm.x,rm.y,44,28,'#ffd26b66',0,TAU,2)
   }else if(rm.theme==='crystal'){
    for(let i=-2;i<=2;i++)line(rm.left+24+i*38,rm.top+18,rm.left+52+i*38,rm.bottom-18,'#bf78ff44',2)
   }
  }
  // Pseudo-2.5D masonry wall faces where ABYSS meets LAND directly to the south
  for(let y=MINY-24;y<mMaxY+20;y+=6){
   for(let x=12;x<mw-12;x+=12){
    if(tileAt(x,y)===ABYSS&&tileAt(x,y+6)===LAND){
     rect(x,y-14,12,20,isUpper?'#4a3d4a':'#342e45');
     rect(x,y-14,12,3,isUpper?'#a89288':'#7b7294');
     rect(x,y-5,12,1,'#1e192b');
     rect(x,y+5,12,4,'#08061280')
    }
   }
  }
  for(let y=MINY-12;y<mMaxY+12;y+=12){
   for(let x=12;x<mw-12;x+=6){
    if(tileAt(x,y)===ABYSS&&(tileAt(x+6,y)===LAND||tileAt(x-6,y)===LAND)){
     rect(x,y,6,12,isUpper?'#61505e':'#4c4361');rect(x,y,2,12,'#8e82a3')
    }
   }
  }
  // Wall sconces / torches
  const hex={gold:'#ffad3b',cyan:'#66ebff',crimson:'#ff4a5c'};
  for(const tc of f.torches||[]){
   const col=hex[tc.col]||hex.gold;
   rect(tc.x-3,tc.y-12,6,12,'#241d2c');rect(tc.x-2,tc.y-14,4,4,col);
   glow(tc.x,tc.y-12,isB2?32:26,col,.48);glow(tc.x,tc.y-12,10,'#fff5d6',.45)
  }
  // Exits (e.g. hidden underground mine ladder or B2 rift)
  for(const ex of f.exits||[]){
   for(let i=0;i<4;i++){
    rect(ex.x-20+i*3,ex.y-14+i*5,40-i*6,4,'#25404f');
    rect(ex.x-19+i*3,ex.y-14+i*5,38-i*6,1,'#7df2ff')
   }
   glow(ex.x,ex.y-6,40,'#59f0ff',.42)
  }
 }

 function applyFloorGeometry(m,f,visualOnly=false){
  if(f.main){
   setMapBounds(exMapW(m),exMapMaxY(m));
   if(!visualOnly){
    walls=[];sceneryProps=[];
    exWorldTerrain(route);
   }
   drawTo(world,()=>{
    if(m.form==='dungeon'&&typeof exDungeonPaint==='function')exDungeonPaint(m);
    else if(m.blueprint&&typeof exOrganicPaint==='function')exOrganicPaint(m);
    else{
     // Fallback to legacy v3 outdoor paint
     if(typeof exBiomeGroundPaint==='function')exBiomeGroundPaint(m);
     exLandPaint(m);exPlotGround(m.plots)
    }
   });
   if(!visualOnly){
    exMapLanes(m);
    bakeMap()
   }
   return
  }
  // Sub-floor geometry
  setMapBounds(f.w,MINY+f.h);
  if(!visualOnly){
   walls=[];sceneryProps=[];
   const v=buildSubFloorSurface(f);
   relief=v.floorMap;landCols=v.cols;exTrialRoadMask=v.roads;glimmers=[];
   if(Array.isArray(f.walls))walls.push(...f.walls);
   if(Array.isArray(f.props))sceneryProps.push(...f.props);
   if(typeof exInteractInit==='function'){
    const subM={version:3,form:'dungeon',seed:m.seed+f.seedOffset,mapId:m.mapId,
     bounds:{w:f.w,h:f.h},dungeon:{interact:f.interact||{}}};
    sceneryProps.push(...exInteractInit(subM))
   }
   buildLanes();
  }
  drawTo(world,()=>{paintSubFloor(m,f)});
  if(!visualOnly)bakeMap()
 }

 function spawnSubFloorEntities(m,f){
  enemies=[];chests=[];events=[];drops=[];stains=[];
  const choose=nightRoster(),rows=DB.all('enemy_spawn');
  const lootBonus=f.lootBonus||1;
  // Spawn containers with floor loot value bonus (+20% B1, +35% B2, high-tier 2F/3F)
  for(const site of f.sites||[]){
   const sz=Math.min(5,(site.size||4)+(lootBonus>=1.3&&site.kind!=='medical'&&site.kind!=='key'?1:0));
   const box=exSearchSpawn({...site,size:sz,rich:site.rich||lootBonus>=1.2});
   if(site.tag)box.exPlace=site.tag;
   box.exFloor=f.id
  }
  // Spawn sub-floor events (e.g. B2 deep rift, B1 cursed chest, clinic spring)
  for(const ev of f.events||[]){
   if(typeof exMapEvent==='function')exMapEvent(ev)
  }
  // Spawn sub-floor enemies safely away from stair arrival points
  const safeStairs=pt=>(f.stairs||[]).every(st=>range(pt,st)>=92);
  const squadLead=new Map();
  for(const sp of f.enemies||[]){
   const pt=shorePoint(sp.x,sp.y,11);
   if(!safeStairs(pt)&&!sp.boss)continue;
   const type=sp.type||choose(pt,sp.boss?(expedition.zones[sp.z]?.[4]||'lord'):sp.elite?'elite':'regular');
   const u=spawn(type,pt.x,pt.y);
   u.exRole=sp.boss?'king':'guard';u.exHeading=sp.heading??Math.PI/2;
   if(sp.boss)u.exSeat=sp.z;
   if(sp.squad!=null&&!u.boss&&!u.summon&&u.type!=='mimic'){
    if(!squadLead.has(sp.squad))squadLead.set(sp.squad,enemies.length-1);
    u.squadId=squadLead.get(sp.squad)
   }
   if(sp.patrolTo&&safeFoot(sp.patrolTo.x,sp.patrolTo.y,11)&&lineClear(pt,sp.patrolTo)){
    u.exPatrol={from:{...u.home},to:sp.patrolTo,out:true,wait:0}
   }
  }
 }

 function restoreFloorFromCache(m,f){
  const root=cacheRoot(),snap=root?.[f.id];
  if(!snap)return false;
  enemies=snap.enemies.map(cloneUnit);
  chests=snap.chests.map(cloneUnit);
  events=snap.events.map(cloneUnit);
  drops=snap.drops.map(cloneUnit);
  stains=snap.stains.map(cloneUnit);
  if(trip?.ex)trip.ex.brokenProps=Array.isArray(snap.brokenProps)?snap.brokenProps.slice():[];
  if(typeof exInteractSyncBroken==='function')exInteractSyncBroken();
  return true
 }

 function nearStair(m=route?.exMap){
  const f=current(m);
  if(!f||!Array.isArray(f.stairs))return null;
  let best=null,bestD=48;
  for(const st of f.stairs){
   const d=range(p,st);
   if(d<bestD){bestD=d;best=st}
  }
  return best
 }

 function switchTo(stair){
  const m=route?.exMap;
  if(!m||!stair||home||gmTraining)return false;
  const target=byId(m,stair.toFloor);
  if(!target)return false;
  // 1. Save outgoing floor entities cleanly (and de-aggro them)
  saveCurrentToCache(m);
  // 2. Switch active floor id
  if(!trip.ex)trip.ex={};
  trip.ex.curFloor=target.id;
  atlasViewFloor=target.id;
  fadeTimer=fadeDur;
  // Clear transient projectiles & open interactions
  orbs=[];if(typeof clearPlayerProjectiles==='function')clearPlayerProjectiles();
  activeEvent=visibleEvent=visibleChest=null;
  if(exSearchState&&typeof exSearchClose==='function')exSearchClose();
  // 3. Apply target floor terrain, collision & nav
  applyFloorGeometry(m,target,false);
  // 4. Restore cached floor entities OR materialize on first visit
  if(!restoreFloorFromCache(m,target)){
   if(target.main){
    // Should already be cached before leaving main floor, but guard anyway
    exMapDeploy(m)
   }else{
    spawnSubFloorEntities(m,target)
   }
  }
  // 5. Place player safely at destination coordinates
  const dest=safeFoot(stair.toX,stair.toY,11)?{x:stair.toX,y:stair.toY}:shorePoint(stair.toX,stair.toY,11);
  p.x=dest.x;p.y=dest.y;p.foot={x:dest.x,y:dest.y};p.vx=0;p.vy=0;
  // 6. One-way window/ledge escape drop feedback
  if(stair.oneWay){
   p.wait=Math.max(p.wait||0,.3);
   sound('step',p.x,.75);jolt(2.2);burst(p.x,p.y,'#c9b8a3',14);
   if(!gmFlags?.god&&p.inv<=0&&p.hp>1){
    const chip=Math.min(p.hp-1,Math.max(1,Math.floor(stat('hp')*.05)));
    p.hp-=chip;p.flash=.14;label(p.x,p.y-46,'-'+chip,'#ffbe7a',10)
   }
   toast('✦ 破窗急坠逃生 · 已抵达 '+target.label+'（追兵已甩脱）',2.4)
  }else{
   sound('step',p.x,1.05);
   toast((stair.kind==='down'?'▼ ':'▲ ')+'已进入 '+target.label+(target.dark?' · 地下高回报区':''),2.1)
  }
  uncover(p,175);updateZone();updateRadar();saveSoon();
  return true
 }

 function useNearbyStair(){
  if(home||gmTraining||!exActive())return false;
  const st=nearStair();
  if(!st)return false;
  return switchTo(st)
 }

 function step(dt){
  if(fadeTimer>0)fadeTimer=Math.max(0,fadeTimer-dt)
 }

 // Sub-floor hidden exits check (e.g. B1 mine ladder exit)
 function floorExitAt(){
  const f=current();
  if(!f||f.main||!f.exits?.length)return null;
  const r=exCfg('core')?.exitRadius||52;
  for(const ex of f.exits)if(range(p,ex)<=r)return {...ex,kind:'fixed'};
  return null
 }

 function drawStairs(){
  const f=current();
  if(!f||!f.stairs?.length)return;
  const near=nearStair();
  for(const st of f.stairs){
   if(!nearScreen(st,80))continue;
   const isDrop=!!st.oneWay,isDown=st.kind==='down';
   const col=isDrop?'#ffae4a':isDown?'#74d8ff':'#ffd478';
   oval(st.x,st.y,26,13,'#0e0a18aa');
   if(isDrop){
    // Broken window / parapet ledge one-way drop
    rect(st.x-18,st.y-10,36,8,'#4f4454');rect(st.x-10,st.y-10,20,8,'#140f1c');
    line(st.x-6,st.y-2,st.x,st.y+7,col,2);line(st.x+6,st.y-2,st.x,st.y+7,col,2);
    glow(st.x,st.y,28,col,.34)
   }else if(st.trapdoor){
    // Wooden floor trapdoor (e.g. Ferry Inn B1 cellar)
    rect(st.x-16,st.y-10,32,20,'#221614');rect(st.x-14,st.y-8,28,16,'#6e472f');
    rect(st.x-14,st.y-8,28,2,'#b58254');rect(st.x-4,st.y-2,8,4,'#181114');
    ring(st.x,st.y,18,10,col,0,TAU,1.4);glow(st.x,st.y,26,col,.32)
   }else{
    // Stone staircase down/up (using Scheme C sprite if loaded, crisp pixel steps otherwise)
    const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'stairs',st.x,st.y+6,42,38,.78);
    if(!drew){
     for(let i=0;i<4;i++){
      const w=28-i*3,y0=st.y-10+i*5;
      rect(st.x-w/2,y0,w,4,isDown?'#2a2c3c':'#4a4152');
      rect(st.x-w/2+1,y0,w-2,1,col)
     }
    }
    glow(st.x,st.y,28,col,.34)
   }
   // Highlight ring when player is in interact range
   if(near===st){
    ring(st.x,st.y,28+Math.sin(t*6)*2,15+Math.sin(t*6),col,0,TAU,2)
   }
  }
 }

 function drawStairLabel(z,dx,dy,drawPill){
  const st=nearStair();
  if(!st||home||gmTraining||modal)return;
  const x=clamp(st.x+dx,80,560),y=clamp(st.y+dy-28,32,320);
  const key=mobile?'点按':'E';
  const txt='['+key+'] '+st.label;
  z.font='bold 9px Microsoft YaHei,sans-serif';z.textAlign='center';z.textBaseline='middle';
  const w=z.measureText(txt).width+14;
  drawPill(x,y,w,16,'rgba(16,12,24,.9)',st.oneWay?'#ffae4a':'#74e0ff');
  z.fillStyle=st.oneWay?'#ffe0a8':'#ccf6ff';
  z.fillText(txt,x,y+.5)
 }

 // Dark subterranean B1/B2 lantern vignette + stealth integration
 function drawDarkAura(dx,dy){
  const f=current();
  if(fadeTimer>0){
   const a=Math.sin(Math.min(1,fadeTimer/fadeDur)*Math.PI);
   c.save();c.fillStyle='rgba(6,4,12,'+(a*.92).toFixed(3)+')';c.fillRect(0,0,640,360);c.restore()
  }
  if(!f||!f.dark||home||gmTraining)return;
  const px=clamp(p.x+dx,0,640),py=clamp(p.y-12+dy,0,360);
  const r=Math.max(128,(typeof lampRadius==='function'?lampRadius():150)*.95);
  c.save();
  const g=c.createRadialGradient(px,py,r*.38,px,py,r*1.55);
  g.addColorStop(0,'rgba(6,4,14,0)');
  g.addColorStop(.65,'rgba(6,4,14,.28)');
  g.addColorStop(1,'rgba(5,3,12,.68)');
  c.fillStyle=g;c.fillRect(0,0,640,360);
  c.restore()
 }

 // Dark B1/B2 shadow bonus: far from torches/player counts as stealth cover!
 function inDarkCorner(foe){
  const f=current();
  if(!f||!f.dark||home||gmTraining)return false;
  if(foe&&range(foe,p)<54)return false;
  const nearTorch=(f.torches||[]).some(tc=>range(tc,p)<78);
  return !nearTorch&&!(p.act&&['light','heavy','wheel','dash','skill'].includes(p.act.k))
 }

 function hudBadge(){
  const f=current();
  return f?f.label:''
 }

 function rebakeVisual(){
  const m=route?.exMap,f=current(m);
  if(!m||!f)return;
  applyFloorGeometry(m,f,true);
  bakeMap()
 }

 function reset(){
  fadeTimer=0;atlasViewFloor='';
  if(trip?.ex){delete trip.ex.curFloor;delete trip.ex.floorCache}
 }

 function atlasTabsHTML(m){
  const fs=list(m);
  if(fs.length<=1)return '';
  const cur=currentId(m);
  return '<div class="uf-floors" style="display:flex;gap:4px;margin:6px 0">'+fs.map(f=>
   '<span style="padding:2px 8px;border:1px solid '+(f.id===cur?'#ffd27a':'#4f3d52')+';background:'+(f.id===cur?'#3d2433':'#191322')+';color:'+(f.id===cur?'#ffe8b3':'#b8adb8')+';font-size:11px">'+
   f.id+' · '+f.shortLabel+(f.id===cur?' (当前)':'')+'</span>'
  ).join('')+'</div>'
 }

 function validateState(ex){
  if(!ex)return true;
  if(ex.curFloor!==undefined&&(typeof ex.curFloor!=='string'||!['B2','B1','1F','2F','3F'].includes(ex.curFloor)))return false;
  if(ex.floorCache!==undefined&&(typeof ex.floorCache!=='object'||Array.isArray(ex.floorCache)))return false;
  return true
 }

 return {mainFloorId,list,currentId,current,byId,isSubFloor,nearStair,switchTo,useNearbyStair,step,floorExitAt,
  drawStairs,drawStairLabel,drawDarkAura,inDarkCorner,hudBadge,rebakeVisual,applyFloorGeometry,reset,atlasTabsHTML,validateState}
})();
function exFloorCurrent(){return exFloors.current()}
function exFloorUseStair(){return exFloors.useNearbyStair()}
function exFloorStep(dt){exFloors.step(dt)}
function exFloorDrawStairs(){exFloors.drawStairs()}
function exFloorDrawStairLabel(z,dx,dy,drawPill){exFloors.drawStairLabel(z,dx,dy,drawPill)}
function exFloorDrawDarkAura(dx,dy){exFloors.drawDarkAura(dx,dy)}
function exFloorRebakeVisual(){exFloors.rebakeVisual()}
