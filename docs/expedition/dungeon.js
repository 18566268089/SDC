'use strict';
// Map 3.0 Lead Map: 《烬月地牢 · 幽影深窟》 (form='dungeon')
// 100% pure-indoor tightly interlocked gothic underground keep & prison with
// shared thick masonry walls, see-through iron-barred prison cells, wide carved
// archways (>=92px), B1 Upper Prison/Library + B2 Deep Crypt/Vault dual-floor
// vertical exploration, Scheme C WebP ground/prop sprites, 3-color door torches,
// and connectivity-safe dynamic cave-in gates.

const exDungeonThemes={
 boss:{title:'十字柱廊圣堂',floor:'#3b2333',accent:'#ff5468',torch:'crimson'},
 prison:{title:'铁栅监区长廊',floor:'#2d2b38',accent:'#d2c7e6',torch:'gold'},
 armory:{title:'L形军械刑房',floor:'#352f3b',accent:'#ff9452',torch:'gold'},
 library:{title:'拱顶禁书藏经室',floor:'#2b304d',accent:'#78d4ff',torch:'cyan'},
 crypt:{title:'南翼石棺墓堂',floor:'#2b3236',accent:'#8ee6a8',torch:'gold'},
 clinic:{title:'炼金医室·净水池',floor:'#263c3b',accent:'#7af0c2',torch:'cyan'},
 vault:{title:'嵌壁铸铁密库',floor:'#3c2b47',accent:'#ffd26b',torch:'cyan'},
 guard:{title:'值班哨室',floor:'#2c3040',accent:'#b8d2ff',torch:'gold'}
};

