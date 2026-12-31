// U2-W. Replay the same inputs with a short message active, inside isolated
// beta profiles. The old build hides prompts, so compare outcomes, not pixels.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

function exercise(){
 check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud&&Econ.active,'local beta');
 // Dispatch into the normal handlers in a single turn, so a long paint cannot
 // change search progress or run down the exit timer on just one build.
 let seed=41305;
 Date.now=()=>1798588800000;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 readyToSave=false;t=0;empty();resetInput();story.stage='S8';begin();readyToSave=true;
 const steps={};
 function key(code){
  for(const type of ['keydown','keyup']){
   document.body.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,code}))
  }
 }
 function near(point){
  visit(point);p.foot={x:p.x,y:p.y};if(!home)uncover();
  toast('已抵达路标');updateRadar();hud();
  check(notice>0&&!el('toast').hidden,'message active')
 }
 function capture(name){
  check(saveGame({forceDisk:true}),name+' save '+saveError);
  const raw=localStorage.getItem(activeSaveKey());
  const save=decodeProgress(raw);
  check(save.home===home&&save.version===31&&save.economyVersion===1,name+' v31');
  steps[name]={raw,seed,modal,phase,scan:exSearchState?.exPlace||'',pack:!el('exScanPack').hidden}
 }
 near(campResidents().find(v=>v.job==='gate'));
 check(guideTarget?.job==='gate','gate nearby');
 key('KeyG');check(modal==='gate','open gate');capture('camp gate');
 key('Escape');check(!modal&&home,'close gate');
 exMapPrepare({size:'large',seed:340803,prefer:7,form:'lake',bonus:true});
 check(startExpedition()&&exActive()&&route.exMap.version===3,'departure');
 capture('departure');
 const box=chests.find(b=>b.exSearch?.full&&!b.exSearch.locked&&!b.exVault&&b.items.length>=2&&!b.exSearch.secret);
 check(box,'searchable chest');
 near(box);check(visibleChest===box&&!visibleEvent&&!exExitAt(),'chest priority');
 key('KeyG');check(exSearchState===box&&!exScan.hidden&&!modal,'open chest');
 const first=exSearchNext(box);
 exSearchTick(box.exSearch.slots[first.id].seconds/2);
 const progress=first.progress;
 check(progress>0&&!first.known,'partial search');
 key('Escape');check(!exSearchState&&exScan.hidden&&first.progress===progress,'interrupt search');
 capture('interrupted');
 near(box);key('KeyG');
 check(exSearchState===box&&exSearchNext(box)===first&&first.progress===progress,'resume progress');
 key('KeyG');check(!el('exScanPack').hidden,'toggle backpack');
 exSearchTick(10);check(first.known&&!box.searched,'only first item known');
 capture('resumed');
 const remaining=box.items.length-1;
 key('KeyT');check(box.items.length===remaining&&exSearchState===box&&!box.items.includes(first),'take discovered only');
 capture('take revealed');
 for(let i=0;i<remaining&&!box.searched;i++)exSearchTick(10);
 check(box.searched,'search finished');
 key('KeyT');check(!box.items.length&&!exSearchState&&exScan.hidden,'empty chest');
 capture('empty chest');
 const item=loot('sword',2);
 drop(p,'gear',item);drops.at(-1).wait=1;
 near(box);check(!el('groundBtn').hidden,'ground action');
 key('KeyZ');check(modal==='ground','ground list');
 key('KeyT');check(p.bag.some(o=>o.id===item.id)&&!drops.some(o=>o.value===item),'pickup');
 key('Escape');check(!modal,'close ground');
 capture('ground pickup');
 const ev=events.find(e=>!e.used&&e.kind!=='rift');
 check(ev,'field event');
 near(ev);key('KeyG');check(modal==='event'&&activeEvent===ev,'visit event');
 key('Escape');check(!modal&&!ev.used,'leave event');
 capture('event');
 const exit=route.exMap.exits[0];
 near(exit);key('KeyG');
 const seconds=exCfg('core').exitSeconds[mode];
 check(trip.ex.exit?.left===seconds,'exit countdown');
 exExitTick(.25);check(trip.ex.exit.left===seconds-.25,'countdown rate');
 capture('exit timer');
 near(box);exExitTick(.25);check(!trip.ex.exit&&!modal,'cancel exit');
 capture('exit cancelled');
 near(exit);key('KeyG');exExitTick(seconds);
 check(modal==='exDock'&&!trip.ex.exit,'exit options');
 capture('dock');
 return steps
}

const baseline=process.argv.find(a=>a.startsWith('--baseline='))?.slice(11)||'138d0b5b5949754037efc2a14bddb9dc4d5af5b7';
console.log('Compare to',baseline);
const replay=revision=>economyTest(page=>page.evaluate(exercise),{revision});
const previous=await replay(baseline),current=await replay(null);
assert.deepEqual(Object.keys(current),Object.keys(previous));
for(const [name,{raw,...state}] of Object.entries(previous)){
 const {raw:other,...live}=current[name];
 assert.deepEqual(live,state,name+' interaction and RNG');
 assert.ok(raw===other,name+' full v31 persisted save');
 console.log(name,'OK')
}
console.log('U2-W parity',Object.keys(current).length,'steps · local saves, RNG, controls and timing');
