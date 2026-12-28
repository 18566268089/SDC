import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';
for(const touch of [false,true])await isolated(async page=>{
 const results=await page.evaluate(()=>{
  const unit=Econ.active?1000:1;
  for(let difficulty=0;difficulty<3;difficulty++){
   init();modeChoice=difficulty;exMapPrepare({size:'small',prefer:1,seed:392+difficulty});useGate();
   ensure(route.exMap.zones.includes(1),'missing preference');
   const o=p.bag.find(q=>q.kind==='return');
   if(difficulty){
    ensure(!exUseExit(),'hard entrance');readScroll(o);ensure(!recall&&p.bag.includes(o),'hard scroll')
   }else{
    readScroll(o);ensure(recall?.item===o,'scroll start');breakRecall();ensure(p.bag.includes(o),'broken scroll');
    useNearby();ensure(trip.ex.exit?.kind==='entry','entry');exExitTick(5);
    ensure(home&&exProfile.last.net===0&&exProfile.last.lootVal===0,'entry profit');
    init();startExpedition();readScroll();recallStep(8);
    ensure(home&&exProfile.last.net===-6*unit&&exProfile.last.used===6*unit,'scroll cost');init();startExpedition()
   }
   const n=enemies.length;
   visit(route.exMap.exits[0]);useNearby();p.guard=true;p.hp-=1;exExitTick(1);
   ensure(trip.ex.exit?.left>0&&enemies.length===n,'fixed interruption');
   visit(route.entry);exExitTick(1);ensure(!trip.ex.exit,'exit cancel');
   dock();commandClick('ex-home');ensure(home&&!exRetry&&chronicle.extracts===1&&!chronicle.deaths,'zero kills');replay()
  }
  init();exMapPrepare({size:'large',seed:711});startExpedition();
  const ev=events.find(o=>o.kind==='rift'),n=enemies.length;
  const activate=()=>{visit(ev);openEvent(ev);eventCommand('riftStart');ensure(!!activeRift,'rift start')};
  activate();ensure(enemies.length>n,'missing pursuit');riftStep(8);
  const second=enemies.length;visit(route.entry);riftStep(.1);ensure(!activeRift,'rift abort');activate();riftStep(8);
  ensure(enemies.length===second,'repeatable rift drops');riftStep(9);commandClick('ex-home');
  ensure(home&&chronicle.riftExtracts===1&&!exRetry,'rift reward');replay();
  init();exMapPrepare({size:'large',seed:813});startExpedition();
  const kings=enemies.filter(e=>e.boss);kings.forEach(defeat);
  exDefeat(kings[0]);exDefeat({...kings[0],gmSpawn:true});
  ensure(!finished&&trip.ex.seals===4&&unlockedWorldTier===1&&!chronicle.extracts&&chronicle.clears===1,'WT separation');
  replay();p.hp=0;endRun(false);
  ensure(home&&chronicle.deaths===1&&!chronicle.extracts&&exProfile.crowns[0].length===4&&exProfile.last.redeemed===0,'four-kill loss');
  const seats=exProfile.crowns[0].slice();startBossRush();
  ensure(bossRush&&!trip.ex&&saveSuspended(),'rush');exitBossRush(false);
  ensure(exProfile.crowns[0].join()===seats.join(),'rush advanced');
  init();exMapPrepare({size:'large',seed:712});startExpedition();
  enemies.filter(e=>e.boss).slice(0,3).forEach(defeat);
  const prev=trip.id;
  dock();commandClick('ex-ship');commandClick('ex-reset');
  ensure(trip.ex.seals===3&&p.gold===120*unit,'cancel charge');
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=()=>{throw Error('quota test')};
  try{ensure(!exAdvance(),'advanced without persistence')}finally{Storage.prototype.setItem=write}
  ensure(cycle===1&&trip.id===prev&&trip.ex.seals===3&&modal==='exDock','rollback');replay();
  commandClick('ex-deep');ensure(cycle===2&&trip.id===prev&&trip.ex.seals===2,'deeper');
  enemies.filter(e=>e.boss).slice(0,3).forEach(defeat);
  ensure(trip.ex.seals===5&&chronicle.runs===1,'3-1+3');
  dock();panel('exDock');
  return {second,mode,cycle,day:trip.ex.seals}
 });
 const b=page.locator('[data-do="ex-home"]');if(touch)await b.tap();else await b.click();
 const report=await page.evaluate(()=>{
  const r=exProfile.last;
  ensure(!exRetry&&r.earned===6&&r.spent===1&&r.redeemed===5&&chronicle.extracts===1,'seal accounting');
  ensure(r.rewards.filter(o=>o.milestone).length===2,'milestones');
  const value=exValue(vault.items);
  panel('summary');exAction('ex-home');ensure(value===exValue(vault.items),'replayed');
  return [r.reward,chronicle.extracts]
 });
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[exProfile.last.reward,chronicle.extracts]),report);
 console.log({touch,results,report})
},touch)