function exDungeonBuild(input,entryIndex){
 const {seed,size,prefer,form,world,attempt,zones,bosses,deposits,order,surveyZone,muralZone,mapId,bounds,stages}=input;
 const dCfg=exCfg('map')?.dungeon||{rooms:[7,9],mainCorridor:84,sideCorridor:74,bossRoomMin:[380,230],bossClearRadius:160,caveIns:[1,2],noiseRadius:165};
 const mw=bounds?.w||3280,mh=bounds?.h||1560,mMaxY=MINY+mh;
 const rng=exRiverStream(seed,610+attempt*7);
 rng(32767);rng(32767);
 const unit=()=>((rng(32767)+32767)/65535);
 const rInt=(lo,hi)=>lo+Math.floor(unit()*(hi-lo+1));
 const mirrorX=Math.abs(Math.imul(seed^0x5bd1e995,1597334677))%2===1;
 const mirrorY=Math.abs(Math.imul(seed^0x27d4eb2d,668265263))%2===1;
 const roomTarget=(dCfg.rooms[0]||7)+Math.abs(Math.imul(seed^0x9e3779b9,2246822519))%((dCfg.rooms[1]||9)-(dCfg.rooms[0]||7)+1);

 // Shared thick masonry wall thickness between adjacent rooms (tightly interlocked, NO floating tubes!)
 const wallT=34;
 const padL=120,padR=mw-120,padT=MINY+76,padB=mMaxY-76;
 const totalW=padR-padL,totalH=padB-padT; // 3040 x 1408

 // Asymmetric 3-column architectural keep partition with thick shared walls:
 // Left wing (~31%), Center grand cruciform nave (~36%), Right wing (~33%)
 const wL=Math.round(totalW*.305),wC=Math.round(totalW*.365),wR=totalW-wL-wC-wallT*2;
 const xL0=padL,xL1=xL0+wL;
 const xC0=xL1+wallT,xC1=xC0+wC;
 const xR0=xC1+wallT,xR1=padR;

 // Vertical tiers (asymmetric row heights — NOT a uniform 3x3 grid!)
 const hTop=Math.round(totalH*.29),hBot=Math.round(totalH*.28),hMid=totalH-hTop-hBot-wallT*2;
 const yT0=padT,yT1=yT0+hTop;
 const yM0=yT1+wallT,yM1=yM0+hMid;
 const yB0=yM1+wallT,yB1=padB;

 const mapRect=(l,t,r,b)=>{
  const ml=mirrorX?mw-r:l,mr=mirrorX?mw-l:r;
  const mt=mirrorY?(MINY+mMaxY)-b:t,mb=mirrorY?(MINY+mMaxY)-t:b;
  return {left:ml,top:mt,right:mr,bottom:mb,w:mr-ml,h:mb-mt,x:Math.round((ml+mr)/2),y:Math.round((mt+mb)/2)}
 };

 // Construct 7-9 tightly interlocked Gothic rooms sharing thick masonry walls!
 // Room 0 is ALWAYS the grand Center Cruciform Nave (Boss Atrium, >= 520x500!)
 const rawDefs=[
  {id:0,theme:'boss',bossHall:true,r:mapRect(xC0,yM0-40,xC1,yM1+40)},           // 0: Center Cruciform Nave (tall central hall!)
  {id:1,theme:'prison',bossHall:false,r:mapRect(xL0,yT0,xL1,yT1)},             // 1: NW Iron-Barred Prison Cell Corridor
  {id:2,theme:'guard',bossHall:false,r:mapRect(xC0,yT0,xC1,yT1-40-wallT)},     // 2: North Guard Gallery (compact!)
  {id:3,theme:'library',bossHall:false,r:mapRect(xR0,yT0,xR1,yT1)},            // 3: NE Vaulted Forbidden Library
  {id:4,theme:'clinic',bossHall:false,r:mapRect(xR0,yM0,xR0+Math.round(wR*.62),yM1)}, // 4: East Alchemy Clinic & Water Basin
  {id:5,theme:'vault',bossHall:false,r:mapRect(xR0+Math.round(wR*.62)+wallT,yM0,xR1,yM1)}, // 5: Far-East Recessed Iron Vault
  {id:6,theme:'crypt',bossHall:false,r:mapRect(xR0,yB0,xR1,yB1)},              // 6: SE Stone Sarcophagus Crypt Hall
  {id:7,theme:'armory',bossHall:false,r:mapRect(xL0,yM0,xL1,yB1)},             // 7: SW L/Tall Armory & Torture Hall (spans Mid+Bot!)
  {id:8,theme:'crypt',bossHall:false,r:mapRect(xC0,yB0+40+wallT,xC1,yB1)}      // 8: South Cloister Passage (compact!)
 ];

 // Trim cleanly to roomTarget (7, 8, or 9 rooms) by merging or dropping optional north/south galleries
 let activeDefs=rawDefs.slice();
 if(roomTarget===7){
  // Drop optional compact galleries 2 & 8, expand library & crypt horizontally to meet prison & armory cleanly!
  activeDefs=activeDefs.filter(d=>d.id!==2&&d.id!==8);
  const lib=activeDefs.find(d=>d.id===3),cry=activeDefs.find(d=>d.id===6);
  lib.r=mapRect(xC0,yT0,xR1,yT1-40-wallT);
  cry.r=mapRect(xC0,yB0+40+wallT,xR1,yB1);
 }else if(roomTarget===8){
  activeDefs=activeDefs.filter(d=>d.id!==8);
  const cry=activeDefs.find(d=>d.id===6);
  cry.r=mapRect(xC0,yB0+40+wallT,xR1,yB1);
 }

 const rooms=activeDefs.map((d,idx)=>({
  id:idx,origId:d.id,theme:d.theme,bossHall:d.bossHall,
  ...d.r,title:exDungeonThemes[d.theme]?.title||'石厅',
  ironBars:d.theme==='prison'
 }));
 const byOrig=oid=>rooms.find(r=>r.origId===oid);

 // Assign logical districts (m.areas): Boss 0 owns Center Cruciform Nave (room 0);
 // other zones distributed cleanly across major wings.
 const primaryBoss=bosses[0]??zones[0];
 const otherZones=zones.filter(z=>z!==primaryBoss);
 const wingOrder=[byOrig(7),byOrig(3),byOrig(6),byOrig(1),byOrig(4),byOrig(5)].filter(Boolean);
 const hostRoomToZone=new Map([[0,primaryBoss]]);
 for(let i=0;i<otherZones.length;i++){
  const rm=wingOrder[i%wingOrder.length];
  if(rm&&!hostRoomToZone.has(rm.id)){
   hostRoomToZone.set(rm.id,otherZones[i]);
   if(expedition.zones[otherZones[i]]?.[4])rm.bossHall=true
  }
 }
 // Guarantee every boss room meets >= 380x230
 for(const rm of rooms){
  if(rm.bossHall&&(rm.w<380||rm.h<230))rm.bossHall=false
 }
 rooms[0].bossHall=true;

 const areas=zones.map((z,i)=>{
  const rid=[...hostRoomToZone.entries()].find(([,zz])=>zz===z)?.[0]??0;
  const rm=rooms[rid]||rooms[0];
  return {x:rm.x,y:rm.y,z,theta:rm.x<mw/2?Math.PI:0,rich:deposits.includes(z),danger:input.dangers[i],roomId:rm.id}
 });

 const m={version:3,form,size,prefer,seed,sample:false,entryIndex,areas,zones,bosses,deposits,order,input,
  ...(mapId?{mapId}:{}),...(bounds?{bounds}:{}),...(stages?{stages}:{}),
  sites:[],buildings:[],entries:[],exits:[],special:[],scouts:[],discoveries:[],intel:[],scanned:[],paid:[],clock:0,stage:0,moon:false,
  plots:{structures:[],sites:[],walls:[],doors:[]},
  land:{cx:Math.round(mw/2),cy:Math.round(MINY+mh/2),flip:1,spread:400,banks:[],walls:[],
   roadRadius:input.landforms.roadRadius,roadSpeed:input.landforms.roadSpeed},
  passes:[],bonus:null,dungeon:null,floors:[]};

 const point=(x,y)=>({x:Math.round(x),y:Math.round(y),z:exWorldZone(m,{x,y})});
 for(const rm of rooms)rm.z=exWorldZone(m,rm);

 // Build short, wide shared-wall archways (>=94px wide!) directly punching through shared masonry walls!
 const archW=Math.max(94,dCfg.mainCorridor||84);
 const corridors=[];
 const link=(oa,ob,ring=true,optional=false)=>{
  const ra=byOrig(oa),rb=byOrig(ob);
  if(!ra||!rb)return;
  // Determine shared overlap on X or Y to punch a clean, crisp architectural archway!
  const ovX0=Math.max(ra.left+44,rb.left+44),ovX1=Math.min(ra.right-44,rb.right-44);
  const ovY0=Math.max(ra.top+44,rb.top+44),ovY1=Math.min(ra.bottom-44,rb.bottom-44);
  let pts;
  if(ovX1>ovX0){
   const cx=Math.round((ovX0+ovX1)/2);
   const ya=ra.y<rb.y?ra.bottom-16:ra.top+16;
   const yb=ra.y<rb.y?rb.top+16:rb.bottom-16;
   pts=[{x:cx,y:ya},{x:cx,y:yb}]
  }else if(ovY1>ovY0){
   const cy=Math.round((ovY0+ovY1)/2);
   const xa=ra.x<rb.x?ra.right-16:ra.left+16;
   const xb=ra.x<rb.x?rb.left+16:rb.right-16;
   pts=[{x:xa,y:cy},{x:xb,y:cy}]
  }else{
   pts=[{x:ra.x,y:ra.y},{x:rb.x,y:ra.y},{x:rb.x,y:rb.y}]
  }
  corridors.push({id:corridors.length,a:ra.id,b:rb.id,ring,optional,width:archW,pts,caved:false})
 };

 // Outer ring archways (tightly looping around the center nave!)
 link(1,7,true,false); // Prison <-> Armory
 if(byOrig(2)){link(1,2,true,false);link(2,3,true,false)} else link(1,3,true,false); // North ring
 link(3,4,true,false); // Library <-> Clinic
 link(4,5,true,false); // Clinic <-> Recessed Iron Vault
 link(4,6,true,false); // Clinic <-> SE Crypt
 link(5,6,true,true);  // Vault <-> Crypt side door (optional)
 if(byOrig(8)){link(7,8,true,false);link(8,6,true,false)} else link(7,6,true,false); // South ring
 // Spokes directly into Center Cruciform Nave (room 0) from all 4 cardinal sides!
 link(7,0,false,true); // West arch into Nave
 link(4,0,false,true); // East arch into Nave
 if(byOrig(2))link(2,0,false,true); else link(3,0,false,true); // North arch into Nave
 if(byOrig(8))link(8,0,false,true); else link(6,0,false,true); // South arch into Nave

 // Select 1-2 cave-in sealed archways ONLY from spoke corridors (keeping >=2 open arches into Nave & 100% open outer ring!)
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
  const p0=sc.pts[0],p1=sc.pts.at(-1);
  caveIns.push({corridorId:sc.id,a:sc.a,b:sc.b,x:Math.round((p0.x+p1.x)/2),y:Math.round((p0.y+p1.y)/2)})
 }

 // Register 1-2 horizontal archways as m.passes so exWorldPasses validates >=84px clear width
 for(const co of corridors){
  if(co.caved||co.pts.length!==2||co.pts[0].y!==co.pts[1].y)continue;
  const x0=Math.min(co.pts[0].x,co.pts[1].x),x1=Math.max(co.pts[0].x,co.pts[1].x);
  const mx=Math.round((x0+x1)/2),my=co.pts[0].y;
  m.passes.push({kind:'gate',x:mx,y:my,left:mx-38,right:mx+38,radius:42});
  if(m.passes.length>=2)break
 }
 if(!m.passes.length){
  const r1=rooms[1]||rooms[0];
  m.passes.push({kind:'gate',x:r1.x,y:r1.y,left:r1.x-38,right:r1.x+38,radius:38})
 }

 // 3 Entry shafts (non-boss outer wings) + 2 Fixed exit stairs
 const eRooms=[byOrig(1),byOrig(7),byOrig(3)].filter(r=>r&&!r.bossHall);
 const outerAll=rooms.filter(r=>r.id>0&&!r.bossHall);
 while(eRooms.length<3&&outerAll.length){const cand=outerAll.find(r=>!eRooms.includes(r));if(!cand)break;eRooms.push(cand)}
 for(const [idx,rm] of eRooms.slice(0,3).entries()){
  const ox=rm.x<mw/2?-Math.min(95,Math.floor(rm.w*.28)):Math.min(95,Math.floor(rm.w*.28));
  const oy=idx===1?Math.min(90,Math.floor(rm.h*.28)):0;
  m.entries.push(point(rm.x+ox,rm.y+oy));
  rm.hasEntry=idx+1
 }
 const exitCands=outerAll.sort((a,b)=>{
  const da=Math.min(...m.entries.map(e=>Math.hypot(a.x-e.x,a.y-e.y)));
  const db=Math.min(...m.entries.map(e=>Math.hypot(b.x-e.x,b.y-e.y)));
  return db-da
 });
 for(const rm of exitCands.slice(0,Math.max(1,input.exits))){
  const ox=rm.x<mw/2?Math.min(72,Math.floor(rm.w*.22)):-Math.min(72,Math.floor(rm.w*.22));
  const q=point(rm.x+ox,rm.y);
  m.exits.push({...q,kind:'fixed'});
  rm.hasExit=true
 }

 // Safe interior placement helper
 const placed=[...m.entries,...m.exits,...rooms.filter(r=>r.bossHall).map(r=>({x:r.x,y:r.y,boss:true}))];
 const roomSpot=(rm,dxF=0,dyF=0,preferZone=null)=>{
  const px=Math.max(52,Math.floor(rm.w*.16)),py=Math.max(46,Math.floor(rm.h*.18));
  const bx=Math.round(rm.x+dxF*(rm.w/2-px)),by=Math.round(rm.y+dyF*(rm.h/2-py));
  const tries=[[0,0],[48,0],[-48,0],[0,38],[0,-38],[72,32],[-72,-32],[72,-32],[-72,32],[104,0],[-104,0]];
  for(const [tx,ty] of tries){
   const x=Math.max(rm.left+44,Math.min(rm.right-44,bx+tx));
   const y=Math.max(rm.top+46,Math.min(rm.bottom-40,by+ty));
   if(preferZone!=null&&exWorldZone(m,{x,y})!==preferZone)continue;
   if(placed.some(o=>Math.hypot(o.x-x,(o.y-y)/.63)<(o.boss?125:48)))continue;
   const pt=point(x,y);placed.push(pt);return pt
  }
  const fb=point(Math.max(rm.left+44,Math.min(rm.right-44,bx)),Math.max(rm.top+46,Math.min(rm.bottom-40,by)));
  placed.push(fb);return fb
 };
 const roomForZone=z=>{const a=areas.find(o=>o.z===z);return rooms[a?.roomId]||rooms[0]};

 // B1 Containers (+60% locked/key/corpse density!)
 const distMap=input.plots.districts;
 for(const a of areas){
  const rm=rooms[a.roomId]||rooms[0];
  const [,kind]=distMap[a.z];
  const pt=roomSpot(rm,rm.bossHall?.72:-.3,rm.bossHall?-.58:-.2,a.z);
  m.sites.push({x:pt.x,y:pt.y,z:a.z,kind,size:kind==='medical'?3:a.rich?5:4,rich:a.rich,danger:a.danger,
   tag:'plot-'+a.z,title:input.plots.sourceTitles[a.z]});
  const secKind=['locked','key','corpse','locked','key'][a.z%5];
  const pt2=roomSpot(rm,rm.bossHall?-.72:.38,rm.bossHall?.54:.3,a.z);
  m.sites.push({x:pt2.x,y:pt2.y,z:a.z,kind:secKind,size:secKind==='corpse'||secKind==='locked'&&a.rich?5:3,
   rich:a.rich,danger:a.danger,tag:'field-'+a.z})
 }
 let eIdx=0;
 const addCache=(rm,kind,title,sz=4)=>{
  if(!rm)return;
  const pt=roomSpot(rm,(eIdx%2?1:-1)*.32,(eIdx%3-1)*.28);
  m.sites.push({x:pt.x,y:pt.y,z:pt.z,kind,size:kind==='medical'?3:sz,rich:deposits.includes(pt.z),danger:1,tag:'dcache-'+(eIdx++),title})
 };
 addCache(byOrig(4),'medical','医室药柜',3);
 addCache(byOrig(5),'treasure','铸铁密库宝匣',5);
 addCache(byOrig(5),'locked','密库上锁箱',4);
 addCache(byOrig(3),'magic','禁书秘法柜',4);
 addCache(byOrig(3),'key','藏经室钥匙匣',3);
 addCache(byOrig(7),'military','刑房军需箱',4);
 addCache(byOrig(1),'corpse','牢房精锐遗骸',5);
 addCache(byOrig(6),'corpse','墓堂精锐遗骸',5);
 addCache(byOrig(6),'locked','墓室封锁匣',4);

 // Mandatory order & special anchors
 m.survey={...roomSpot(roomForZone(surveyZone),-.45,.52,surveyZone),kind:'survey',tag:'survey'};
 m.cargo={...roomSpot(roomForZone(deposits[0]),.45,-.52,deposits[0]),kind:'liner',size:4,tag:'liner'};
 m.mural={...roomSpot(roomForZone(muralZone),-.52,-.48,muralZone),kind:'cargo',size:4,tag:'mural'};

 const evKinds=['spring','cursed','peddler',...Array(input.rifts).fill('rift'),'moon'];
 const evRooms=[byOrig(4),byOrig(6),byOrig(1),byOrig(7),byOrig(3),rooms[0]].filter(Boolean);
 m.special=evKinds.map((kind,i)=>{
  const rm=evRooms[i%evRooms.length];
  return {...roomSpot(rm,(i%2?-1:1)*.36,(i%3-1)*.3),kind,tag:'event-'+i}
 });
 for(let i=0;i<2;i++){
  const rm=rooms[i===0?1:Math.min(3,rooms.length-1)];
  const pt=roomSpot(rm,0,.35);
  m.scouts.push({...pt,kind:'scout',target:zones.find(z=>z!==pt.z)??zones[0]})
 }

 // Curated B1 Indoor Interactive Terrains (strictly outside r>=160 boss circle!)
 const bossCenters=rooms.filter(r=>r.bossHall).map(r=>({x:r.x,y:r.y}));
 const safeBoss=(x,y)=>bossCenters.every(b=>Math.hypot(b.x-x,(b.y-y)/.63)>=(dCfg.bossClearRadius||160)+12);
 const interact={tallGrass:[],puddles:[],explosives:[],lowCovers:[]};
 for(const rm of rooms){
  if(rm.bossHall)continue;
  if(rm.theme==='armory'){
   interact.explosives.push({x:rm.x-84,y:rm.y-58,z:rm.z,art:'brazier'},{x:rm.x+84,y:rm.y+58,z:rm.z,art:'cask'});
   interact.lowCovers.push({x:rm.x,y:rm.y+42,z:rm.z,art:'wall'})
  }else if(rm.theme==='library'){
   interact.lowCovers.push({x:rm.x-72,y:rm.y-12,z:rm.z,art:'bookshelf'},{x:rm.x+72,y:rm.y+16,z:rm.z,art:'bookshelf'});
   interact.tallGrass.push({x:rm.x-108,y:rm.y+56,rx:34,ry:19,z:rm.z})
  }else if(rm.theme==='crypt'){
   interact.lowCovers.push({x:rm.x-68,y:rm.y,z:rm.z,art:'sarcophagus'},{x:rm.x+68,y:rm.y-12,z:rm.z,art:'sarcophagus'});
   interact.tallGrass.push({x:rm.x+102,y:rm.y+48,rx:36,ry:20,z:rm.z});
   interact.explosives.push({x:rm.x,y:rm.y-46,z:rm.z,art:'brazier'})
  }else if(rm.theme==='clinic'){
   interact.puddles.push({x:rm.x,y:rm.y,rx:46,ry:24,z:rm.z,art:'basin'});
   interact.tallGrass.push({x:rm.x-82,y:rm.y+54,rx:30,ry:18,z:rm.z})
  }else if(rm.theme==='prison'){
   interact.tallGrass.push({x:rm.x+76,y:rm.y+42,rx:36,ry:20,z:rm.z});
   interact.explosives.push({x:rm.x-68,y:rm.y+36,z:rm.z,art:'brazier'})
  }else if(rm.theme==='vault'){
   interact.explosives.push({x:rm.x-48,y:rm.y+46,z:rm.z,art:'brazier'})
  }
 }
 for(const k of Object.keys(interact))interact[k]=interact[k].filter(o=>safeBoss(o.x,o.y));

 // 3-color door guide torches flanking every open archway
 const torches=[];
 for(const co of corridors){
  if(co.caved)continue;
  const ra=rooms[co.a],rb=rooms[co.b];
  const col=(ra.bossHall||rb.bossHall)?'crimson':
   (ra.hasExit||rb.hasExit||ra.theme==='vault'||rb.theme==='vault'||ra.theme==='library'||rb.theme==='library'||ra.theme==='clinic'||rb.theme==='clinic')?'cyan':'gold';
  const p0=co.pts[0],p1=co.pts.at(-1);
  torches.push({x:p0.x,y:p0.y,col},{x:p1.x,y:p1.y,col})
 }

 // ---- MULTI-FLOOR B1 <-> B2 VERTICAL STRUCTURE ----
 // B2 Deep Prison & Grand Iron Vault (1880 x 1120, dark subterranean +35% value!)
 const b2W=1880,b2H=1120,b2Y0=MINY+70,b2X0=120,b2WT=32;
 const b2Rooms=[
  {id:0,theme:'boss',left:b2X0+440,top:b2Y0+220,right:b2X0+1140,bottom:b2Y0+720,w:700,h:500,x:b2X0+790,y:b2Y0+470,title:'B2 深层柱廊刑堂'},
  {id:1,theme:'armory',left:b2X0,top:b2Y0+140,right:b2X0+408,bottom:b2Y0+640,w:408,h:500,x:b2X0+204,y:b2Y0+390,title:'B2 西石阶刑室'},
  {id:2,theme:'vault',left:b2X0+1172,top:b2Y0+140,right:b2X0+1640,bottom:b2Y0+640,w:468,h:500,x:b2X0+1406,y:b2Y0+390,title:'B2 铸铁大密库'},
  {id:3,theme:'crypt',left:b2X0+260,top:b2Y0+752,right:b2X0+1360,bottom:b2Y0+980,w:1100,h:228,x:b2X0+810,y:b2Y0+866,title:'B2 深狱墓廊'}
 ];
 const b2Corridors=[
  {a:1,b:0,ring:true,width:96,pts:[{x:b2X0+392,y:b2Y0+420},{x:b2X0+456,y:b2Y0+420}]},
  {a:0,b:2,ring:true,width:96,pts:[{x:b2X0+1124,y:b2Y0+420},{x:b2X0+1188,y:b2Y0+420}]},
  {a:1,b:3,ring:true,width:96,pts:[{x:b2X0+320,y:b2Y0+624},{x:b2X0+320,y:b2Y0+768}]},
  {a:2,b:3,ring:true,width:96,pts:[{x:b2X0+1280,y:b2Y0+624},{x:b2X0+1280,y:b2Y0+768}]},
  {a:0,b:3,ring:false,width:96,pts:[{x:b2X0+790,y:b2Y0+704},{x:b2X0+790,y:b2Y0+768}]}
 ];
 const b1WestStairRm=byOrig(7)||rooms[1],b1EastStairRm=byOrig(4)||byOrig(3)||rooms.at(-1);
 const stW1=roomSpot(b1WestStairRm,.42,.42),stE1=roomSpot(b1EastStairRm,-.32,.36);
 const b2StW={x:b2X0+140,y:b2Y0+390},b2StE={x:b2X0+1490,y:b2Y0+390};
 const b1Stairs=[
  {id:'b1-down-w',x:stW1.x,y:stW1.y,toFloor:'B2',toX:b2StW.x+56,toY:b2StW.y,kind:'down',label:'下潜 B2 · 深层刑狱'},
  {id:'b1-down-e',x:stE1.x,y:stE1.y,toFloor:'B2',toX:b2StE.x-56,toY:b2StE.y,kind:'down',label:'下潜 B2 · 铸铁大密库'}
 ];
 const b2Stairs=[
  {id:'b2-up-w',x:b2StW.x,y:b2StW.y,toFloor:'B1',toX:stW1.x-36,toY:stW1.y,kind:'up',label:'返回 B1 · 军械刑房'},
  {id:'b2-up-e',x:b2StE.x,y:b2StE.y,toFloor:'B1',toX:stE1.x+36,toY:stE1.y,kind:'up',label:'返回 B1 · 炼金医室'}
 ];
 const b2Z=bosses[1]??primaryBoss;
 const b2Floor={
  id:'B2',label:'B2 深层刑狱与大密库',shortLabel:'深层大密库',main:false,dark:true,lootBonus:1.35,
  w:b2W,h:b2H,seedOffset:202,
  rooms:b2Rooms,corridors:b2Corridors,stairs:b2Stairs,
  torches:[
   {x:b2X0+448,y:b2Y0+390,col:'crimson'},{x:b2X0+1132,y:b2Y0+390,col:'crimson'},
   {x:b2X0+1280,y:b2Y0+648,col:'cyan'},{x:b2X0+320,y:b2Y0+648,col:'gold'}
  ],
  exits:[{x:b2X0+810,y:b2Y0+910,z:b2Z,kind:'fixed'}],
  sites:[
   {x:b2X0+1360,y:b2Y0+270,z:b2Z,kind:'treasure',size:5,rich:true,danger:2,tag:'b2-vault-1',title:'深层双面宝匣'},
   {x:b2X0+1360,y:b2Y0+510,z:b2Z,kind:'locked',size:5,rich:true,danger:2,tag:'b2-vault-2',title:'深狱铸铁上锁箱'},
   {x:b2X0+250,y:b2Y0+250,z:b2Z,kind:'military',size:4,rich:true,danger:2,tag:'b2-arm-1',title:'重狱军需箱'},
   {x:b2X0+250,y:b2Y0+530,z:b2Z,kind:'key',size:3,rich:false,danger:2,tag:'b2-key-1',title:'狱卒钥匙匣'},
   {x:b2X0+540,y:b2Y0+860,z:b2Z,kind:'corpse',size:5,rich:true,danger:2,tag:'b2-corpse-1',title:'深狱精锐遗骸'},
   {x:b2X0+1080,y:b2Y0+860,z:b2Z,kind:'magic',size:4,rich:true,danger:2,tag:'b2-magic-1',title:'封印秘法柜'}
  ],
  events:[{x:b2X0+810,y:b2Y0+820,z:b2Z,kind:'cursed',tag:'b2-cursed'}],
  enemies:[
   {x:b2X0+790,y:b2Y0+470,z:b2Z,boss:true,type:bosses.includes(7)?'bellKeeper':'colossus'},
   {x:b2X0+1290,y:b2Y0+390,z:b2Z,elite:true,squad:1},
   {x:b2X0+310,y:b2Y0+420,z:b2Z,elite:false,squad:2,patrolTo:{x:b2X0+310,y:b2Y0+560}},
   {x:b2X0+660,y:b2Y0+866,z:b2Z,elite:false,squad:3,patrolTo:{x:b2X0+960,y:b2Y0+866}}
  ],
  interact:{
   explosives:[{x:b2X0+560,y:b2Y0+310,z:b2Z,art:'brazier'},{x:b2X0+1020,y:b2Y0+310,z:b2Z,art:'brazier'},{x:b2X0+1280,y:b2Y0+490,z:b2Z,art:'cask'}],
   lowCovers:[{x:b2X0+600,y:b2Y0+866,z:b2Z,art:'sarcophagus'},{x:b2X0+1020,y:b2Y0+866,z:b2Z,art:'sarcophagus'}],
   tallGrass:[{x:b2X0+440,y:b2Y0+866,rx:42,ry:22,z:b2Z}],
   puddles:[]
  }
 };

 m.floors=[
  {id:'B1',label:'B1 上层监区与藏经层',shortLabel:'上层监区',main:true,dark:true,lootBonus:1.2,w:mw,h:mh,stairs:b1Stairs,torches},
  b2Floor
 ];
 m.dungeon={rooms,corridors,caveIns,torches,interact,mainW:archW,sideW:archW,interlocked:true};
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
 const ringPts=[];
 for(const co of d.corridors){
  if(co.caved)continue;
  const ra=d.rooms[co.a],rb=d.rooms[co.b];
  if(co.ring){
   if(!ringPts.length)ringPts.push(ra,...co.pts,rb);
   else ringPts.push(...co.pts,rb)
  }else links.push(road([ra,...co.pts,rb],'loop'))
 }
 const spine=road(ringPts.length>=2?ringPts:[d.rooms[0],d.rooms[1]],'spine');
 for(const r of d.rooms)hubs.push(copy(r));
 for(const e of m.entries){const rm=d.rooms.reduce((v,q)=>range(q,e)<range(v,e)?q:v);arms.push(road([e,rm],'arm'))}
 for(const e of m.exits){const rm=d.rooms.reduce((v,q)=>range(q,e)<range(v,e)?q:v);arms.push(road([e,rm],'arm'))}
 return {exMap:m,terrainSeed:m.seed,propSeed:m.seed,main,spine,arms,links,all:[spine,...arms,...links],
  hubs,anchors:m.areas.map(a=>({...copy(a),zone:a.z})),crossings:[],entry:copy(m.entries[m.entryIndex]),number:0}
}

