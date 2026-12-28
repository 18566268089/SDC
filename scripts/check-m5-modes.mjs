// M5.5 T16. A real prior death stays on the priest's ledger throughout.
// Only the disposable browser's save and the game's own exit paths are used.
import assert from 'node:assert/strict';
import {m5Test} from './m5-fixture.mjs';

function fixtures(){
 const raw=()=>decodeProgress(localStorage.getItem(activeSaveKey()));
 window.checkPriest=(expected,where)=>{
  const disk=raw(),matches=rows=>JSON.stringify(rows)===JSON.stringify(expected);
  check(readyToSave&&!exRetry&&disk.version===31,'save unavailable at '+where+': '+saveError);
  check(matches(exProfile.priest)&&matches(disk.exProfile.priest),'held originals changed at '+where);
  const owned=[...exItems(),...vault.items,...exProfile.pending];
  check(!expected.some(q=>owned.some(o=>o.id===q.item.id)),'held original also owned at '+where)
 };
 window.describeAssets=()=>({
  gold:p.gold,gear:p.gear.filter(Boolean).map(o=>o.id),
  bag:p.bag.filter(o=>o.kind==='gear').map(o=>o.id),
  held:exProfile.priest.map(q=>[q.item.id,q.fee]),deaths:chronicle.deaths,extracts:chronicle.extracts
 });
 window.checkField=(run,where)=>{
  checkPriest(run.priest,where);
  check(exActive()&&!home&&mode===run.difficulty&&worldTier===run.wt&&
   trip.id===run.id&&trip.ex.riskVersion===1&&cycle===run.night,'field changed at '+where);
  for(const x of [trip.ex,raw().trip.ex])
   check(JSON.stringify(x.recoverable)===JSON.stringify(run.rows),'original manifest changed at '+where);
  check(JSON.stringify(describeAssets())===JSON.stringify(run.start),'unexpected settlement or inventory change at '+where)
 };
 const riftDock=()=>{
   const ev=events.find(o=>o.kind==='rift'),activate=()=>{
    visit(ev);openEvent(ev);eventCommand('riftStart');check(activeRift?.ev===ev,'rift start')
   };
   check(ev,'missing rift');
   const away=[route.entry,...route.exMap.exits,...chests].find(o=>range(o,ev)>255);
   check(away,'no remote site');activate();riftStep(8);visit(away);riftStep(.1);
   check(!activeRift,'left active rift');activate();riftStep(20);
   check(modal==='exDock'&&exDock.kind==='rift','rift not ready');
 };
 window.beginRun=({difficulty,wt,kind,seed})=>{
  check(home,'not in camp');
  pendingStoryQueue=[];dialogueState=null;leavePanel();
  if(!p.bag.some(o=>o.kind==='return'))check(insert(loot('home')),'restock scroll');
  modeChoice=difficulty;worldTierChoice=wt;unlockedWorldTier=Math.max(unlockedWorldTier,wt);
  exMapPrepare({size:kind==='撤离裂隙'||kind.endsWith('跨夜')?'large':'small',seed});
  const start=describeAssets(),priest=structuredClone(exProfile.priest);
  // The first defeat after the successful rush also risks the equipment reward.
  const inBag=kind==='阵亡'&&!difficulty?2:1;
  check(start.gear.length===1&&start.bag.length===inBag&&priest.length>0,'missing prior batch or carried equipment '+JSON.stringify(start));
  useGate();
  check(exActive()&&trip.ex.riskVersion===1,'departure: '+saveError);
  const rows=structuredClone(trip.ex.recoverable),id=trip.id;
  check(rows.length===1+inBag&&[...start.gear,...start.bag].every(itemId=>rows.some(q=>q.itemId===itemId)),'wrong departure IDs');
  const run={difficulty,wt,kind,seed,start,priest,rows,id,night:1};
  checkField(run,'departure');
  const o=p.bag.find(o=>o.kind==='return');
  check(o,'missing return scroll');
  if(difficulty){
   visit(route.entry);check(!exUseExit()&&!trip.ex.exit,'higher difficulty allowed entry');
   readScroll(o);check(!recall&&p.bag.includes(o),'higher difficulty spent scroll')
  }
  if(kind.endsWith('跨夜')){
   const boss=enemies.find(e=>e.boss);
   check(boss,'missing boss');defeat(boss);
   check(trip.ex.seals===1,'missing seal');
   if(kind==='裂隙跨夜')riftDock();else dock();
   exAction('ex-deep');
   run.night++;
   check(trip.ex.seals===0&&trip.ex.spent===1,'seal accounting');
   checkField(run,'next night')
  }
  return run
 };
 window.finishRun=run=>{
  checkField(run,'resumed');leavePanel();
  const scroll=p.bag.find(o=>o.kind==='return'),death=run.kind==='阵亡',cost=price(scroll);
  if(run.kind==='原入口'){
   visit(route.entry);useNearby();check(trip.ex.exit?.kind==='entry','entry missing');exExitTick(8)
  }else if(run.kind==='回城卷轴'){
   readScroll(scroll);check(recall?.item===scroll,'scroll not started');
   breakRecall();check(!recall&&p.bag.includes(scroll),'cancelled scroll lost');
   readScroll(scroll);check(recallStep(8),'scroll did not finish')
  }else if(run.kind==='撤离裂隙'){
   riftDock();exAction('ex-home')
  }else if(death){
   p.hp=0;endRun(false)
  }else{
   visit(route.exMap.exits[0]);useNearby();exExitTick(.1);visit(route.entry);exExitTick(.1);
   check(!trip.ex.exit&&exActive(),'cancelled fixed exit committed');
   dock();exAction('ex-home')
  }
  const r=exProfile.last;
  check(home&&!exRetry&&modal==='summary'&&r.id===run.id&&r.riskVersion===1,'settlement: '+saveError);
  check(r.wt===run.wt&&r.mode===run.difficulty&&r.cycle===run.night&&r.spent===run.night-1,'mode mismatch');
  check(r.gold===run.start.gold&&p.gold===r.gold&&!r.cashDelta,'cash changed');
  check(r.result===(death?'death':'extract'),'wrong result');
  const prior=run.priest.length;
  if(death){
   check(r.held.length===run.rows.length&&r.heldValue===run.rows.reduce((n,q)=>n+q.fee,0),'wrong hold total');
   check(exProfile.priest.length===prior+run.rows.length&&
    JSON.stringify(exProfile.priest.slice(0,prior))===JSON.stringify(run.priest),'old batch overwritten');
   for(const q of run.rows){
    const row=exProfile.priest.find(v=>v.item.id===q.itemId);
    check(row?.fee===q.fee&&row.tripId===run.id,'wrong held item')
   }
  }else{
   checkPriest(run.priest,'successful exit');
   check(r.reason===(run.kind.endsWith('跨夜')?'固定出口':run.kind)&&!r.held.length&&!r.heldValue&&!r.loss,'wrong success ledger');
   check(run.rows.every(q=>r.retained.some(o=>o.itemId===q.itemId)),'missing carried original');
   const used=run.kind==='回城卷轴'?cost:0;
   check(r.used===used&&r.net===-used&&p.bag.includes(scroll)===(used===0),'wrong scroll charge');
   check(JSON.stringify(describeAssets())===JSON.stringify({...run.start,extracts:run.start.extracts+1}),'success changed assets')
  }
  const committed=describeAssets(),priest=structuredClone(exProfile.priest);
  check(committed.deaths===run.start.deaths+Number(death)&&committed.extracts===run.start.extracts+Number(!death),'count mismatch');
  checkPriest(priest,'commit');
  exAction('ex-home');check(!exFinish(!death,'second attempt'),'duplicate exit');
  check(JSON.stringify(committed)===JSON.stringify(describeAssets()),'duplicate settlement changed assets');
  return {committed,priest,report:structuredClone(r)}
 }
}

