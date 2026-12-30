// M3 gate: verify 9-zone baked decals, off-road POI clusters (0 forbidden-zone
// intrusions), deepened dual-door multi-room interiors (real walk-through),
// indoor focus vignette, quality/motion particle caps, and 80-map connectivity.
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch');

await isolated(async page=>{
 const report=await page.evaluate(()=>{
  const reset=()=>{init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true};
  reset();
  // 1. Depart into citadels (all 9 zones, wide 3840x1880)
  const m=exMapPrepare({mapId:'citadels',seed:353101,prefer:7});
  ensure(startExpedition()&&exActive()&&route.exMap===m,'citadels depart');
  const st=exBiomeState();
  ensure(st.decals.length===9&&st.decals.every(n=>n>0),'every zone must have baked decals: '+JSON.stringify(st.decals));
  const cfg=exCfg('map').biomeScenery;
  ensure(st.clusterCount>=cfg.clusterCounts.large[0]&&st.clusterCount<=cfg.clusterCounts.large[1],
   'unexpected cluster count: '+st.clusterCount);

  // Check 0 forbidden-zone intrusions for every placed cluster
  const bossAreas=m.areas.filter(a=>expedition.zones[a.z]?.[4]);
  const avoidPts=[...m.entries,...m.exits,...m.sites,...m.special,...m.scouts,...m.passes,m.survey,m.mural,m.cargo,m.outpost,m.bonus].filter(Boolean);
  for(const cl of st.clusters){
   ensure(tileAt(cl.x,cl.y)===LAND&&!exTrialRoad(cl.x,cl.y),'cluster on non-land or road');
   ensure(bossAreas.every(a=>Math.hypot(a.x-cl.x,(a.y-cl.y)/.63)>=cfg.avoidBoss),'cluster inside boss circle');
   ensure(avoidPts.every(q=>Math.hypot(q.x-cl.x,(q.y-cl.y)/.63)>=cfg.avoidSite),'cluster too close to site/entry/exit');
   for(const s of m.plots.structures){
    if(s.style==='annex'||s.style==='micro')ensure(Math.hypot(s.x-cl.x,(s.y-cl.y)/.63)>=78,'cluster overlaps annex/camp');
    else ensure(!(cl.x>=s.left-38&&cl.x<=s.right+38&&cl.y>=s.top-26&&cl.y<=s.y+44),'cluster overlaps building')
   }
  }

  // 2. Verify deepened dual-door multi-room buildings + layered containers + real walk-through
  const multi=m.plots.structures.filter(s=>['medium','large','special'].includes(s.style));
  ensure(multi.length>=5,'expected >=5 multi-room buildings, got '+multi.length);
  for(const s of multi){
   ensure(s.y-s.top>=126,'building not deepened: '+s.tag+' h='+(s.y-s.top));
   ensure(s.sideDoor&&s.sideDoor.gap>=30,'missing side door >=60px: '+s.tag);
   ensure(m.plots.doors.filter(d=>d.tag===s.tag).length===2,'expected 2 doors for '+s.tag);
   ensure(m.sites.some(q=>q.tag===s.tag)&&m.sites.some(q=>q.tag==='foyer-'+s.z),'missing layered foyer+inner sites for '+s.tag)
  }

  // Real walk-through: enter front door -> inside -> out side door on a large/special building
  const testB=multi.find(s=>s.style==='special')||multi[0];
  const outsideFront={x:testB.entry,y:testB.y+18};
  const insideMid={x:testB.x+testB.flip*60,y:testB.sideDoor.y};
  const outsideSide={x:testB.sideDoor.x+testB.flip*24,y:testB.sideDoor.y};
  const walkTo=target=>{
   for(let f=0;f<240&&range(p,target)>10;f++){
    const a=dir(p,target);
    move(p,a,Math.min(3.2,range(p,target)));
   }
   ensure(range(p,target)<=14,'failed to walk to '+JSON.stringify(target)+' stopped at '+JSON.stringify({x:p.x,y:p.y}));
  };
  p.x=outsideFront.x;p.y=outsideFront.y;p.foot={x:p.x,y:p.y};
  for(let i=0;i<20;i++)exBiomeParticlesStep(1/60);
  ensure(exBiomeState().indoorFocus<0.05,'focus should be 0 outside');
  // Walk into front door
  walkTo({x:testB.entry,y:testB.y-18});
  ensure(exPlotInside(m.plots,p.x,p.y)===testB.tag,'player should be inside '+testB.tag);
  for(let i=0;i<25;i++)exBiomeParticlesStep(1/60);
  const focusIn=exBiomeState().indoorFocus;
  ensure(focusIn>0.85,'indoor focus vignette failed to engage: '+focusIn);
  // Walk to side wing & out through side door!
  walkTo({x:testB.x,y:testB.sideDoor.y});
  walkTo(insideMid);
  walkTo(outsideSide);
  ensure(exPlotInside(m.plots,p.x,p.y)==='','player should have exited via side door');
  for(let i=0;i<25;i++)exBiomeParticlesStep(1/60);
  ensure(exBiomeState().indoorFocus<0.05,'indoor focus failed to fade after exit');

  // 3. Particle caps by quality & reduced motion
  const oldQ=gfxSettings.quality,oldM=audioSettings.motion;
  gfxSettings.quality='high';audioSettings.motion=true;exBiomeParticlesStep(1/60);
  const pHigh=exBiomeState().activeParticles;
  gfxSettings.quality='medium';exBiomeParticlesStep(1/60);
  const pMed=exBiomeState().activeParticles;
  gfxSettings.quality='low';exBiomeParticlesStep(1/60);
  const pLow=exBiomeState().activeParticles;
  gfxSettings.quality='high';audioSettings.motion=false;exBiomeParticlesStep(1/60);
  const pNoMotion=exBiomeState().activeParticles;
  gfxSettings.quality=oldQ;audioSettings.motion=oldM;
  ensure(pHigh===26&&pMed===12&&pLow===0&&pNoMotion===0,'bad particle caps '+JSON.stringify({pHigh,pMed,pLow,pNoMotion}));

  // 4. 80-map connectivity sweep across all 4 outdoor theaters
  let passed80=0;
  for(const tid of ['crossing','ridge','basin','citadels']){
   for(let k=0;k<20;k++){
    const plan=exMapPrepare({mapId:tid,seed:353200+passed80});
    ensure(exWorldPreflight(plan),'preflight failed '+tid+' '+k);
    passed80++
   }
  }
  return {
   decals:st.decals,
   clusterCount:st.clusterCount,
   multiBuildings:multi.length,
   focusIn:+focusIn.toFixed(2),
   particles:{pHigh,pMed,pLow,pNoMotion},
   passed80
  }
 });
 assert.equal(report.passed80,80);
 console.log('PASS check-map-scenery'+(touch?' (touch)':''),report)
},touch);
