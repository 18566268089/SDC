// Playable routes, using real stick input, action commands, collisions, enemy
// updates, interactions and exit countdowns. The pilot knows the layout and
// can read enemy positions. This does not measure human navigation or balance.
import assert from 'node:assert/strict';
import {isolated} from './expedition-fixture.mjs';

const results=[];
await isolated(async page=>{
 for(const [form,size,first] of [['river','small',340620],['lake','medium',340640],['canyon','large',340660],['wild','medium',340680]]){
  for(const hunt of [false,true]){
   const test=await page.evaluate(({form,size,first,hunt})=>{
    const seedRandom=value=>{
     let n=value;
     Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
    };
    const reset=()=>{
     seedRandom(340610);
     init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
     modeChoice=0;unlockedWorldTier=worldTierChoice=0
    };
    reset();
    const candidates=[];
    const options={form,size,prefer:7,bonus:false};
    // Decide routes from the plan. Keep all failed field attempts, even if
    // another candidate makes the same objective reachable.
    for(let seed=first;seed<first+12;seed++){
     const m=exMapPrepare({...options,seed});
     const targets=hunt?m.areas.filter(a=>m.bosses.includes(a.z)):
      m.sites.filter(q=>['key','loose'].includes(q.kind)&&!q.secret);
     let best;
     for(const [index,e] of m.entries.entries())for(const [exit,x] of m.exits.entries())for(const target of targets){
      const cost=range(e,target)+(hunt?range(target,x):range(target,m.survey)+range(m.survey,x));
      if(!best||cost<best.cost)best={index,exit,seed,cost,z:target.z,tag:target.tag}
     }
     if(best)candidates.push(best)
    }
    candidates.sort((a,b)=>a.cost-b.cost);
    const walk=target=>{
     const {cols,free}=nav,from=navCell(p),to=navCell(target);
     const queue=[from],seen=new Int32Array(free.length).fill(-1);
     seen[from]=from;
     for(let k=0;k<queue.length&&seen[to]===-1;k++){
      const i=queue[k];
      for(const j of [i-1,i+1,i-cols,i+cols]){
       if(!free[j]||seen[j]!==-1||Math.abs(i-j)===1&&Math.floor(i/cols)!==Math.floor(j/cols))continue;
       seen[j]=i;queue.push(j)
      }
     }
     ensure(from>=0&&to>=0&&seen[to]!==-1,'unreachable target');
     const path=[];
     for(let i=to;i!==from;i=seen[i])path.push(navPoint(i));
     let frames=0;
     while(!home&&!modal&&range(p,target)>11&&frames++<2200){
      while(path.length&&range(p,path.at(-1))<10)path.pop();
      const a=dir(p,path.at(-1)||target);
      stick.x=Math.cos(a);stick.y=Math.sin(a);step(1/60)
     }
     stick.x=stick.y=0;step(1/60);
     ensure(!home&&!modal&&p.hp>0&&range(p,target)<=14,'walk failed '+JSON.stringify([target.x,target.y,p.x,p.y,modal,p.hp]))
    };
    const attempts=[];
    for(const routeChoice of candidates.slice(0,4)){
     const {seed,index,exit,z,tag}=routeChoice;
     const run={seed,index,exit,z};
     attempts.push(run);
     reset();
     // Use a reproducible test loadout for the hunter. Only ordinary loot
     // generation, inventory placement and equip APIs are used.
     if(hunt)for(const key of ['sword','mail','ring','boots','gloves','helm']){
      const o=loot(key,4,1,2);
      ensure(insert(o)&&equip(o),'cannot prepare '+key)
     }
     seedRandom(seed);
     exMapPrepare({...options,seed,entryIndex:index});
     panel('gate');
     if(!hunt){commandClick('exCargo-open');commandClick('ugOrder-survey');commandClick('exCargo-order-survey');commandClick('exCargo-back')}
     commandClick('depart');begin();
     const m=route.exMap;
     ensure(!gmMode&&exActive()&&mode===0&&m.version===3&&m.size===size&&m.form===form&&m.seed===seed&&m.entryIndex===index,'wrong deployment');
     ensure(range(p,m.entries[index])<1,'wrong entry');
     run.startHp=p.hp;
     try{
      if(hunt){
       const boss=enemies.find(e=>e.exSeat===z);
       ensure(boss?.alive,'missing king');
       run.king=boss.type;run.kingHp=boss.hp;
       run.loadout=p.gear.map(o=>[o.key,o.grade,o.tier]);
       run.phase='approach';
       walk(m.areas.find(a=>a.z===z));
       run.phase='fight';
       for(let i=0;i<3000&&boss.alive&&!home;i++){
        if(modal==='reward')choose(0);
        if(modal)break;
        const a=dir(p,boss),advance=range(p,boss)>38?1:0;
        stick.x=Math.cos(a)*advance;stick.y=Math.sin(a)*advance;
        if(i%6===0){
         if(p.hp<stat('hp')*.57)press('potion');
         const skill=['star','wheel','dash'].find(k=>!p.cd[k]);
         press(skill||'light')
        }
        step(1/60)
       }
       stick.x=stick.y=0;
       if(modal==='reward')choose(0);
       run.kingRemaining=boss.hp;
       ensure(!boss.alive&&boss.hp<=0&&boss.exClaimed&&trip.ex.seals===1,'king still alive or no seal');
       for(let i=0;i<30&&!modal;i++)step(1/60);
       if(modal==='reward')choose(0)
      }else{
       run.phase='supply';
       const box=chests.find(b=>b.exPlace===tag),count=box.items.length;
       const survey=events.find(e=>e.kind==='survey');
       run.supply=[tag,box.x,box.y];run.survey=[survey.z,survey.x,survey.y];
       walk(box);updateRadar();
       if(exSearchNear(survey)&&exSearchNear(box)&&range(p,box)<range(p,survey)){
        run.overlap={cacheDistance:range(p,box),eventDistance:range(p,survey),radius:expedition.chestRange};
        ensure(visibleChest===box&&!visibleEvent,'survey took priority over closer cache')
       }
       useNearby();
       if(exSearchState===box){
        for(let i=0;i<400&&!box.revealed&&exSearchState;i++)step(1/60);
        ensure(box.revealed&&exSearchState,'supply interrupted');
        el('exScanAll').click()
       }
       run.loot=count-box.items.length;
       ensure(run.loot>0&&!modal&&!survey.used&&!exCargoProgress().done,'did not take supply first');
       run.phase='survey';
       walk(survey);useNearby();commandClick('ev-survey');
       ensure(exCargoProgress().done&&!exProfile.cargo.pending,'survey incomplete')
      }
      run.phase='exit';
      walk(m.exits[exit]);useNearby();
      ensure(trip.ex.exit?.kind==='fixed','wrong exit');
      for(let i=0;i<400&&!modal&&!home;i++)step(1/60);
      ensure(modal==='exDock'&&p.hp>0,'exit countdown failed');
      run.seals=trip.ex.seals;run.hp=p.hp;run.kills=trip.kills;
      ensure(hunt?run.seals===1:!run.seals&&!kills&&!trip.kills,'wrong seal or kill count');
      run.seconds=Math.round(m.clock*10)/10;
      commandClick('ex-home');
      ensure(home&&exProfile.last?.result==='extract'&&(hunt||exProfile.cargo.pending?.code==='survey'),'extraction not credited');
      run.phase='done';break
     }catch(err){
      Object.assign(run,{error:err.message,hp:p.hp,modal,kills,seconds:Math.round(m.clock*10)/10})
     }
    }
    return {form,size,objective:hunt?'hunt':'survey',attempts}
   },{form,size,first,hunt});
   results.push(test)
  }
 }
});
console.log(JSON.stringify(results,null,2));
assert.equal(results.length,8);
for(const test of results)assert.equal(test.attempts.at(-1)?.phase,'done',test.form+' '+test.objective);
const overlap=results.find(t=>t.form==='lake'&&t.objective==='survey').attempts.find(a=>a.seed===340646);
assert(overlap?.overlap&&overlap.loot===1&&overlap.phase==='done','lake overlap regression was not exercised');
