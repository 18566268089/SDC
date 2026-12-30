// Isolated browser. Run in SDC-pages with playwright-core on NODE_PATH.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try {
 const root=resolve('docs'),origin='https://sdc-expedition-map.invalid',errors=[];
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 page.on('pageerror',err=>errors.push(err.stack));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const results=await page.evaluate(samples=>{
  let context='setup',n=0,trips=0,walked=0,teams=0,guards=0;
  const check=(ok,msg)=>{if(!ok)throw Error(context+' '+msg)};
  check(typeof exMapPrepare==='function'&&exCfg('map')?.sizes,'missing expedition map rules');
  const specs={small:[3,4,1,2],medium:[5,7,2,3],large:[9,9,4,4]};
  const click=cmd=>{
   const b=document.querySelector('#panel [data-do="'+cmd+'"]');
   check(b&&!b.disabled,'missing control '+cmd);b.click()
  };
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();
  modeChoice=0;unlockedWorldTier=worldTierChoice=0;
  exMapPrepare({size:'small',seed:330615,prefer:8,entryIndex:2});
  panel('gate');click('mode-1');click('exmap-open');
  check(el('panel').textContent.includes('禁用')&&el('panel').textContent.includes('尚缺'),'difficulty or missing crowns');
  click('exmap-theater-citadels');click('exmap-entry-1');
  const choice=exMapPreview();
  check(choice.zones.includes(4)&&choice.entryIndex===1,'entry click');
  click('exCargo-open');click('exCargo-back');
  check(exMapPreview().seed===choice.seed&&exMapPreview().entryIndex===choice.entryIndex,'order board changed preview');
  click('depart');
  check(!home&&route.exMap.mapId==='citadels'&&route.exMap.size==='large'&&range(route.entry,choice.entries[1])===0,'departure');
  panel('map');check(el('atlas')&&el('panel').textContent.includes('固定出口'),'field map');
  const clock=route.exMap.clock;step(1/60);check(route.exMap.clock===clock,'map failed to pause');leavePanel();
  // Re-run the old broken shoreline seed after the geometry fix.
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();modeChoice=1;
  exMapPrepare({size:'small',seed:330615,prefer:8,entryIndex:2});startExpedition();
  check(exMapConnected(route.exMap),'shoreline blocked a later event');
  const persisted=decodeProgress(JSON.stringify(snapshot()));restoreProgress(persisted);
  check(route.exMap?.seed===330615&&exMapConnected(route.exMap),'real restore');
  const bad=structuredClone(route);bad.exMap.exits=[];
  check(!exMapValidate(bad),'accepted absent exit');
  const badEnemy=structuredClone(enemies.find(e=>e.exPatrol));delete badEnemy.exPatrol.to;
  check(!exMapValidatePatrol([badEnemy]),'accepted invalid patrol');
  for(const [code,zone] of [['relic',1],['survey',3],['forge',2]]){
   Object.assign(trip.ex.cargo,{code,zone,bound:true});
   const follow=exMapPrepare({size:'small',seed:330615,prefer:4});
   check(follow.zones.includes(4)&&follow.zones.includes(zone)&&
    (code==='forge'?follow.bosses.includes(zone):code==='survey'?follow.survey.z===zone:follow.mural.z===zone),'next night lost '+code)
  }
  const flood=start=>{
   // Independent four-direction flood, with explicit edge bounds. No AI search limit.
   const {cols,free}=nav,from=navCell(start);
   const parents=new Int32Array(free.length).fill(-1),queue=[from];parents[from]=from;
   for(let h=0;h<queue.length;h++){
    const at=queue[h];
    for(const d of [1,-1,cols,-cols]){
     const j=at+d;if(!free[j]||parents[j]>=0||Math.abs(d)===1&&Math.floor(j/cols)!==Math.floor(at/cols))continue;
     parents[j]=at;queue.push(j)
    }
   }
   return {parents,from}
  };
  const trace=(m,actual)=>{
   const {parents,from}=flood(m.exits[0]);
   for(const a of [...m.entries,...m.exits,...m.sites,m.cargo,m.survey,m.mural,...enemies.filter(e=>e.boss),...events,...chests]){
    const i=navCell(a);
    check(i>=0&&parents[i]>=0&&safeFoot(a.x,a.y,7),'unreachable '+[a.kind,a.x,a.y]);
    if(a.z!=null)check(zoneAt(a.x,a.y)===a.z,'sector mismatch '+[a.kind,a.z,a.x,a.y,zoneAt(a.x,a.y)])
   }
   if(!actual)return;
   const unwind=a=>{const indices=[];for(let at=navCell(a);at!==from;at=parents[at])indices.push(at);return indices};
   const follow=(steps)=>{
    for(const j of steps){
     const q=navPoint(j),d=range(p,q);
     check(d<32,'walking blocked at '+[q.x,q.y,d]);
     for(let k=0;k<8&&range(p,q)>1;k++)move(p,dir(p,q),min(3,range(p,q)));
     check(range(p,q)<2,'cannot walk to '+[q.x,q.y]);walked++
    }
   };
   const old={x:p.x,y:p.y};
   for(const entry of m.entries){
    p.x=entry.x;p.y=entry.y;p.foot={x:p.x,y:p.y};
    const there=unwind(entry),back=unwind(m.survey);
    while(there.length&&back.length&&there.at(-1)===back.at(-1)){there.pop();back.pop()}
    const junction=there.length?parents[there.at(-1)]:navCell(entry);
    follow([...there,junction,...back.reverse(),...unwind(m.survey).slice(1),from]);trips++
   }
   Object.assign(p,old);p.foot=old
  };
  for(let k=0;k<samples;k++)for(const size of Object.keys(specs))for(let d=0;d<3;d++)for(let wt=0;wt<3;wt++){
   const t=330341+n++,prefer=[3,4,1,5,8,0,2,6,7][(n-1)%9],entryIndex=(wt+d)%3;
   context=[size,d,wt,t,prefer].join('/');
   let state=t;Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   init();pendingStoryQueue=[];dialogueState=null;modeChoice=d;worldTierChoice=wt;unlockedWorldTier=2;
   exMapPrepare(n===1?{sample:true}:{size,prefer,seed:t,entryIndex});
   const before=exMapPreview(),zones=before.zones.join();
   check(exMapPreview().zones.join()===zones,'preview changed');
   startExpedition();
   const m=route.exMap,[lo,hi,k0,k1]=specs[size];
   check(exMapValidate(route)&&exMapValidatePatrol(enemies),'invalid new layout');
   check(m.size===size&&worldTier===wt&&mode===d,'wrong scale/difficulty/tier');
   check(m.zones.join()===zones&&m.zones.includes(prefer)&&m.zones.length>=lo&&m.zones.length<=hi&&new Set(m.zones).size===m.zones.length,'preference');
   check(m.bosses.length>=k0&&m.bosses.length<=k1&&m.bosses.every(z=>m.zones.includes(z)&&expedition.zones[z][4]),'king seats');
   check(enemies.filter(e=>e.boss).map(e=>e.zone).sort().join()===m.bosses.slice().sort().join(),'boss instances');
   check(m.entries.length===3&&range(p,m.entries[entryIndex])<1&&m.exits.length>=1&&m.exits.every(a=>range(a,p)>expedition.entryClearance),'exits');
   check(m.deposits.includes(m.cargo.z)&&m.sites.some(x=>x.kind==='medical')&&m.sites.some(x=>x.kind==='key')&&m.sites.some(x=>x.kind==='locked'),'sites');
   check(events.some(e=>e.kind==='rift')&&events.some(e=>e.kind==='spring')&&events.some(e=>e.kind==='peddler'),'events');
   const unique=new Set();
   for(const e of enemies){
    check(range(e,p)>=expedition.entryClearance,'spawn safety');
    if(e.squadId!=null)unique.add(e.squadId);
    if(e.exPatrol)check(zoneAt(e.exPatrol.to.x,e.exPatrol.to.y)===e.zone,'cross-area patrol');
    if(e.exRole==='guard')guards++
   }
   check(unique.size&&enemies.some(e=>e.exPatrol),'patrol team missing');teams+=unique.size;
   trace(m,n===1||d===1&&wt===0&&k===0);
   if(n===1){
    const e=enemies.find(q=>q.exPatrol),old={x:e.x,y:e.y};
    for(let i=0;i<180;i++)enemyStep(e,1/60);
    check(range(e,old)>5,'patrol frozen');
    const times=exCfg('map').sizes[m.size].stages;let then=0;
    for(const [i,seconds] of times.entries()){exMapTick(seconds-then+.001);then=seconds;check(m.stage===i+1,'phase '+i)}
    const count=events.length,units=enemies.length;
    exMapTick(times.at(-1));check(phase==='play'&&m.stage===3&&events.length===count&&enemies.length===units&&enemies.some(o=>o.exMapMoon),'blood moon repeated');
    const oldNav=nav.free.slice(),oldPatrol=JSON.stringify(e.exPatrol),oldEvents=JSON.stringify(events);
    restoreProgress(decodeProgress(JSON.stringify(snapshot())));
    check(nav.free.every((v,i)=>v===oldNav[i]),'cache altered navigation after restore');
    check(JSON.stringify(enemies[e.id].exPatrol)===oldPatrol&&JSON.stringify(events)===oldEvents&&route.exMap.stage===3,'restore re-rolled an event or patrol')
   }
  }
  // A separate run through the actual movement and combat loop. Use only the
  // left stick and interaction buttons; leave enemies, health and drops intact.
  const returns=[];
  for(let d=0;d<3;d++){
   context='survey/play/'+d;
   let state=330341;Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();modeChoice=d;
   exMapPrepare({sample:true,entryIndex:2});panel('gate');
   click('exCargo-open');click('ugOrder-survey');click('exCargo-order-survey');click('exCargo-back');click('depart');
   const m=route.exMap;
   const travel=q=>{
    const {from,parents}=flood(p),path=[];
    for(let j=navCell(q);j!==from;j=parents[j]){check(j>=0,'blocked');path.push(navPoint(j))}
    let frames=0;
    while(!home&&!modal&&path.length&&range(q,p)>=45&&++frames<2500){
     while(path.length&&range(p,path.at(-1))<15)path.pop();
     const a=dir(p,path.at(-1)||q);stick.x=Math.cos(a);stick.y=Math.sin(a);step(1/60)
    }
    stick.x=0;stick.y=0;
    check(!home&&!modal&&range(q,p)<50,'failed to reach '+q.kind)
   };
   travel(m.survey);useNearby();click('ev-survey');check(trip.ex.cargo.survey,'missing survey record');
   travel(m.exits[0]);useNearby();for(let f=0;f<500&&!modal&&!home;f++)step(1/60);
   check(modal==='exDock'&&p.hp>0&&!trip.kills,'failed to extract without combat');
   returns.push({difficulty:d,hitPoints:p.hp,seconds:round(m.clock)});click('ex-home');
   check(home&&exProfile.last?.result==='extract'&&exProfile.cargo.pending?.code==='survey','survey reward')
  }
  return {generated:n,candidateEntries:n*3,walkedTrips:trips,walkedNavigationCells:walked,teams,guards,returns}
 },Number(process.env.SDC_MAP_SAMPLES||1));
 assert.deepEqual(errors,[]);
 console.log('expedition map',results)
} finally {await browser.close()}
