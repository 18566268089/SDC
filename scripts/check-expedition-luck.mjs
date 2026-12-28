import {searchCheck} from './check-expedition-search.mjs';
await searchCheck(()=>{
 const cfg=exCfg('search');
 const finish=box=>{
  exSearchTick(10);
  check(box.searched&&!modal&&exSearchState===box&&!el('exScan').hidden,'missing completed search inventory');
  exSearchStop()
 };
 function material(){
  const b=testBox('production',3);
  delete b.exSearch;
  b.items=[Object.assign(loot('wax',0,2),{known:false})];
  return exSearchPrepare(b,{purpose:'production'})
 }
 worldTier=0;exSearchRestore(null);exSearchLuck.credit=cfg.cap;exSearchLuck.legend=cfg.legend;
 const boxes=[material(),material(),material()];
 for(const b of boxes){openBox(b);exSearchStop()}
 const one=boxes[0].items[0];
 check(one.grade===3,'legend threshold missed');
 const held=Object.values(exSearchLuck.claims);
 check(held.filter(c=>c.legend).length===1,'reused guarantee');
 check(held.reduce((a,c)=>a+c.held,0)+exSearchLuck.credit===cfg.cap,'reused credit');
 const validate=(ok,msg)=>check(ok,msg||'bad slot');
 const number=(v,lo=0,hi=Infinity)=>Number.isFinite(v)&&v>=lo&&v<=hi;
 const integer=(v,...range)=>Number.isInteger(v)&&number(v,...range);
 const checkSave=s=>exSearchValid(s,s.level,validate,number,integer);
 const saved=JSON.parse(JSON.stringify(snapshot()));checkSave(saved);
 for(const corrupt of [
  s=>s.exSearchLuck.credit=cfg.cap,
  s=>s.level.chests[0].exSearch.order[0]=0,
  s=>s.level.chests[0].items[0].progress=99
 ]){
  const bad=structuredClone(saved);corrupt(bad);let threw=false;
  try{checkSave(bad)}catch{threw=true}
  check(threw,'corrupted roll accepted')
 }
 const shown=tileHTML(one,true);
 check(!shown.includes(one.name)&&!shown.includes('legend'),'hidden grade leaked');
 const save=JSON.stringify(exSearchLuck);exSearchRestore(JSON.parse(save));
 openBox(boxes[0]);check(save===JSON.stringify(exSearchLuck),'restore reroll');
 exSearchLeave();check(exSearchLuck.credit===cfg.cap&&exSearchLuck.legend===cfg.legend,'abandoned lock lost');
 const b=material();openBox(b);const o=b.items[0];
 finish(b);
 const c=exSearchLuck.claims[o.id];check(c.shown&&c.held===cfg.cost[3]*(1-cfg.firstShare),'first debit');
 const half=c.held/2;
 exSearchPaid(o,1);check(c.held===half&&c.n===1,'partial stack');
 const available=exSearchLuck.credit;
 exSearchPaid(o,1);exSearchPaid(o,1);exSearchLeave();
 check(!exSearchLuck.claims[o.id]&&available===exSearchLuck.credit,'duplicate settlement');
 exSearchRestore();exSearchLuck.credit=12;exSearchLuck.epic=cfg.epic;
 const ep=material();openBox(ep);check(ep.items[0].grade>=2,'epic threshold missed');
 finish(ep);const ec=exSearchLuck.claims[ep.items[0].id],unused=ec.held,before=exSearchLuck.credit;
 exSearchLeave();check(exSearchLuck.credit===before+unused,'lost second debit not released');
 exSearchRestore();exSearchLuck.credit=12;exSearchLuck.legend=cfg.legend;
 const carry=material();openBox(carry);finish(carry);
 const single=exCargoSlice(carry.items[0],1),pending=exSearchLuck.claims[carry.items[0].id],original=pending.held;
 check(insert(single),'carry');
 const earned=exSearchLuck.credit;
 exSearchLeave(true);
 check(pending.held===original/2&&pending.n===1&&exSearchLuck.credit===earned+original/2,'cross-night reservation');
 const carriedCredit=exSearchLuck.credit;
 exSearchPaid(single,1);exSearchLeave();check(exSearchLuck.credit===carriedCredit,'mailed twice');
 exSearchRestore();exSearchLuck.legend=cfg.legend;
 const small=testBox('treasure',3);delete small.exSearch;
 const key=relicPools[0].find(k=>catalog[k][2]*catalog[k][3]===1);
 small.items=[loot(key)];exSearchPrepare(small,{purpose:'treasure'});openBox(small);finish(small);
 check(exSearchLuck.legend===cfg.legend,'ineligible shape reset the counter');
 exSearchRestore();
 for(let i=0;i<60;i++){
  const b=testBox('treasure',5);
  for(const o of b.items){exSearchLock(b,o);check(o.grade<4,'tier I mythic')}
 }
 worldTier=2;
 for(let i=0;i<60;i++){
  const b=testBox('treasure',5);for(const o of b.items)exSearchLock(b,o);
  check(b.items.some(o=>['material','relic'].includes(o.kind)&&o.grade===3),'missing royal guarantee')
 }
 const comparison=[];
 for(const w of [0,1,2]){
  const old=[0,0,0,0,0],next=old.slice(),count=12000;worldTier=w;exSearchRestore();
  for(let i=0;i<count;i++){
   const zone=i%9,box={x:0,y:0,size:4,items:[exSearchSeed('relic',4,zone)]};
   old[rollTier(4)]++;
   exSearchPrepare(box,{purpose:'treasure',zone});exSearchLock(box,box.items[0]);next[box.items[0].grade]++
  }
  check(next.every((n,g)=>Math.abs(n-old[g])<count*.025),'footprint shifted baseline');
  check(w?next[4]/count<boxRedCap(4):!next[4],'red cap');
  comparison.push({world:w+1,old,next})
 }
 for(const difficulty of [1,2]){
  mode=difficulty;
  for(const kind of Object.keys(cfg.pools).concat('corpse'))for(let n=0;n<15;n++){
   const b=testBox(kind,3+n%3);
   check(b.items.length>0,'empty '+kind);
   for(const item of b.items){
    exSearchLock(b,item);check(item.key!=='home','illegal scroll');
    check(!relicInfo[item.key]||item.grade===relicInfo[item.key][0],'relic grade mismatch');
    check(exSearchMatches(item.key,item),'footprint mismatch')
   }
  }
 }
 return {reserved:held.length,partial:true,crossNight:true,royal:60,worldI:60,comparison}
})
