'use strict';
// The M1–M2 field trial is a single six-district layout. V2 keeps its own
// frozen shape and source inputs so today's balance table is not a save key.
function exRiverStream(seed,tag){
 let state=(seed^Math.imul(tag,0x9e3779b1))>>>0;
 return radius=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return Math.floor((state/4294967296)*(radius*2+1))-radius
 }
}
function exRiverBand(m,y){
 const pairs=m.river.banks,t=Math.min(pairs.length-1,Math.max(0,y/128)),i=Math.min(pairs.length-2,Math.floor(t));
 const f=t-i,u=f*f*(3-2*f),a=pairs[i],b=pairs[i+1];
 return {left:Math.round(a[0]+(b[0]-a[0])*u),right:Math.round(a[1]+(b[1]-a[1])*u)}
}
function exRiverPlan(choice){
 const cfg=exCfg('map'),spec=cfg.river;
 const stores=spec.zones.filter(z=>z!==2).map(z=>cfg.districts[z].slice());
 return exRiverLayout(choice,spec,stores,cfg.layout)
}
function exRiverLayout(choice,spec,stores,layout){
 const {center,halfWidth,bend,drift,passY}=spec;
 const seed=choice.seed,water=exRiverStream(seed,1),land=exRiverStream(seed,2),intel=exRiverStream(seed,3);
 const zones=spec.zones.slice(),deposits=spec.deposits.slice();
 const river={center,halfWidth,bend,drift,passY:passY.slice(),stores,banks:[],
  passRadius:layout.passRadius.slice(),roadRadius:layout.roadRadius,roadSpeed:layout.roadSpeed};
 // The same curve is sampled by the preview, the terrain mask and path checks.
 // Alternating bends avoid a ruler-straight channel even for low-variance seeds.
 const offset=center+water(drift),direction=water(1)<0?-1:1;
 for(let i=0;i<=14;i++){
  const wave=[0,1,1,0,-1,-1][i%6],x=offset+wave*direction*bend+water(Math.floor(drift/2));
  const w=halfWidth+water(Math.floor(halfWidth/6));
  river.banks.push([x-w,x+w])
 }
 const passes=['wood','stone','ford'].map((kind,i)=>{
  const y=passY[i]+(i?water(drift):0);
  let left=Infinity,right=-Infinity;
  for(let k=y-64;k<=y+64;k++){
   const bank=exRiverBand({river},k);
   left=Math.min(left,bank.left);right=Math.max(right,bank.right)
  }
  return {kind,x:Math.round((left+right)/2),y,left:left-20,right:right+20}
 });
 // Keep the two upper eastern anchors vertically aligned. The mine's southern
 // bypass must stay inside the mine district for every seed.
 const anchors=[[620+land(45),450],[620+land(35),920],[620+land(50),1350],
                [2010,450],[2010,920],[2010+land(46),1350]];
 const areas=zones.map((z,i)=>({x:anchors[i][0],y:anchors[i][1],z,theta:i<3?Math.PI:0,
  rich:deposits.includes(z),danger:spec.danger[i]}));
 const order=zones.slice();
 for(let i=order.length-1;i>0;i--){
  const j=(intel(32767)+32767)%(i+1);[order[i],order[j]]=[order[j],order[i]]
 }
 const point=(x,y,z)=>({x:x+land(14),y:y+land(10),z});
 const entries=[point(125,430,0),point(160,1420,3),point(2490,1460,6)];
 const exits=[point(920,245,0),point(2480,870,5)].map(a=>({...a,kind:'fixed'}));
 const mine=exMinePlan(areas[3],seed);
 const sites=[],buildings=[],special=[];
 const at=(a,x,y,kind)=>({...point(x,y,a.z),kind,rich:a.rich,danger:a.danger});
 // World-coordinate sockets for one store, one search site and one event
 // per outer district. Their variants never consume the river or road stream.
 const plots=[
  [434,346,823,562,'key',305,565,'spring'],
  [812,805,402,974,'locked',285,815,'peddler'],
  [812,1266,421,1441,'corpse',917,1432,'cursed'],
  [1770,845,2215,1028,'loose',1670,1070,'rift'],
  [1790,1250,2190,1423,'key',1660,1450,'moon']
 ];
 for(const [i,a] of areas.filter(a=>a.z!==2).entries()){
  const [x,y,sx,sy,kind,tx,ty,event]=plots[i],[title,purpose]=stores[i];
  const jitter=exRiverStream(seed,10+a.z);
  const store={...at(a,x+jitter(24),y,purpose),size:purpose==='medical'?3:a.rich?5:4};
  sites.push(store,{...at(a,sx+jitter(20),sy,kind),size:a.rich||kind==='corpse'?5:3});
  buildings.push({...store,title});
  special.push(at(a,tx,ty,event))
 }
 sites.push(...mine.sites);
 return {version:2,size:'medium',seed,prefer:zones.includes(choice.prefer)?choice.prefer:-1,sample:false,
  river,passes,mine,zones,areas,bosses:[0,2,6],deposits,entries,exits,sites,special,buildings,order,
  survey:at(areas[2],344,1196,'survey'),mural:{...at(areas[1],564,1066,'cargo'),size:4},
  cargo:{...at(areas[1],939,1016,'liner'),size:4},entryIndex:choice.entryIndex??0,clock:0,stage:0,moon:false}
}

