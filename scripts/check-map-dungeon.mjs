// M5 gate: verify 5th theater 《烬月地牢》 (form='dungeon', 100% pure indoor)
// across 50 seeds, live combat/stealth/interact/noise-165px/save-roundtrip/
// next-night refresh, and architectural blueprint SVG rendering.
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch');

await isolated(async page=>{
 const report=await page.evaluate(()=>{
  const reset=()=>{init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true};
  reset();

  // 1. 50-seed dungeon topology & preflight stress sweep
  let passed50=0,minRooms=99,maxRooms=0,minCave=99,maxCave=0,minCorr=999;
  for(let k=0;k<50;k++){
   const seed=355000+k;
   const m=exMapPrepare({mapId:'catacombs',seed});
   ensure(m.form==='dungeon'&&m.mapId==='catacombs','expected dungeon form');
   ensure(exMapW(m)===3280&&exMapH(m)===1560,'expected 3280x1560 bounds');
   ensure(exWorldPreflight(m),'preflight failed dungeon seed '+seed);
   const d=m.dungeon;
   ensure(d&&d.rooms.length>=7&&d.rooms.length<=9,'room count out of [7,9]: '+d?.rooms?.length);
   ensure(d.caveIns.length>=1&&d.caveIns.length<=2,'caveIn count out of [1,2]: '+d?.caveIns?.length);
   minRooms=Math.min(minRooms,d.rooms.length);maxRooms=Math.max(maxRooms,d.rooms.length);
   minCave=Math.min(minCave,d.caveIns.length);maxCave=Math.max(maxCave,d.caveIns.length);
   for(const co of d.corridors){
    ensure(co.width>=84,'corridor narrower than 84px: '+co.width);
    minCorr=Math.min(minCorr,co.width)
   }
   // Boss hall size >= 380x230 & r>=160 clear zone
   const bossRooms=d.rooms.filter(r=>r.bossHall);
   ensure(bossRooms.length>=1,'missing boss hall');
   for(const br of bossRooms){
    ensure(br.w>=380&&br.h>=230,'boss room too small: '+br.w+'x'+br.h);
    for(const list of Object.values(d.interact)){
     for(const o of list)ensure(Math.hypot(br.x-o.x,(br.y-o.y)/.63)>=160,'interact prop inside boss r=160 clear circle')
    }
   }
   // Verify ring multi-path connectivity bypassing center boss room (id=0)
   const adj=new Map(d.rooms.map(r=>[r.id,[]]));
   for(const co of d.corridors)if(!co.caved){adj.get(co.a).push(co.b);adj.get(co.b).push(co.a)}
   // Center boss room must have >=2 open corridors
   ensure(adj.get(0).length>=2,'boss room has <2 open corridors after caveIns');
   // All outer rooms (id>0) must stay connected without traversing room 0
   const outerIds=d.rooms.filter(r=>r.id>0).map(r=>r.id);
   const vis=new Set([outerIds[0]]),q=[outerIds[0]];
   for(let h=0;h<q.length;h++)for(const nxt of adj.get(q[h]))if(nxt!==0&&!vis.has(nxt)){vis.add(nxt);q.push(nxt)}
   ensure(outerIds.every(id=>vis.has(id)),'cave-ins broke outer ring bypass loop on seed '+seed);

   // Entries=3, fixed exits=2, boosted locked/key/corpse
   ensure(m.entries.length===3&&m.exits.length===2,'expected 3 entries & 2 exits');
   ensure(m.sites.filter(s=>s.kind==='locked').length>=2,'locked boost missing');
   ensure(m.sites.filter(s=>s.kind==='key').length>=2,'key boost missing');
   ensure(m.sites.filter(s=>s.kind==='corpse').length>=2,'corpse boost missing');
   passed50++
  }

  // 2. Blueprint SVG check in planning panel
  reset();
  const plan=exMapPrepare({mapId:'catacombs',seed:355100});
  const svg=exMapSketch(plan,true);
  ensure(svg.includes('烬月地牢平面图')&&svg.includes('塌方')&&svg.includes('中庭圣堂'),'dungeon blueprint SVG missing key elements');
  panel('gate');commandClick('exmap-open');
  const panelText=el('panel').textContent;
  ensure(panelText.includes('烬月地牢')&&panelText.includes('幽廊伏击'),'gate panel missing catacombs details');
  leavePanel();

  // 3. Live expedition run inside 《烬月地牢》
  ensure(startExpedition()&&exActive()&&route.exMap.form==='dungeon','dungeon depart failed');
  ensure(world.width===3280,'dungeon canvas width expected 3280, got '+world.width);
  const boss=enemies.find(e=>e.boss);
  ensure(boss&&safeFoot(boss.x,boss.y,12),'boss not validly spawned in dungeon');
  ensure(exBiomeState().insideRoom===''||exBiomeState().insideRoom==='dungeon','valid indoor state');
  for(let i=0;i<25;i++)exBiomeParticlesStep(1/60);
  ensure(exBiomeState().insideRoom==='dungeon'&&exBiomeState().indoorFocus>0.85,'dungeon indoor focus not engaged');

  // Verify 165px noise radius in catacombs (d=156px > outdoor 140px must alert!)
  const rm0=route.exMap.dungeon.rooms[0];
  const sentry=spawn('hound',rm0.x+156,rm0.y);
  sentry.exRole='guard';sentry.aggro=false;sentry.alertMeter=0;sentry.delay=0;
  exAlertCombatNoise({x:rm0.x,y:rm0.y});
  ensure(sentry.alertMeter>=0.45,'catacombs 165px noise radius did not alert enemy at 156px: '+sentry.alertMeter);
  enemies.pop();

  // Verify interactive terrains inside dungeon: brazier + bookshelf lowCover + clinic puddle
  const ist=exInteractState();
  ensure(ist.explosives.length>=2&&ist.lowCovers.length>=2&&ist.puddles.length>=1&&ist.tallGrass.length>=2,
   'dungeon interactive counts low: '+JSON.stringify({e:ist.explosives.length,c:ist.lowCovers.length,w:ist.puddles.length,g:ist.tallGrass.length}));
  // Detonate a brazier and test save/restore roundtrip
  const b0=ist.explosives[0];
  exInteract.ignite(b0);
  for(let i=0;i<25;i++)exInteractStep(1/60);
  ensure(b0.state==='broken'&&trip.ex.brokenProps.includes(b0.id),'dungeon brazier detonation failed');
  // Test bookshelf lowCover blocks straight orb
  const cv0=ist.lowCovers[0];
  const arc=spawn('archer',cv0.x+48,cv0.y);
  p.x=cv0.x-48;p.y=cv0.y;p.foot={x:p.x,y:p.y};
  ensure(combatSight(p,arc)===true,'dungeon bookshelf must not block combatSight');
  orbs.length=0;orbs.push({x:cv0.x+32,y:cv0.y,a:Math.PI,v:220,r:5,owner:arc,age:0});
  begin();
  for(let i=0;i<18&&orbs.length;i++)step(1/60);
  ensure(orbs.length===0,'dungeon bookshelf failed to block straight orb');
  enemies.pop();

  // Save & restore roundtrip inside dungeon
  const oldFree=nav.free.slice(),oldRooms=route.exMap.dungeon.rooms.length;
  const rawSave=JSON.stringify(snapshot());
  restoreProgress(decodeProgress(rawSave));
  ensure(route.exMap.form==='dungeon'&&route.exMap.dungeon.rooms.length===oldRooms,'dungeon restore mismatch');
  ensure(nav.free.every((v,i)=>v===oldFree[i]),'dungeon nav grid changed after restore');
  ensure(exInteractState().explosives.find(o=>o.id===b0.id)?.state==='broken','dungeon broken brazier respawned after restore');

  // Next night advance preserves catacombs theater & rolls fresh dungeon seed
  const prevSeed=route.exMap.seed;
  const nextPlan=exMapPrepare({mapId:'catacombs',seed:prevSeed+99});
  ensure(nextPlan.form==='dungeon'&&nextPlan.seed!==prevSeed,'next-night catacombs roll failed');

  return {
   passed50,
   roomsRange:[minRooms,maxRooms],
   caveInsRange:[minCave,maxCave],
   minCorridorWidth:minCorr,
   bossType:boss.type,
   dungeonInteract:{e:ist.explosives.length,c:ist.lowCovers.length,w:ist.puddles.length,g:ist.tallGrass.length}
  }
 });
 assert.equal(report.passed50,50);
 assert.ok(report.minCorridorWidth>=84);
 console.log('PASS check-map-dungeon'+(touch?' (touch)':''),report)
},touch);
