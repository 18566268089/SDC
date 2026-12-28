// node scripts/check-expedition-travel.mjs --unit uses only synthetic navigation
// grids. Omit --unit for isolated real-world generation, travel and save checks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const code=readFileSync('docs/expedition/travel.js','utf8');
function scene(cols,rows){
 const cell=(x,y)=>y*cols+x;
 const nav={cols,rows,free:new Uint8Array(cols*rows).fill(1)};
 const depth=.63,navPoint=i=>({x:(i%cols)*11+5,y:Math.floor(i/cols)*7+3});
 const at=(x,y=0)=>navPoint(cell(x,y));
 const toCell=q=>cell(Math.floor(q.x/11),Math.floor(q.y/7));
 const rate=new Float64Array(cols*rows).fill(1);
 const m={version:3,size:'small',entries:[at(0)],entryIndex:0,exits:[at(cols-1)],sites:[],discoveries:[]};
 const core={exitRadius:0},expedition={chestRange:22},settings={travel:{enforce:false,small:{out:33,back:33}}};
 let rateCalls=0;
 const api={nav,depth,navPoint,navCell:toCell,expedition,MINY:0,p:at(0),mode:1,
  range:(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/depth),terrainRate:q=>{rateCalls++;return rate[toCell(q)]},
  route:{exMap:m,entry:m.entries[0]},exCfg:key=>key==='map'?settings:core,exWorldReach:()=>true,
  bankSize:1,dry:v=>v===0};
 runInNewContext(code,api,{filename:'travel.js'});
 return {api,m,nav,at,cell,rate,core,calls:()=>rateCalls}
}
{
 const {api,m,at,core}=scene(11,1);
 m.sites=[{...at(5),rich:true,kind:'production'}];
 const audit=limits=>api.exTravelAudit(m,limits);
 // The minimum outbound and minimum return are both 33, at opposite ends
 // of the usable range. There is no single stand satisfying both.
 let result=audit({out:33,back:33,enforce:true});
 assert(result.ok&&!result.violations.length);
 assert.equal(result.pairs[0].total,110);
 // Both limits are inclusive, including stands that are not the cheapest
 // individually for the return journey.
 result=audit({out:33,back:77,enforce:true});
 assert(!result.ok);
 const pair=result.violations[0];
 assert.equal(pair.stand.x,at(3).x);assert.equal(pair.out,33);assert.equal(pair.back,77);
 assert.equal(pair.exit.kind,'fixed');
 assert.equal(pair.outPath.at(-1).x,pair.backPath[0].x);
 assert.equal(pair.outPath.at(-1).y,pair.backPath[0].y);
 api.mode=0;
 result=audit();
 assert(result.ok&&result.violations.length===1,'report-only configuration should not reject');
 assert.equal(result.violations[0].exit.kind,'entry');
 assert(!audit({enforce:true,out:33,back:33}).ok);
 api.mode=2;
 assert(audit({out:33,back:33,enforce:true}).ok);
 // A wall blocks the only violating stand. The interaction centre alone
 // cannot satisfy the threshold; neither can a stand behind the wall.
 api.exWorldReach=(q,target)=>target.x!==at(5).x||q.x!==at(3).x;
 assert(audit({out:33,back:77,enforce:true}).ok);
 api.exWorldReach=()=>true;core.exitRadius=11;
 assert(!audit({out:33,back:66,enforce:true}).ok,'count the edge of the exit circle');
 m.sites.push(...['medical','key','loose','corpse'].map(kind=>({...at(2),kind,rich:true})),{...at(2),kind:'military',rich:false});
 assert.equal(audit({out:1e6,back:1e6,enforce:true}).violations.length,1);
}
{
 const {m,api,at,cell,nav,calls}=scene(12,10);
 m.exits=[at(5,0),at(0,8)];
 // A deep river at column 3 with only a southern crossing. The farther
 // exit on this bank wins until the north bridge is opened.
 for(let y=0;y<9;y++)nav.free[cell(3,y)]=0;
 let result=api.exTravelExit(m);
 assert.equal(result.x,at(0).x);
 assert(Math.abs(result.cost-56/api.depth)<1e-6);
 const count=calls();api.p=at(1);
 assert.equal(api.exTravelExit(m).x,result.x);assert.equal(calls(),count,'unnecessary graph rebuild');
 nav.free=nav.free.slice();nav.free[cell(3,0)]=1;
 result=api.exTravelExit(m);assert.equal(result.cost,44);
 api.mode=0;assert.equal(api.exTravelExit(m).kind,'entry');
 api.mode=2;assert.equal(api.exTravelExit(m).kind,'fixed');
}
{
 const {api,m,at,cell,nav,rate}=scene(9,1);
 m.entries=[at(0),at(4)];m.entryIndex=0;
 m.exits=[at(1),at(8)];api.mode=0;api.p=at(4);
 assert.equal(api.exTravelExit(m).kind,'fixed','another spawn became an exit');
 for(let i=0;i<4;i++)rate[i]=.5;
 nav.free=nav.free.slice();
 assert.equal(api.exTravelExit(m).x,at(8).x,'ignored slow ground');
 for(let i=0;i<4;i++)rate[i]=2;
 nav.free=nav.free.slice();
 assert.equal(api.exTravelExit(m).x,at(1).x,'ignored quick road');
 nav.free=nav.free.slice();nav.free[cell(3,0)]=nav.free[cell(5,0)]=0;
 assert.equal(api.exTravelExit(m),null,'unreachable exits must not get a fake distance');
}
{
 const {api,m,at,nav}=scene(2,2);
 nav.free[1]=nav.free[2]=0;m.exits=[at(1,1)];
 assert.equal(api.exTravelExit(m),null,'walked diagonally between touching walls');
}
{
 const {api,m,at}=scene(10,1);
 m.exits=[at(0),at(9)];api.p=at(4);
 const cols=110,floorMap=new Uint8Array(cols*7);
 for(let i=0;i<7;i++)floorMap[i*cols+at(2).x]=1;
 api.exLandSurface=()=>({cols,floorMap});
 // The synthetic mask models a point per cell, with no space for a hero footprint.
 api.exLandLane=(mask,stride,x,y)=>mask[y*stride+x]===0;
 m.bonus={kind:'tunnel'};
 assert.equal(api.exTravelExit(m).x,at(9).x,'undiscovered shortcut leaked');
 m.discoveries.push('tunnel');
 assert.equal(api.exTravelExit(m).x,at(0).x,'discovery failed to invalidate route cache');
}
console.log('travel unit: same stand, inclusive thresholds, exits, weighted detours, corners, hidden shortcuts and cache');

