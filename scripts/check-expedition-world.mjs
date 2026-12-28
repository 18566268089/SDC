// Uses a new browser profile. Single rare-feature cases are forced only here.
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

await isolated(async page=>{
 const summary=await page.evaluate(()=>{
  const json=JSON.stringify;
  const reset=()=>{init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true};
  const formCounts={},preferCounts=Array(9).fill(0);
  const matrix={maps:0,entryChecks:0,restores:0,maxSave:0,paid:0,discoveries:[],formCounts,preferCounts};
  const fields=['areas','sites','entries','land','passes','deposits','special','scouts','plots','bonus','outpost','order'];
  const layout=m=>json(fields.map(k=>m[k]));
  const bad=(source,mutate)=>{
   const s=structuredClone(source);mutate(s);
   let rejected=false;
   try{decodeProgress(json(s))}catch{rejected=true}
   ensure(rejected,'corrupt save accepted')
  };
  // Run the paid path only against the isolated balance override. An explicit
  // destination and a successful local write must both precede a purchase.
  reset();
  const d=exCfg('map').discoveries;
  ensure(!d.paid&&d.price===0,'unapproved payment enabled');
  modeChoice=2;
  const first=exMapPrepare({form:'lake',size:'large',bonus:true,seed:340727});
  panel('gate');commandClick('exmap-open');
  ensure(!el('panel').querySelector('[data-do^="exmap-intel-"]'),'unexpected paid UI');
  const unknown=first.zones.filter(z=>!exMapIntelligence(first,z).known);
  const [a,b]=unknown,gold=campGold(),cost=Econ.active?3000:3;
  ensure(!exIntelBuy(first,a)&&gold>cost,'unexpected payment');
  d.paid=true;d.price=3;panel('gate');
  commandClick('exmap-intel-'+a);
  ensure(exMapIntelligence(first,a).known&&campGold()===gold-cost&&!exIntelBuy(first,a),'paid reveal or duplicate charge');
  commandClick('exmap-entry-2');
  ensure(first.entryIndex===2&&exMapIntelligence(first,a).known&&gold-campGold()===cost,'entry charged twice');
  const storage=Storage.prototype.setItem,raw=localStorage.getItem(SAVE_KEY);
  try{
   Storage.prototype.setItem=function(key,val){if(key===SAVE_KEY)throw Error('quota');return storage.call(this,key,val)};
   ensure(!exIntelBuy(first,b),'failed write became purchase')
  }finally{Storage.prototype.setItem=storage}
  const again=exMapPreview();
  ensure(localStorage.getItem(SAVE_KEY)===raw&&campGold()===gold-cost&&exMapIntelligence(again,a).known&&!exMapIntelligence(again,b).known,'non-atomic payment');
  ensure(!exIntelBuy(again,a),'reload repeated charge');
  matrix.paid=gold-campGold();d.paid=false;d.price=0;
  reset();
  // An opening on the other side of an exterior wall must remain unreachable.
  for(const form of exForms)for(const size of ['small','medium','large']){
   const row=form+'-'+size;
   formCounts[row]=0;
   for(let difficulty=0;difficulty<3;difficulty++)for(let wt=0;wt<3;wt++){
    const seed=340710+matrix.maps,prefer=(wt+difficulty*3)%9,idx=(difficulty+wt)%3;
    const opts={form,size,seed,prefer,bonus:difficulty!==1};
    reset();modeChoice=difficulty;unlockedWorldTier=worldTierChoice=wt;
    const before=exMapPrepare(opts),sketch=exMapSketch(before);
    const off=exMapPrepare({...opts,bonus:false});
    ensure(!off.bonus&&!off.outpost&&off.sites.length===before.sites.length&&exMapSketch(off)===sketch,'bonus leaked or changed budget '+row);
    const m=exMapPrepare(opts);
    ensure(m.zones.includes(prefer)&&m.form===form&&m.version===3&&layout(m)===layout(before),'repeated plan '+row);
    if(opts.bonus&&form!=='river')ensure(m.bonus&&(!m.outpost||form==='canyon'),'missing optional feature');
    if(!opts.bonus)ensure(!m.bonus&&!m.outpost,'unexpected feature');
    const spec=exCfg('map').sizes[size];
    ensure(m.exits.length===spec.exits&&m.special.filter(q=>q.kind==='rift').length===spec.rifts&&m.deposits.length===spec.rich,'wrong quota');
    for(const z of m.deposits)ensure(m.sites.some(q=>q.z===z&&q.rich&&q.size===5&&!['corpse','locked'].includes(q.kind)),'no real rich source');
    const prev=layout(m);
    for(let j=0;j<3;j++){
     const index=(idx+1+j)%3;
     m.entryIndex=exProfile.map.entryIndex=index;
     const r=exLandRoute(m);
     ensure(range(r.entry,m.entries[index])<1&&layout(m)===prev,'entrance changed the layout');
    }
    ensure(startExpedition()&&exActive()&&mode===difficulty&&worldTier===wt&&route.exMap===m,'departure '+row+' '+seed);
    ensure(chests.every(b=>b.items.length>0),'empty initial container');
    const {cols,free}=nav;
    const seen=new Set(),todo=[navCell(m.exits[0])];
    for(let h=0;h<todo.length;h++){
     const i=todo[h];
     if(seen.has(i))continue;
     seen.add(i);
     for(const j of [i-1,i+1,i-cols,i+cols])if(free[j]&&!seen.has(j)&&Math.abs(j%cols-i%cols)<=1)todo.push(j)
    }
    for(const [i,o] of m.entries.entries()){
     ensure(seen.has(navCell(o))&&safeFoot(o.x,o.y,12)&&enemies.every(q=>range(q,o)>=expedition.entryClearance),'unsafe entry '+seed+' '+i);
     visit(o);const active=exExitAt();
     ensure((i===idx&&!mode)?active?.kind==='entry':!active,'incorrect extraction permission');
     matrix.entryChecks++
    }
    for(const o of [...m.exits,...m.areas,...chests,...events,...m.plots.doors,...m.scouts]){
     ensure(seen.has(navCell(o))&&safeFoot(o.x,o.y,7),'bad goal '+seed+' '+json([o.x,o.y]))
    }
    for(const e of enemies.filter(e=>e.exPatrol)){
     const q=e.exPatrol.to;
     ensure(e.zone===zoneAt(q.x,q.y)&&lineClear(e.home,q),'bad patrol '+seed)
    }
    if(!wt){
     const s=m.scouts[0];
     visit(s);exWorldScout(m);exWorldScout(m);
     ensure(m.scanned.filter(z=>z===s.z).length===1&&m.intel.length===1&&exMapIntelligence(m,m.intel[0],true).known,'missing field intel');
     for(const q of [m.outpost,m.bonus].filter(Boolean)){
      ensure(!m.discoveries.includes(q.kind)&&!exMapTargets().some(o=>o.kind===q.kind),'premature reveal');
      visit(q);exWorldScout(m);exWorldScout(m);
      ensure(m.discoveries.filter(v=>v===q.kind).length===1,'one-shot reveal');
      if(!matrix.discoveries.includes(q.kind))matrix.discoveries.push(q.kind)
     }
    }
    visit(m.exits[0]);ensure(exExitAt()?.kind==='fixed','fixed exit missing');
    exMapTick(spec.stages[2]+1);exMapTick(3);
    ensure(m.stage===3&&events.filter(q=>q.exMapMoon).length===1,'duplicate blood moon');
    const save=snapshot(),raw=json(save);
    matrix.maxSave=Math.max(matrix.maxSave,new TextEncoder().encode(raw).length);
    if(!difficulty&&!wt){
     bad(save,s=>s.level.route.exMap.exits.pop());
     bad(save,s=>s.level.route.exMap.passes[0].left+=25);
     bad(save,s=>s.level.route.exMap.plots.walls.pop());
     bad(save,s=>s.level.chests[0].exPlace='invalid');
     bad(save,s=>s.level.events[0].x++);
     bad(save,s=>s.level.route.exMap.input.world.center=1e12)
    }
    const archived=JSON.stringify([m.intel,m.discoveries,events,enemies.map(e=>e.exPatrol)]);
    restoreProgress(decodeProgress(raw));
    const loaded=route.exMap;
    ensure(JSON.stringify([loaded.intel,loaded.discoveries,events,enemies.map(e=>e.exPatrol)])===archived&&
      free.every((x,i)=>x===nav.free[i]),'reload changed field '+seed);
    matrix.restores++;matrix.maps++;formCounts[row]++;preferCounts[prefer]++
   }
  }
  return matrix
 });
 assert.equal(summary.entryChecks,324);assert.equal(summary.maps,108);assert.equal(summary.restores,108);
 assert.equal(summary.discoveries.length,4);
 console.log('M3–M5 generation and saves',summary)
});
