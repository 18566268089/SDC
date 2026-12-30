'use strict';
// The camp holds a seed and the player's choices, never rolled loot. The live
// route holds the actual topology, including routes placed before a save.
let exMapCache=null,exMapPanel=false;
function exMapW(m){return m?.bounds?.w||BASE_W}
function exMapH(m){return m?.bounds?.h||(BASE_MAXY-MINY)}
function exMapMaxY(m){return MINY+exMapH(m)}
function exTheaters(){return exCfg('map')?.theaters||[]}
function exTheater(id){return id?exTheaters().find(t=>t.id===id)||null:null}
function exInferMapId(choice){
 if(choice?.mapId&&exTheater(choice.mapId))return choice.mapId;
 if(choice?.form==='dungeon')return 'catacombs';
 if(choice?.size==='large'||choice?.prefer===7)return 'citadels';
 if(choice?.size==='medium'){
  if([2,5,8].includes(choice?.prefer))return 'ridge';
  return 'basin'
 }
 return 'crossing'
}
function exTheaterForZone(z){
 const list=exTheaters();
 return list.find(t=>t.coreZones.includes(z))||list.find(t=>t.poolZones.includes(z))||list[list.length-1]||null
}
function exMapStages(m){
 return m?.stages||exTheater(m?.mapId)?.stages||exCfg('map').sizes[m.size].stages
}
function exMapTrack(){
 const key=trackedRelicKey(),z=exCustodyZone(key);
 if(!key)return null;
 const held=findRelicCopies(key).length>0,unavailable=worldTierChoice===0&&exCustodyInfo(key)?.[0]===4;
 const hint=held?(exCustodyDisplay(key)?'已持有，回营陈列':'已持有'):unavailable?'世界Ⅰ阶无法获得神话藏品':z==null?'全境均有机会':'推荐 '+expedition.zones[z][0];
 return {key,z,hint:catalog[key][1]+' · '+hint,held,unavailable,eligible:z!=null&&!held&&!unavailable}
}
// Inspect only legal source categories, never this seed's hidden item rolls.
function exMapHasSource(m,key,wt){
 const z=exCustodyZone(key),grade=exCustodyInfo(key)?.[0],pools=exCfg('search').pools;
 if(Econ.active&&!exCustodyOrder(key))return m.version===3&&m.sites.some(a=>(z==null||a.z===z)&&exLootCanTrack(a,key,wt));
 const [, ,w,h]=catalog[key];
 if(wt===0&&grade===4)return false;
 return m.sites.some(a=>{
  const side=['medical','key','loose'].includes(a.kind)?3:a.size;
  return (z==null||a.z===z)&&pools[a.kind]?.includes('relic')&&boxGradeFloor(side,wt)<=grade&&Math.max(w,h)<=side
 })
}
function exMapTrackHint(m){
 const track=exMapTrack();
 if(!track)return '';
 if(track.eligible&&m.version===2&&!m.zones.includes(track.z))return '本样图不含'+exMapSector(track.z)+'，请切回随机地图追踪';
 if(!track.held&&!track.unavailable&&(track.eligible&&m.zones.includes(track.z)||Econ.active&&track.z==null)&&!exMapHasSource(m,track.key,worldTierChoice))return catalog[track.key][1]+(Econ.active?' · 本图缺少合适的搜点':' · 产地箱型不符，试试Ⅰ阶');
 return track.hint
}
function exMapPrepare(opts={}){
 const cfg=exCfg('map'),demo=opts.sample?cfg.sample:null;
 const tracking=exMapTrack(),previous=exProfile.map||{};
 const river=!!(opts.river&&!demo&&home&&cfg.layout?.enabled);
 const order=exActive()?trip.ex?.cargo:null;
 const bound=order?.bound&&['survey','relic','forge'].includes(order.code)?order.zone:null;
 const th=!river&&!demo&&opts.mapId?exTheater(opts.mapId):null;
 const preferred=opts.prefer??(tracking?.eligible?tracking.z:previous.prefer);
 const choice={
  ...(river?{river:true}:!demo&&cfg.world?.enabled?{generation:3,paid:opts.paid||[],
    ...(th?{mapId:th.id,bounds:{w:th.bounds[0],h:th.bounds[1]}}:{})
    ,...(opts.form?{form:opts.form}:{}),...(typeof opts.bonus==='boolean'?{bonus:opts.bonus}:{})}:{}),
  size:river?'medium':demo?.size||(th?th.size:Object.hasOwn(cfg.sizes,opts.size)?opts.size:'small'),
  seed:(demo?.seed??opts.seed??(river?cfg.layout.trialSeed:Math.floor(Math.random()*4294967296)))>>>0,
  prefer:Number.isInteger(preferred)&&preferred>=0&&preferred<expedition.zones.length?preferred:-1,
  entryIndex:[0,1,2].includes(opts.entryIndex)?opts.entryIndex:0,sample:!!demo,
  tracked:tracking?.key||'',zonesRequired:[...new Set([...(opts.zonesRequired||[]),bound].filter(Number.isInteger))],
  bossRequired:opts.bossRequired??null,orderSurvey:order?.code==='survey'?bound:null,orderRelic:order?.code==='relic'?bound:null
 };
 if(river){
  if(!cfg.river.zones.includes(choice.prefer))choice.prefer=-1;
  // Returning from the trial picker must not provide free rerolls of the camp map.
  choice.returnSeed=opts.returnSeed??previous.returnSeed??previous.seed??choice.seed
 }
 const m=exMapPlan(choice);
 exProfile.map=choice;exMapCache={choice,m};
 return exMapCache.m
}
function exMapPreview(){
 const choice=exProfile.map;
 if(!Number.isInteger(choice?.seed))return exMapPrepare({size:choice?.size,prefer:choice?.prefer,...(choice?.mapId?{mapId:choice.mapId}:!choice?.size&&exTheater('crossing')?{mapId:'crossing'}:{})});
 if(choice.generation===3&&!exCfg('map').world?.enabled)return exMapPrepare({...choice,paid:[]});
 if(choice.river&&!exCfg('map').layout?.enabled)return exMapPrepare({...choice,seed:choice.returnSeed,river:false});
 if(home&&!choice.sample&&!choice.river&&!choice.paid?.length&&choice.tracked!==(trackedRelicKey()||'')){
  return exMapPrepare({size:choice.size,seed:choice.seed,entryIndex:choice.entryIndex,...(choice.mapId?{mapId:choice.mapId}:{})})
 }
 if(exMapCache?.choice!==choice)exMapCache={choice,m:exMapPlan(choice)};
 return exMapCache.m
}
function exMapPlan(choice){
 if(choice.river)return exTrialPlan(choice);
 const cfg=exCfg('map'),spec=cfg.sizes[choice.size],demo=choice.sample?cfg.sample:null;
 // Local random stream: changing a tab must never advance combat or loot.
 let state=choice.seed;
 const next=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const int=(lo,hi)=>lo+Math.floor(next()*(hi-lo+1));
 const mix=list=>{
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]]}
  return a
 };
 const th=!demo&&choice.mapId?exTheater(choice.mapId):null;
 const all=expedition.zones.map((_,i)=>i),royal=z=>!!expedition.zones[z][4];
 const zRange=th?th.zoneCount:spec.zones,kRange=th?th.kings:spec.kings;
 const baseReq=th?th.coreZones:[];
 const extraReq=[choice.prefer,choice.bossRequired,...choice.zonesRequired].filter(z=>all.includes(z));
 const required=[...new Set([...baseReq,...extraReq])];
 const enough=(count,kings)=>kings>=required.filter(royal).length&&count-kings>=required.filter(z=>!royal(z)).length&&count-kings<=all.filter(z=>!royal(z)).length;
 const pairs=[];
 for(let n=zRange[0];n<=zRange[1];n++)for(let k=kRange[0];k<=kRange[1];k++)if(enough(n,k))pairs.push([n,k]);
 if(!pairs.length){
  // Fallback if an out-of-theater tracked/order zone slightly exceeds theater cap
  const [nMin,nMax]=spec.zones,[kMin,kMax]=spec.kings;
  for(let n=nMin;n<=nMax;n++)for(let k=kMin;k<=kMax;k++)if(enough(n,k))pairs.push([n,k]);
 }
 if(!pairs.length)throw Error('委托地区与地图规模不符');
 const [count,kings]=pairs[int(0,pairs.length-1)];
 const prefPool=th?[...mix(th.poolZones.filter(z=>!required.includes(z))),...mix(all.filter(z=>!required.includes(z)&&!th.poolZones.includes(z)))]:mix(all.filter(z=>!required.includes(z)));
 const fill=(boss,total)=>prefPool.filter(z=>royal(z)===boss).slice(0,Math.max(0,total-required.filter(z=>royal(z)===boss).length));
 const zones=demo?demo.zones.slice():mix([...required,...fill(true,kings),...fill(false,count-kings)]);
 const n=zones.length,bosses=zones.filter(royal),candidates=mix(zones);
 const deposits=demo?[demo.deposit]:candidates.slice(0,spec.rich);
 const surveyZone=demo?.survey??choice.orderSurvey??candidates.find(z=>!royal(z)),muralZone=demo?.survey??choice.orderRelic??mix(zones)[0];
 if(choice.generation===3)return exWorldPlan(choice,{zones,bosses,deposits,surveyZone,muralZone,order:mix(zones),
  dangers:zones.map(z=>royal(z)?2:int(0,2))});
 const origin=next()*TAU,orientation=next()<.5?1:-1;
 const areas=zones.map((z,i)=>{
  const theta=origin+orientation*TAU*(i+(next()-.5)*.12)/n,scale=.94+next()*.12;
  const x=round(W/2+cos(theta)*spec.rx*scale),y=round((MINY+MAXY)/2+sin(theta)*spec.ry*scale);
  const danger=royal(z)?2:int(0,2);
  return {x,y,z,theta,rich:deposits.includes(z),danger:demo?.danger[i]??danger}
 });
 const delta=(a,r,t=0)=>({x:round(a.x+cos(a.theta)*r-sin(a.theta)*t),y:round(a.y+depth*(sin(a.theta)*r+cos(a.theta)*t))});
 const zoneAtPoint=q=>{
  const d=a=>(q.x-a.x)**2+((q.y-a.y)*1.3)**2;
  return areas.reduce((a,b)=>d(a)<d(b)?a:b).z
 };
 const site=(a,r,t,kind,size)=>{
  let q=delta(a,r,t);
  while(zoneAtPoint(q)!==a.z){r*=.9;t*=.9;q=delta(a,r,t)}
  return {...q,z:a.z,kind,size,rich:a.rich,danger:a.danger}
 };
 const entries=[],exits=[],sites=[],special=[],buildings=[];
 const m={version:1,size:choice.size,seed:choice.seed,prefer:choice.prefer,sample:choice.sample,
  zones,bosses,areas,deposits,entries,exits,sites,special,buildings,order:mix(zones),
  entryIndex:choice.entryIndex,clock:0,stage:0,moon:false};
 const primary=demo?0:int(0,n-1);
 for(let i=0;i<3;i++){
  const a=areas[(primary+floor(i*n/3))%n],q=delta(a,366);
  entries.push({...q,z:zoneAtPoint(q)})
 }
 const nextAreas=mix(areas);
 for(let i=0;i<spec.exits;i++){
  const a=nextAreas[i],b=areas[(areas.indexOf(a)+1)%n];
  const q=delta({x:(a.x+b.x)/2,y:(a.y+b.y)/2,theta:a.theta+orientation*Math.PI/n},156);
  exits.push({...q,kind:'fixed',z:zoneAtPoint(q),edge:areas.indexOf(a)})
 }
 const station=['key','locked','corpse','loose'],ev=['peddler','spring','cursed',...Array(spec.rifts).fill('rift')];
 for(const [i,a] of areas.entries()){
  const [title,kind]=cfg.districts[a.z];
  const store=site(a,-86,74,kind,a.rich?5:4);
  sites.push(store);buildings.push({...store,title});
  // The clinic's quick cabinet always occupies 3×3. Add a real valuables
  // chest if this settlement was selected as a rich source.
  if(a.rich&&kind==='medical')sites.push(site(a,-187,70,'treasure',5));
  const shelf=site(a,82,-78,station[i%station.length],a.rich?5:3);
  sites.push(shelf);
  if(!i){
   const clinic=site(a,81,78,'medical',3);
   sites.push(clinic);buildings.push({...clinic,title:'救护站'})
  }else if(i===1)sites.push(site(a,81,78,'loose',3));
  if(a.z===surveyZone)m.survey=site(a,-242,0,'survey');
  if(a.z===deposits[0])m.cargo=site(a,-80,-74,'liner',4);
  if(a.z===muralZone)m.mural=site(a,0,109,'cargo',4);
  if(a.z!==surveyZone)special.push(site(a,-233,0,''));
  special.push(site(a,0,-119,''))
 }
 // One of the extra points stays dormant until the blood moon. A three-area
 // map still has space for a merchant, spring, cursed chest, rift and ambush.
 const locations=mix(special);
 for(const [i,q] of locations.entries())q.kind=ev[i]||'moon';
 m.special=locations.slice(0,ev.length+1);
 return m
}
function exMapRoute(m){
 if(m.version===3)return {...exLandRoute(m),number:++runNumber};
 if(m.version===2)return {...exRiverRoute(m),number:++runNumber};
 const point=q=>({x:q.x,y:q.y}),main=m.areas.map(point),links=[],arms=[],hubs=[],all=[];
 function edge(knots,width,mode){
  const samples=[];
  for(let k=1;k<knots.length;k++){
   const a=knots[k-1],b=knots[k],count=Math.ceil(range(a,b)/9);
   for(let j=0;j<count;j++)samples.push({x:round(mixNum(a.x,b.x,j/count)),y:round(mixNum(a.y,b.y,j/count))})
  }
  samples.push(knots.at(-1));
  const section={knots,samples,width,mode};all.push(section);return section
 }
 const spine=edge([...main,main[0]],91,'spine');
 const branch=(from,to)=>{
  const b=point(to),mid={x:round((from.x+to.x)/2),y:round((from.y+to.y)/2)};
  const arm=edge([from,mid,b],76,'arm');arm.end=b;arms.push(arm);hubs.push(b)
 };
 for(const a of m.areas)branch(point(a),{x:round(a.x-236*cos(a.theta)),y:round(a.y-236*sin(a.theta)*depth)});
 for(const a of m.entries)branch(point(m.areas.find(z=>z.z===a.z)),a);
 for(const a of m.exits)links.push(edge([main[a.edge],point(a),main[(a.edge+1)%main.length]],75,'loop'));
 const shortcuts=exCfg('map').sizes[m.size].shortcuts;
 for(let k=0;k<shortcuts;k++){
  const i=floor(k*main.length/(2*shortcuts)),j=(i+floor(main.length/2))%main.length;
  links.push(edge([hubs[i],hubs[j]],62,'loop'))
 }
 const anchors=m.areas.map(a=>({...point(a),zone:a.z}));
 return {exMap:m,terrainSeed:m.seed,main,spine,arms,links,all,hubs,anchors,crossings:[],entry:point(m.entries[m.entryIndex]),number:++runNumber}
}
function exMapValidate(r){
 if(r?.exMap?.version===3)return exWorldValidate(r);
 if(r?.exMap?.version===2)return exRiverValidate(r);
 const m=r?.exMap,spec=exCfg('map')?.sizes[m?.size];
 if(!m||m.version!==1||!spec||!Number.isInteger(m.seed)||m.seed<0||m.seed>4294967295||r.terrainSeed!==m.seed||
    !Number.isInteger(r.propSeed)||r.propSeed<0||r.propSeed>4294967295||!Array.isArray(m.zones))return false;
 const n=m.zones.length,group=(a,lo,hi)=>Array.isArray(a)&&a.length>=lo&&a.length<=hi;
 const zOk=z=>Number.isInteger(z)&&z>=0&&z<expedition.zones.length;
 const point=a=>a&&Number.isFinite(a.x)&&a.x>=21&&a.x<=W-21&&Number.isFinite(a.y)&&a.y>=MINY&&a.y<=MAXY;
 const site=a=>point(a)&&m.zones.includes(a.z);
 if(n<spec.zones[0]||n>spec.zones[1]||new Set(m.zones).size!==n||!m.zones.every(zOk)||
    !group(m.bosses,...spec.kings)||new Set(m.bosses).size!==m.bosses.length||
    m.zones.some(z=>!!expedition.zones[z][4]!==m.bosses.includes(z)))return false;
 if(!group(m.entries,3,3)||!m.entries.every(site)||![0,1,2].includes(m.entryIndex)||
    !point(r.entry)||range(m.entries[m.entryIndex],r.entry)>1||!group(m.exits,1,4)||!m.exits.every(a=>site(a)&&a.kind==='fixed'&&range(a,r.entry)>expedition.entryClearance)||
    !group(m.sites,n,n*4)||!group(m.special,1,8)||!group(m.buildings,n,n*2)||!group(m.areas,n,n)||
    ![...m.sites,...m.special,...m.buildings,...m.areas,m.cargo,m.survey,m.mural].every(site)||
    !m.areas.every(a=>Number.isFinite(a.theta)&&[0,1,2].includes(a.danger))||
    !m.buildings.every(a=>typeof a.title==='string'&&a.title.length<36)||
    !m.special.some(a=>a.kind==='moon')||!group(m.deposits,1,n)||!m.deposits.every(z=>m.zones.includes(z))||
    !group(m.order,n,n)||!m.order.every(z=>m.zones.includes(z))||!Number.isFinite(m.clock)||m.clock<0||
    ![0,1,2,3].includes(m.stage)||m.moon!==(m.stage>=2))return false;
 return group(r.main,n,n)&&group(r.anchors,n,n)&&group(r.hubs,n+3,n+3)&&group(r.arms,n+3,n+3)&&
   group(r.links,2,6)&&group(r.all,n+6,n+10)&&r.all.length===1+r.arms.length+r.links.length&&
   r.anchors.every(a=>point(a)&&m.zones.includes(a.zone))&&r.main.every(point)&&r.hubs.every(point)
}
function exMapValidatePatrol(list,m){
 const mw=m?exMapW(m):W,mMaxY=m?exMapMaxY(m):MAXY;
 const point=a=>a&&Number.isFinite(a.x)&&a.x>=21&&a.x<=mw-21&&Number.isFinite(a.y)&&a.y>=MINY&&a.y<=mMaxY;
 return list.every(e=>{
  if(e.exRole!=null&&!['patrol','wander','guard','king'].includes(e.exRole))return false;
  if(e.exHeading!=null&&!Number.isFinite(e.exHeading))return false;
  const patrol=e.exPatrol;
  if(!patrol)return e.exRole!=='wander'&&e.exRole!=='patrol';
  return (e.exRole==='patrol'||e.exRole==='wander')&&point(patrol.to)&&point(patrol.from)&&
   typeof patrol.out==='boolean'&&Number.isFinite(patrol.wait)&&range(patrol.from,e.home)<1
 })
}
function exMapReserved(m,x,y){
 if(m.version===3)return exWorldReserve(m,x,y);
 const point={x,y};
 if(m.version===2&&(exMineReserved(m.mine,x,y)||exTrialPatrolReserve(m,x,y)||m.passes.some(a=>abs(y-a.y)<90&&x>a.left-95&&x<a.right+95)||
  [...m.sites,m.cargo,m.mural].some(q=>range(q,point)<90)))return true;
 return m.areas.some(a=>range(a,point)<148)||
  m.entries.some(a=>range(a,point)<95)||m.exits.some(a=>range(a,point)<85)||
  m.special.some(a=>range(a,point)<55)||range(m.survey,point)<60
}
function exMapHouses(m){
 // Small, externally searchable buildings. The goods sit in front of their door.
 for(const a of m.buildings){
  const x=a.x,y=a.y-26;
  if(!safeFoot(x,y,15)||walls.some(q=>range(q,{x,y})<q.r+19))continue;
  const cv=surface(112,138),col=expedition.zones[a.z][3];
  drawTo(cv,()=>{
   c.translate(56,123);
   oval(0,0,44,9,'#0a0719bb');
   rect(-34,-40,68,43,ink);rect(-31,-37,62,36,'#66505a');
   for(let k=-32;k<0;k+=7)rect(-30,k,60,2,'#3e313f');
   for(const i of [-1,1]){
    rect(i*29-2,-38,5,40,'#30212e');
    rect(i*19-6,-26,12,15,ink);rect(i*19-4,-24,8,11,'#f2b86b');
    rect(i*19-1,-25,2,14,'#523348');rect(i*19-5,-20,10,2,'#523348')
   }
   rect(-10,-27,20,29,ink);rect(-7,-24,14,22,'#241725');
   rect(-12,-1,24,4,'#a58666');
   poly(ink,-42,-33,-24,-66,23,-66,42,-33);
   for(let j=0;j<5;j++){
    const w=22+j*4;
    rect(-w,-63+j*6,w*2,6,j%2?'#4f455e':'#383347');
    rect(-w,-63+j*6,w*2,1,col+'a0')
   }
   rect(-42,-35,84,4,'#201724');rect(-41,-35,82,1,col);
   rect(-9,-50,18,18,ink);rect(-7,-48,14,14,col);
   if(a.kind==='medical'){rect(-1,-46,3,10,'#7d253c');rect(-5,-42,11,3,'#7d253c')}
   else{poly(ink,0,-47,5,-41,0,-35,-5,-41);rect(-1,-43,2,4,col)}
   c.font='bold 9px Microsoft YaHei';c.textAlign='center';
   c.fillStyle=ink;c.fillText(a.title,0,-71);c.fillStyle=cream;c.fillText(a.title,0,-72)
  });
  const hut={x,y,r:17,kind:'tent',cv,prop:true,exHouse:true};
  sceneryProps.push(hut);walls.push(hut)
 }
}
// Validate the complete walkable grid once after collision geometry has settled.
// findDetour has a per-frame pursuit budget and cannot prove a route exists.
function exMapConnected(m){
 const {free,cols,queue}=nav,seen=new Uint8Array(free.length);
 const start=navCell(m.exits[0]);
 if(start<0)return false;
 let len=1;seen[start]=1;queue[0]=start;
 for(let head=0;head<len;head++){
  const i=queue[head];
  for(const j of [i-1,i+1,i-cols,i+cols]){
   if(!free[j]||seen[j]||abs(i-j)===1&&floor(i/cols)!==floor(j/cols))continue;
   seen[j]=1;queue[len++]=j
  }
 }
 return [...m.entries,...m.exits,...m.sites,...m.special,...m.areas,m.cargo,m.survey,m.mural].every(a=>
  safeFoot(a.x,a.y,9)&&seen[navCell(a)]&&zoneAt(a.x,a.y)===a.z)
}
function exMapLanes(m){
 if(m.version===3)return exWorldLanes(m);
 if(m.version===2){
  walls.push(...m.mine.walls);
  sceneryProps.push(...exMineProps(m.mine))
 }
 exMapHouses(m);
 buildLanes();
 if(exMapConnected(m)&&exTrialConnected(m))return;
 // Keep the seed, districts, jobs and destinations. Remove only accidental
 // path blockers before trying the very same terrain again.
 walls=walls.filter(o=>o.exHouse||o.exMine);
 sceneryProps=sceneryProps.filter(o=>!o.r||o.exHouse);
 buildLanes();
 if(!exMapConnected(m)||!exTrialConnected(m))throw Error('远征地形缺少可用通路 · '+m.seed)
}
function exMapEvent(a){
 const ev={x:a.x,y:a.y,z:a.z,kind:a.kind,id:events.length,prop:true,event:true,used:false};
 events.push(ev);return ev
}
function exMapDeploy(m){
 if(m.version===3)return exWorldDeploy(m);
 if(m.version===2)return exTrialDeploy(m);
 const choose=nightRoster(),config=exCfg('map'),rows=DB.all('enemy_spawn');
 const offset=(a,r,v=0)=>({x:round(a.x+r*cos(a.theta)-v*sin(a.theta)),y:round(a.y+(r*sin(a.theta)+v*cos(a.theta))*depth)});
 for(const [i,a] of m.areas.entries()){
  const king=expedition.zones[a.z][4];
  if(king){
   const unit=spawn(choose(a,king),a.x,a.y);unit.exRole='king';unit.exSeat=a.z
  }
  const military=rows.find(row=>row.zone===a.z);
  const elite=a.danger>1||hasCovenant('eliteSwarm')&&Math.random()<.35;
  const count=elite?3:2,pack=rollSquad(military,count,+elite,i===0||a.danger>0);
  const id=enemies.length;
  for(let j=0;j<count;j++){
   const lateral=(j-(count-1)/2)*33,start=offset(a,-45,lateral),end=offset(a,-205,lateral);
   const member=spawn(pack?.[j]||choose(start,elite&&j===0?'elite':'regular'),start.x,start.y);
   member.exRole='patrol';
   member.squadId=id;
   member.exPatrol={from:{...member.home},to:end,out:true,wait:0};
  }
  // One local wanderer, plus guards at the defended settlements.
  const post=offset(a,88,0),wander=spawn(choose(post,'regular'),post.x,post.y);
  wander.exRole='wander';wander.exPatrol={from:{...wander.home},to:offset(a,104,83),out:true,wait:config.patrol.turn};
  const watch=(a.danger>0?1:0)+Math.ceil(modes[mode].extra*count),gId=enemies.length;
  for(let j=0;j<watch;j++){
   const q=offset(a,j%2?-30:34,j<2?90:-92),guard=spawn(choose(q,'regular'),q.x,q.y);
   guard.exRole='guard';guard.exHeading=a.theta;
   if(watch>=2)guard.squadId=gId
  }
 }
 const mCfg=config.mimicSpawn;
 if(mCfg){
  const want=m.size==='large'?(mCfg.largeCount??2):m.size==='medium'?(mCfg.mediumCount??1):(Math.random()<(mCfg.smallChance??.5)?1:0);
  const pool=m.areas.filter(a=>m.deposits.includes(a.z));
  const src=pool.length?pool:m.areas;
  for(let k=0;k<want&&src.length;k++){
   const cand=shorePoint(src[k%src.length].x+72,src[k%src.length].y-42,12);
   if(m.entries.every(en=>range(en,cand)>=expedition.entryClearance)&&safeFoot(cand.x,cand.y,12))spawn('mimic',cand.x,cand.y)
  }
 }
}
function exMapStart(){
 const m=exMapPreview();
 exMapPanel=false;
 flashLeft=0;clearFog();chests=[];events=[];enemies=[];drops=[];stains=[];visited=new Set();
 slain=winDelay=0;finished=false;activeEvent=visibleEvent=activeRift=recall=null;
 terrain(exMapRoute(m));
 Object.assign(p,route.entry);p.foot={...route.entry};p.face=p.x>W/2?-1:1;
 if(m.version===3){
  const audit=exTravelAudit(m);
  if(!audit.ok)throw Error('未通过路线成本检查 '+m.seed+' '+JSON.stringify(audit.error||audit.unreachable.length&&audit.unreachable||audit.violations).slice(0,200))
 }
 exMapDeploy(m);
 exLootBegin(m);
 for(const site of m.sites){
  const box=exSearchSpawn(site);
  if(m.version>=2&&site.tag)box.exPlace=site.tag
 }
 exLootCheckOrder(m);
 for(const ev of m.special)if(ev.kind!=='moon')exMapEvent(ev);
 m6GroundStart(m);
 // Theater feature: crossing freeSupplyIntel reveals nearest supply container & district
 const th=m.mapId?exTheater(m.mapId):null;
 if(th?.bonusBoost?.freeSupplyIntel&&m.version===3){
  const sup=chests.filter(b=>b.exPlace&&(b.exSearch?.purpose==='medical'||b.exSearch?.purpose==='living'||b.exSearch?.purpose==='military'))
   .sort((a,b)=>range(a,p)-range(b,p))[0];
  if(sup){
   sup.exSeen=true;
   const sz=zoneAt(sup.x,sup.y);
   if(sz>=0&&!m.intel.includes(sz))m.intel.push(sz);
   toast('✦ 水陆通衢 · 已免费标出附近补给点',2.6)
  }
 }
 // Consume only the preview. The active, fully materialised map is saved on
 // route; subsequent departures should not replay it unintentionally.
 exProfile.map={size:m.size,prefer:m.prefer,...(m.mapId?{mapId:m.mapId}:{})};exMapCache=null
}
function exMapStageName(){
 return exCfg('map').stages[route?.exMap?.stage||0]
}
function exMapTick(dt){
 const m=route?.exMap;if(!m||home||!Number.isFinite(dt)||dt<=0)return;
 if(m.version===3)exWorldScout(m);
 const cfg=exCfg('map'),starts=exMapStages(m);
 m.clock+=dt;
 while(m.stage<starts.length&&m.clock>=starts[m.stage]){
  m.stage++;
  if(m.stage===2&&!m.moon){
   m.moon=true;
   const q=m.special.find(a=>a.kind==='moon');
   const event=exMapEvent({...q,kind:'cursed'});event.exMapMoon=true;
   const choose=nightRoster();
   const moonSquadId=enemies.length;
   for(let i=0;i<cfg.moon.elite+cfg.moon.escorts;i++){
    const site=shorePoint(q.x+(i-1)*34,q.y+25,11);
    const enemy=spawn(choose(site,i<cfg.moon.elite?'elite':'regular'),site.x,site.y,.65);
    enemy.exMapMoon=true;enemy.exRole='guard';enemy.squadId=moonSquadId
   }
   // M4: Blood Moon Hunting Squad in an adjacent zone
   const huntCfg=cfg.bloodHunt;
   if(huntCfg?.enabled){
    const pz=zoneAt(p.x,p.y);
    const adj=m.areas.filter(a=>a.z!==pz&&range(a,p)>250).sort((a,b)=>range(a,p)-range(b,p))[0]||m.areas.find(a=>range(a,p)>240);
    if(adj){
     const huntSquadId=enemies.length,hCount=max(2,huntCfg.count||3);
     for(let i=0;i<hCount;i++){
      const site=shorePoint(adj.x+(i-1)*28,adj.y+20,11);
      if(m.entries.some(en=>range(en,site)<expedition.entryClearance))continue;
      const u=spawn(choose(site,i===0?'elite':'regular'),site.x,site.y,.65);
      u.exRole='guard';u.exBloodHunt=true;u.squadId=huntSquadId;
      if(i===0&&huntCfg.eliteAffix>0&&!u.affix&&typeof MonsterDefense==='object'){
       MonsterDefense.rollEliteAffixes(u,{mode:max(1,mode),worldTier:max(1,worldTier),cycle,abyss:null,eliteSwarm:true,pickFn:pick});
       MonsterDefense.initEnemyDefense(u,worldTiers[worldTier]||worldTiers[0],false)
      }
     }
    }
   }
   toast('血月 · '+expedition.zones[q.z][0]+' 出现诅咒宝匣与血月猎杀小队',3.2)
  }else toast(m.stage===1?'暮色逼近 · 巡逻与守卫警戒加快':'永夜 · 出口外围高压戒备，请尽快撤离',3)
 }
 // Advance non-aggro Blood Moon Hunting Squad slowly toward player
 const huntCfg=cfg.bloodHunt;
 if(huntCfg?.enabled&&m.stage>=2){
  for(const e of enemies){
   if(!e.alive||!e.exBloodHunt||e.aggro||e.returning||e.delay>0)continue;
   const d=range(e,p);
   if(d>90){
    const ang=steer(e,p)??dir(e,p);
    const spd=e.speed*(huntCfg.speedMul||.88)*.42*terrainRate(e);
    move(e,ang,spd*dt);
    e.home={x:e.x,y:e.y};e.exHeading=ang;e.face=cos(ang)>0?1:-1;e.walk+=dt*8;e.step=sin(e.walk)
   }
  }
 }
}
function exMapMoonSpoils(e){
 if(e.exMapMoon&&!e.exMapReward){
  const {bonusKey,bonus}=exCfg('map').moon;
  e.exMapReward=true;drop(e,'gear',loot(bonusKey,0,bonus))
 }
 if(e.exBloodHunt&&!e.exHuntReward&&route?.exMap?.mapId){
  const dust=exTheater(route.exMap.mapId)?.bonusBoost?.huntBonusDust||0;
  if(dust>0){e.exHuntReward=true;drop(e,'gear',loot('dust',0,dust))}
 }
}
function exMapWatch(e,target,d,normal){
 if(!route?.exMap||!e.exRole)return d<normal;
 const cfg=exCfg('map'),patrol=cfg.patrol;
 const stealthMul=target===p&&!e.boss&&typeof exInteractStealth==='function'&&exInteractStealth(e)?(cfg.terrainInteract?.tallGrass?.sightMul||.65):1;
 const effNormal=normal*stealthMul;
 if(d>=effNormal*patrol.radius[route.exMap.stage])return false;
 return e.boss||d<=effNormal*patrol.proximity||e.exHeading==null||cos(dir(e,target)-e.exHeading)>=patrol.viewCos
}
// Stealth alert gauge (0.55s yellow '?' before '!' aggro; instant at proximity or boss).
function exMapAlertStep(e,target,d,normal,dt){
 if(!route?.exMap||!e.exRole||e.boss)return exMapWatch(e,target,d,normal)&&combatSight(e,target);
 const cfg=exCfg('map'),patrol=cfg.patrol,stealth=cfg.stealth||{alertFill:.55,alertDecay:.7,noiseRadius:140,duskAlertMul:.75};
 const inGrass=target===p&&typeof exInteractStealth==='function'&&exInteractStealth(e);
 const seen=exMapWatch(e,target,d,normal)&&combatSight(e,target);
 if(seen&&d<=normal*patrol.proximity*(inGrass?.65:1)){e.alertMeter=1;return true}
 if(seen){
  const nearExit=route.exMap.stage>=3&&route.exMap.exits?.some(ex=>range(e,ex)<220);
  const grassMul=inGrass?1/Math.max(.1,cfg.terrainInteract?.tallGrass?.alertMul||.5):1;
  const fillTime=max(.15,stealth.alertFill*(route.exMap.stage>=1?stealth.duskAlertMul:1)*(nearExit?.7:1)*grassMul);
  e.alertMeter=min(1,(e.alertMeter||0)+dt/fillTime);
  if(e.alertMeter>=1)return true;
  e.exHeading=dir(e,target);
  return false
 }
 if((e.alertMeter||0)>0)e.alertMeter=max(0,e.alertMeter-dt*(stealth.alertDecay||.7));
 return false
}
function exAlertCombatNoise(origin){
 if(!route?.exMap||home||!origin)return;
 const stealth=exCfg('map').stealth||{noiseRadius:140};
 const thNoise=route.exMap.mapId?exTheater(route.exMap.mapId)?.bonusBoost?.noiseRadius:0;
 const r=Math.max(stealth.noiseRadius||140,thNoise||0);
 for(const e of enemies){
  if(!e.alive||e.aggro||e.returning||e.boss||e.propUnit||!e.exRole||e.delay>0)continue;
  if(range(e,origin)<=r&&combatSight(origin,e)){
   e.exHeading=dir(e,origin);e.face=cos(e.exHeading)>0?1:-1;
   e.alertMeter=max(e.alertMeter||0,.45);
   label(e.x,e.y-e.h-12,'?','#ffe278',10)
  }
 }
}
function exCheckDistrictClear(z){
 if(!route?.exMap||home||z==null)return false;
 const cleared=trip.flags.clearedZones||(trip.flags.clearedZones=[]);
 if(cleared.includes(z))return false;
 const left=enemies.some(o=>o.alive&&!o.boss&&!o.summon&&!o.propUnit&&o.type!=='mimic'&&o.zone===z&&o.exRole!=='wander');
 if(left)return false;
 cleared.push(z);
 const cfg=exCfg('map').clearReward||{revealSecrets:true,supplyBonus:.18};
 let revealed=0;
 if(cfg.revealSecrets){
  for(const b of chests){
   if(zoneAt(b.x,b.y)===z&&(b.exPlace==='secret-7'||b.exKind==='locked'||b.exKind==='key'||!b.exSeen)){
    b.exSeen=true;b.exRevealed=true;revealed++
   }
  }
  const m=route.exMap;
  if(m.plots?.secret&&zoneAt(m.plots.secret.x,m.plots.secret.y)===z){
   const rev=trip.flags.revealedSecrets||(trip.flags.revealedSecrets=[]);
   if(!rev.includes(z))rev.push(z);
   revealed++
  }
  // Theater feature: citadels clearRevealBoost reveals an adjacent district too
  if(m.mapId&&exTheater(m.mapId)?.bonusBoost?.clearRevealBoost){
   const src=m.areas.find(a=>a.z===z);
   const next=m.areas.filter(a=>a.z!==z&&!cleared.includes(a.z)).sort((a,b)=>(src?range(a,src)-range(b,src):0))[0];
   if(next){
    if(!m.intel.includes(next.z))m.intel.push(next.z);
    for(const b of chests){
     if(zoneAt(b.x,b.y)===next.z&&(b.exPlace==='secret-7'||b.exKind==='locked'||b.exKind==='key'||!b.exSeen)){
      b.exSeen=true;b.exRevealed=true;revealed++
     }
    }
   }
  }
 }
 toast('✦ '+expedition.zones[z][0]+' 据点已清剿'+(revealed?' · 已揭晓 '+revealed+' 处隐藏暗格/宝匣':''),3);
 return true
}
function exMapWalk(e,dt){
 const patrol=e.exPatrol;
 if(!patrol||!route?.exMap||e.returning)return false;
 if(patrol.wait>0){patrol.wait-=dt;e.step=0;return true}
 const q=patrol.out?patrol.to:patrol.from,config=exCfg('map').patrol;
 if(range(e,q)<10){patrol.out=!patrol.out;patrol.wait=config.turn;e.step=0;return true}
 const b=steer(e,q)??dir(e,q);
 const pace=e.exRole==='wander'?config.roam:config.pace[route.exMap.stage];
 e.exHeading=b;e.face=cos(b)>0?1:-1;
 move(e,b,min(range(e,q),e.speed*dt*pace*terrainRate(e)));
 e.walk+=dt*10*pace;e.step=sin(e.walk);
 return true
}
function exMapIntelligence(m,z,field=false){
 const cfg=exCfg('map'),amount=min(m.zones.length-1,cfg.intel[field?mode:modeChoice])+campBonus().bossReveal;
 const known=m.order.slice(0,amount).includes(z)||field&&visited.has(z)||!!m.paid?.includes(z)||!!m.intel?.includes(z);
 const area=m.areas.find(a=>a.z===z);
 return {known,loot:known?(area.rich?'富集':'普通'):'未知',risk:known?cfg.dangerNames[area.danger]:'未知'}
}
function exMapSector(z){return expedition.zones[z][0]}
function exMapCrowns(){
 const seats=exProfile.crowns[worldTierChoice],missing=expedition.zones.flatMap((row,z)=>row[4]&&!seats.includes(z)?[row[0]]:[]);
 if(worldTierChoice===worldTiers.length-1)return '已达最高世界阶 · 王印仍可兑现';
 if(worldTierChoice<unlockedWorldTier)return '下一世界阶已解锁';
 return '累计四区首领升阶 · '+seats.length+'/4　'+(missing.length?'尚缺 '+missing.join('、'):'已集齐')
}
function exMapRetreatHint(){
 if(!modeChoice)return '可原路返回，卷轴只回营';
 const held=[...p.bag,...safe.items].some(o=>o.kind==='return');
 return (held?'已带回城卷轴，本局禁用':'禁用回城卷轴')+' · 不可原路返回'
}
function exMapSketch(m,interactive=false){
 if(m.version===3)return exLandSketch(m,interactive);
 if(m.version===2)return exTrialSketch(m);
 const dot=a=>round(a.x)+','+round(a.y),line=(q,b,col)=>'<line x1="'+q.x+'" y1="'+q.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="'+col+'" stroke-width="15"/>';
 const zone=z=>m.areas.find(a=>a.z===z);
 let drawing='<polyline fill="none" stroke="#ae8758" stroke-width="20" points="'+[...m.areas,m.areas[0]].map(dot).join(' ')+'"/>';
 for(const [i,q] of m.entries.entries()){
  const on=i===m.entryIndex,fill=on?'#ffd782':'#bca492';
  drawing+=line(q,zone(q.z),fill)+'<circle cx="'+q.x+'" cy="'+q.y+'" r="63" fill="'+fill+'"/>'+
   '<text x="'+q.x+'" y="'+(q.y+27)+'" fill="#171020" font-size="85">'+(i+1)+'</text>'
 }
 for(const q of m.exits)drawing+=line(q,m.areas[q.edge],'#61dfbc')+line(q,m.areas[(q.edge+1)%m.areas.length],'#61dfbc')+
  '<rect x="'+(q.x-38)+'" y="'+(q.y-38)+'" width="76" height="76" transform="rotate(45 '+q.x+' '+q.y+')" fill="#61dfbc"/>';
 for(const a of m.areas){
  const info=exMapIntelligence(m,a.z);
  const label=info.known?(a.rich?'物资富集':'物资普通')+' · '+info.risk:'情报未知';
  const color=info.known&&a.rich?'#ffd982':'#d4bfa7';
  drawing+='<rect x="'+(a.x-164)+'" y="'+(a.y-76)+'" width="328" height="152" rx="16" stroke="'+color+'" stroke-width="4" fill="#1a1426"/>'+
   '<text x="'+a.x+'" y="'+(a.y-10)+'" font-size="56" fill="'+color+'">'+exMapSector(a.z)+'</text>'+
   '<text x="'+a.x+'" y="'+(a.y+49)+'" font-size="38" fill="'+(info.known&&a.danger===2?'#ff9681':'#bbd2d3')+'">'+label+'</text>'
 }
 // The briefing conveys adjacency only. Paths, precise chests and enemy
 // coordinates are still hidden by the field's own fog of war.
 const points=[...m.entries,...m.areas,...m.exits],xs=points.map(a=>a.x),ys=points.map(a=>a.y);
 const x=min(...xs)-190,y=min(...ys)-110;
 return '<svg role="img" aria-label="远征地区、资源与威胁情报" style="display:block;width:100%;height:24cqw" text-anchor="middle" font-family="Microsoft YaHei,sans-serif" viewBox="'+[x,y,max(...xs)-x+190,max(...ys)-y+110].join(' ')+'">'+drawing+'</svg>'
}
// Bind each review to a single live button. Leaving the panel, opening a
// different slot or rebuilding the map invalidates the old confirmation.
const exMapOffers=new WeakMap();
let exMapReview='',exMapReviewId=0;
function exMapAsk(m,op,value){
 const buy=op==='intel',z=Number(value),price=buy?m6ServiceConfig().intelGold:0;
 if(buy){
  const error=exIntelCheck(m,z,price);
  if(error){toast(error,2.5);return true}
 }
 const id=++exMapReviewId;
 const offer={m,op,value,price,slot:activeSaveKey(),plan:JSON.stringify(exProfile.map),gold:campGold()};
 const summary=buy?'查看'+exMapSector(z)+'的物资与守备':'已购买 '+m.paid.length+' 区情报';
 const bill=buy?'支付 '+Econ.format(price)+' 金 · 付款后剩余 '+Econ.format(offer.gold-price)+' 金':'更改出征计划后，本图已购情报失效。';
 exMapReview='<div class="m5Confirm"><div class="sub">九境远征 · 出征计划</div><h2>'+(buy?'购买情报':'确认换图')+'</h2>'+
  '<div class="gOrnament"></div><strong>'+summary+'</strong><div class="m5Bill">'+bill+'</div>'+
  (buy?'<small>仅对本图有效 · 切换入口或难度保留，换图或深入后失效。</small>':'')+
  '<div>'+button('取消','exmap-cancel')+button(buy?'确认支付 '+Econ.format(price)+' 金':'确认换图','exmap-confirm-'+id,true)+'</div></div>';
 try{panel('gate')}finally{exMapReview=''}
 const buttonNode=el('panel').querySelector('[data-do="exmap-confirm-'+id+'"]');
 if(buttonNode)exMapOffers.set(buttonNode,offer);
 gpSetFocus(el('panel').querySelector('[data-do="exmap-cancel"]'));
 return true
}
function exMapChange(opts,offer){
 if(!offer){exMapPrepare(opts);return}
 // An acknowledged change retires the paid intel in the same local write.
 const prev=exProfile.map,cache=exMapCache;
 const result=m6ServiceCommit(()=>{exMapPrepare(opts)});
 if(!result.ok){
  if(!result.committed){exProfile.map=prev;exMapCache=cache}
  toast(result.error,2.5)
 }
}
function exMapCommand(raw){
 if(!home||!exEnabled()||modal!=='gate')return false;
 const confirmNode=el('panel').querySelector('[data-do^="exmap-confirm-"]');
 if(raw==='exmap-cancel'||raw==='back'&&confirmNode){panel('gate');return true}
 if(!raw?.startsWith('exmap-')){
  if(raw==='back'||raw==='depart'||raw?.startsWith('monolith-'))exMapPanel=false;
  return false
 }
 let [,op,value]=raw.split('-'),offer;
 const m=exMapPreview(),cfg=exCfg('map');
 if((op==='peek'||op==='intel')&&!m.zones.some(z=>raw==='exmap-'+op+'-'+z)){toast('请选择本图地区');return true}
 if(op==='peek'){if(!m6Active())return true;op='intel'}
 if(op==='confirm'){
  if(confirmNode?.dataset.do!==raw){toast('报价已失效，请重新选择');return true}
  offer=exMapOffers.get(confirmNode);exMapOffers.delete(confirmNode);
  if(!offer||!m6Active()||!exMapPanel||offer.m!==m||offer.slot!==activeSaveKey()||
     offer.plan!==JSON.stringify(exProfile.map)||offer.gold!==campGold()){
   panel('gate');toast('出征计划或余额已变化，请重新确认');return true
  }
  op=offer.op;value=offer.value
 }
 if(op==='intel'){
  if(exMapPanel){
   if(m6Active()&&!offer)return exMapAsk(m,op,value);
   exIntelBuy(m,Number(value),offer)
  }
  panel('gate');return true
 }
 if(m.paid?.length&&['river','size','prefer','theater'].includes(op)){
  if(op==='size'&&m.size===value||op==='theater'&&m.mapId===value||op==='prefer'&&m.prefer===(value==='any'?-1:Number(value)))return true;
  if(m6Active()){if(!offer)return exMapAsk(m,op,value)}
  else if(!window.confirm('更改出征计划后，本图已购情报失效。确认换图？'))return true
 }
 if(op==='open')exMapPanel=true;
 else if(op==='close')exMapPanel=false;
 else if(op==='river'&&exCfg('map').layout?.enabled){
  try{exMapChange({river:true,entryIndex:m.entryIndex,prefer:-1},offer)}
  catch(err){console.error('河流样图预检失败',err);toast('地图暂不可用，已保留原计划');return true}
  exMapPanel=true
 }
 else if(op==='theater'&&exTheater(value)){
  const th=exTheater(value);
  const keepPrefer=th.coreZones.includes(m.prefer)||th.poolZones.includes(m.prefer)?m.prefer:-1;
  try{exMapChange({mapId:th.id,size:th.size,prefer:keepPrefer,seed:m.version===2?exProfile.map.returnSeed:m.seed,entryIndex:0},offer)}
  catch(err){console.warn('战区切换失败',err);toast('当前战区暂不可用，已保留原计划');return true}
 }
 else if(op==='entry'&&m.entries[+value]){
  m.entryIndex=+value;exProfile.map.entryIndex=+value
 }else if(op==='prefer'||op==='size'){
  const size=op==='size'&&Object.hasOwn(cfg.sizes,value)?value:m.size;
  const prefer=op==='prefer'?(value==='any'?-1:Number(value)):m.prefer;
  try{exMapChange({size,prefer,seed:m.version===2?exProfile.map.returnSeed:m.seed,entryIndex:m.entryIndex},offer)}
  catch(err){console.warn('出征计划未更改',err);toast('当前地形不可用，已保留原计划');return true}
 }else return true;
 panel('gate');sound('arrange');saveSoon();return true
}
function exMapTargets(){
 const m=route.exMap,order=trip.ex?.cargo,markers=[];
 if(m.version===3){
  for(const o of m.scouts)if(!m.scanned.includes(o.z)&&discovered(o))markers.push({...o,title:'侦察'});
  for(const o of [m.bonus,m.outpost])if(o&&m.discoveries.includes(o.kind))markers.push({...o,title:exCfg('map').discoveries.labels[o.kind]})
 }
 const pending=point=>chests.some(b=>b.items.length&&(m.version===3?b.exPlace===point.tag:b.x===point.x&&b.y===point.y));
 if(order?.code==='survey'&&!order.survey&&m.survey.z===order.zone)markers.push({...m.survey,title:'调查'});
 if(order?.liner&&mode>0&&pending(m.cargo))markers.push({...m.cargo,title:'押运'});
 if(m.lootVersion===1)exVaultMarkers(m,markers);
 else if(discovered(m.mural)&&pending(m.mural)&&(m.version!==3||chests.some(b=>b.exPlace==='mural'&&b.exSeen)))markers.push({...m.mural,title:'大件'});
 if(m.moon){
  const moon=events.find(ev=>ev.exMapMoon&&!ev.used);
  if(moon)markers.push({...moon,title:'血月'});
  const hunter=enemies.find(e=>e.alive&&e.exBloodHunt);
  if(hunter)markers.push({x:hunter.x,y:hunter.y,z:hunter.zone,title:'猎杀'})
 }
 return markers
}
function exMapPaint(full,X,Y){
 const m=route.exMap;
 for(const a of m.exits){
  const x=X(a),y=Y(a),r=full?7:4;
  poly(ink,x-r-2,y,x,y-r-2,x+r+2,y,x,y+r+2);
  poly('#72ffcc',x-r,y,x,y-r,x+r,y,x,y+r);
  dot(x,y,ink)
 }
 for(const a of exMapTargets()){
  const x=X(a),y=Y(a),color=(a.title==='血月'||a.title==='猎杀')?'#ff4d5a':'#ffc176';
  if(!full){ring(x,y,a.title==='猎杀'?4+sin(t*6):3,a.title==='猎杀'?4+sin(t*6):3,color);continue}
  c.save();c.font='bold 9px Microsoft YaHei';c.textAlign='center';
  const w=c.measureText(a.title).width+8;rect(x-w/2,y-18,w,12,'#0c0917e0');c.fillStyle=color;c.fillText(a.title,x,y-9);c.restore();
  ring(x,y,7,7,color,0,TAU,2)
 }
}
function exMapAtlas(m,trail){
 const anchors=m.areas.map(a=>{
  const intel=exMapIntelligence(m,a.z,true);
  if(!intel.known&&!discovered(a))return '';
  const title=intel.known?(a.rich?'富集':'普通')+' · '+intel.risk:'情报未知';
  return '<span style="left:'+clamp(a.x/W*100,8,92)+'%;top:'+clamp((a.y-MINY)/(MAXY-MINY)*100-8,4,95)+'%;font-size:1cqw;letter-spacing:0;background:#0a0618c9">'+
   exMapSector(a.z)+'　<b style="color:'+(a.rich&&intel.known?'#ffcb75':'#c2bdbc')+'">'+title+'</b></span>'
 }).join('');
 return '<h2 class="trailTitle">第 '+cycle+' 夜 · '+(m.version===3?exCfg('map').world.names[m.form]+' · ':'')+exMapStageName()+(trail?'<span class="trailHint">◇ '+trail.hint+'</span>':'')+'</h2>'+
  '<div id="mapPane"><canvas id="atlas" width="528" height="280"></canvas>'+anchors+'</div>'+
  '<div id="legend"><span style="color:#72ffcc">◆ 固定出口</span><span style="color:#5effe3">◎ 裂隙</span><span style="color:#ffd17c">▣ 搜索点</span><span style="color:#ff8580">● 首领 '+slain+' / '+m.bosses.length+'</span><span>探索 '+visited.size+' / '+m.zones.length+'</span><span>王印 '+trip.ex.seals+'</span></div>'+
  '<small>地区标注物资与守备 · 点击出口或已探区域标点 · '+(mode?'请走固定出口或裂隙':'原入口仅回营')+'</small>'
}
