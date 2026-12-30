'use strict';
// M0–M2 river expedition. The sampler and its saved geometry live in river.js.
// Nothing here replaces v1 terrain, generates loot during preview, or rerolls a saved route.
let exTrialRoadMask=null;
function exTrialPlan(choice){
 const m=exRiverPlan(choice),r=exRiverRoute(m),issues=exRiverIssues(r);
 if(issues.length)throw Error('河流样图结构异常 '+m.seed+' '+issues.join(','));
 const mask=exTrialSurface(r);
 // Before leaving camp, test the same floor, immutable obstacles and threshold
 // centres used by the live navigation grid. Random scenery is checked at bake time.
 if(!exTrialPreflight(m,mask))throw Error('河流通行检查失败 '+m.seed);
 return m
}
function exTrialDepart(){
 if(m6ForgeResume())return false;
 if(exBusy)return false;
 let restore;
 try{
  const m=exMapPreview();
  // Older saved briefings use v1. Their final route is checked by the save decoder.
  const oldPlan=M5_ENABLED&&Econ.active&&m.version===1;
  if(!oldPlan&&(m.version===3?!exWorldValidate(exLandRoute(m)):m.version!==2||!exRiverValidate(exRiverRoute(m))))throw Error('预览已变更');
  restore=decodeProgress(JSON.stringify(snapshot()));
  exBusy=true;
  startExpeditionNow();
  if(!saveGame({forceDisk:true,exCommit:true}))throw Error('出征存档写入失败');
  return true
 }catch(err){
  console.warn('未能进入远征地图',err);
  if(restore)restoreProgress(restore);
  exMapCache=null;exMapPanel=false;
  toast(M5_ENABLED&&saveError?.includes(exRiskText('capacity'))?exRiskText('capacity'):'本次出征未保存，已留在营地。请检查存档空间或重新规划。',3);
  return false
 }finally{exBusy=false}
}
function exTrialSurface(r){
 const m=r.exMap,s=bankSize,cols=Math.ceil(W/s),size=cols*Math.ceil((MAXY+80)/s);
 const floorMap=new Uint8Array(size),roads=new Uint8Array(size);
 for(let y=0;y<MAXY+80;y+=s){
  const {left,right}=exRiverBand(m,y),row=y/s*cols;
  const i=m.passes.findIndex((q,j)=>abs(q.y-y)<=m.river.passRadius[j]);
  if(i===-1)floorMap.fill(RIVER,row+floor(left/s),row+Math.ceil(right/s));
  else{
   const q=m.passes[i];
   floorMap.fill(q.kind==='ford'?SHALLOW:CROSSING,row+floor(q.left/s),row+Math.ceil(q.right/s))
  }
 }
 // A road only changes walking speed on existing land. It cannot fill a river.
 const radius=m.river.roadRadius;
 for(const a of r.spine.samples){
  for(let i=Math.ceil((a.y-radius*depth)/s);i*s<=a.y+radius*depth;i++){
   const dx=sqrt(max(0,radius*radius-((i*s-a.y)/depth)**2));
   roads.fill(1,i*cols+floor((a.x-dx)/s),i*cols+Math.ceil((a.x+dx)/s))
  }
 }
 return {cols,floorMap,roads}
}
function exTrialTerrain(r){
 const v=exTrialSurface(r);
 relief=v.floorMap;landCols=v.cols;exTrialRoadMask=v.roads;glimmers=[]
}
function exTrialRoad(x,y){return exTrialRoadMask?.[floor(y/bankSize)*landCols+floor(x/bankSize)]===1}
function exTrialPreflight(m,{cols:stride,floorMap},publicOnly=false){
 const mw=m.version===3?exMapW(m):W,mMaxY=m.version===3?exMapMaxY(m):MAXY;
 const cols=Math.ceil(mw/11),rows=Math.ceil((mMaxY-MINY+1)/7),free=new Uint8Array(cols*rows);
 const onLand=(x,y)=>dry(floorMap[floor(y/bankSize)*stride+floor(x/bankSize)]);
 for(let i=0;i<free.length;i++){
  const x=i%cols*11+5,y=MINY+floor(i/cols)*7+3;
  free[i]=x>=21&&x<=mw-21&&y<=mMaxY&&(m.version===3?exLandLane(floorMap,stride,x,y,m):
   onLand(x,y)&&onLand(x-12,y)&&onLand(x+12,y)&&onLand(x,y-8)&&onLand(x,y+8))
 }
 const blockers=m.version===3?m.plots.walls.concat(m.land.walls||[]):m.mine.walls.concat(m.buildings.map(a=>({x:a.x,y:a.y-26,r:17})));
 for(const o of blockers){
  const h=o.r+15;
  for(let y=max(0,floor((o.y-MINY-h*depth)/7));y<rows&&MINY+y*7<=o.y+h*depth;y++){
   for(let x=max(0,floor((o.x-h)/11));x<cols&&x*11<=o.x+h;x++){
    if(range(o,{x:x*11+5,y:MINY+y*7+3})<h)free[y*cols+x]=0
   }
  }
 }
 return exTrialFlood(m,cols,free,publicOnly)&&(m.version!==3||exWorldPasses(m,{cols,free}))
}
function exTrialFlood(m,cols,free,publicOnly=false){
 const seen=new Uint8Array(free.length),queue=new Int32Array(free.length);
 // Do not snap a blocked door to the far side of a wall.
 const near=a=>{
  const x=floor(a.x/11),y=floor((a.y-MINY)/7);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const cell=(y+j)*cols+x+i;
   if(free[cell]&&range(a,{x:(x+i)*11+5,y:(y+j)*7+MINY+3})<=14)return cell
  }
  return -1
 };
 const start=near(m.exits[0]);if(start<0)return false;
 queue[0]=start;seen[start]=1;
 for(let head=0,end=1;head<end;head++){
  const i=queue[head];
  for(const j of [i-1,i+1,i-cols,i+cols]){
   if(!free[j]||seen[j]||abs(i-j)===1&&floor(j/cols)!==floor(i/cols))continue;
   seen[j]=1;queue[end++]=j
  }
 }
 if(m.version===3)return exWorldPoints(m,publicOnly).every(a=>seen[near(a)]===1);
 return [...m.entries,...m.exits,...m.areas,...m.special,...m.sites,...m.mine.doors,
  ...m.mine.path,m.survey,m.cargo,m.mural,...m.passes].every(a=>seen[near(a)]===1)
}
// A global flood could reach the other bank via another crossing. Force
// each individual passage to support a full traverse inside its own strip.
function exTrialCrossing(q,radius,grid=nav){
 const {free,cols}=grid;
 const low=Math.ceil((q.y-radius-MINY-3)/7),high=floor((q.y+radius-MINY-3)/7);
 const left=floor((q.left-10)/11),right=Math.ceil((q.right+10)/11);
 const seen=new Set(),queue=[];
 function add(i){
  if(free[i]&&!seen.has(i)){seen.add(i);queue.push(i)}
 }
 for(let y=low;y<=high;y++)add(y*cols+left);
 for(let k=0;k<queue.length;k++){
  const i=queue[k],x=i%cols,y=floor(i/cols);
  if(x===right)return true;
  if(x>left)add(i-1);
  add(i+1);
  if(y>low)add(i-cols);
  if(y<high)add(i+cols)
 }
 return false
}
function exTrialConnected(m){
 if(m.version!==2)return true;
 return exTrialFlood(m,nav.cols,nav.free)&&m.passes.every((q,i)=>exTrialCrossing(q,m.river.passRadius[i]))
}
function exTrialEntities(level){
 const m=level.route.exMap;
 const placed=level.chests.filter(b=>b.exPlace);
 return placed.length===m.mine.sites.length&&m.mine.sites.every(s=>placed.some(b=>b.exPlace===s.tag&&
  b.x===s.x&&b.y===s.y&&b.exSearch?.zone===s.z&&b.exSearch.purpose===s.kind&&b.size===s.size))
}
function exTrialVisible(o){
 if(route?.exMap?.version===3)return exWorldVisible(o,route.exMap);
 const mine=route?.exMap?.mine;
 if(!mine)return true;
 const room=exMineInside(mine,o.x,o.y);
 return !room||room===exMineInside(mine,p.x,p.y)&&exTrialLine(p,o)
}
function exTrialReach(o){
 return !(route?.exMap?.version>=2)||exTrialVisible(o)&&lineClear(p,o)&&combatSight(p,o)
}
function exTrialLine(u,v){
 const dx=v.x-u.x,dy=(v.y-u.y)/depth,d2=dx*dx+dy*dy;
 if(!d2)return true;
 for(const w of route.exMap.mine.walls){
  if(!highCover.has(w.kind))continue;
  const x=w.x-u.x,y=(w.y-u.y)/depth,t=clamp((x*dx+y*dy)/d2,0,1);
  if((x-t*dx)**2+(y-t*dy)**2<=w.r*w.r)return false
 }
 return true
}

