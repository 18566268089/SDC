'use strict';
// V3 keeps the choice of districts, form and all construction inputs separate
// from live state. Loading a field never consumes a gameplay random number.
const exForms=['river','lake','canyon','wild'];
function exWorldBounds(w){
 const limits=(xs,bounds)=>Array.isArray(xs)&&xs.length===6&&xs.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=bounds[i]);
 return w&&Number.isInteger(w.center)&&w.center>=845&&w.center<=865&&
  Number.isInteger(w.departureSpread)&&w.departureSpread>=0&&w.departureSpread<=40&&
  limits(w.xDrift,[0,80,80,70,36,20])&&limits(w.yDrift,[0,165,94,60,20,3])&&
  limits(w.span,[0,0,360,438,493,524])&&w.span.every((v,i)=>v>=[0,0,265,380,472,517][i])
}
function exWorldConfig(cfg){
 const {world:w,discoveries:d,landforms:l,travel:cost}=cfg;
 if(!w||w.generation!==3||!exWorldBounds(w)||!Number.isInteger(w.retries)||w.retries<1||w.retries>6||
  !exForms.every(k=>Number.isFinite(w.weights[k])&&w.weights[k]>=0&&d.chance[k]>=0&&d.chance[k]<=1&&w.names[k])||
  Object.keys(w.weights).length!==4||!Object.values(w.weights).some(n=>n>0)||
  !(d.outpost>=0&&d.outpost<=1&&d.signalRadius>0)||d.paid&&(!Number.isSafeInteger(d.price)||d.price<=0)||
  !(l.roadSpeed>0&&l.roadRadius>0)||!Object.values(l.passRadius).every(x=>x>=22&&x<=70)||
  !['small','medium','large'].every(k=>cost[k]?.out>=0&&cost[k]?.back>=0))throw Error('远征地形配置无效');
 return w
}
function exWorldRoll(seed,stream){return (exRiverStream(seed,stream)(32767)+32767)/65535}
function exWorldForm(seed,weights){
 let t=exWorldRoll(seed,37)*exForms.reduce((n,k)=>n+weights[k],0);
 for(const key of exForms)if((t-=weights[key])<0)return key;
 throw Error('缺少可用地形')
}
function exWorldZone(m,o){
 let best=Infinity,z=-1;
 for(const a of m.areas){
  const dist=(o.x-a.x)**2+((o.y-a.y)*1.3)**2;
  if(dist<best){best=dist;z=a.z}
 }
 return z
}
function exWorldPlan(choice,base){
 const cfg=exCfg('map'),world=exWorldConfig(cfg),d=cfg.discoveries;
 const form=choice.form||exWorldForm(choice.seed,world.weights);
 const bonus=form!=='river'&&(choice.bonus??(exWorldRoll(choice.seed,39)<d.chance[form]));
 const outpost=form==='canyon'&&(choice.bonus??(exWorldRoll(choice.seed,46)<d.outpost));
 const spec=cfg.sizes[choice.size];
 const input={...base,seed:choice.seed,size:choice.size,prefer:choice.prefer,form,
  world,landforms:cfg.landforms,plots:{...cfg.plots,districts:cfg.districts},exits:spec.exits,rifts:spec.rifts};
 const failures=[];
 for(let attempt=0;attempt<world.retries;attempt++){
  const optional=attempt<world.retries-1;
  try{
   const m=exWorldBuild({...input,attempt,bonus:bonus&&optional,outpost:outpost&&optional},choice.entryIndex);
   if(!exWorldPreflight(m))throw Error('地表、门洞或路段受阻');
   m.paid=(choice.paid||[]).filter(z=>m.zones.includes(z));
   if(failures.length)console.warn('已重排远征地块',form,choice.seed,failures);
   return m
  }catch(err){failures.push((attempt+1)+' · '+err.message)}
 }
 throw Error('地图 v3 '+form+' '+[choice.seed,choice.size,choice.prefer,choice.entryIndex,choice.zonesRequired].join('/')+' '+failures.join(' / '))
}
function exWorldBuild(input,entryIndex){
 const {seed,size,prefer,form,world,attempt,zones,bosses,deposits,order,surveyZone,muralZone}=input;
 const n=zones.length,rand=exRiverStream(seed,47+attempt),flip=rand(1)>0?-1:1;
 const count=Math.floor(n/2)+(rand(1)>0?n%2:0);
 const areas=[];
 for(const side of [1,-1]){
  const num=side===1?count:n-count,x=side===1?550:2090;
  const span=world.span[num],forward=side*flip;
  const shape=exRiverStream(seed,53+side);
  const scale=attempt===0?1:attempt===1?.45:0;
  for(let k=0;k<num;k++){
   const i=areas.length,z=zones[i],dy=num===1?0:Math.round(span*(k*2/(num-1)-1));
   areas.push({x:x+shape(Math.floor(world.xDrift[num]*scale)),
    y:world.center+forward*dy+shape(Math.floor(world.yDrift[num]*scale)),z,
    theta:side===1?Math.PI:0,rich:deposits.includes(z),danger:input.dangers[i]})
  }
 }
 const m={version:3,form,size,prefer,seed,sample:false,entryIndex,areas,zones,bosses,deposits,order,input,
  sites:[],buildings:[],entries:[],exits:[],special:[],scouts:[],discoveries:[],intel:[],scanned:[],paid:[],clock:0,stage:0,moon:false};
 const point=(x,y)=>({x,y,z:exWorldZone(m,{x,y})});
 const left=areas.slice(0,count),right=areas.slice(count);
 const pair=count>=right.length?left:right;
 const solo=pair===left?right:left;
 for(const a of [pair[0],solo[Math.floor(solo.length/2)],pair.at(-1)]){
  m.entries.push(point((a.x<1320?65:2575)+rand(13),a.y+rand(world.departureSpread)))
 }
 const reverse=rand(1)>0;
 for(let i=0;i<input.exits;i++){
  const west=input.exits===1?exWorldRoll(seed,42)<.5:i===0;
  const q=point(west?875:1765,west===reverse?230:1480);
  m.exits.push({...q,kind:'fixed'})
 }
 exLandInit(m,input.landforms,input.bonus);
 exPlotsInit(m,input.plots);
 m.sites.push(...m.plots.sites);
 const site=(a,dx,dy,kind,size=3,rich=false)=>({
  x:a.x+dx*(a.x<1320?1:-1),y:a.y+dy,z:a.z,kind,size,rich,danger:a.danger
 });
 const sockets=[];
 for(const [i,a] of areas.entries()){
  const kind=['key','locked','corpse','loose'][i%4];
  const shelf=site(a,-238+rand(16),48+rand(9),kind,kind==='corpse'||kind==='locked'&&a.rich?5:3,a.rich);
  shelf.tag='field-'+a.z;
  m.sites.push(shelf);
  if(!i)m.sites.push({...site(a,233,81,'medical'),tag:'clinic'});
  if(a.rich&&a.z===6)m.sites.push({...site(a,286,-65,'treasure',5,true),tag:'reserve'});
  if(a.z===surveyZone)m.survey={...site(a,-89,80,'survey'),tag:'survey'};
  if(a.z===deposits[0])m.cargo={...site(a,113,78,'liner',4),tag:'liner'};
  if(a.z===muralZone)m.mural={...site(a,215,-79,'cargo',4),tag:'mural'};
  sockets.push(site(a,-340,27,''),site(a,333,27,''));
 }
 const rotate=rand(127)+127,ev=['spring','cursed','peddler',...Array(input.rifts).fill('rift'),'moon'];
 m.special=ev.map((kind,i)=>({...sockets[(i+rotate)%sockets.length],kind,tag:'event-'+i}));
 // One auxiliary cache per expedition, moved to a discovery when present.
 const a=areas[1];
 let extra=site(a,0,81,'loose');
 if(m.bonus&&m.bonus.kind!=='tunnel'){
  extra={...extra,...point(m.bonus.x,m.bonus.y),secret:m.bonus.kind}
 }else if(input.outpost){
  m.outpost=site(a,304,86,'outpost');
  extra={...extra,x:m.outpost.x,y:m.outpost.y,secret:'outpost'}
 }
 m.sites.push({...extra,tag:'extra'});
 const sorted=areas.slice().sort((a,b)=>a.y-b.y);
 for(const group of [left,right]){
  const a=group[0],other=group.at(-1);
  const target=group.length>1?other:sorted.find(g=>g.z!==a.z);
  m.scouts.push({...site(a,-180,87,'scout'),target:target.z})
 }
 return m
}