if(!process.argv.includes('--unit')){
 const {isolated}=await import('./expedition-fixture.mjs');
 await isolated(async page=>{
  const summary=await page.evaluate(()=>{
   const prepare=(form,size,d,entryIndex)=>{
    init();leavePanel();pendingStoryQueue=[];dialogueState=null;resetInput();
    modeChoice=d;unlockedWorldTier=worldTierChoice=0;
    exMapPrepare({form,size,seed:340610,bonus:true,prefer:7,entryIndex});
   };
   const start=(form,size,d,entryIndex)=>{
    prepare(form,size,d,entryIndex);
    startExpedition();
    const m=route?.exMap;
    ensure(exActive()&&m?.version===3&&m.form===form&&m.size===size&&mode===d&&m.entryIndex===entryIndex,
     'unexpected start '+[form,size,d,entryIndex]);
    return m
   };
   const same=(a,b)=>range(a,b)<.001;
   let total=0,steps=0,near=0,largest=0;
   const walk=(path,outbound)=>{
    const actor={...path[0],r:p.r,foot:{...path[0]}};
    let cost=0;
    for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],d=range(a,b);
     cost+=outbound&&i===1?d/terrainRate(a):.5*d*(1/terrainRate(a)+1/terrainRate(b));
     move(actor,dir(actor,b),range(actor,b));
     ensure(same(actor,b),'blocked path '+JSON.stringify({a,b,actor}));
     steps++
    }
    return cost
   };
   const detour=m=>{
    // Actual baked river, actual bridges, two candidate extraction circles.
    const y=(m.passes[0].y+m.passes[1].y)/2,[l,r]=exLandBank(m.land,y);
    const point=x=>navPoint(navCell({x,y})),q=point(l-55),east=point(r+55),west=point(q.x-range(q,east)-64);
    ensure(range(q,east)<range(q,west),'incorrect detour fixture');
    visit(q);
    const both=exTravelExit({...m,exits:[east,west]}),across=exTravelExit({...m,exits:[east]});
    ensure(same(both,west)&&both.cost<across.cost,'nearest marker ignored the river');
    return {across:Math.round(across.cost),sameBank:Math.round(both.cost)}
   };
   let river;
   for(const form of ['river','lake','canyon','wild'])for(const [d,size] of ['small','medium','large'].entries()){
    const m=start(form,size,d,d),core=m.sites.filter(q=>q.rich&&!['medical','loose','corpse','key'].includes(q.kind));
    const began=performance.now(),report=exTravelAudit(m);
    largest=Math.max(largest,performance.now()-began);
    ensure(report.ok&&!report.limits.enforce&&!report.unreachable.length,'real world failed audit '+[form,size]);
    ensure(report.pairs.length===m.entries.length*core.length&&core.length>0,'incomplete core set '+[form,size]);
    near+=report.violations.length;
    const strict=exTravelAudit(m,{out:1e6,back:1e6,enforce:true});
    ensure(!strict.ok&&strict.violations.length===report.pairs.length,'forced near exit not rejected');
    for(const v of strict.violations){
     const site=m.sites[v.site],entry=m.entries[v.entry],end=v.backPath.at(-1);
     ensure(same(v.outPath[0],entry)&&same(v.outPath.at(-1),v.stand)&&same(v.backPath[0],v.stand),'mismatched stand');
     ensure(range(v.stand,site)<=expedition.chestRange&&exWorldReach(v.stand,site,m),'cannot search from stand');
     ensure(v.exit.kind==='entry'?!mode&&same(entry,v.exit):m.exits.some(q=>same(q,v.exit)),'invalid exit');
     ensure(range(end,v.exit)<=exCfg('core').exitRadius&&exWorldReach(end,v.exit,m),'outside exit circle');
     ensure(Math.abs(walk(v.outPath,true)-v.out)<.001&&Math.abs(walk(v.backPath,false)-v.back)<.001,'wrong travel cost');
     total++
    }
    visit(m.entries[m.entryIndex]);
    const startExit=exTravelExit(m);
    ensure(mode?startExit.kind==='fixed':startExit.kind==='entry'&&startExit.cost===0,'wrong difficulty at spawn');
    const fixed=m.exits[0];visit(fixed);
    ensure(exTravelExit(m).cost===0&&same(exTravelExit(m),fixed),'not at exit');
    if(form==='river'&&size==='medium')river=detour(m);
    if(form==='lake'&&size==='medium'){
     ensure(m.bonus?.kind==='island','missing lake island');
     visit(m.bonus);
     ensure(Number.isFinite(exTravelExit(m)?.cost),'player stranded on island');
    }
    if(form==='canyon'&&size==='medium'){
     ensure(m.bonus?.kind==='tunnel','missing tunnel');
     visit(m.entries[m.entryIndex]);
     const before=exTravelExit(m);
     ensure(before.estimated,'missing undiscovered tunnel mask');
     restoreProgress(replay());
     const restored=route.exMap,after=exTravelExit(restored);
     ensure(same(before,after)&&Math.abs(before.cost-after.cost)<.001&&after.estimated,'changed route on load');
     restored.discoveries.push('tunnel');
     const revealed=exTravelExit(restored);
     ensure(!revealed.estimated&&revealed.cost<=after.cost+.001,'tunnel reveal increased cost')
    }
   }
   // Raise only the medium thresholds in this isolated page. Exercise the
   // actual departure guard and compare the whole restored camp, minus time.
   prepare('river','medium',1,0);
   const rules=exCfg('map').travel,original=rules.medium,old=rules.enforce;
   const camp=()=>{const {time,...state}=replay();return JSON.stringify(state)};
   const before=camp();
   try{
    rules.enforce=true;rules.medium={out:1e6,back:1e6};
    ensure(startExpedition()===false&&home&&!exActive()&&before===camp(),'strict rejection changed camp');
   }finally{
    rules.enforce=old;rules.medium=original
   }
   ensure(startExpedition()&&exActive(),'valid departure failed after correction');
   return {maps:12,pairs:total,steps,near,river,rollback:true,slowestAuditMs:Math.round(largest)}
  });
  console.log('travel live',summary)
 })
}
