// T11/T12 timing comparison. Run separately from all other suites.
import assert from 'node:assert/strict';
import {cpus,platform} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
import {economyTest} from './economy-fixture.mjs';

function sample({i,version}){
 const seed=340800+i,form=exForms[i%4],row={seed,form,version};
 const trace=row.ms={};
 function measure(label,fn){
  const start=performance.now(),result=fn();
  trace[label]=+(performance.now()-start).toFixed(3);return result
 }
 let rnd=seed;
 Math.random=()=>((rnd=(Math.imul(rnd,1664525)+1013904223)>>>0)/4294967296);
 init();pendingStoryQueue=[];dialogueState=null;leavePanel();resetInput();
 const m=measure('plan',()=>exMapPrepare({size:'large',prefer:7,form,seed,bonus:true}));
 check(m.version===3&&m.seed===seed,'wrong layout '+seed);
 measure('preview',()=>{panel('gate');el('panel').getBoundingClientRect();leavePanel()});
 measure('depart',()=>startExpedition());
 check(!home&&route.exMap.seed===seed&&!!route.exMap.lootVersion===(version==='beta'),'wrong economy '+seed);
 row.sites=m.sites.map(q=>[q.tag,q.kind,q.size,q.z,q.x,q.y]);
 const box=chests.find(b=>b.exPlace?.startsWith('plot-')&&!b.exSearch.locked&&b.items.length);
 check(box,'no search target '+seed);
 row.focus=box.exPlace;
 visit(box);p.foot={x:p.x,y:p.y};uncover();
 measure('firstOpen',()=>{exSearchBegin(box);exSearchTick(.01);el('exScanGrid').getBoundingClientRect()});
 check(exSearchState===box,'open '+seed);
 exSearchStop();
 check(measure('save',()=>saveGame({forceDisk:true,verify:true})),'save '+seed+' '+saveError);
 const raw=localStorage.getItem(SAVE_KEY);
 row.bytes=new TextEncoder().encode(raw).length;
 check(row.bytes<=MAX_SAVE_BYTES&&JSON.parse(raw).version===(version==='beta'?30:29),'size/version '+seed);
 const saved=measure('decode',()=>decodeProgress(raw));
 measure('restore',()=>restoreProgress(saved));leavePanel();
 const b=chests.find(o=>o.exPlace===row.focus);
 check(b&&b.items.some(o=>o.progress===.01),'progress restore '+seed);
 visit(b);p.foot={x:p.x,y:p.y};uncover();exSearchBegin(b);
 check(exSearchState===b,'reopen '+seed);
 measure('firstReveal',()=>{exSearchTick(10);el('exScanGrid').getBoundingClientRect()});
 check(b.revealed>0,'reveal '+seed);exScanTake();exSearchStop();
 const ids=()=>p.bag.map(o=>o.id).sort().join(',');
 const before=ids();row.bag=p.bag.length;
 check(measure('sort',()=>sortPack())&&ids()===before,'sort '+seed);
 dock();
 measure('settle',()=>{exAction('ex-home');el('panel').getBoundingClientRect()});
 check(home&&!exRetry&&exProfile.last?.result==='extract','settle '+seed);
 row.campBytes=new TextEncoder().encode(localStorage.getItem(SAVE_KEY)).length;
 check(row.campBytes<=MAX_SAVE_BYTES,'camp size '+seed);
 row.peak=Math.max(...Object.values(trace));
 row.peakStage=Object.keys(trace).find(k=>trace[k]===row.peak);
 return row
}
const report={os:platform(),cpu:cpus()[0]?.model,baseline:'d5eae60',rows:[],stats:{},
 protocol:'Isolated Chrome contexts, 1280x720. One warm-up per build, alternating order of matched seeds, normal difficulty, tier I, large v3. ms for synchronous operations incl forced DOM layout for preview/open/reveal/settle. Excludes GPU presentation, frame wait, real-time search delay and OS storage. UTF-8 save sizes. Nearest-rank p95=max for 12 seeds.'};
await economyTest(history=>economyTest(async beta=>{
 const pages={history,beta};
 report.chrome=beta.context().browser().version();
 for(const page of [history,beta]){
  // Keep each page quiescent while measuring the other build. Each measurement
  // calls the synchronous actions above without wall-clock combat simulation.
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0})
 }
 for(let i=-1;i<12;i++){
  const pair={};
  for(const version of i%2?['beta','history']:['history','beta']){
   const result=await pages[version].evaluate(sample,{i:i<0?3:i,version});
   if(i>=0)report.rows.push(result);
   pair[version]=result
  }
  assert.deepEqual(pair.beta.sites,pair.history.sites,'layout '+i);
  assert.equal(pair.beta.focus,pair.history.focus,'target '+i);
  for(const row of Object.values(pair))delete row.sites
 }
}),{history:true});
for(const version of ['history','beta']){
 const rows=report.rows.filter(q=>q.version===version);
 const stats=report.stats[version]={};
 assert.equal(rows.length,12);
 for(const metric of [...Object.keys(rows[0].ms),'peak','bytes','campBytes']){
  const times=rows.map(r=>({seed:r.seed,t:r.ms[metric]??r[metric]})).sort((a,b)=>a.t-b.t);
  stats[metric]={p50:times[5].t,p95:times[11].t,max:times[11].t,seed:times[11].seed}
 }
}
const folder='../docs/reviews/C3-M4';
mkdirSync(folder,{recursive:true});
writeFileSync(folder+'/performance.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.stats));
