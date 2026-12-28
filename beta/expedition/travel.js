'use strict';
// Distances use the same compressed depth axis and foot coordinates as move().
// Only the current terrain has a cache. buildLanes replaces nav.free on rebuild.
// No cached arrays, hidden paths or audit data go into the expedition snapshot.
const exTravel=(()=>{
 let cached=null;
 function grid(m,hidden){
  const {free,cols}=nav,n=free.length;
  const mask=hidden?exLandSurface(route,true):null;
  const half=new Float64Array(n),edges=new Uint8Array(n);
  for(let i=0;i<n;i++){
   if(!free[i])continue;
   const q=navPoint(i);
   if(mask&&!dry(mask.floorMap[Math.floor(q.y/bankSize)*mask.cols+Math.floor(q.x/bankSize)]))continue;
   // q is a plain footpoint, never the equipped player. A half-step on
   // each material makes reverse and forward edge weights identical.
   half[i]=.5/terrainRate(q)
  }
  for(let i=0;i<n;i++)if(half[i]){
   const l=i%cols>0&&half[i-1],r=i%cols<cols-1&&half[i+1],u=half[i-cols],d=half[i+cols];
   edges[i]=(l?1:0)|(r?2:0)|(u?4:0)|(d?8:0)|
    (l&&u&&half[i-cols-1]?16:0)|(r&&u&&half[i-cols+1]?32:0)|
    (l&&d&&half[i+cols-1]?64:0)|(r&&d&&half[i+cols+1]?128:0)
  }
  const x=11,y=7/depth,diagonal=Math.hypot(x,y);
  return {free,half,edges,n,offset:[-1,1,-cols,cols,-cols-1,-cols+1,cols-1,cols+1],
   length:[x,x,y,y,diagonal,diagonal,diagonal,diagonal],
   heap:new Int32Array(n),slots:new Int32Array(n)}
 }
 // Each cell has at most one slot in the min-heap, updated in place.
 // A backwards multi-source run labels every reachable cell with its exit.
 function distances(g,sources){
  const {n,edges,half,heap,slots,offset,length}=g;
  const cost=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),owner=new Uint8Array(n);
  let count=0;slots.fill(-1);
  for(let k=0;k<sources.length;k++)for(const i of sources[k]){
   if(!half[i]||cost[i]===0)continue;
   owner[i]=k;cost[i]=0;slots[i]=count;heap[count++]=i
  }
  while(count){
   const cell=heap[0],tail=heap[--count];
   slots[cell]=-2;
   if(count){
    let j=0;
    while(j*2+1<count){
     let child=j*2+1;
     if(child+1<count&&cost[heap[child+1]]<cost[heap[child]])child++;
     const lower=heap[child];
     if(cost[lower]>=cost[tail])break;
     heap[j]=lower;slots[lower]=j;j=child
    }
    heap[j]=tail;slots[tail]=j
   }
   for(let k=0,bits=edges[cell];bits;k++,bits>>=1){
    if(!(bits&1))continue;
    const i=cell+offset[k];
    if(slots[i]===-2)continue;
    const d=cost[cell]+length[k]*(half[cell]+half[i]);
    if(d>=cost[i])continue;
    cost[i]=d;prev[i]=cell;owner[i]=owner[cell];
    let j=slots[i]===-1?count++:slots[i];
    while(j){
     const parent=(j-1)>>1,other=heap[parent];
     if(cost[other]<=d)break;
     heap[j]=other;slots[other]=j;j=parent
    }
    heap[j]=i;slots[i]=j
   }
  }
  return {cost,prev,owner}
 }
 // Test only nearby cells. Both searches and exit circles require actual
 // interaction visibility, even where a wall runs through the radius.
 function stands(g,m,q,rad){
  const rows=Math.ceil(g.n/nav.cols),list=[];
  const left=Math.max(0,Math.ceil((q.x-rad-5)/11)),right=Math.min(nav.cols-1,Math.floor((q.x+rad-5)/11));
  const top=Math.max(0,Math.ceil((q.y-rad*depth-MINY-3)/7)),bottom=Math.min(rows-1,Math.floor((q.y+rad*depth-MINY-3)/7));
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const i=y*nav.cols+x;
   if(!g.half[i])continue;
   const pos=navPoint(i);
   if(range(pos,q)<=rad&&exWorldReach(pos,q,m))list.push(i)
  }
  return list
 }
 function destinations(m,index){
  const ends=m.exits.map(q=>({x:q.x,y:q.y,kind:'fixed'}));
  if(!mode){
   const q=m.entries[index];ends.push({x:q.x,y:q.y,kind:'entry'})
  }
  return ends
 }
 function reverse(g,m,index,fixed){
  const exits=destinations(m,index),radius=exCfg('core').exitRadius;
  const cells=exits.map((q,i)=>fixed?.[i]||stands(g,m,q,radius));
  return {exits,...distances(g,cells)}
 }
 function path(tree,i){
  const result=[];
  for(;i!==-1;i=tree.prev[i])result.push(navPoint(i));
  return result
 }
 function audit(m,limits){
  const rules=limits[m.size]||limits;
  const out=rules.out,back=rules.back,enforce=rules.enforce??limits.enforce??false;
  const result={ok:true,limits:{out,back,enforce},pairs:[],violations:[],unreachable:[]};
  if(!Number.isFinite(out)||!Number.isFinite(back)||out<0||back<0||typeof enforce!=='boolean'){
   return {...result,ok:false,error:'invalid travel limits'}
  }
  const g=grid(m,false);
  const core=m.sites.flatMap((q,site)=>{
   if(!q.core&&(!q.rich||['medical','key','loose','corpse'].includes(q.kind)))return [];
   return [{site,cells:stands(g,m,q,expedition.chestRange)}]
  });
  const fixed=m.exits.map(q=>stands(g,m,q,exCfg('core').exitRadius));
  const shared=mode?reverse(g,m,0,fixed):null;
  for(const [index,e] of m.entries.entries()){
   const start=navCell(e);
   if(start<0||!g.half[start]){result.unreachable.push({entry:index});continue}
   const first=range(navPoint(start),e)/terrainRate(e);
   const outbound=distances(g,[[start]]),ret=shared||reverse(g,m,index,fixed);
   if(index===m.entryIndex)cached={m,free:g.free,mode,index,hidden:false,ret};
   for(const row of core){
    let best,hit;
    for(const i of row.cells){
     const a=first+outbound.cost[i],b=ret.cost[i],total=a+b;
     if(!Number.isFinite(total))continue;
     const short=a<=out&&b<=back;
     // A valid violation may be a different stand than the minimum total.
     if(best&&total>=best.total&&(!short||hit&&total>=hit.total))continue;
     const candidate={entry:index,site:row.site,stand:navPoint(i),out:a,back:b,total,exit:ret.exits[ret.owner[i]]};
     if(!best||total<best.total)best=candidate;
     if(short&&(!hit||total<hit.total))hit={...candidate,cell:i}
    }
    if(best)result.pairs.push(best);
    else result.unreachable.push({entry:index,site:row.site});
    if(hit){
     const {cell,...pair}=hit;
     result.violations.push({...pair,outPath:[{x:e.x,y:e.y},...path(outbound,cell).reverse()],backPath:path(ret,cell)})
    }
   }
  }
  result.ok=!result.unreachable.length&&(!enforce||!result.violations.length);
  return result
 }
 function exit(m){
  const at=navCell(p),index=m.entryIndex;
  if(at<0)return null;
  const kind=m.bonus?.kind;
  let hidden=(kind==='tunnel'||kind==='island')&&!m.discoveries?.includes(kind);
  if(!cached||cached.m!==m||cached.free!==nav.free||cached.mode!==mode||cached.index!==index||cached.hidden!==hidden){
   const g=grid(m,hidden);
   cached={m,free:g.free,mode,index,hidden,half:g.half,ret:reverse(g,m,index)}
  }
  // Entering an island before the discovery tick must not strand the player.
  // Use the real floor only when already standing inside the removed feature.
  let ret=cached.ret;
  if(hidden&&!cached.half[at]){
   ret=cached.inside??=reverse(grid(m,false),m,index);
   hidden=false
  }
  for(const q of ret.exits){
   if(range(p,q)<=exCfg('core').exitRadius&&exWorldReach(p,q,m))return {...q,cost:0,estimated:hidden}
  }
  if(!Number.isFinite(ret.cost[at]))return null;
  const q=navPoint(at),correction=range(p,q);
  return {...ret.exits[ret.owner[at]],cost:ret.cost[at]+(correction?correction/terrainRate(q):0),estimated:hidden}
 }
 return {audit,exit}
})();
function exTravelAudit(m,limits=exCfg('map').travel){return exTravel.audit(m,limits)}
function exTravelExit(m){return exTravel.exit(m)}