// Keep both the outbound and return lanes clear, including the outskirts
// of each wanderer's path. Decor must never displace a squad's home point.
function exTrialPatrolReserve(m,x,y){
 return m.areas.some(a=>{
  const dx=(x-a.x)*(a.x<W/2?1:-1),dy=y-a.y;
  return dx>=105&&dx<=380&&abs(dy)<54||dx<=-65&&dx>=-180&&dy>=22&&dy<=145
 })
}
// Spawn on road segments, not on a polar offset from the district centre.
function exTrialDeploy(m){
 const choose=nightRoster(),rows=DB.all('enemy_spawn'),patrol=exCfg('map').patrol;
 const point=(x,y)=>({x,y});
 function put(type,pos,role,heading){
  const u=spawn(type,pos.x,pos.y);
  u.exRole=role;u.exHeading=heading;
  if(m.entries.some(q=>range(q,u)<expedition.entryClearance))throw Error('入口过近 '+u.zone);
  return u
 }
 function sentry(at,a){return put(choose(at,'regular'),at,'guard',a)}
 function walk(u,to){
  u.exPatrol={from:{...u.home},to,out:true,wait:patrol.turn};
  u.exHeading=dir(u.home,to)
 }
 for(const a of m.areas){
  const throne=expedition.zones[a.z][4];
  if(throne)put(choose(a,throne),a,'king',0).exSeat=a.z;
  const elite=a.danger===2||hasCovenant('eliteSwarm')&&Math.random()<.35;
  const count=elite?3:2,types=rollSquad(rows.find(row=>row.zone===a.z),count,+elite,a.danger>0);
  const sign=a.x<W/2?1:-1,id=enemies.length;
  for(let j=0;j<count;j++){
   const dy=(j-(count-1)/2)*22;
   const start=point(a.x+sign*142,a.y+dy),end=point(a.x+sign*(a.z===2?282:343),a.y+dy);
   const u=put(types?.[j]||choose(start,elite&&j===0?'elite':'regular'),start,'patrol',0);
   u.squadId=id;
   walk(u,end)
  }
  const gUnits=[];
  if(a.z===2){
   gUnits.push(sentry(m.mine.guard,PI));
   const post=point(a.x+64,a.y+58);
   walk(put(choose(post,'regular'),post,'wander',0),point(a.x+128,a.y+84))
  }else{
   const post=point(a.x-100*sign,a.y+58);
   walk(put(choose(post,'regular'),post,'wander',0),point(a.x-140*sign,a.y+113));
   if(a.danger>0)gUnits.push(sentry(point(a.x-54*sign,a.y-75),a.theta))
  }
  for(let i=0;i<Math.ceil(modes[mode].extra*count);i++)gUnits.push(sentry(point(a.x+(i%2?1:-1)*84,a.y-38-24*floor(i/2)),a.theta));
  if(gUnits.length>=2){const gid=gUnits[0].id;for(const g of gUnits)g.squadId=gid}
 }
 const stone=m.passes[1];
 const b1=sentry(point(stone.left-26,stone.y),PI);
 const b2=sentry(point(stone.right+26,stone.y),0);
 b1.squadId=b2.squadId=b1.id;
 const mCfg=exCfg('map').mimicSpawn;
 if(mCfg){
  const rich=m.areas.find(a=>m.deposits.includes(a.z))||m.areas[0];
  const cand=shorePoint(rich.x+78,rich.y-46,12);
  if(m.entries.every(en=>range(en,cand)>=expedition.entryClearance)&&safeFoot(cand.x,cand.y,12))spawn('mimic',cand.x,cand.y)
 }
}

