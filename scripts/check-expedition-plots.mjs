// Run in SDC-pages with playwright-core available. No player save is accessed.
import {isolated} from './expedition-fixture.mjs';

await isolated(async page=>{
 const report=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
  const settings=exCfg('map'),cfg={...settings.plots,districts:settings.districts};
  const totals={layouts:0,entries:0,wallChecks:0,walkedCells:0,searches:0,hidden:0};
  const variants=Array.from({length:9},()=>new Set());
  // Deliberately squeeze adjacent centres to the minimum spacing. Rotating
  // the district order exercises both banks and the outer map boundary.
  for(let k=0;k<64;k++){
   const areas=Array.from({length:9},(_,i)=>({x:(i<5?550:2090)+(i%2?-40:40),
    y:320+260*(i%5),z:(i+k)%9,danger:i%3,rich:i%3===0}));
   const m={seed:Math.imul(k,487364331)>>>0,areas,size:'large'};
   const {structures,sites,doors,walls}=exPlotsInit(m,cfg);
   const reversed=exPlotsInit({...m,areas:areas.map(a=>({...a,rich:!a.rich}))},cfg);
   ensure(JSON.stringify(reversed.structures)===JSON.stringify(structures),'rich status changed density');
   ensure(structures.filter(q=>q.style==='annex').length===cfg.extras.large,'annex count');
   ensure(sites.length===10&&doors.length===9,'missing source or door');
   for(const s of structures)if(s.style!=='annex')variants[s.z].add(s.variant);
   for(const p of [...doors,...sites]){
    let best=Infinity,region=-1;
    for(const a of areas){
     const d=(p.x-a.x)**2+((p.y-a.y)*1.3)**2;
     if(d<best){region=a.z;best=d}
    }
    ensure(region===p.z,'district mismatch '+m.seed+'/'+p.tag);
    ensure(!walls.some(w=>range(w,p)<w.r+15),'blocked point '+m.seed+'/'+p.tag)
   }
   totals.layouts++
  }
  ensure(variants.every(set=>set.size===2),'missing layout variants');
  const invalid=structuredClone(cfg);invalid.plans.large[0]=1e10;
  let refused=false;
  try{exPlotsInit({areas:[],size:'large',seed:0},invalid)}catch{refused=true}
  ensure(refused,'invalid floor plan accepted');

  // Follow the actual navigation cells using move and confine. Actor placement
  // at the start of each district isolates the door test from enemy aggro.
  function walk(q){
   const {free,cols}=nav,start=navCell(p),end=navCell(q);
   ensure(start>=0&&end>=0,'missing standing point');
   const previous=new Int32Array(free.length).fill(-1),queue=[start];
   previous[start]=start;
   for(let h=0;h<queue.length&&previous[end]===-1;h++){
    const i=queue[h];
    for(const j of [i-1,i+1,i-cols,i+cols]){
     if(!free[j]||previous[j]>=0||Math.abs(i%cols-j%cols)>1)continue;
     previous[j]=i;queue.push(j)
    }
   }
   ensure(previous[end]>=0,'isolated plot '+q.tag);
   const path=[];
   for(let i=end;i!==start;i=previous[i])path.push(navPoint(i));
   for(const v of path.reverse()){
    for(let j=0;j<20&&range(p,v)>.4;j++)move(p,dir(p,v),Math.min(range(p,v),3));
    ensure(range(p,v)<1,'movement collision '+JSON.stringify(v));totals.walkedCells++
   }
   ensure(range(p,q)<14,'inaccessible standing point '+q.tag);
   uncover();render()
  }
  for(const seed of [341899,543201]){
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
   const m=exMapPrepare({size:'large',seed,form:'lake'});startExpedition();
   ensure(m.version===3&&route.exMap.version===3,'v3 not active');
   const plots=m.plots,box=tag=>chests.find(b=>b.exPlace===tag);
   const original=JSON.stringify(plots);
   for(const door of plots.doors){
    const s=plots.structures.find(o=>o.tag===door.tag);
    const source=plots.sites.find(o=>o.tag===door.tag);
    const start={x:door.x,y:door.y+26};
    Object.assign(p,{...start,foot:{...start}});uncover();render();
    if(s.style!=='micro'){
     ensure(!exTrialVisible(box(door.tag)),'visible through roof '+door.tag);
     ensure(!exSearchNear(box(door.tag)),'outside search '+door.tag);
     const blocked={x:s.left+12,y:s.y+26},inside={x:s.left+12,y:s.y-26};
     ensure(!combatSight(blocked,inside),'sight crossed solid wall '+door.tag);
     move(blocked,-Math.PI/2,90);
     ensure(blocked.y>s.y,'dash crossed solid wall '+door.tag);
     totals.wallChecks++
    }
    walk(door);walk(source);
    ensure(exPlotInside(plots,p.x,p.y)===(s.style==='micro'?'':door.tag),'wrong roof '+door.tag);
    ensure(exSearchNear(box(door.tag))&&box(door.tag).items.length,'invalid search '+door.tag);
    totals.searches++;
    if(s.style==='special'){
     const cache=box('secret-7');
     ensure(!!cache&&!exTrialVisible(cache)&&!exSearchNear(cache),'secret exposed at entry');
     walk(plots.secret);
     ensure(exTrialVisible(cache)&&exSearchNear(cache),'secret not revealed at crest');
     totals.hidden++
    }
    walk(door);walk(start);
    ensure(exPlotInside(plots,p.x,p.y)==='','failed to leave '+door.tag);
    totals.entries++
   }
   ensure(original===JSON.stringify(route.exMap.plots),'render mutated layout');
   const raw=JSON.stringify(snapshot());restoreProgress(decodeProgress(raw));
   ensure(original===JSON.stringify(route.exMap.plots),'plot restore mismatch')
  }
  return totals
 });
 console.log('district plots',report)
});
