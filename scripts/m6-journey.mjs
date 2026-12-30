// Single-night navigation model. The test steers through the game's own nav grid.
// No reward, price or pickup is forecast when selecting the next search target.
export function installJourney(){
 step=()=>{};
 window.seedRun=value=>{Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296)};
 window.journey=(seed,style,die=false)=>{
  const m=route.exMap;
  check(m.seed===seed&&trip.ex.goldRules===1,'map or rules '+seed);
  const g=trip.ex.ground,targets=[18000,26000,28000],hits={},zones=new Set(),stops=[],seen=new Set();
  let time=0,full=null,rich=0,detours=0;
  const near=(a,b)=>range(a,p)-range(b,p);
  const tick=dt=>{
   time+=dt;m6GroundUpdate(dt);
   for(const n of targets)if(g.picked+g.bonus>=n&&!hits[n])hits[n]={s:+time.toFixed(2),pots:p.pots}
  };
  function path(b){
   const {free,cols}=nav,s=navCell(p),t=navCell(b),back=new Int32Array(free.length).fill(-1);
   const queue=new Int32Array(free.length),dirs=[-1,1,-cols,cols,-cols-1,-cols+1,cols-1,cols+1];
   queue[0]=s;back[s]=s;
   for(let h=0,n=1;h<n&&back[t]===-1;h++){
    const i=queue[h];
    for(const d of dirs){
     const j=i+d,dy=d>0?cols:-cols;
     if(!free[j]||back[j]!==-1||Math.abs(j%cols-i%cols)>1)continue;
     if(Math.abs(d)>1&&Math.abs(d)!==cols&&(!free[i+dy]||!free[j-dy]))continue;
     back[j]=i;queue[n++]=j
    }
   }
   check(s>=0&&t>=0&&back[t]!==-1,'invalid path '+[seed,s,t]);
   const points=[b];
   for(let j=t;j!==s;j=back[j])points.push(navPoint(j));
   return points.reverse()
  }
  function walk(b){
   for(const q of path(b)){
    const x=p.x,y=p.y,dt=range(p,q)/(H.speed*terrainRate(q)),n=Math.ceil(dt*30);
    for(let i=1;i<=n;i++){
     p.x=x+(q.x-x)*i/n;p.y=y+(q.y-y)*i/n;tick(dt/n)
    }
    if(style==='visible'&&detours<20){
     const target=m6GroundViews().filter(o=>range(o,p)<200&&Math.abs(o.y-p.y)<118&&
       !seen.has(o.m6Id)&&m6GroundReach(o)).sort(near)[0];
     if(target){seen.add(target.m6Id);detours++;walk(target);tick(.25);return walk(b)}
    }
   }
   visit(b);p.foot={x:p.x,y:p.y};uncover()
  }
  const sites=m.sites.filter(q=>!q.secret&&!['key','locked','corpse','loose'].includes(q.kind));
  const extensive=style==='deep',count=style==='rush'?1:extensive?Math.floor(m.zones.length/2)+1:3;
  while(sites.length){
   // Deep exploration continues into new districts until a rich one is found.
   // Remaining sites are chosen by distance. Hidden quality is never a sort key.
   const next=sites.sort(near).find(q=>(!extensive&&stops.length!==1)||!zones.has(q.z))||sites[0];
   sites.splice(sites.indexOf(next),1);
   const b=chests.find(o=>o.exPlace===next.tag);
   check(b,'missing chest '+seed);
   walk(b);seedRun(seed^Math.imul(2654435761,stops.length+1));
   if(modal==='trophy')finishCelebration();
   exSearchBegin(b);check(exSearchState===b,'search '+seed+' '+modal);
   for(let j=0;!b.searched&&j<b.total;j++)exSearchTick(10);
   check(b.searched,'interrupted search '+seed);
   const seconds=Object.values(b.exSearch.slots).reduce((s,o)=>s+o.seconds,0);
   tick(Math.min(.3,seconds));time+=Math.max(0,seconds-.3);
   for(const o of b.items.slice().filter(o=>o.known).sort((a,b)=>price(b)-price(a))){
    if(!exchange(o,b.items,p.bag,BW,BH,null,b)&&full===null)full=+time.toFixed(2)
   }
   exSearchStop();stops.push(next.tag);zones.add(next.z);if(next.rich)rich++;
   if(!extensive?stops.length>=count:zones.size>=count&&rich)break
  }
  const exits=[...m.exits];if(!mode)exits.push(route.entry);
  if(!die){walk(exits.sort(near)[0]);tick(.3);time+=exCfg('core').exitSeconds[mode]-.3}
  const result={style,seed,form:m.form,size:m.size,tier:worldTier,mode,stops,regions:zones.size,districts:m.zones.length,
   rich,detours,full,seconds:+time.toFixed(2),hits,pots:p.pots,first:g.first,base:g.picked,bonus:g.bonus,
   picked:m6GroundBatch(seed,m.size,1).length-g.remaining.length,missed:g.remaining.length,die};
  m.clock=time;leavePanel();if(modal==='trophy')finishCelebration();
  if(die){p.hp=0;endRun(false)}
  else{check(exUseExit(),'no exit '+seed);exExitTick(10);if(!home){check(modal==='exDock','no dock');exAction('ex-home')}}
  check(home&&!exRetry&&exProfile.last.result===(die?'death':'extract'),'settlement '+seed+' '+modal+' '+saveError);
  pendingStoryQueue=[];leavePanel();
  return result
 }
}