function exDungeonSurface(r){
 const m=r.exMap,d=m.dungeon,mw=exMapW(m),mMaxY=exMapMaxY(m),s=bankSize;
 const cols=Math.ceil(mw/s),rows=Math.ceil((mMaxY+80)/s),size=cols*rows;
 const floorMap=new Uint8Array(size);floorMap.fill(ABYSS);
 const roads=new Uint8Array(size);
 const carve=(arr,val,x0,y0,x1,y1)=>{
  const c0=Math.max(0,Math.floor(x0/s)),c1=Math.min(cols-1,Math.ceil(x1/s));
  const r0=Math.max(0,Math.floor(y0/s)),r1=Math.min(rows-1,Math.ceil(y1/s));
  for(let rr=r0;rr<=r1;rr++)arr.fill(val,rr*cols+c0,rr*cols+c1+1)
 };
 for(const rm of d.rooms)carve(floorMap,LAND,rm.left,rm.top,rm.right,rm.bottom);
 for(const co of d.corridors){
  if(co.caved)continue;
  const hw=Math.ceil(co.width/2);
  for(let i=1;i<co.pts.length;i++){
   const a=co.pts[i-1],b=co.pts[i];
   carve(floorMap,LAND,Math.min(a.x,b.x)-hw,Math.min(a.y,b.y)-hw,Math.max(a.x,b.x)+hw,Math.max(a.y,b.y)+hw);
   if(co.ring)carve(roads,1,Math.min(a.x,b.x)-24,Math.min(a.y,b.y)-24,Math.max(a.x,b.x)+24,Math.max(a.y,b.y)+24)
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
 for(const a of m.areas){
  const king=expedition.zones[a.z][4];
  if(king)put(a,choose(a,king),'king',Math.PI/2).exSeat=a.z
 }
 for(const rm of d.rooms){
  if(rm.bossHall)continue;
  const centerPt=shorePoint(rm.x,rm.y,11);
  if(!safeEntry(centerPt))continue;
  const area=m.areas.find(a=>a.z===rm.z)||m.areas[0];
  const elite=area.danger===2||hasCovenant('eliteSwarm')&&Math.random()<.35;
  const count=elite?3:2,squadId=enemies.length;
  const pack=rollSquad(rows.find(row=>row.zone===rm.z),count,+elite,area.danger>0);
  const spanX=Math.min(92,Math.floor(rm.w*.22));
  for(let j=0;j<count;j++){
   const st=shorePoint(rm.x-spanX,rm.y+(j-(count-1)/2)*18,11);
   const en=shorePoint(rm.x+spanX,rm.y+(j-(count-1)/2)*18,11);
   if(!safeEntry(st))continue;
   const u=walk(st,en,pack?.[j]||choose(st,elite&&!j?'elite':'regular'),'patrol');
   u.squadId=squadId
  }
 }
 const vaultRm=d.rooms.find(r=>r.theme==='vault'||(!r.bossHall&&m.deposits.includes(r.z)));
 if(vaultRm){
  const mp=shorePoint(vaultRm.x+32,vaultRm.y+28,12);
  if(safeEntry(mp)&&safeFoot(mp.x,mp.y,12))spawn('mimic',mp.x,mp.y)
 }
}

function exDungeonPaint(m){
 const d=m.dungeon,mw=exMapW(m),mMaxY=exMapMaxY(m);
 // 1. Deep subterranean rock foundation backdrop
 rect(0,0,mw,mMaxY+80,'#0c0a14');
 for(let y=126;y<mMaxY+70;y+=22){
  for(let x=(y%44?0:16);x<mw;x+=32){
   if(tileAt(x+8,y+8)!==ABYSS)continue;
   rect(x,y,31,21,'#14101f');rect(x+1,y+1,29,1,'#27203866');rect(x+1,y+1,1,19,'#231c3355')
  }
 }

 // 2. Scheme C high-craft damp stone slab texture across all carved rooms & archways!
 const stonePat=typeof exMapAssets==='object'?exMapAssets.pattern(c,'groundDungeon'):null;
 const paintFloor=(x0,y0,w,h,tint)=>{
  if(stonePat){
   c.save();c.fillStyle=stonePat;c.fillRect(x0,y0,w,h);
   c.fillStyle=tint;c.fillRect(x0,y0,w,h);c.restore()
  }else{
   rect(x0,y0,w,h,tint.slice(0,7));
   for(let y=y0;y<y0+h;y+=16)for(let x=x0+((y-y0)%32?0:12);x<x0+w;x+=24){
    const bw=Math.min(23,x0+w-x),bh=Math.min(15,y0+h-y);
    if(bw<3||bh<3)continue;
    rect(x,y,bw,bh,(x+y)%5?tint.slice(0,7):'#332e42');
    rect(x,y,bw,1,'#9e92a824');rect(x,y,1,bh,'#0b081444')
   }
  }
 };

 for(const co of d.corridors){
  if(co.caved)continue;
  const hw=Math.ceil(co.width/2);
  for(let i=1;i<co.pts.length;i++){
   const a=co.pts[i-1],b=co.pts[i];
   paintFloor(Math.min(a.x,b.x)-hw,Math.min(a.y,b.y)-hw,Math.abs(b.x-a.x)+hw*2,Math.abs(b.y-a.y)+hw*2,'#26223466')
  }
 }
 for(const rm of d.rooms){
  const th=exDungeonThemes[rm.theme]||exDungeonThemes.prison;
  paintFloor(rm.left,rm.top,rm.w,rm.h,th.floor+'66');
  // Architectural room-specific floorcraft & Scheme C sprites
  if(rm.theme==='boss'){
   // Cruciform royal crimson-and-gold carpet + stone altar + 4 corner carved gothic pillars (outside r=160)
   rect(rm.x-54,rm.top+24,108,rm.h-48,'#69182c');
   rect(rm.x-48,rm.top+26,96,rm.h-52,'#821f38');
   rect(rm.x-48,rm.top+26,2,rm.h-52,'#e6b85a');rect(rm.x+46,rm.top+26,2,rm.h-52,'#e6b85a');
   rect(rm.left+30,rm.y-36,rm.w-60,72,'#6e1b30aa');
   ring(rm.x,rm.y,92,58,'#ff546848',0,TAU,2);
   for(const sx of [-1,1])for(const sy of [-1,1]){
    const px=rm.x+sx*(rm.w/2-62),py=rm.y+sy*(rm.h/2-68);
    oval(px+6,py+4,18,8,'#0a071288');
    const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'pillar',px,py,38,76,.88);
    if(!drew){rect(px-12,py-42,24,46,'#5c566b');rect(px-14,py-46,28,8,'#9a93ab')}
   }
  }else if(rm.theme==='prison'){
   // See-through iron-barred prison cell dividers along the north wall!
   const cellW=Math.floor((rm.w-40)/4);
   for(let i=0;i<4;i++){
    const cx=rm.left+20+i*cellW;
    rect(cx,rm.top+20,cellW-4,66,'#18152266');
    for(let gx=cx+6;gx<cx+cellW-8;gx+=8)rect(gx,rm.top+24,2,62,'#96a2b5');
    rect(cx+2,rm.top+82,cellW-6,4,'#5c6575');
    if(i%2===0)oval(cx+cellW/2,rm.top+54,18,8,'#78653e55') // straw bed
   }
  }else if(rm.theme==='armory'){
   rect(rm.x-42,rm.y-26,84,52,'#1e222c99');
   for(let i=-36;i<=36;i+=12)rect(rm.x+i,rm.y-26,2,52,'#626c80')
  }else if(rm.theme==='library'){
   ring(rm.x,rm.y,62,38,'#78d4ff4c',0,TAU,2);ring(rm.x,rm.y,28,18,'#e5be6a66',0,TAU,1.5)
  }else if(rm.theme==='vault'){
   rect(rm.left+14,rm.top+14,rm.w-28,rm.h-28,'#4f365e38');
   ring(rm.x,rm.y,48,30,'#ffd26b70',0,TAU,2);
   poly('#ffd26b55',rm.x,rm.y-24,rm.x+26,rm.y,rm.x,rm.y+24,rm.x-26,rm.y)
  }else if(rm.theme==='clinic'){
   rect(rm.x-62,rm.y-34,124,68,'#213c3b66');
   const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'basin',rm.x,rm.y+10,96,62,.62);
   if(!drew){rect(rm.x-44,rm.y-22,88,44,'#606c78');rect(rm.x-38,rm.y-16,76,32,'#2c7885')}
  }
 }

 // 3. Pseudo-2.5D thick beveled shared masonry wall faces
 for(let y=MINY-24;y<mMaxY+20;y+=6){
  for(let x=12;x<mw-12;x+=12){
   if(tileAt(x,y)===ABYSS&&tileAt(x,y+6)===LAND){
    rect(x,y-16,12,22,'#383347');
    rect(x,y-16,12,3,'#857e9c');
    rect(x,y-7,12,1,'#221e2e');
    rect(x,y+5,12,5,'#08061288')
   }
  }
 }
 for(let y=MINY-12;y<mMaxY+12;y+=12){
  for(let x=12;x<mw-12;x+=6){
   if(tileAt(x,y)===ABYSS&&(tileAt(x+6,y)===LAND||tileAt(x-6,y)===LAND)){
    rect(x,y,6,12,'#504963');rect(x,y,2,12,'#8d85a6')
   }
  }
 }

 // 4. Cave-in rubble piles & broken timber supports on sealed archways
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

 // 5. Entry moonlight shafts & Exit staircases
 for(const en of m.entries){
  oval(en.x,en.y,36,18,'#9bcfff2c');oval(en.x,en.y,20,10,'#d4eeff42');glow(en.x,en.y-10,48,'#9ad6ff',.34)
 }
 for(const ex of m.exits){
  const drew=typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'stairs',ex.x,ex.y+4,48,44,.75);
  if(!drew)for(let i=0;i<4;i++){rect(ex.x-22+i*3,ex.y-16+i*6,44-i*6,5,'#25404f');rect(ex.x-21+i*3,ex.y-16+i*6,42-i*6,1,'#7df2ff')}
  glow(ex.x,ex.y-6,46,'#59f0ff',.4)
 }

 // 6. 3-color door guide torches
 const torchHex={gold:'#ffad3b',cyan:'#66ebff',crimson:'#ff4a5c'};
 for(const tc of d.torches){
  const col=torchHex[tc.col]||torchHex.gold;
  rect(tc.x-3,tc.y-12,6,12,'#261e2e');rect(tc.x-2,tc.y-14,4,4,col);
  glow(tc.x,tc.y-12,28,col,.46);glow(tc.x,tc.y-12,10,'#fff5d6',.45)
 }
}

