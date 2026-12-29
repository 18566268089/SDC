// Exercise both real 3408 and the current beta, in disposable browser contexts.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';
for(const history of [true,false])for(const touch of [false,true])await economyTest(async page=>{
 console.log(history?'3408':'beta');
 assert.equal(await page.evaluate(()=>snapshot().version),history?29:31);

  const result=await page.evaluate(samples=>{
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   let state=712;
   Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   // Compare legacy layouts under both economic rules. The v3 run below uses current map generation.
   init();exLegacy=true;pendingStoryQueue=[];dialogueState=null;
   check(!relicDistrictGuide(),'camp shows a route');
   startExpedition();
   check(J.localWeight===3&&J.localRelicWeight===6,'shared loot weight changed');
   check(relicPools.flat().filter(k=>province.has(k)).length===(SAVE_VERSION===31?47:48),'district coverage');
   // Enumerate the two draws exactly, including a district with ID zero and no district.
   for(const z of [...expedition.zones.keys(),undefined])for(const pool of relicPools){
    const n=pool.length,l=pool.filter(k=>z!=null&&province.get(k)===z).length,total=n+5*l;
    const bins=n*max(1,l),count=new Map(pool.map(k=>[k,0]));
    for(let i=0;i<total;i++)for(let j=0;j<bins;j++){
     const k=pickLocalRelic(pool,z,(i+.5)/total,(j+.5)/bins);
     count.set(k,count.get(k)+1)
    }
    for(const [k,hits] of count)check(hits===bins*(z!=null&&province.get(k)===z?6:1),'wrong weight '+k+' @ '+z)
   }
   function spin(seed,key){
    // addProp consumes the terrain PRNG on cache misses. Start each side cold.
    _propCache.clear();state=seed;serial=700;relicTrack=key;startExpedition();
    return {state,route:route.terrainSeed,props:route.propSeed,
     actors:JSON.stringify(enemies.map(e=>[e.type,e.x,e.y])),events:JSON.stringify(events),
     boxes:structuredClone(chests),local:chests.some(b=>b.kind==='chest'&&zoneAt(b.x,b.y)===1)}
   }
   const summary={samples,base:0,tracked:0,relocated:0};
   for(let j=0;j<samples;j++){
    const seed=81+j*103,base=spin(seed,null),tracked=spin(seed,'gateTag');
    summary.base+=+base.local;summary.tracked+=+tracked.local;
    for(const key of ['state','route','props','actors','events'])check(base[key]===tracked[key],'changed '+key);
    check(base.boxes.length===tracked.boxes.length,'chest count');
    let moved=0;
    for(const b of tracked.boxes){
     const old=base.boxes[b.id];
     if(b.x===old.x&&b.y===old.y){
      check(JSON.stringify(b)===JSON.stringify(old),'stationary loot changed');continue
     }
     moved++;
     check(!base.local&&b.kind==='chest'&&b.size===4&&b.id>=4&&zoneAt(b.x,b.y)===1,'fixed or non-target box moved');
     check(clearChestSpot(b,chests.filter(c=>c.id!==b.id)),'unsafe reserved site');
     check(b.total===old.total&&b.size===old.size&&b.items.length===old.items.length,'changed allocation');
     b.items.forEach((o,i)=>{
      const before=old.items[i];
      for(const k of ['id','count','kind','w','h','grade','gx','gy'])check(o[k]===before[k],'changed slot '+k);
      if(o.kind!=='relic')check(o.key===before.key,'non-relic changed');
      else{
       const [,name,w,h]=catalog[o.key];
       check(name===o.name&&relicInfo[o.key][0]===o.grade&&w===(o.turned?o.h:o.w)&&h===(o.turned?o.w:o.h),'bad relic binding')
      }
     })
    }
    check(moved<=1,'moved multiple boxes');summary.relocated+=moved
   }
   check(summary.relocated>0,'never reserved a slot');
   for(const wt of [1,2]){
    unlockedWorldTier=worldTierChoice=wt;
    const high=spin(81,null);
    check(JSON.stringify(spin(81,'gateTag'))===JSON.stringify(high),'reserved a chest below its tier floor');
    check(!relicDistrictGuide().anchor&&relicDistrictGuide().hint.includes('巡卫木箱'),'missing high-tier hint')
   }
   worldTierChoice=unlockedWorldTier=0;
   const reference=spin(81,null);
   const held=loot('gateTag');vault.items.push(held);
   check(JSON.stringify(spin(81,'gateTag'))===JSON.stringify(reference),'held target changed map');
   vault.items.pop();
   check(JSON.stringify(spin(81,'compass'))===JSON.stringify(reference),'universal target changed map');
   check(!relicDistrictGuide().anchor&&relicDistrictGuide().hint.includes('全境'),'global target pointed to district');
   const boxState=JSON.stringify(chests);
   setTrackedRelic('whistle');updateRadar();
   const guide=relicDistrictGuide();
   check(guide.z===0&&!guide.here&&guide.anchor.zone===0&&el('guide').textContent.includes('霜白松林'),'missing district 0');
   check(!discovered(guide.anchor),'unexpected initial discovery');
   const chart=fog.slice();route.number=123;panel('map');
   const atlas=el('atlas'),ctx=atlas.getContext('2d');
   check(el('panel').textContent.includes('非必出'),'map promised a guaranteed drop');
   const pixels=()=>ctx.getImageData(0,0,atlas.width,atlas.height).data;
   const highlighted=pixels();paintMap(atlas,true,null);
   check(pixels().some((v,i)=>v!==highlighted[i]),'no district highlight');
   check(chart.every((v,i)=>v===fog[i])&&!discovered(guide.anchor),'highlight leaked fog');
   const text=el('panel').querySelector('h2');check(text.scrollWidth<=text.clientWidth+1,'map title overflow');
   // U2-H gives the tracked district its own row. Check both layouts.
   const trail=el('panel').querySelector('.uhf-trail')||text.querySelector('.trailHint');
   check(trail?.textContent.includes('非必出')&&trail.getClientRects().length,'missing visible trail');
   const close=el('panel').querySelector('.close').getBoundingClientRect();
   for(const label of [text,trail]){
    const ink=document.createRange();ink.selectNodeContents(label);
    const rects=[...ink.getClientRects()].filter(r=>r.width&&r.height);
    check(rects.length&&label.scrollWidth<=label.clientWidth+1,'map label clipped');
    for(const rect of rects)
     check(rect.right<=close.left||rect.bottom<=close.top||rect.top>=close.bottom||rect.left>=close.right,'map label hit close button')
   }
   leavePanel();
   waypoint={x:guide.anchor.x,y:guide.anchor.y};updateRadar();
   check(el('guide').textContent.includes('路标'),'manual waypoint overridden');
   const compass=loot('compassScroll');p.bag.push(compass);check(useItem(compass),'compass unavailable');
   const target=waypoint;updateRadar();
   check(waypoint===target&&el('guide').textContent.includes('路标'),'compass overridden');
   waypoint=null;Object.assign(p,{x:guide.anchor.x,y:guide.anchor.y});updateRadar();
   check(relicDistrictGuide().here&&el('guide').textContent.includes('就地搜寻'),'arrival');
   for(const box of [p.bag,vault.items,safe.items]){
    box.push(loot('whistle'));updateRadar();
    check(relicDistrictGuide().held&&el('guide').textContent.includes('回营陈列'),'copy not detected');
    box.pop();updateRadar();check(relicDistrictGuide().here,'lost copy did not resume')
   }
   setTrackedRelic('whistle');updateRadar();
   check(!relicDistrictGuide()&&!el('guide').textContent.includes('就地搜寻'),'cancel failed');
   setTrackedRelic('gateTag');bossRush={};check(!relicDistrictGuide(),'boss rush should not guide');bossRush=null;
   abyss={};check(!relicDistrictGuide(),'abyss should not guide');abyss=null;
   check(boxState===JSON.stringify(chests),'mid-run selection changed a chest');
   if(SAVE_VERSION===31){
    empty();
    check(setTrackedRelic('exLastKingsThrone')==='exLastKingsThrone','track new 4×4');
    check(exMapTrack().unavailable&&!exMapTrack().eligible,'tier I promised myth');
    worldTierChoice=unlockedWorldTier=1;
    const m=exMapPrepare({form:'river',size:'medium',seed:340629,bonus:false});
    check(m.prefer===7&&exMapHasSource(m,'exLastKingsThrone',1)&&!m.lootState,'eligible preview');
    check(!exMapHasSource({...m,sites:m.sites.filter(q=>q.z!==7)},'exLastKingsThrone',1),'exclusive crossed regions');
    check(!exMapHasSource({...m,sites:[{kind:'living',size:3,z:7}]},'exLastKingsThrone',1),'small box promised throne');
    startExpedition();
    const before=JSON.stringify(chests);
    check(route.exMap.lootVersion===1&&relicDistrictGuide().z===7&&relicDistrictGuide().hint.includes('非必出'),'new district guidance');
    setTrackedRelic('exUltimateCurio');
    check(relicDistrictGuide().hint.includes('全境')&&JSON.stringify(chests)===before,'universal tracking rerolled');
    check(replay().relicTrack==='exUltimateCurio','lost target');
    summary.newMap=route.exMap.seed
   }
   return summary
  },touch?1:process.argv.includes('--sample')?60:5);
  console.log(touch?'touch':'desktop',result);
},{history,touch});
