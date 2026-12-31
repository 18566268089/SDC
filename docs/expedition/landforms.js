'use strict';

// V3 terrain lives in the central strip. All coordinates saved below are world
// footpoints. The collision mask and the SVG use the same bank controls.
function exLandInit(m,cfg,bonus=false){
 const random=exRiverStream(m.seed,301),jitter=exRiverStream(m.seed,302);
 const mw=exMapW(m),mh=exMapH(m),mMaxY=MINY+mh,sx=mw/2640,sy=mh/1398;
 const form=m.form,spread=Math.round(cfg.spread[m.size]*sy),bend=cfg.bend;
 // Save data carries a snapshot of construction settings. Check it before
 // iterating any ranges, including on the restore path.
 if(!Number.isInteger(cfg.spread[m.size])||cfg.spread[m.size]<340||cfg.spread[m.size]>560||!Number.isInteger(bend)||bend<0||bend>72||
    !Number.isInteger(cfg.roadRadius)||cfg.roadRadius<1||cfg.roadRadius>100||
    !Number.isFinite(cfg.roadSpeed)||cfg.roadSpeed<=0)throw Error('远征地图尺寸或道路配置无效');
 const cx=Math.round(mw/2)+random(32),cy=Math.round(MINY+(853-MINY)*sy)+random(24),north=cy-spread+random(22),south=cy+spread+random(22);
 const flip=random(8)<0?-1:1;
 const land=m.land={cx,cy,flip,spread,banks:[],walls:[],roadRadius:cfg.roadRadius,roadSpeed:cfg.roadSpeed};
 m.passes=[];m.bonus=null;
 const row=(y,x,w)=>land.banks.push([Math.round(y),Math.round(x-w),Math.round(x+w)]);
 const pass=(kind,y,left,right)=>{
  const radius=cfg.passRadius[kind];
  if(!Number.isInteger(radius)||radius<22||radius>70||!cfg.passNames[kind])throw Error('远征通道配置无效 '+kind);
  // Extend a bridge right onto both banks over its full walkable width.
  if(left===undefined){
   left=Infinity;right=-Infinity;
   for(let py=y-radius-4;py<=y+radius+4;py++){
    const [l,r]=exLandBank(land,py);
    left=Math.min(left,l-19);right=Math.max(right,r+19)
   }
  }
  m.passes.push({kind,x:Math.round((left+right)/2),y,left,right,radius})
 };
 if(form==='river'){
  const rowStep=m.bounds?Math.ceil((mMaxY+120)/14):128;
  for(let i=0;i<=14;i++){
   const shift=[0,1,1,0,-1,-1][i%6]*bend*flip;
   row(i*rowStep,cx+shift+random(21),Math.round((99+random(17))*Math.min(1.22,sx)))
  }
  pass('wood',north);pass('stone',cy+random(49));pass('ford',south);
  land.main=1
 }else if(form==='lake'){
  // An off-centre northern bay narrows into a neck. The short bridge only
  // skips that bay. It never splits the large basin into two symmetric lakes.
  const bay=north+155+random(13),tip=flip*(bend+26);
  row(north+66,cx+tip+random(17),13);
  row(bay-41,cx+tip,64+random(8));
  row(bay+41,cx+tip+random(12),78+random(8));
  row(Math.round((bay+41+cy)/2),cx+flip*24,185+random(18));
  row(cy,cx+random(10),247+random(11));
  row(cy+99,cx+random(15),229+random(18));
  row(cy+Math.round((south-cy)*.58),cx-flip*46,190+random(22));
  row(south-106,cx-flip*52,118+random(17));
  row(south-66,cx-flip*62,21);
  pass('north',north,cx-229,cx+219);pass('bay',bay);pass('south',south,cx-200,cx+210);
  land.main=flip>0?0:2;
  if(bonus){
   const y=cy+random(29),x=cx+random(22),[l,r]=exLandBank(land,y);
   m.bonus={kind:'island',x,y,left:flip>0?l-31:x,right:flip>0?x:r+31,radius:24}
  }
 }else if(form==='canyon'){
  const gate=cy+random(26);
  // The mountains touch the north edge. Their southern tip leaves a genuine
  // land detour even when the gate and the optional tunnel are both closed.
  for(let i=0;i<10;i++){
   const y=Math.round(i*(south-160)/9);
   row(y,cx+flip*[0,bend,-12,-bend,14][i%5]+random(12),146+random(38))
  }
  row(south-94,cx+flip*bend,119);row(south-63,cx+flip*bend,24);
  pass('rope',north);pass('gate',gate);pass('foot',south,cx-208,cx+212);
  land.main=1;
  if(bonus){
   const y=Math.round((north+gate)/2)+random(27);
   m.bonus={kind:'tunnel',x:cx,y,left:Math.round(1017*sx),right:Math.round(mw-1017*sx),radius:25}
  }
 }else if(form==='wild'){
  pass('trade',cy,cx-101,cx+101);
  land.main=0;
  // Deliberate gaps between clumps break sight lines without fencing off the
  // grassland. The caravan socket stays empty on maps without the encounter.
  const obstacle=(dx,dy,r,kind,art)=>{
   const item={x:cx+flip*dx,y:cy+dy,r,kind,art,exLand:true};
   land.walls.push(item)
  };
  obstacle(-106,-205+jitter(21),32,'tent','mill');
  for(const [x,y,kind] of [[-225,-404,'pine'],[144,-334,'ruin'],[207,-211,'stone'],
      [-232,224,'ruin'],[-103,358,'pine'],[175,444,'stone'],[11,-485,'stone'],[-21,506,'ruin']]){
   const dx=x+jitter(17),dy=y+jitter(33);
   for(let i=-1;i<=1;i++){
    const art=kind==='ruin'&&i!==0?'rubble':kind;
    obstacle(dx+34*i,dy+jitter(12),art==='rubble'?12:16,
     art==='rubble'?'cart':art==='pine'?'fir':'column',art)
   }
  }
  if(bonus)m.bonus={kind:'caravan',x:cx+flip*(108+jitter(25)),y:cy+217+jitter(27)}
 }else throw Error('Unknown expedition landform '+form);
 return m
}

