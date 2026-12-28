// G05/G12/G15. Local isolated browser. Requires the beta.3 source commit
// for the original Shadow Step function; no imported player save is used.
import {isolated} from './expedition-fixture.mjs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const previous='1bf1ada';
const html=execFileSync('git',['show',previous+':docs/index.html'],{encoding:'utf8',maxBuffer:16e6});
const oldSurge=html.match(/^function surge\(act\)\{[\s\S]*?^\}/m)?.[0];
assert(oldSurge?.includes("skId==='shadowStep'"),'missing 3407 shadow step fixture');
await isolated(async page=>{
 // Only substitute the old skill when recreating the one affected frame.
 await page.addScriptTag({content:oldSurge.replace('function surge(','function surge3407(')});
 const result=await page.evaluate(()=>{
  const result={seed:340601},xy=o=>({x:o.x,y:o.y});
  function start(form,bonus,size='medium'){
   init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true;
   modeChoice=worldTierChoice=unlockedWorldTier=0;
   const m=exMapPrepare({seed:result.seed,form,size,prefer:0,entryIndex:0,bonus});
   ensure(startExpedition()&&route.exMap===m,'departure '+form);
   ensure(!!m.bonus===bonus,'fixture lost optional content');
   return m
  }
  function place(q){
   ensure(safeFoot(q.x,q.y,10)&&!walls.some(w=>range(w,q)<w.r+9),'invalid player stand');
   visit(q);p.foot=xy(p);uncover();exWorldScout(route.exMap)
  }
  function pin(q){
   const rect=el('atlas').getBoundingClientRect();waypoint=null;
   pinMap({clientX:rect.left+q.x/W*rect.width,clientY:rect.top+(q.y-MINY)/(MAXY-MINY)*rect.height});
   ensure(waypoint,'no pointer waypoint');
   return xy(waypoint)
  }
  function gamepad(){
   const choices=[],canvas=el('atlas');
   for(let k=0;k<128;k++){
    waypoint=null;gpAtlas(k?1:0,true);
    ensure(waypoint&&el('atlasCursor'),'no gamepad waypoint');
    if(k&&canvas.gpIndex===0)return choices;
    const hint=el('legend').nextElementSibling.textContent;
    choices.push({hint,...xy(waypoint)})
   }
   throw Error('gamepad selector did not cycle')
  }
  // Same terrain, fog and position on both runs. The bridge mouth is 103
  // units away, beyond the discovery radius but within the map fog radius.
  const lake=[];
  for(const bonus of [true,false]){
   const m=start('lake',bonus),stand={x:1717,y:847},water={x:1524,y:847};
   place(stand);panel('map');
   ensure(discovered(water)&&!m.discoveries.length,'lake fixture crossed discovery threshold');
   ensure(tileAt(water.x,water.y)===(bonus?SHALLOW:RIVER),'fixture missed hidden approach');
   const marker=pin(water);
   ensure(range(marker,water)>20,'pointer selected hidden causeway');
   const choices=gamepad();
   ensure(choices.length>=m.exits.length&&!m.discoveries.length,'revealed island while pinning');
   lake.push({marker,choices});
   if(bonus){
    leavePanel();place({x:m.bonus.right,y:m.bonus.y});
    ensure(m.discoveries.includes('island'),'failed to reveal island');
    panel('map');ensure(range(pin(water),water)<1,'visible shallow no longer pinnable')
   }
  }
  ensure(JSON.stringify(lake[0])===JSON.stringify(lake[1]),'lake pointer or gamepad leaked island');
  result.lake=lake[0];
  // Inspect the actual fogged background under the wagon, not just the
  // interaction icon. Its resting spot is publicly charted with no discovery.
  const caravan=[];
  for(const bonus of [true,false]){
   const m=start('wild',bonus),q={x:1196,y:1089};
   if(bonus)ensure(range(m.bonus,q)<1,'wagon moved');
   place({x:1344,y:1089});panel('map');updateChart();
   const box=chests.find(b=>b.exPlace==='extra');
   ensure(discovered(q)&&!m.discoveries.length&&!box.exSeen&&!atlasShowsBox(box),'unseen wagon chest on map');
   const pixels=charted.getContext('2d').getImageData(Math.floor(q.x/5)-1,Math.floor((q.y-MINY)/5)-13,16,14);
   const choices=gamepad();
   ensure(!choices.some(o=>range(o,q)<1),'gamepad exposed wagon');
   caravan.push({pixels:pixels.data,choices});
   if(bonus){
    leavePanel();place(q);exWorldScout(m);panel('map');
    ensure(m.discoveries.includes('caravan')&&atlasShowsBox(box),'discovered wagon not listed');
    ensure(gamepad().some(o=>range(o,q)<1),'discovered wagon not pinnable')
   }
  }
  ensure(JSON.stringify(caravan[0].choices)===JSON.stringify(caravan[1].choices),'gamepad revealed hidden caravan');
  const diff=caravan[0].pixels.reduce((n,v,i)=>n+Number(v!==caravan[1].pixels[i]),0);
  ensure(!diff,'hidden caravan changed '+diff+' RGBA channels in chart');
  result.caravan={diff,channels:caravan[0].pixels.length,choices:caravan[0].choices.length};
  // Fog can cover an indoor chest while the hero has never entered the room.
  const field=start('wild',false,'large');
  const room=field.plots.structures.find(q=>q.style==='small'),box=chests.find(o=>o.exPlace===room.tag);
  place({x:room.entry,y:room.y+25});panel('map');
  ensure(discovered(box)&&!box.exSeen&&!atlasShowsBox(box),'unseen indoor chest on map');
  const off={x:box.x+16,y:box.y};
  ensure(range(pin(off),box)>10&&!gamepad().some(o=>range(o,box)<1),'marker snapped to unseen indoor chest');
  result.room=room.tag;
  // A legal target directly below the wall makes the historical "behind"
  // destination coincide with the centre of a solid wall disk.
  result.shadow=[];
  for(const prior of [true,false]){
   const m=start('wild',false,'large'),a=-Math.PI/2;
   const wall=m.plots.walls.find(w=>w.x===531&&w.y===258),unit=enemies.find(e=>!e.boss&&e.exRole==='guard');
   ensure(wall&&unit,'missing guard/wall fixture');
   Object.assign(unit,ahead(wall,a+Math.PI,unit.r+22));
   ensure(safeFoot(unit.x,unit.y,10)&&!walls.some(w=>range(unit,w)<unit.r+w.r),'guard in wall');
   const stand=ahead(unit,a+Math.PI,40);
   place(stand);career.skills.owned.shadowStep=1;career.skills.equipped.dash='shadowStep';
   setAttack('dash',a);p.act.age=p.act.total*.5;
   (prior?surge3407:surge)(p.act);
   ensure(p.act.skId==='shadowStep'&&p.act.hit&&unit.shadowMark>0,'did not strike fixture guard');
   const impact=xy(p),raw=JSON.stringify(snapshot());
   if(prior){
    ensure(range(p,wall)<1&&range(p.foot,stand)<1,'old hit frame was not reproduced');
    for(const mutate of [s=>s.hero.act.hit=false,s=>s.hero.foot=xy(wall),s=>s.level.position.x++]){
     const bad=JSON.parse(raw);mutate(bad);
     let rejected=false;
     try{decodeProgress(JSON.stringify(bad))}catch{rejected=true}
     ensure(rejected,'invalid position received legacy repair')
    }
   }else ensure(walls.every(w=>range(p,w)>=w.r+8)&&safeFoot(p.x,p.y,8),'new skill landed inside cover');
   const loaded=decodeProgress(raw),expected=prior?stand:impact;
   ensure(range(loaded.level.position,expected)<.01&&range(loaded.hero,expected)<.01,'wrong restored position');
   restoreProgress(loaded);
   ensure(range(p,expected)<.01&&p.act.hit,'lost hit state');
   const hp=enemies.map(e=>e.hp);surge(p.act);
   ensure(enemies.every((e,i)=>e.hp===hp[i])&&range(p,expected)<.01,'replayed strike after restore');
   decodeProgress(JSON.stringify(snapshot()));
   result.shadow.push({prior,stand,impact,restored:xy(p)})
  }
  return result
 });
 console.log(JSON.stringify({previous,...result}))
});