function exTrialPaint(m){
 for(const [i,q] of m.passes.entries()){
  const h=m.river.passRadius[i],w=(q.right-q.left)/2;
  if(q.kind==='wood')drawCrossing(q.x,q.y,w,h,false);
  else if(q.kind==='stone'){
   local(q.x,q.y,1,()=>{
    rect(-w,-h,w*2,h*2,'#272232');
    for(let row=0;row<6;row++){
     const y=round(-h+row*h/3);
     for(let x=-w+(row%2?10:0);x<w;x+=21)brick(x,y,min(20,w-x),floor(h/3),'#645e69','#aca090',ink)
    }
    for(const side of [-1,1]){
     const y=side*h;
     for(let x=-w;x<w;x+=14)brick(x,y-4,min(13,w-x),9,'#514554','#a28f83',ink);
     for(const x of [-w,w]){
      brick(x-8,y-13,16,18,'#655262','#bfa186',ink);
      rect(x-3,y-19,6,7,'#ff9d40');rect(x-2,y-18,3,6,'#fff8ad');glow(x,y-16,15,'#ff9e44',.55)
     }
    }
   })
  }else{
   for(let x=q.left+5;x<q.right-5;x+=12){
    const y=q.y+round(sin(x*.12)*6);
    oval(x,y,5,3,'#243947');oval(x,y-2,5,2,'#709091');rect(x-3,y-4,5,1,'#adc7bb')
   }
  }
  for(const x of [q.left-28,q.right+28]){
   const y=q.y-h-(q.kind==='stone'?21:3);
   rect(x-2,y-13,4,16,'#392326');rect(x-18,y-25,36,16,ink);rect(x-17,y-24,34,14,'#624132');
   c.save();c.fillStyle=cream;c.font='bold 10px Microsoft YaHei';c.textAlign='center';
   c.fillText(exCfg('map').layout.passNames[i],x,y-13);c.restore()
  }
 }
 exMineGround(m.mine)
}