// The same mask is used by the camp preview and by field geometry. Optional
// connections are removed for a second flood, excluding only optional caches.
function exWorldPoints(m,publicOnly=false){
 return [...m.entries,...m.exits,...m.areas,...m.special,...m.sites.filter(o=>!publicOnly||!o.secret),
  ...m.plots.doors,...m.scouts,m.survey,m.mural,m.cargo,...m.passes,...(!publicOnly&&m.bonus?[m.bonus]:[])]
}
function exWorldPreflight(m){
 const r=exLandRoute(m);
 if(!exWorldPoints(m).every(o=>o.x>=21&&o.x<=W-21&&o.y>=MINY&&o.y<=MAXY&&
   (o.z==null||o.z===exWorldZone(m,o))))throw Error('地区不符 '+JSON.stringify(exWorldPoints(m).find(o=>o.z!=null&&o.z!==exWorldZone(m,o))));
 if(!exTrialPreflight(m,exLandSurface(r)))return false;
 return !m.bonus||exTrialPreflight(m,exLandSurface(r,true),true)
}
function exWorldPasses(m,grid=nav){
 return m.passes.every(q=>exTrialCrossing(q,q.radius,grid))
}
function exWorldTerrain(r){
 const v=exLandSurface(r);
 relief=v.floorMap;landCols=v.cols;exTrialRoadMask=v.roads;glimmers=[]
}
function exWorldReserve(m,x,y){
 if(x>=962&&x<=1678)return true;
 const q={x,y};
 return m.areas.some(a=>abs(a.x-x)<384&&y>a.y-170&&y<a.y+112)||
  [...m.entries,...m.exits].some(a=>range(q,a)<116)
}
function exWorldLanes(m){
 const solids=[...m.plots.walls,...(m.land.walls||[])];
 const props=exPlotProps(m.plots);
 for(const a of m.scouts)props.push({...a,kind:'signal',prop:true});
 if(m.outpost)props.push({...m.outpost,kind:'outpost',prop:true});
 if(m.bonus?.kind==='caravan')props.push({...m.bonus,prop:true});
 const valid=()=>exTrialFlood(m,nav.cols,nav.free)&&exWorldPasses(m)&&exMapConnected(m);
 walls.push(...solids);sceneryProps.push(...props);buildLanes();
 if(!valid()){
  // Remove only random roadside decorations. Structural cover, district plots
  // and every interaction must remain the same after retry and restore.
  walls=solids;sceneryProps=props;buildLanes();
  if(!valid())throw Error('最终碰撞检查失败 '+m.form+'/'+m.size+'/'+m.seed)
 }
}
function exWorldSight(u,v,m){
 const a=exPlotInside(m.plots,u.x,u.y),b=exPlotInside(m.plots,v.x,v.y);
 return !b||a===b
}
function exWorldReach(u,v,m){
 return exWorldSight(u,v,m)&&lineClear(u,v)
}
function exWorldVisible(o,m){
 if(o.exPlace==='secret-7'&&!exPlotSecretVisible(m.plots,p,o))return false;
 if(o.exPlace==='extra'&&(m.outpost||m.bonus&&m.bonus.kind!=='tunnel')&&!m.discoveries.includes(m.outpost?'outpost':m.bonus.kind))return false;
 const room=exPlotInside(m.plots,o.x,o.y);
 if(room)return room===exPlotInside(m.plots,p.x,p.y)&&combatSight(p,o);
 return !o.chest||!exPlotInside(m.plots,p.x,p.y)||combatSight(p,o)
}
function exWorldDeploy(m){
 const choose=nightRoster(),cfg=exCfg('map'),rows=DB.all('enemy_spawn');
 const pos=(a,x,y)=>({x:a.x+x*(a.x<1320?1:-1),y:a.y+y});
 function put(q,type,role,angle){
  const u=spawn(type,q.x,q.y);u.exRole=role;u.exHeading=angle;
  if(m.entries.some(e=>range(e,u)<expedition.entryClearance))throw Error('入口不安全 '+u.zone);
  return u
 }
 function walk(q,to,type,role){
  const e=put(q,type,role,dir(q,to));
  if(e.zone!==zoneAt(to.x,to.y)||!safeFoot(to.x,to.y,11)||!lineClear(q,to))throw Error('巡逻不通 '+e.zone);
  e.exPatrol={from:{...e.home},to,out:true,wait:role==='patrol'?0:cfg.patrol.turn};
  return e
 }
 for(const [i,a] of m.areas.entries()){
  const king=expedition.zones[a.z][4];
  if(king)put(a,choose(a,king),'king',PI/2).exSeat=a.z;
  const elite=a.danger===2||hasCovenant('eliteSwarm')&&Math.random()<.35;
  const count=elite?3:2,id=enemies.length;
  const pack=rollSquad(rows.find(row=>row.zone===a.z),count,+elite,!i||a.danger>0);
  const leadSign=a.x<1320?1:-1;
  for(let j=0;j<count;j++){
   const dy=16+(j-(count-1)/2)*18,depthShift=-j*14;
   const start=shorePoint(a.x+(117+depthShift)*leadSign,a.y+dy,11);
   const end=shorePoint(a.x+(287+depthShift)*leadSign,a.y+dy,11);
   const okLine=zoneAt(end.x,end.y)===a.z&&safeFoot(end.x,end.y,11)&&lineClear(start,end);
   const st=okLine?start:pos(a,117,16+(j-(count-1)/2)*22),en=okLine?end:pos(a,287,16+(j-(count-1)/2)*22);
   const e=walk(st,en,pack?.[j]||choose(st,elite&&!j?'elite':'regular'),'patrol');
   e.squadId=id
  }
  const q=pos(a,-114,15);
  walk(q,pos(a,-234,0),choose(q,'regular'),'wander');
  const guards=(a.danger?1:0)+Math.ceil(modes[mode].extra*count),guardId=enemies.length;
  for(let j=0;j<guards;j++){
   const at=pos(a,(j%2?1:-1)*(59+42*floor(j/2)),35);
   const g=put(at,choose(at,'regular'),'guard',PI/2);
   if(guards>=2)g.squadId=guardId
  }
 }
 const bridge=m.passes.find(q=>['stone','gate','bay'].includes(q.kind));
 if(bridge){
  const bridgeId=enemies.length;
  for(const side of [-1,1]){
   const q=shorePoint((side<0?bridge.left:bridge.right)+side*23,bridge.y,12);
   const bGuard=put(q,choose(q,'regular'),'guard',side<0?PI:0);
   bGuard.squadId=bridgeId
  }
 }
 // M4: Mimic returns to Nine Realms expeditions near rich districts
 const mCfg=cfg.mimicSpawn;
 if(mCfg){
  const want=m.size==='large'?(mCfg.largeCount??2):m.size==='medium'?(mCfg.mediumCount??1):(Math.random()<(mCfg.smallChance??.5)?1:0);
  const richAreas=m.areas.filter(a=>m.deposits.includes(a.z));
  const pool=richAreas.length?richAreas:m.areas;
  for(let k=0;k<want&&pool.length;k++){
   const a=pool[k%pool.length];
   const cand=shorePoint(a.x+(k%2?1:-1)*82,a.y-46,12);
   if(m.entries.every(en=>range(en,cand)>=expedition.entryClearance)&&safeFoot(cand.x,cand.y,12)){
    spawn('mimic',cand.x,cand.y)
   }
  }
 }
}
function exWorldSame(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&exWorldSame(a[k],b[k]))
}
function exWorldValidate(r){
 try{
  const m=r.exMap,b=m.input,spec=exCfg('map').sizes[m.size],n=m.zones.length;
  const unique=(xs,allowed)=>Array.isArray(xs)&&new Set(xs).size===xs.length&&xs.every(z=>allowed.includes(z));
  const sameList=(xs,ys)=>xs.length===ys.length&&unique(xs,ys);
  const rangeInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  if(!spec||!b||!exWorldBounds(b.world)||typeof b.bonus!=='boolean'||typeof b.outpost!=='boolean'||
     !rangeInt(m.seed,0,4294967295)||!rangeInt(m.entryIndex,0,2)||!rangeInt(r.number,0,Number.MAX_SAFE_INTEGER)||
     !exForms.includes(m.form)||!rangeInt(n,...spec.zones)||!unique(m.zones,[0,1,2,3,4,5,6,7,8])||
     !sameList(m.order,m.zones)||!sameList(m.bosses,m.zones.filter(z=>expedition.zones[z][4]))||
     !rangeInt(m.bosses.length,...spec.kings)||m.deposits.length!==spec.rich||!unique(m.deposits,m.zones)||
     !unique(m.intel,m.zones)||!unique(m.scanned,m.scouts.map(o=>o.z))||!unique(m.paid,m.zones)||!unique(m.discoveries,[m.bonus?.kind,m.outpost?'outpost':null].filter(Boolean))||
     !Number.isFinite(m.clock)||m.clock<0||!rangeInt(m.stage,0,3)||m.moon!==(m.stage>=2)||
     !b.dangers.every(v=>rangeInt(v,0,2))||b.dangers.length!==n||b.exits!==spec.exits||b.rifts!==spec.rifts||
     !sameList(b.zones,m.zones)||b.seed!==m.seed||b.size!==m.size||b.form!==m.form||
     b.prefer!==-1&&!m.zones.includes(b.prefer)||!m.zones.includes(b.surveyZone)||!m.zones.includes(b.muralZone)||
     !rangeInt(b.attempt,0,5)||JSON.stringify(b).length>16000||/[<>]/.test(JSON.stringify(b)))return false;
  const ref=exWorldBuild(b,m.entryIndex);
  for(const k of Object.keys(ref))if(!['clock','stage','moon','intel','scanned','paid','discoveries'].includes(k)&&!exWorldSame(m[k],ref[k]))return false;
  const rr=exLandRoute(ref);
  return Object.keys(rr).every(k=>['exMap','number'].includes(k)||exWorldSame(rr[k],r[k]))
 }catch{return false}
}
// Validate against the incoming snapshot, even if the active map is different.
// Do not impose a navigation-cell margin on legal positions near doors or shores.
function exWorldPosition(level,hero){
 const {position:q,route:r}=level,m=r.exMap;
 if(!q||q.x!==hero.x||q.y!==hero.y)return false;
 const {floorMap,cols}=exLandSurface(r);
 const legal=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&o.x>=21&&o.x<=W-21&&o.y>=MINY&&o.y<=MAXY&&
  dry(floorMap[floor(o.y/bankSize)*cols+floor(o.x/bankSize)])&&
  !m.plots.walls.some(w=>range(o,w)<w.r)&&!(m.land.walls||[]).some(w=>range(o,w)<w.r);
 if(legal(q))return true;
 // Build 3407 could autosave on the exact frame Shadow Step landed in
 // cover. Recover the last legal footpoint without replaying the strike.
 const a=hero.act,prev=hero.foot;
 if(a?.k!=='dash'||a.skId!=='shadowStep'||a.hit!==true||!legal(prev))return false;
 q.x=hero.x=prev.x;q.y=hero.y=prev.y;
 return true
}
function exWorldEntities(level){
 const m=level.route.exMap,boxes=level.chests;
 const expected=[m.survey,...m.special.filter(q=>q.kind!=='moon'||m.moon)];
 if(level.events.length!==expected.length)return false;
 const modern=m.lootVersion===1;
 if(modern&&!Array.isArray(m.lootState?.vaults))return false;
 const ids=new Set(m.sites.map(q=>q.tag).concat(['liner',...(modern?m.lootState.vaults.map(v=>v.tag):['mural'])]));
 const tags=boxes.filter(b=>b.exPlace).map(b=>b.exPlace);
 if(boxes.some(b=>b.exSeen!==undefined&&typeof b.exSeen!=='boolean'))return false;
 if((!modern&&!tags.includes('mural'))||tags.some(k=>!ids.has(k))||new Set(tags).size!==tags.length)return false;
 for(const q of [m.cargo,m.mural]){
  const b=boxes.find(b=>b.exPlace===q.tag);
  if(b&&(b.exSearch?.purpose!=='cargo'||b.x!==q.x||b.y!==q.y))return false
 }
 return m.sites.every(q=>{
  const placed=boxes.filter(b=>b.exPlace===q.tag);
  return placed.length===1&&placed[0].x===q.x&&placed[0].y===q.y&&placed[0].exSearch?.zone===q.z&&placed[0].exSearch.purpose===q.kind
 })&&expected.every(q=>
  level.events.filter(e=>e.x===q.x&&e.y===q.y&&(q.kind==='moon'?e.exMapMoon===true&&e.kind==='cursed':!e.exMapMoon&&e.kind===q.kind)).length===1)
}
