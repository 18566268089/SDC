// U2-U. Generate a real pre-nine-realm save and run identical actions through
// the U2-T and current builds. All three browsers use disposable local storage.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

const original=await economyTest(page=>page.evaluate(()=>{
 let seed=41305;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 init();pendingStoryQueue=[];dialogueState=null;
 // Keep a protected item and a recoverable equipped item in the death fixture.
 const weapon=p.bag.find(o=>o.key==='knife');
 check(equip(weapon)&&insert(loot('dust'),safe.items,SAFE_W,safeRows()),'legacy kit');
 services.insuredIds.push(weapon.id);
 startExpedition();
 const raw=JSON.stringify(snapshot());
 check(decodeProgress(raw).version===28,'historical save');
 return raw
}),{revision:'a2f7a263b887fc23af9df0004c241f48bf11648f'});
assert.equal(JSON.parse(original).trip.ex,undefined);

function exercise(raw){
 check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud,'local beta required');
 const results={},button=key=>el('panel').querySelector('[data-do="'+key+'"]');
 const click=key=>{
  const b=button(key);
  check(b&&!b.disabled,'missing action '+modal+' '+key);b.click()
 };
 // Freeze the timestamps used for run IDs, chronicle logs and save envelopes.
 const now=JSON.parse(raw).time+1000;
 Date.now=()=>now;
 let seed;
 function beginOld(){
  readyToSave=false;
  seed=941;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  init();
  restoreProgress(decodeProgress(raw));
  readyToSave=true;
  check(modal==='pause'&&!home&&!trip.ex&&!route.exMap&&!exActive()&&!exLegacy&&!Econ.active,'legacy restoration');
  check(atEntrance()&&p.bag.some(o=>o.kind==='return'),'entry and scroll')
 }
 function capture(key){
  check(saveGame({forceDisk:true}),key+' save '+saveError);
  const text=localStorage.getItem(activeSaveKey()),data=decodeProgress(text);
  check(data.home===home&&data.version===(home?31:30)&&!data.trip.ex,key+' save version');
  results[key]={save:JSON.parse(text),summary:structuredClone(lastRunSummary),seed,modal,phase,
   queue:[...pendingStoryQueue]};
  return text
 }
 function report(key,result){
  check(home&&modal==='summary'&&lastRunSummary?.result===result&&!lastRunSummary.ex,key+' report');
  check(chronicle.logs.length===1&&chronicle.logs[0].result===result,key+' count');
  const summary=structuredClone(lastRunSummary);
  capture(key);
  results[key].beforeMigration=summary;
  click('back');
  check(modal==='dialogue'&&dialogueState.stage.code===(result==='death'?'S3B':'S3A'),key+' story')
 }

 beginOld();click('retreat');click('back');
 check(!modal&&!home&&atEntrance(),'cancel entry withdrawal');
 capture('cancel');
 el('pause').click();click('retreat');click('retire');
 report('entry','extract');

 beginOld();visit(route.spine.samples.find(q=>range(q,route.entry)>350));
 check(!atEntrance(),'field location');
 const scroll=p.bag.find(o=>o.kind==='return');
 click('retreat');click('retire');
 check(!modal&&recall?.item===scroll,'start scroll');
 p.guard=true;recallStep(.1);p.guard=false;
 check(!recall&&p.bag.includes(scroll),'interrupt preserves scroll');
 capture('interrupted');
 el('pause').click();click('retreat');click('retire');
 check(recall?.item===scroll,'retry scroll');
 recallStep(market.castTime+1);
 check(!p.bag.some(o=>o.id===scroll.id),'consume scroll once');
 report('scroll','extract');

 beginOld();click('back');
 const rift=events.find(ev=>ev.kind==='rift'&&!ev.used);
 check(rift,'original rift');
 visit(rift);openEvent(rift);click('ev-riftStart');
 check(activeRift?.ev===rift,'activate rift');
 riftStep(activeRift.left+1);
 check(chronicle.riftExtracts===1,'rift extraction count');
 report('rift','extract');

 beginOld();visit(route.spine.samples.find(q=>range(q,route.entry)>350));
 p.bag=p.bag.filter(o=>o.kind!=='return');click('retreat');
 check(button('retire')?.disabled,'no scroll');
 click('back');capture('unavailable');

 beginOld();click('back');
 const insured=services.insuredIds[0],protectedId=safe.items[0].id;
 p.inv=0;hurt(stat('hp')*10,0,enemies.find(e=>e.alive));
 check(services.salvageMail.some(o=>o.id===insured)&&safe.items.some(o=>o.id===protectedId),'salvage and safe');
 report('death','death');

 beginOld();click('back');
 const bosses=enemies.filter(e=>e.alive&&e.boss);
 check(bosses.length===4,'four bosses');
 for(const e of bosses){
  // The current boss must finish its phase transition before the killing
  // blow. Drive the real damage and lock timer instead of forcing a win.
  if(typeof triggerBossP2Now==='function'){
   const here={x:p.x,y:p.y};visit(e);
   e.aggro=true;damage(e,50000,0,0,false,false,'heavy');
   check(e.alive&&e.phase===2&&e.phaseLock>0,'boss phase threshold');
   for(let n=0;n<360&&e.phaseLock>0;n++)enemyStep(e,1/120);
   check(!e.phaseLock,'end phase lock');visit(here)
  }
  e.hp=1;damage(e,8,0,0,false,false,'light')
 }
 for(let i=0;i<240;i++)step(1/120);
 check(modal==='win'&&finished&&chronicle.bossKills===4&&chronicle.clears===1,'victory');
 const win=capture('victory');
 check(JSON.parse(win).screen==='win','saved victory panel');
 for(const key of ['roam','continue','home']){
  restoreProgress(decodeProgress(win));
  check(modal==='win'&&finished&&chronicle.logs.length===1,'restore victory');
  click(key);
  if(key==='roam'){
   check(!modal&&finished&&!home&&cycle===1,'continue exploring');
   el('pause').click();click('nextnight');check(modal==='win','reopen victory');
   click('roam')
  }else if(key==='continue'){
   check(!modal&&!home&&cycle===2&&!finished&&!trip.ex&&enemies.filter(e=>e.boss&&e.alive).length===4,'next night')
  }else check(home&&modal==='dialogue','victory return');
  check(chronicle.logs.length===1&&chronicle.clears===1&&chronicle.extracts===1,'duplicate result');
  capture(key)
 }
 // 3525 migrates the settled save after opening S3A and loses its cursor.
 // Only the live dialogue is allowed to differ. Compare every saved field.
 const dialogue=[dialogueState?.stage.code||null];
 if(dialogueState){
  click('dlgSkip');dialogue.push(dialogueState?.stage.code);
  click('dlgSkip');dialogue.push(story.stage);
  check(!modal&&!pendingStoryQueue.length,'finish victory dialogue')
 }
 return {results,dialogue}
}
let prior;
const beforeStoryFix='ad6684f4df878555541857d043a57e74227892c7';
for(const revision of [process.argv.find(a=>a.startsWith('--baseline='))?.slice(11)||beforeStoryFix,null]){
 const {results:result,dialogue}=await economyTest(page=>page.evaluate(exercise,original),{revision});
 console.log(revision||'working tree',Object.keys(result).join(', '),dialogue);
 assert.deepEqual(dialogue,revision===beforeStoryFix?[null]:['S3A','S4','S5'],'first victory dialogue sequence');
 if(prior){
  assert.deepEqual(Object.keys(result),Object.keys(prior));
  for(const key of Object.keys(prior))assert.deepEqual(result[key],prior[key],key+' save, results or RNG changed')
 }
 prior=result
}
console.log('U2-U parity OK · v28 departure, v30 field and victory, v31 settlement, all saved fields and RNG');