const evidence=await m5Test(async page=>{
 await page.addInitScript(fixtures);await page.evaluate(fixtures);
 const setup=await page.evaluate(()=>{
  empty();
  check(M5_ENABLED&&SAVE_VERSION===31&&insert(loot('knife'))&&insert(loot('coin',0,120000)),'initial inventory');
  exMapPrepare({size:'small',seed:340629});useGate();
  check(exActive(),'initial departure: '+saveError);p.hp=0;endRun(false);
  check(home&&!exRetry&&exProfile.priest.length===1,'first death: '+saveError);
  const sword=loot('sword',1),spare=loot('knife',2);
  check(insert(sword)&&equip(sword)&&insert(spare)&&insert(loot('home')),'prepare next run');
  check(saveGame({forceDisk:true}),'prepare save: '+saveError);
  return describeAssets()
 });
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>describeAssets()),setup);
 const routes=[];
 for(const difficulty of [0,1,2]){
  const exits=difficulty?[]:['原入口','回城卷轴'];
  for(const kind of [...exits,'固定出口','撤离裂隙','固定跨夜','裂隙跨夜']){
   const run=await page.evaluate(opts=>beginRun(opts),{difficulty,kind,wt:difficulty,seed:711+routes.length});
   await page.reload();
   const out=await page.evaluate(run=>finishRun(run),run);
   await page.reload();
   const reloaded=await page.evaluate(out=>{
    checkPriest(out.priest,'reloaded');
    check(home&&!trip.ex&&JSON.stringify(exProfile.last)===JSON.stringify(out.report),'report after reload');
    return describeAssets()
   },out);
   assert.deepEqual(reloaded,out.committed);
   routes.push({difficulty,kind,seed:run.seed,wt:run.wt,night:run.night,start:run.start,net:out.report.net,committed:out.committed,reloaded})
  }
 }
 const others=await page.evaluate(()=>{
  const prior=structuredClone(exProfile.priest),report=JSON.stringify(exProfile.last),start=describeAssets(),modes=[];
  const verify=kind=>{
   check(home&&!saveSuspended()&&!trip.ex&&saveGame({forceDisk:true}),'return from '+kind+': '+saveError);
   checkPriest(prior,kind);
   const now=describeAssets();
   check(JSON.stringify(exProfile.last)===report&&now.deaths===start.deaths&&now.extracts===start.extracts,'expedition record changed in '+kind);
   check(now.gear.join()===start.gear.join()&&start.bag.every(id=>now.bag.includes(id)),'lost original in '+kind);
   modes.push({kind,now});leavePanel()
  };
  const special=kind=>check(saveSuspended()&&!exActive()&&!trip.ex&&!saveGame({forceDisk:true})&&!exRedeemQuote('all').ok,kind+' allowed expedition or trade');
  leavePanel();panel('arsenal');demo.tab='dummy';demoPanel();resetDummy();
  check(dummyHit('light')&&dummy.hits>0&&dummy.dmg>0,'weapon demo took no damage');leavePanel();verify('试武台');
  for(const win of [false,true]){
   startAbyss(1);special('abyss');settleAbyssFloor();
   const pot=abyss.pot.gold;
   check(pot>0,'empty abyss pot');
   if(win)exitAbyss(true);else{leavePanel();p.hp=0;endRun(false)}
   check(abyssResult.cashout===win&&abyssResult.gold===(win?pot:Econ.gold(Math.floor(pot/Econ.gold(1)*.3))),'abyss legacy payout changed');
   verify(win?'深渊结清':'深渊阵亡');
   startBossRush();special('rush');
   if(win)exitBossRush(true);else{p.hp=0;endRun(false)}
   verify(win?'连战胜利':'连战阵亡')
  }
  toggleGMMode();check(gmMode,'GM entry');
  const normal=localStorage.getItem(SAVE_KEY);
  empty();check(insert(loot('knife')),'GM gear');
  exMapPrepare({size:'small',seed:340629});useGate();
  check(exActive(),'GM departure');p.hp=0;endRun(false);leavePanel();
  const gmPriest=structuredClone(exProfile.priest);
  check(gmPriest.length===1,'missing GM death');
  for(const auto of [false,true]){
   if(auto){
    check(insert(loot('sword')),'GM field gear');exMapPrepare({size:'small',seed:341201});useGate();
    check(exActive(),'GM field start')
   }
   const manifest=JSON.stringify(trip.ex?.recoverable);
   startGMTraining(auto);special('GM training');
   const before=localStorage.getItem(GM_SAVE_KEY);
   resetGMTraining();exitGMTraining(false);
   check(exActive()===auto&&manifest===JSON.stringify(trip.ex?.recoverable),'GM return changed expedition');
   check(localStorage.getItem(GM_SAVE_KEY)===before&&localStorage.getItem(SAVE_KEY)===normal,'training wrote to disk');
   checkPriest(gmPriest,'GM training');
   modes.push({kind:auto?'远征中训练':'营地训练',now:describeAssets()})
  }
  runGMCommand('win');
  check(home&&exProfile.last.reason==='GM 测试撤离'&&!exProfile.last.held.length&&localStorage.getItem(SAVE_KEY)===normal,'GM extraction');
  checkPriest(gmPriest,'GM extraction');modes.push({kind:'GM 测试撤离',now:describeAssets()});
  toggleGMMode();check(!gmMode,'GM exit');verify('退出 GM');
  return modes
 });
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>describeAssets()),others.at(-1).now);
 const deaths=[];
 for(const difficulty of [0,1,2]){
  const run=await page.evaluate(difficulty=>{
   if(difficulty){
    const sword=loot('sword',1);
    check(insert(sword)&&equip(sword)&&insert(loot('knife',2))&&insert(loot('home')),'new batch')
   }
   return beginRun({difficulty,kind:'阵亡',wt:difficulty,seed:842+difficulty})
  },difficulty);
  await page.reload();
  const out=await page.evaluate(run=>finishRun(run),run);
  await page.reload();
  const reloaded=await page.evaluate(out=>{
   checkPriest(out.priest,'death reloaded');
   check(home&&!trip.ex&&JSON.stringify(exProfile.last)===JSON.stringify(out.report),'death report after reload');
   return describeAssets()
  },out);
  assert.deepEqual(reloaded,out.committed);
  deaths.push({difficulty,seed:run.seed,wt:run.wt,start:run.start,heldValue:out.report.heldValue,committed:out.committed,reloaded})
 }
 return {setup,routes,others,deaths}
});
console.log(JSON.stringify(evidence,null,2));