function exTrialSketch(m){
 const r=exRiverRoute(m),xy=a=>round(a.x)+','+round(a.y);
 const bank=i=>m.river.banks.map((p,j)=>p[i]+','+j*128);
 let d='<rect width="2640" height="1700" fill="#201f29"/><polygon points="'+[...bank(0),...bank(1).reverse()].join(' ')+'" fill="#1b5169" stroke="#5497b0" stroke-width="6"/>';
 for(const road of r.all){
  if(road===r.links[2]||road===r.links[3])continue;
  d+='<polyline points="'+road.knots.map(xy).join(' ')+'" stroke="'+(road===r.spine?'#f0c176':'#93744f')+'" stroke-width="'+(road===r.spine?28:17)+'" fill="none" stroke-linecap="round"/>'
 }
 const label=(a,txt,dy,col,size)=>'<text x="'+a.x+'" y="'+(a.y+dy)+'" font-size="'+size+'" fill="'+col+'" stroke="#14111d" stroke-width="13" paint-order="stroke">'+txt+'</text>';
 for(const [i,q] of m.passes.entries()){
  d+='<line x1="'+q.left+'" x2="'+q.right+'" y1="'+q.y+'" y2="'+q.y+'" stroke="'+['#c6935c','#d3c7ba','#90dcd4'][i]+'" stroke-width="33" '+(i===2?'stroke-dasharray="25 18"':'')+'/>';
  d+=label(q,exCfg('map').layout.passNames[i],-44,'#ffebca',77)
 }
 for(const a of m.areas){
  const known=exMapIntelligence(m,a.z);
  const col=known.known&&a.rich?'#ffd480':'#e4d6c0';
  d+='<rect x="'+(a.x-216)+'" y="'+(a.y-99)+'" width="432" height="194" rx="16" fill="#17121d" stroke="'+col+'" stroke-width="6"/>';
  d+=label(a,exMapSector(a.z),-10,col,78)+label(a,known.known?known.loot+' · '+known.risk:'情报未知',65,'#ded7cd',58)
 }
 for(const [i,q] of m.entries.entries()){
  const col=i===m.entryIndex?'#ffd282':'#b7aa9b';
  d+='<circle cx="'+q.x+'" cy="'+q.y+'" r="70" fill="'+col+'"/><text x="'+q.x+'" y="'+(q.y+32)+'" font-size="100" fill="#17111a">'+(i+1)+'</text>'
 }
 for(const q of m.exits)d+='<path d="M'+xy(q)+' m0 -60 l60 60 -60 60 -60 -60Z" fill="#74f5d5"/>';
 return '<svg role="img" aria-label="河流分岸 · 北木桥、中石桥、南浅滩" style="display:block;width:100%;height:24cqw" text-anchor="middle" font-weight="700" viewBox="0 100 2640 1500">'+d+'</svg>'
}
