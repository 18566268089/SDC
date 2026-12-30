// M4 gate: verify 4 lightweight interactive terrains (tallGrass stealth,
// shallowWater burn-extinguish, explosiveProp 0.35s telegraph + damage/burn/
// posture + save persistence, lowCover projectile block without blocking sight),
// 4 outdoor theater traits, and GM map/interact commands.
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch');

await isolated(async page=>{
 const report=await page.evaluate(()=>{
  const reset=()=>{init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true};

  // 1. Crossing theater: roadSpeed 1.18 + freeSupplyIntel + tallGrass + puddle + brazier + lowCover
  reset();
  const mCross=exMapPrepare({mapId:'crossing',seed:354101});
  ensure(startExpedition()&&exActive(),'crossing depart');
  // Free supply intel must reveal at least 1 supply chest & 1 district intel
  ensure(mCross.intel.length>=1&&chests.some(b=>b.exSeen),'crossing freeSupplyIntel failed');
  // Road speed check on road sample
  const roadPt=route.all[0].samples.find(q=>tileAt(q.x,q.y)===LAND&&exTrialRoad(q.x,q.y));
  ensure(roadPt,'crossing road sample missing');
  p.x=roadPt.x;p.y=roadPt.y;p.foot={x:p.x,y:p.y};
  const crossRoadRate=terrainRate(p);
  ensure(crossRoadRate>=1.179,'crossing roadSpeed expected >=1.18, got '+crossRoadRate);

  const st0=exInteractState();
  ensure(st0.tallGrass.length>0&&st0.puddles.length>0&&st0.explosives.length>0&&st0.lowCovers.length>0,
   'missing interactive props: '+JSON.stringify({g:st0.tallGrass.length,w:st0.puddles.length,e:st0.explosives.length,c:st0.lowCovers.length}));

  // 2. Tall grass stealth: -35% sight, -50% alert fill speed, break on strike, reveal on <48px
  const g0=st0.tallGrass.find(g=>combatSight(g,{x:g.x+68,y:g.y})&&combatSight(g,{x:g.x+100,y:g.y}))||st0.tallGrass[0];
  p.x=g0.x;p.y=g0.y;p.foot={x:p.x,y:p.y};p.act=null;
  // Clear nearby enemies so we control exact patrol test (mark dead rather than breaking home patrol!)
  for(const e of enemies)if(range(e,p)<220)e.alive=false;
  exInteractStep(1/60);
  ensure(exInteractState().concealed===true,'should be concealed inside tallGrass');
  const testFoe=spawn('hound',g0.x+68,g0.y);
  testFoe.exRole='patrol';testFoe.exHeading=Math.PI;testFoe.aggro=false;testFoe.alertMeter=0;
  // Sight reduction check at d=120 (between 104 grass sight and 160 open sight)
  const seenGrassFar=exMapWatch(testFoe,p,120,160);
  exMapAlertStep(testFoe,p,68,160,.2);
  const meterGrass=testFoe.alertMeter;
  // Break stealth with strike -> concealed becomes false -> alert fills twice as fast!
  exInteractOnPlayerStrike({k:'light',a:0});
  ensure(exInteractState().concealed===false,'strike must break stealth');
  const seenOpenFar=exMapWatch(testFoe,p,120,160);
  ensure(!seenGrassFar&&seenOpenFar,'tallGrass must reduce sight distance by 35%');
  testFoe.alertMeter=0;
  exMapAlertStep(testFoe,p,68,160,.2);
  const meterOpen=testFoe.alertMeter;
  ensure(meterGrass>0&&meterOpen>meterGrass*1.7,'tallGrass alert rate should be ~50% of open: grass='+meterGrass+' open='+meterOpen);
  // Proximity <48px reveals immediately
  exInteractStep(1); // clear stealthBreak timer
  ensure(exInteractState().concealed===true,'stealth should recover after timer');
  testFoe.x=g0.x+32;testFoe.y=g0.y;
  exInteractStep(1/60);
  ensure(exInteractState().concealed===false,'enemy <48px must reveal player');
  enemies.pop(); // clean up synthetic testFoe before save test

  // 3. Shallow puddle: 0.85 speed + instant burn extinguish
  const w0=st0.puddles[0];
  p.x=w0.x;p.y=w0.y;p.foot={x:p.x,y:p.y};
  const puddleRate=terrainRate(p);
  ensure(Math.abs(puddleRate-0.85)<0.01,'puddle speed expected 0.85, got '+puddleRate);
  MonsterStatus.applyPlayerStatus(playerStatusCtx(),'burn',2,10);
  ensure((trip.flags.pBurn||0)>0,'burn should be active before puddle tick');
  MonsterStatus.tickPlayerAilments(playerStatusCtx(0),1/60);
  ensure((trip.flags.pBurn||0)===0,'puddle must immediately extinguish burn');

  // 4. Explosive brazier/cask: 0.35s telegraph -> enemy fire dmg + burn + 28 posture, player <=5% dmg, save persistence
  const exp0=st0.explosives[0];
  const dummy=spawn('overseer',exp0.x+36,exp0.y);
  dummy.aggro=false;
  const oldHp=dummy.hp,oldPos=dummy.posture;
  p.x=exp0.x-36;p.y=exp0.y;p.foot={x:p.x,y:p.y};p.hp=stat('hp');p.inv=0;
  const pMax=stat('hp'),pBefore=p.hp;
  exInteract.ignite(exp0);
  ensure(exp0.state==='primed'&&exp0.timer>0.3,'brazier should prime with ~0.35s delay');
  for(let i=0;i<24;i++)exInteractStep(1/60); // 0.40s
  ensure(exp0.state==='broken','brazier should detonate after 0.35s');
  ensure(dummy.hp<oldHp&&(dummy.burn||0)>0,'explosion must deal fire dmg + burn to enemy');
  ensure(oldPos>0&&dummy.posture<oldPos,'explosion must deal posture dmg');
  const pLost=pBefore-p.hp;
  ensure(pLost>=0&&pLost<=Math.ceil(pMax*0.05),'player self-damage cap violated: '+pLost+'/'+pMax);
  ensure(trip.ex.brokenProps.includes(exp0.id),'brokenProps must record detonated id');
  // Save & restore -> detonated brazier must stay broken!
  const rawSave=JSON.stringify(snapshot());
  restoreProgress(decodeProgress(rawSave));
  leavePanel();begin();
  const afterRestoreExp=exInteractState().explosives.find(o=>o.id===exp0.id);
  ensure(afterRestoreExp&&afterRestoreExp.state==='broken','restored brazier must remain broken');

  // 5. Low cover: blocks straight enemy orb, does NOT block combatSight!
  const cv0=exInteractState().lowCovers[0];
  const shooter=spawn('archer',cv0.x+60,cv0.y);
  p.x=cv0.x-60;p.y=cv0.y;p.foot={x:p.x,y:p.y};
  ensure(combatSight(p,shooter)===true,'lowCover must NOT block combatSight');
  orbs.length=0;
  orbs.push({x:cv0.x+40,y:cv0.y,a:Math.PI,v:220,r:5,owner:shooter,age:0});
  for(let i=0;i<20&&orbs.length;i++)step(1/60);
  ensure(orbs.length===0,'lowCover must block straight enemy orb');

  // 6. Ridge vs Basin densities & field site biases
  reset();
  const mRidge=exMapPrepare({mapId:'ridge',seed:354201});
  startExpedition();
  const ridgeBraziers=exInteractState().explosives.length;
  const ridgeProd=mRidge.sites.filter(s=>s.kind==='production').length;
  reset();
  const mBasin=exMapPrepare({mapId:'basin',seed:354201});
  startExpedition();
  const basinGrass=exInteractState().tallGrass.length;
  const basinMagic=mBasin.sites.filter(s=>s.kind==='magic').length;
  ensure(ridgeBraziers>=15&&ridgeProd>=2,'ridge brazier/prod boost too low: '+ridgeBraziers+'/'+ridgeProd);
  ensure(basinGrass>=26&&basinMagic>=2,'basin grass/magic boost too low: '+basinGrass+'/'+basinMagic);

  // 7. Citadels theater features: clearRevealBoost + huntBonusDust
  reset();
  const mCit=exMapPrepare({mapId:'citadels',seed:354301});
  startExpedition();
  const z0=mCit.zones[0];
  for(const e of enemies)if(e.zone===z0&&!e.boss&&e.exRole!=='wander')e.alive=false;
  const intelBefore=mCit.intel.length;
  ensure(exCheckDistrictClear(z0)===true,'citadels clear failed');
  ensure(mCit.intel.length>intelBefore,'citadels clearRevealBoost should reveal neighboring district');
  const hunter=spawn('knight',p.x+120,p.y);hunter.exBloodHunt=true;
  const dropsBefore=drops.length;
  exMapMoonSpoils(hunter);
  const dDrop=drops.at(-1),dItem=dDrop?.value||dDrop?.v||dDrop?.o;
  ensure(drops.length>dropsBefore&&dItem?.key==='dust'&&dItem.count===2,'citadels huntBonusDust failed '+JSON.stringify(dDrop));

  // 8. GM commands: map <theater> and interact
  if(GM_ENABLED){
   const oldGm=gmMode;gmMode=true;
   runGMCommand('map ridge 354401');
   ensure(!home&&route.exMap?.mapId==='ridge','GM map command failed');
   const beforeG=exInteractState().tallGrass.length;
   runGMCommand('interact');
   ensure(exInteractState().tallGrass.length===beforeG+1,'GM interact command failed');
   gmMode=oldGm
  }

  return {
   crossRoadRate:+crossRoadRate.toFixed(2),
   meterGrass:+meterGrass.toFixed(3),
   meterOpen:+meterOpen.toFixed(3),
   puddleRate:+puddleRate.toFixed(2),
   brazierPostureDmg:oldPos-dummy.posture,
   playerSelfDmg:pLost,
   ridgeBraziers,
   basinGrass,
   gmTested:GM_ENABLED
  }
 });
 assert.ok(report.crossRoadRate>=1.18);
 assert.ok(report.brazierPostureDmg>0);
 console.log('PASS check-map-interact'+(touch?' (touch)':''),report)
},touch);