function exDungeonSketch(m,interactive=false){
 const d=m.dungeon,mw=exMapW(m),mMaxY=exMapMaxY(m),svgH=mMaxY+147;
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const label=(a,txt,dy,col,size)=>'<text x="'+a.x+'" y="'+(a.y+dy)+'" font-size="'+size+'" fill="'+col+'" stroke="#0d0b14" stroke-width="13" paint-order="stroke">'+esc(txt)+'</text>';
 let s='<rect width="'+mw+'" height="'+svgH+'" fill="#0d0b14"/>';
 // Solid stone keep silhouette
 s+='<rect x="96" y="'+(MINY+46)+'" width="'+(mw-192)+'" height="'+(mMaxY-MINY-92)+'" rx="12" fill="#171321" stroke="#3c324a" stroke-width="10"/>';
 // Tightly interlocked rooms
 for(const rm of d.rooms){
  const th=exDungeonThemes[rm.theme]||exDungeonThemes.prison;
  const stroke=rm.bossHall?'#ff5c6c':rm.theme==='vault'?'#ffd26b':rm.hasExit?'#66ebff':'#7b7094';
  s+='<rect x="'+rm.left+'" y="'+rm.top+'" width="'+rm.w+'" height="'+rm.h+'" fill="#231f30" stroke="'+stroke+'" stroke-width="10"/>';
  if(rm.theme==='boss')s+='<rect x="'+(rm.x-54)+'" y="'+(rm.top+24)+'" width="108" height="'+(rm.h-48)+'" fill="#751c33" opacity=".75"/>';
  if(rm.ironBars)s+='<line x1="'+(rm.left+20)+'" y1="'+(rm.top+86)+'" x2="'+(rm.right-20)+'" y2="'+(rm.top+86)+'" stroke="#9aa8bd" stroke-width="10" stroke-dasharray="16 14"/>';
  s+=label(rm,rm.title,-22,th.accent,54)
 }
 // Punched shared-wall archways
 for(const co of d.corridors){
  const pts=co.pts.map(q=>q.x+','+q.y).join(' ');
  if(co.caved){
   s+='<polyline points="'+pts+'" fill="none" stroke="#80323c" stroke-width="32" stroke-dasharray="22 16"/>'
  }else{
   s+='<polyline points="'+pts+'" fill="none" stroke="#3a344c" stroke-width="64" stroke-linecap="square"/>'
  }
 }
 // Red X cave-in markers
 for(const cv of d.caveIns){
  s+='<path d="M'+(cv.x-34)+','+(cv.y-34)+' L'+(cv.x+34)+','+(cv.y+34)+' M'+(cv.x+34)+','+(cv.y-34)+' L'+(cv.x-34)+','+(cv.y+34)+'" stroke="#ff5263" stroke-width="18" stroke-linecap="round"/>';
  s+=label(cv,'塌方',58,'#ff8c96',48)
 }
 // B1 -> B2 stair icons
 for(const st of (m.floors?.[0]?.stairs||[])){
  s+='<rect x="'+(st.x-42)+'" y="'+(st.y-36)+'" width="84" height="72" rx="10" fill="#183345" stroke="#74e0ff" stroke-width="7"/>';
  s+=label(st,'▼B2',16,'#9cf2ff',46)
 }
 // Clickable district intel badges
 for(const a of m.areas){
  const known=exMapIntelligence(m,a.z),col=known.known&&a.rich?'#ffd480':'#dce6f7';
  if(interactive&&!known.known)s+='<g data-do="exmap-peek-'+a.z+'" style="cursor:pointer">';
  s+='<rect x="'+(a.x-196)+'" y="'+(a.y+8)+'" width="392" height="122" rx="14" fill="#101524e6" stroke="'+col+'" stroke-width="5"/>';
  s+=label(a,exMapSector(a.z),58,col,60)+label(a,known.known?known.loot+' · '+known.risk:'情报未知',110,'#c9d4e6',44);
  if(interactive&&!known.known)s+='</g>'
 }
 for(const [i,q] of m.entries.entries()){
  const col=i===m.entryIndex?'#ffd282':'#a7b7cc';
  s+='<circle cx="'+q.x+'" cy="'+q.y+'" r="56" fill="'+col+'" stroke="#101524" stroke-width="8"/><text x="'+q.x+'" y="'+(q.y+28)+'" font-size="84" fill="#101524">'+(i+1)+'</text>'
 }
 for(const q of m.exits){
  s+='<path d="M'+q.x+','+(q.y-58)+' L'+(q.x+58)+','+q.y+' L'+q.x+','+(q.y+58)+' L'+(q.x-58)+','+q.y+'Z" fill="#68f2e8" stroke="#101524" stroke-width="8"/>'
 }
 const title='烬月地牢双层平面图 · B1 '+d.rooms.length+' 厅 + B2 深层大密库 · '+d.caveIns.length+' 处塌方';
 return '<svg role="img" aria-label="'+esc(title).replaceAll('"','&quot;')+'" style="display:block;width:100%;height:24cqw" text-anchor="middle" font-weight="700" viewBox="-12 100 '+(mw+24)+' '+(mMaxY-53)+'">'+s+'</svg>'
}
