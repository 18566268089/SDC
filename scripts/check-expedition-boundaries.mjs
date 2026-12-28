// M6, G01–G07, G11 and G13. Run inside SDC-pages. This never opens the live site.
// SDC_BOUNDARY_SEEDS is the number of seeds per form and size, not the total.
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

const count=Number(process.env.SDC_BOUNDARY_SEEDS||512);
assert(Number.isSafeInteger(count)&&count>=12&&count<=4096);
const edge=[0,1,2,330615,330341,340602,340727,0x7fffffff,0x80000000,0xfffffffd,0xfffffffe,0xffffffff];
const seeds=Array.from({length:count},(_,i)=>edge[i]??(Math.imul(0x9e3779b1,i)>>>0));
const sizes=['small','medium','large'];
await isolated(async page=>{
 const plans=await page.evaluate(({sizes,seeds})=>{
  const cfg=exCfg('map'),base=Math.random,warn=console.warn,preflight=exWorldPreflight;
  const thrones=expedition.zones.flatMap((zone,z)=>zone[4]?[z]:[]);
  const results={maps:0,totalAttempts:0,rerolls:0,exhausted:0,removedOptional:0,seats:{},rows:{},retries:[],
   denseWall:0,sparseMarsh:0,extraChanges:0,forcedRecovery:[],negative:{},incompatible:0,failures:[]};
  const layout=a=>JSON.stringify([a.sites,a.cargo,a.survey,a.mural,a.special,a.entries,a.exits,a.order,a.deposits]);
  function verify(m,spec,choice){
   const {zones,bosses,entries,sites}=m;
   ensure(m.version===3&&m.form===choice.form&&m.size===choice.size,'wrong layout');
   ensure(entries.length===3&&new Set(zones).size===zones.length&&zones.includes(choice.prefer),'entry/sector count');
   ensure(zones.length>=spec.zones[0]&&zones.length<=spec.zones[1]&&bosses.length>=spec.kings[0]&&bosses.length<=spec.kings[1],'seat limits');
   ensure(choice.zonesRequired.every(z=>zones.includes(z)),'lost bound destination');
   if(choice.orderSurvey!=null)ensure(m.survey.z===choice.orderSurvey,'survey moved');
   if(choice.orderRelic!=null)ensure(m.mural.z===choice.orderRelic,'relic moved');
   if(choice.bossRequired!=null)ensure(bosses.includes(choice.bossRequired),'forge moved');
   ensure(m.exits.length===spec.exits&&m.special.filter(q=>q.kind==='rift').length===spec.rifts,'wrong exit count');
   ensure(sites.some(q=>q.kind==='key')&&sites.some(q=>q.kind==='locked'),'key unavailable');
   ensure(new Set(sites.map(q=>q.tag)).size===sites.length,'duplicate source');
   const goals=[...sites,m.survey,m.mural,m.cargo,...m.special,...m.exits];
   ensure(new Set(goals.map(q=>q.x+','+q.y)).size===goals.length,'overlapping goals');
   for(const q of goals){
    ensure(q.x>=21&&q.x<=W-21&&q.y>=MINY&&q.y<=MAXY,'outside map '+q.tag);
    let margin=Math.min(q.x-21,W-21-q.x,q.y-MINY,MAXY-q.y);
    if(!results.minimumBoundary||results.minimumBoundary.margin>margin)
     results.minimumBoundary={margin,tag:q.tag||q.kind,form:m.form,size:m.size,seed:m.seed,x:q.x,y:q.y}
   }
   ensure(m.deposits.length===spec.rich,'rich quota');
   const primary=sites.filter(q=>q.rich&&q.size===5&&!['corpse','locked'].includes(q.kind));
   ensure(primary.length===spec.rich&&m.deposits.every(z=>primary.some(q=>q.z===z)),'missing/extra guaranteed source');
   if(zones.includes(1)&&!m.deposits.includes(1)&&m.plots.structures.some(a=>a.tag==='annex-1'))results.denseWall++;
   if(m.deposits.includes(6)&&!m.plots.structures.some(a=>a.tag==='annex-6')){
    ensure(primary.some(q=>q.z===6&&q.kind!=='medical'),'clinic has no large alternate source');
    results.sparseMarsh++
   }
  }
  const issue=(choice,e)=>{results.exhausted++;if(results.failures.length<12)results.failures.push({choice,error:e.message})};
  try{
   Math.random=()=>{throw Error('preview consumed gameplay random stream')};
   const warns=[];
   console.warn=(...args)=>warns.push(args);
   for(const size of sizes)for(const form of exForms){
    const spec=cfg.sizes[size],row=results.rows[form+'/'+size]={maps:0,attempts:{},retries:0};
    for(const [i,seed] of seeds.entries()){
     const z=(Math.floor(i/3)+4)%9,boss=thrones[i%thrones.length];
     const choice={generation:3,form,size,seed,entryIndex:i%3,prefer:i%9,zonesRequired:[i%3===2?boss:z],
      ...(i%3===0?{orderSurvey:z}:i%3===1?{orderRelic:z}:{bossRequired:boss}),
      ...(i%4<2?{bonus:i%4===0}:{})};
     try{
      warns.length=0;
      const m=exMapPlan(choice),attempts=m.input.attempt+1;
      verify(m,spec,choice);
      if(!i){
       for(const [key,corrupt] of Object.entries({
        missingExit:copy=>copy.exits.pop(),
        duplicateEvent:copy=>copy.special.push({...copy.special[0]}),
        lockedKey:copy=>{for(const s of copy.sites)if(s.kind==='key')s.kind='locked'}
       })){
        const copy=structuredClone(m);corrupt(copy);
        let detected=false;
        try{verify(copy,spec,choice)}catch{detected=true}
        ensure(detected,'negative control missed '+key);
        results.negative[key]=(results.negative[key]||0)+1
       }
      }
      ensure(attempts<=cfg.world.retries,'retry bound');
      row.attempts[attempts]=(row.attempts[attempts]||0)+1;
      const key=m.zones.length+'z/'+m.bosses.length+'b';
      results.seats[key]=(results.seats[key]||0)+1;
      results.totalAttempts+=attempts;
      if(attempts>1){
       results.rerolls++;row.retries++;
       if(results.retries.length<12)results.retries.push({choice,attempts,reasons:warns.slice()});
       if(choice.bonus&&form!=='river'&&!m.bonus)results.removedOptional++
      }
      if(i<3){
       const expected=layout(m);
       // Changing only optional housing and damaged fences must not buy more
       // loot slots or make an existing destination disappear.
       for(const n of [0,m.zones.length]){
        const plots=structuredClone(m.input.plots);plots.extras[size]=n;plots.ruinChance=n?0:1;
        const alternate=exWorldBuild({...m.input,plots},m.entryIndex);
        ensure(layout(alternate)===expected&&alternate.plots.structures.length===m.zones.length+n,'annex changed economy');
        results.extraChanges++
       }
      }
      results.maps++;row.maps++
     }catch(err){issue(choice,err)}
    }
   }
   // Exercise bounded fallback even if all normal seeds passed first try.
   // Refuse attempted layouts at the preflight boundary, never force success.
   for(const form of exForms){
    const prepare={generation:3,form,size:'small',seed:330615,prefer:1,zonesRequired:[3],orderSurvey:3,entryIndex:1,bonus:true};
    const snapshot=JSON.stringify([exProfile.map,chronicle.runs,chests.length]);
    for(const reject of [1,cfg.world.retries-1,cfg.world.retries]){
     let calls=0,rejected=false,selected=null;
     exWorldPreflight=m=>++calls>reject&&preflight(m);
     try{selected=exMapPlan(prepare)}catch(err){rejected=err.message.includes('330615')}
     ensure(calls===Math.min(reject+1,cfg.world.retries),'retry cap '+form);
     if(reject===cfg.world.retries)ensure(rejected&&!selected,'exhaustion accepted');
     else{
      ensure(selected.input.attempt===reject&&selected.survey.z===3&&selected.zones.includes(1),'required point dropped');
      if(calls===cfg.world.retries)ensure(!selected.bonus&&!selected.outpost,'last fallback retained optional content')
     }
     results.forcedRecovery.push({form,reject,calls,rejected})
    }
    exWorldPreflight=preflight;
    let conflict=false;
    try{exMapPlan({...prepare,zonesRequired:thrones})}catch(err){conflict=true}
    ensure(conflict&&snapshot===JSON.stringify([exProfile.map,chronicle.runs,chests.length]),'invalid plan mutated profile');
    results.incompatible++
   }
  }finally{exWorldPreflight=preflight;Math.random=base;console.warn=warn}
  results.rerollRate=results.rerolls/(results.maps||1);
  return results
 },{seeds,sizes});
 console.log(JSON.stringify({plans,seedsPerGroup:count,edge}));
 assert.equal(plans.exhausted,0);
 assert.equal(plans.maps,12*count);
 assert(plans.denseWall&&plans.sparseMarsh);
 const live=await page.evaluate(({sizes})=>{
  const report={maps:0,entryPreviews:0,entryChecks:0,exitCancels:0,routeLegs:0,steps:0,waterEdges:0,
   closures:{},negatives:{},initialChests:0,goals:0,spawns:0,moonGuards:0,roundTrips:0,layoutRetries:0,failures:[]};
  const mark=(dict,key)=>dict[key]=(dict[key]||0)+1;
  const cfg=exCfg('map');
  // Independent four-neighbour flood over the actual final collision cells.
  // No shared navigation queue, nearest-point teleport or production success flag.
  function flood(free,from){
   const {cols}=nav,prev=new Int32Array(free.length).fill(-1),queue=new Int32Array(free.length);
   if(!free[from])throw Error('invalid flood origin');
   prev[from]=from;queue[0]=from;
   let end=1;
   for(let j=0;j<end;j++){
    const i=queue[j];
    for(const n of [i-1,i+1,i-cols,i+cols]){
     if(!free[n]||prev[n]!==-1||Math.abs(i%cols-n%cols)>1)continue;
     prev[n]=i;queue[end++]=n
    }
   }
   return prev
  }
  function cells(q,rad=15){
   const col=Math.floor(q.x/11),row=Math.floor((q.y-MINY)/7),pad=Math.ceil(rad/11)+1,ids=[];
   for(let j=row-pad;j<=row+pad;j++)for(let i=col-pad;i<=col+pad;i++){
    const k=j*nav.cols+i;
    if(i>=0&&i<nav.cols&&nav.free[k]&&range(navPoint(k),q)<=rad)ids.push(k)
   }
   return ids.sort((a,b)=>range(navPoint(a),q)-range(navPoint(b),q))
  }
  function detours(m,from){
   const publicGrid=nav.free.slice();
   if(m.bonus){
    const {floorMap,cols}=exLandSurface(route,true);
    for(let i=0;i<publicGrid.length;i++){
     if(!publicGrid[i])continue;
     const q=navPoint(i);
     if(!dry(floorMap[Math.floor(q.y/bankSize)*cols+Math.floor(q.x/bankSize)]))publicGrid[i]=0
    }
   }
   const must=[...m.entries,...m.exits,...m.sites.filter(a=>!a.secret),...m.plots.doors,...m.special,m.survey,m.cargo,m.mural];
   const spans=must.map(q=>cells(q));
   const complete=grid=>{
    const tree=flood(grid,from);
    return spans.every(ids=>ids.some(i=>tree[i]!==-1))
   };
   ensure(complete(publicGrid),'optional cache is mandatory');
   for(const q of m.passes){
    const free=publicGrid.slice(),north=q.kind==='north',south=['south','foot'].includes(q.kind);
    // North/south are open shores. Seal their full width between map edge
    // and shoreline. For actual bridges close the entire deck, not just a lane.
    for(let i=0;i<free.length;i++){
     if(!free[i])continue;
     const {x,y}=navPoint(i);
     if(north||south){
      const tip=m.land.banks.at(north?0:-1);
      if(Math.abs(x-(tip[1]+tip[2])/2)<=12&&(north?y<=tip[0]+10:y>=tip[0]-10))free[i]=0
     }else if(x>=q.left-10&&x<=q.right+10&&Math.abs(y-q.y)<=q.radius+3)free[i]=0
    }
    ensure(complete(free),'no independent detour '+q.kind);
    mark(report.closures,q.kind)
   }
   for(let i=0;i<publicGrid.length;i++)if(Math.abs(navPoint(i).x-W/2)<12)publicGrid[i]=0;
   ensure(!complete(publicGrid),'failed to detect disconnected banks');
   mark(report.negatives,'bisected');
   const room=m.plots.structures.find(a=>a.entry!==undefined&&a.style!=='micro');
   if(room){
    const free=nav.free.slice();
    for(let i=0;i<free.length;i++){
     const q=navPoint(i);
     if(Math.abs(q.x-room.entry)<42&&Math.abs(q.y-room.y)<10)free[i]=0
    }
    ensure(!complete(free),'blocked room went undetected '+room.tag);
    mark(report.negatives,'sealedDoor')
   }
  }
  function walk(from,to){
   const tree=flood(nav.free,from),path=[];
   ensure(tree[to]!==-1,'disconnected walk');
   for(let n=to;n!==from;n=tree[n])path.push(n);
   for(const n of path.reverse()){
    const q=navPoint(n);
    const pre={x:p.x,y:p.y};move(p,dir(p,q),range(p,q));
    if(range(p,q)>=1)throw Error('collision on path '+JSON.stringify({n,pre,to:q,post:{x:p.x,y:p.y},safe:safeFoot(q.x,q.y,12)}));
    if(trip.ex.exit)exExitTick(.05);
    report.steps++
   }
   report.routeLegs++;
   return to
  }
  function checkBanks(m){
   // Seed 330615 had a one-tile slit behind the corner of the wood bridge.
   // A 12px clearance probe jumped over it but an actual player step stalled.
   if(m.form==='river'&&m.size==='small'&&m.seed===330615){
    const upper=13566,lower=upper+nav.cols;
    const sample=i=>({...navPoint(i),free:nav.free[i],safe:safeFoot(navPoint(i).x,navPoint(i).y,12)});
    report.bridge={seed:m.seed,upper:sample(upper),lower:sample(lower),slit:tileAt(1391,559)};
    ensure(!nav.free[lower]&&!report.bridge.lower.safe&&nav.free[upper],'330615 bridge corner incorrectly navigable')
   }
   if(m.form==='wild')return;
   for(let i=0;i<nav.free.length;i++){
    if(!nav.free[i])continue;
    const {x,y}=navPoint(i);
    if(x<954||x>1686)continue;
    for(const dest of [i+1,i+nav.cols]){
     if(!nav.free[dest])continue;
     const q=navPoint(dest),u=(x+q.x)/2,v=(y+q.y)/2;
     if(!safeFoot(u,v,8))throw Error('blocked midpoint '+[x,y,u,v,q.x,q.y].join(','));
     report.waterEdges++
    }
   }
  }
  function standby(o,tree){
   // Query the actual prompt, including exits and overlapping event/box ranges.
   // Test whether a legal reachable interaction exists without consuming
   // earlier events or clearing other boxes to make that happen.
   for(const cell of cells(o,expedition.chestRange)){
    if(tree[cell]<0)continue;
    visit(navPoint(cell));
    if(!exSearchNear(o)||exExitAt())continue;
    updateRadar();
    if((visibleEvent||visibleChest)===o)return cell
   }
   throw Error('no actionable position '+JSON.stringify([o.exPlace||o.kind,o.x,o.y]))
  }
  function guard(e,info){
   const r=Math.min(e.r||9,14);
   ensure(safeFoot(e.x,e.y,9)&&!walls.some(w=>range(e,w)<w.r+r-.5),'spawn collision '+e.type);
   if(e.exMapMoon){report.moonGuards++;return}
   for(const [i,o] of route.exMap.entries.entries()){
    const d=range(o,e);
    ensure(d>=expedition.entryClearance,'unsafe entry '+i);
    if(!report.nearestSpawn||report.nearestSpawn.distance>d)report.nearestSpawn={...info,index:i,distance:d}
   }
   report.spawns++;
   const patrol=e.exPatrol;
   if(!patrol)return;
   let turns=0;
   for(let tick=0;tick<600&&turns<2;tick++){
    const before=patrol.out;
    exMapWalk(e,.1);
    ensure(zoneAt(e.x,e.y)===e.zone&&safeFoot(e.x,e.y,8),'patrol left sector '+e.type);
    if(before!==patrol.out){
     ensure(patrol.wait>0&&range(e,before?patrol.to:patrol.from)<10,'bad patrol turn');
     turns++
    }
   }
   ensure(turns===2,'patrol never returned '+e.type);
   report.roundTrips++
  }
  for(const size of sizes)for(const [k,form] of exForms.entries())for(let i=0;i<3;i++){
   const seed=[0,0xffffffff,330615][i],entryIndex=(i+k)%3,info={form,size,seed,entryIndex,difficulty:i};
   try{
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true;
    modeChoice=i;worldTierChoice=unlockedWorldTier=(i+1)%3;
    const opts={form,size,seed,prefer:(i*3+k)%9,bonus:true};
    let layout,m;
    for(let n=1;n<=3;n++){
     m=exMapPrepare({...opts,entryIndex:(entryIndex+n)%3});
     const text=JSON.stringify({...m,entryIndex:0});
     if(layout)ensure(layout===text,'preview changed');
     layout=text;report.entryPreviews++
    }
    ensure(startExpedition()&&exActive()&&route.exMap===m&&range(p,m.entries[entryIndex])<1,'departure failed');
    report.layoutRetries+=m.input.attempt;
    const from=cells(p)[0],tree=flood(nav.free,from);
    const original={x:p.x,y:p.y};
    checkBanks(m);detours(m,from);
    for(const [j,q] of m.entries.entries()){
     ensure(cells(q).some(id=>tree[id]!==-1),'entry disconnected');
     visit(q);
     ensure((exExitAt()?.kind==='entry')===(j===entryIndex&&!mode),'unauthorized return '+j);
     report.entryChecks++
    }
    for(const e of enemies)guard(e,info);
    for(const o of [m.outpost,m.bonus].filter(Boolean)){
     ensure(cells(o).some(id=>tree[id]!==-1),'bonus disconnected');
     visit(o);exWorldScout(m);exWorldScout(m);
     ensure(m.discoveries.filter(x=>x===o.kind).length===1,'duplicate discovery')
    }
    exMapTick(cfg.sizes[size].stages.at(-1)+1);exMapTick(60);
    const guards=enemies.filter(e=>e.exMapMoon);
    ensure(events.filter(e=>e.exMapMoon).length===1&&guards.length===cfg.moon.elite+cfg.moon.escorts,'moon duplication');
    for(const e of guards)guard(e,info);
    const stands=new Map();
    for(const o of [...events,...chests]){
     if(o.chest){ensure(o.items.length,'empty initial container');report.initialChests++}
     stands.set(o,standby(o,tree));report.goals++
    }
    const survey=events.find(o=>o.kind==='survey'),key=chests.find(o=>o.exSearch.purpose==='key');
    visit(original);p.foot={...original};
    let cell=from;
    for(const q of [survey,key]){
     cell=walk(cell,stands.get(q));updateRadar();
     ensure((visibleEvent||visibleChest)===q,'walk reached wrong interaction')
    }
    cell=walk(cell,cells(m.exits[0])[0]);
    ensure(exExitAt()?.kind==='fixed'&&exUseExit()&&trip.ex.exit,'fixed exit not activated');
    walk(cell,from);exExitTick(.1);
    ensure(!trip.ex.exit&&kills===0,'exit did not cancel or kill required');
    report.exitCancels++;report.maps++
   }catch(err){report.failures.push({...info,error:err.message})}
  }
  return report
 },{sizes});
 console.log(JSON.stringify({live}));
 assert.equal(live.failures.length,0);
 assert.equal(live.maps,36);
 assert.equal(live.entryChecks,108);
 assert.equal(live.exitCancels,36);
 assert.equal(live.routeLegs,144);
 assert.equal(Object.values(live.closures).reduce((n,v)=>n+v,0),90)
});