function exLandBank(land,y){
 const b=land.banks;
 if(!b.length||y<b[0][0]||y>b[b.length-1][0])return null;
 let i=1;
 while(b[i][0]<y)i++;
 const a=b[i-1],z=b[i],v=(y-a[0])/(z[0]-a[0]),u=v*v*(3-2*v);
 return [Math.round(a[1]+(z[1]-a[1])*u),Math.round(a[2]+(z[2]-a[2])*u)]
}

function exLandRoute(m){
 if(m.form==='dungeon'&&typeof exDungeonRoute==='function')return exDungeonRoute(m);
 if(m.blueprint&&typeof exBlueprintRoute==='function')return exBlueprintRoute(m);
 const pt=(x,y)=>({x:Math.round(x),y:Math.round(y)}),copy=q=>pt(q.x,q.y);
 const roads=exRiverStream(m.seed,306),main=m.areas.map(copy),arms=[],links=[],hubs=[];
 function road(nodes,mode){
  const knots=nodes.map(copy),samples=[];
  for(let k=1;k<knots.length;k++){
   const a=knots[k-1],b=knots[k],n=Math.ceil(range(a,b)/9);
   for(let i=0;i<n;i++)samples.push(pt(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))
  }
  samples.push(knots.at(-1));
  return {knots,samples,width:mode==='spine'?91:mode==='arm'?66:54,mode}
 }
 const {cx,flip,spread}=m.land;
 const mw=exMapW(m),sx=mw/2640;
 // Each hamlet joins the inner lane from the south side of its buildings.
 // A single lane connects every spoke, pass and fixed exit on the same bank.
 const lanes=[Math.round(875*sx),Math.round(mw-875*sx)],junctions=[new Set(),new Set()];
 function junction(side,y){
  y=Math.round(y);junctions[side].add(y);
  return pt(lanes[side],y)
 }
 let spine;
 for(const [i,q] of m.passes.entries()){
  const trade=q.kind==='trade',slant=trade?flip*spread*.34:0;
  const turn=trade?0:roads(32);
  const west=junction(0,q.y+turn+slant),east=junction(1,q.y-turn-slant);
  const nodes=[west,pt((q.left+west.x)/2,q.y+turn+slant*.77),pt(q.left,q.y),pt(q.right,q.y),
   pt((q.right+east.x)/2,q.y-turn-slant*.77),east];
  if(i===m.land.main)spine=road(nodes,'spine');else links.push(road(nodes,'loop'))
 }
 for(const a of main){
  const side=+(a.x>cx),end=junction(side,a.y+roads(17));
  arms.push(road([a,pt((a.x+end.x)/2,a.y+19+roads(12)),end],'arm'))
 }
 for(const e of m.entries){
  const side=+(e.x>cx),x=side?Math.round(mw-244*sx):Math.round(244*sx);
  const same=main.filter(a=>+(a.x>cx)===side);
  const a=same.reduce((v,q)=>Math.abs(q.y-e.y)<Math.abs(v.y-e.y)?q:v);
  arms.push(road([e,pt(x,e.y),pt(x,a.y+11),a],'arm'))
 }
 for(const e of m.exits){
  const side=+(e.x>cx),j=junction(side,e.y);
  if(j.x!==e.x)arms.push(road([e,j],'arm'))
 }
 for(const [side,values] of junctions.entries()){
  const x=lanes[side],ys=[...values].sort((a,b)=>a-b),nodes=[];
  for(const [i,y] of ys.entries()){
   if(i&&y-ys[i-1]>110)nodes.push(pt(x+roads(29),(ys[i-1]+y)/2));
   nodes.push(pt(x,y))
  }
  if(nodes.length>1)arms.push(road(nodes,'arm'));
  hubs.push(...nodes)
 }
 return {exMap:m,terrainSeed:m.seed,propSeed:m.seed,main,spine,arms,links,all:[spine,...arms,...links],
  hubs,anchors:m.areas.map(a=>({...copy(a),zone:a.z})),crossings:[],entry:copy(m.entries[m.entryIndex]),number:0}
}

