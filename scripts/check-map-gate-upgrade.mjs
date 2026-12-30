// Use the actual pre-theater client to generate disposable v3 saves.
// Never read from a player's profile, and never replace an in-flight map.
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

const previous='eb09e7a'; // v0.35.0-beta.10
let fixtures;
await isolated(async page=>{
 await page.waitForFunction(()=>DB.ready&&readyToSave);
 fixtures=await page.evaluate(()=>{
  const reset=()=>{init();leavePanel();pendingStoryQueue=[];dialogueState=null;readyToSave=true};
  reset();
  const camp=[];
  for(const [size,prefer,seed] of [['small',1,0],['medium',2,340803],['medium',3,340808],['large',7,340899]]){
   const m=exMapPrepare({size,prefer,seed,entryIndex:2});
   ensure(!m.mapId&&m.version===3,'expected pre-theater plan');
   camp.push(JSON.stringify(snapshot()))
  }
  exMapPrepare({river:true,entryIndex:1});
  const sample=JSON.stringify(snapshot()),live=[];
  for(const form of ['river','lake','canyon','wild']){
   reset();
   exMapPrepare({form,size:'large',seed:340803,prefer:2,entryIndex:1});
   startExpedition();
   ensure(!home&&route.exMap.form===form,'historical departure '+form);
   live.push(JSON.stringify(snapshot()))
  }
  return {camp,sample,live}
 })
},false,previous);

await isolated(async page=>{
 await page.waitForFunction(()=>DB.ready&&readyToSave);
 const result=await page.evaluate(({camp,sample,live})=>{
  init();leavePanel();pendingStoryQueue=[];dialogueState=null;readyToSave=true;
  const ids=[],forms=[];
  for(const raw of camp){
   const prior=JSON.parse(raw).exProfile.map;
   restoreProgress(decodeProgress(raw));panel('gate');
   const m=exMapPreview();
   ensure(m.seed===prior.seed&&m.entryIndex===prior.entryIndex&&m.zones.includes(prior.prefer),'lost camp choice');
   ensure(replay().exProfile.map.mapId===m.mapId,'map ID failed roundtrip');
   ids.push(m.mapId);leavePanel()
  }
  restoreProgress(decodeProgress(sample));panel('gate');
  ensure(exMapPreview().version===2&&exMapPreview().entryIndex===1,'river trial changed');leavePanel();
  for(const raw of live){
   const original=JSON.parse(raw).level.route.exMap;
   restoreProgress(decodeProgress(raw));
   const m=route.exMap;
   ensure(!home&&!m.mapId&&W===2640&&m.seed===original.seed&&m.entryIndex===original.entryIndex,'legacy map changed');
   for(const field of ['areas','entries','exits','plots','sites']){
    ensure(exWorldSame(m[field],original[field]),'modified '+field+' on '+m.form)
   }
   const saved=replay();
   ensure(exWorldSame(saved.level.route.exMap.plots,original.plots),'legacy re-save changed buildings');
   saved.level.route.exMap.plots.walls[0].r++;
   let rejected=false;
   try{decodeProgress(JSON.stringify(saved))}catch{rejected=true}
   ensure(rejected,'damaged old wall was accepted');
   forms.push(m.form)
  }
  return {ids,forms}
 },fixtures);
 assert.deepEqual(result.ids,['crossing','ridge','basin','citadels']);
 assert.deepEqual(result.forms,['river','lake','canyon','wild']);
 console.log('Gate upgrade',previous,result)
});