function exRiverRoute(m){
 const pt=(x,y)=>({x,y}),copy=a=>pt(a.x,a.y),jitter=exRiverStream(m.seed,4);
 const main=m.areas.map(copy),[forest,city,grave,mine,camp,marsh]=main;
 const [north,west,east]=m.entries,[hill,post]=m.exits,[wood,stone,ford]=m.passes;
 const span=q=>[pt(q.left,q.y),pt(q.right,q.y)];
 function road(nodes,width,mode){
  const knots=nodes.map(copy),samples=[];
  for(let i=1;i<knots.length;i++){
   const a=knots[i-1],b=knots[i],n=Math.ceil(range(a,b)/9);
   for(let k=0;k<n;k++)samples.push(pt(Math.round(a.x+(b.x-a.x)*k/n),Math.round(a.y+(b.y-a.y)*k/n)))
  }
  samples.push(knots.at(-1));
  return {knots,samples,width,mode}
 }
 const spine=road([city,pt(935+jitter(34),856+jitter(20)),...span(stone),
  pt(1690+jitter(26),952+jitter(15)),camp],91,'spine');
 const fork=pt(326,460+jitter(18)),turn=pt(952,405+jitter(16)),side=pt(2235,894+jitter(16));
 const arms=[
  [forest,pt(700+jitter(25),634),pt(540+jitter(28),746),city,pt(680+jitter(28),1108),grave],
  [mine,pt(mine.x,694),pt(1924+jitter(32),785),camp,pt(2075+jitter(38),1125),marsh],
  [north,fork,forest],
  [west,pt(302,1330+jitter(32)),pt(465,1296),grave],
  [east,pt(2375,1360+jitter(26)),pt(2204,1324),marsh],
  [fork,pt(480+jitter(42),235),hill,turn],
  [camp,side,post]
 ].map(nodes=>road(nodes,70,'arm'));
 const front=m.mine.doors.find(q=>q.tag==='front');
 const links=[
  [forest,turn,...span(wood),m.mine.path[0],mine],
  [grave,pt(941,1329+jitter(25)),...span(ford),pt(1637,1302+jitter(24)),marsh],
  m.mine.path,
  [mine,pt(mine.x+72,mine.y+60),front]
 ].map(nodes=>road(nodes,58,'loop'));
 return {exMap:m,terrainSeed:m.seed,propSeed:m.seed,main,spine,arms,links,all:[spine,...arms,...links],
  hubs:arms.map(e=>e.knots.at(-1)),anchors:m.areas.map(a=>({...copy(a),zone:a.z})),
  crossings:[],entry:copy(m.entries[m.entryIndex]),number:0}
}

// Validate v2 snapshots independently of the live workbook and the opt-in
// switch. A map edit, cancelled trial or old camp preview cannot reroll a run.
function exRiverIssues(r){
 const m=r?.exMap,b=m?.river;
 const list=(a,n)=>Array.isArray(a)&&a.length===n;
 const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 // Object key order can change in a cloud round trip.
 function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof b!=='object'||typeof a!=='object')return false;
  if(Array.isArray(b))return list(a,b.length)&&b.every((v,i)=>same(a[i],v));
  if(Array.isArray(a))return false;
  const keys=Object.keys(b);
  return keys.length===Object.keys(a).length&&keys.every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]))
 }
 if(m?.version!==2||m.size!=='medium'||!b||!integer(m.seed,0,4294967295)||
    !integer(m.entryIndex,0,2)||!integer(r.number,0,Number.MAX_SAFE_INTEGER))return ['version/seed/entryIndex'];
 if(!same(m.zones,[0,1,3,2,5,6])||!same(m.deposits,[1,2])||!list(m.areas,6)||
    !m.areas.every(a=>integer(a?.danger,0,2)))return ['districts'];
 if(!Number.isFinite(m.clock)||m.clock<0||!integer(m.stage,0,3)||m.moon!==(m.stage>=2))return ['clock/stage'];
 if(!integer(b.center,1270,1360)||!integer(b.halfWidth,48,100)||!integer(b.bend,0,90)||!integer(b.drift,0,35)||
    !list(b.passY,3)||!b.passY.every((y,i)=>integer(y,[450,825,1250][i],[450,990,1380][i]))||
    !list(b.passRadius,3)||!b.passRadius.every(v=>integer(v,22,60))||
    !integer(b.roadRadius,20,60)||!Number.isFinite(b.roadSpeed)||b.roadSpeed<1||b.roadSpeed>2)return ['river.parameters'];
 const purposes=['living','military','living','military','medical'];
 if(!list(b.stores,5)||!b.stores.every((a,i)=>list(a,2)&&typeof a[0]==='string'&&a[0].length>0&&
    a[0].length<36&&a[1]===purposes[i]))return ['river.stores'];
 const spec={...b,zones:m.zones,deposits:m.deposits,danger:m.areas.map(a=>a.danger)};
 const ref=exRiverLayout(m,spec,b.stores,b);
 if(ref.passes.some(p=>p.left<1040||p.right>1545))return ['river.crossing'];
 const issues=[];
 for(const k of Object.keys(ref)){
  if(!['clock','stage','moon'].includes(k)&&!same(m[k],ref[k]))issues.push('map.'+k)
 }
 if(issues.length)return issues;
 const route=exRiverRoute(ref);
 for(const k of Object.keys(route)){
  if(k!=='exMap'&&k!=='number'&&!same(r[k],route[k]))issues.push('route.'+k)
 }
 return issues
}
function exRiverValidate(r){return exRiverIssues(r).length===0}