// No actor state, loot or canvas reads. The public mask removes the secret
// passage and island, so path suggestions cannot disclose an undiscovered POI.
// Read every tile crossed by the foot axes. Testing only the endpoints
// can jump over one water tile where a sloping bank meets a bridge.
function exLandFoot(mask,cols,x,y,r){
 const cx=floor(x/bankSize),row=floor(y/bankSize)*cols;
 const right=row+floor((x+r)/bankSize),bottom=floor((y+r*.6)/bankSize)*cols+cx;
 for(let i=row+floor((x-r)/bankSize);i<=right;i++)if(!dry(mask[i]))return false;
 for(let i=floor((y-r*.6)/bankSize)*cols+cx;i<=bottom;i+=cols)if(!dry(mask[i]))return false;
 return true
}
// Two adjacent navigation centres must also allow the intermediate step.
// A conservative footprint covers diagonal shore corners between centres.
function exLandLane(mask,cols,x,y,m){
 const mw=m?exMapW(m):W,mMaxY=m?exMapMaxY(m):MAXY;
 if(x<21||x>mw-21||y<MINY||y>mMaxY)return false;
 const left=floor((x-12)/bankSize),right=floor((x+12)/bankSize);
 const bottom=floor((y+7.2)/bankSize)*cols;
 for(let row=floor((y-7.2)/bankSize)*cols;row<=bottom;row+=cols){
  for(let i=row+left;i<=row+right;i++)if(!dry(mask[i]))return false
 }
 return true
}
function exLandSurface(r,publicOnly=false){
 if(r.exMap?.form==='dungeon'&&typeof exDungeonSurface==='function')return exDungeonSurface(r);
 if(r.exMap?.blueprint&&typeof exBlueprintSurface==='function')return exBlueprintSurface(r);
 const m=r.exMap,mw=exMapW(m),mMaxY=exMapMaxY(m),s=bankSize,cols=Math.ceil(mw/s),size=cols*Math.ceil((mMaxY+80)/s);
 const floorMap=new Uint8Array(size),roads=new Uint8Array(size),bonus=publicOnly?null:m.bonus;
 for(let y=0;y<mMaxY+80;y+=s){
  const row=y/s*cols;
  const fill=(kind,l,u)=>floorMap.fill(kind,row+Math.floor(l/s),row+Math.ceil(u/s));
  const band=exLandBank(m.land,y);
  if(band)fill(m.form==='canyon'?ABYSS:RIVER,band[0],band[1]);
  for(const q of m.passes){
   if(Math.abs(q.y-y)>q.radius)continue;
   if(q.kind==='gate')fill(LAND,q.left,q.right);
   if(q.kind==='ford')fill(SHALLOW,q.left,q.right);
   if(['wood','stone','bay','rope'].includes(q.kind))fill(CROSSING,q.left,q.right)
  }
  if(bonus?.kind==='tunnel'&&Math.abs(bonus.y-y)<=bonus.radius)fill(LAND,bonus.left,bonus.right);
  if(bonus?.kind==='island'){
   const dy=Math.abs(y-bonus.y);
   if(dy<=bonus.radius)fill(SHALLOW,bonus.left,bonus.right);
   if(dy<56){
    const dx=Math.round(88*Math.sqrt(1-(dy/56)**2))+Math.round(4*Math.sin(y/10));
    fill(LAND,bonus.x-dx,bonus.x+dx)
   }
  }
 }
 const radius=m.land.roadRadius;
 for(const a of r.spine.samples){
  for(let i=Math.ceil((a.y-radius*depth)/s);i*s<=a.y+radius*depth;i++){
   const dx=Math.sqrt(Math.max(0,radius*radius-((i*s-a.y)/depth)**2));
   roads.fill(1,i*cols+Math.floor((a.x-dx)/s),i*cols+Math.ceil((a.x+dx)/s))
  }
 }
 return {cols,floorMap,roads}
}
