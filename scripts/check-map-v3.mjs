// Map 3.0 Master Verification Gate:
// Verifies Scheme C WebP art assets (17/17), all 5 theaters (100 seeds preflight
// + validation + dynamic route variants + organic SVG), and live multi-floor
// vertical exploration (B1/1F/2F/3F + one-way window drops + sub-floor save/restore).
import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';

const touch=process.argv.includes('--touch');

await isolated(async page=>{
 const errs=[];
 page.on('pageerror',e=>errs.push(String(e)));

 await page.waitForFunction(()=>typeof exBlueprintBuild==='function'&&typeof exFloors==='object'&&typeof exMapAssets==='object');
 await page.waitForFunction(()=>exMapAssets.status().ready>=17,{timeout:10000});

 const assetStatus=await page.evaluate(()=>exMapAssets.status());
 assert.equal(assetStatus.total,17,'expected 17 Scheme C WebP assets');
 assert.equal(assetStatus.ready,17,'all 17 WebP assets should decode cleanly');
 assert.equal(assetStatus.failed||0,0,'zero WebP asset load failures');

 // 1. Preflight 20 seeds x all 5 theaters = 100 maps
 const batch=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true;
  const theaters=['crossing','ridge','basin','citadels','catacombs'];
  const report={};
  for(const id of theaters){
   const th=exTheater(id);
   const variants=new Set();
   let floorsMin=99,floorsMax=0,svgOk=true;
   for(let i=0;i<20;i++){
    const seed=202600+i*137+(id.charCodeAt(0)*31);
    const m=exMapPrepare({mapId:id,size:th.size,prefer:-1,seed,entryIndex:i%3});
    if(!exWorldValidate(exLandRoute(m)))throw Error('validate failed '+id+' '+seed);
    if(id!=='catacombs'){
     if(!m.blueprint||m.blueprint.id!==id)throw Error('missing blueprint '+id);
     variants.add(m.blueprint.variant);
     const svg=exMapSketch(m,false);
     if(!svg.includes('<svg')||!svg.includes('B1'))svgOk=false
    }
    const fl=m.floors?.length||0;
    floorsMin=Math.min(floorsMin,fl);floorsMax=Math.max(floorsMax,fl)
   }
   report[id]={ok:20,floors:[floorsMin,floorsMax],variants:variants.size,svgOk}
  }
  return report
 });

 for(const id of ['crossing','ridge','basin','citadels']){
  assert.equal(batch[id].ok,20,'20/20 seeds preflight+validate passed for '+id);
  assert.equal(batch[id].variants,2,'both dynamic route variants appeared for '+id);
  assert.equal(batch[id].svgOk,true,'organic blueprint SVG includes multi-floor badges for '+id)
 }
 assert.equal(batch.crossing.floors[0],3,'crossing has 3 floors (1F/B1/2F)');
 assert.equal(batch.ridge.floors[0],3,'ridge has 3 floors (1F/B1/2F)');
 assert.equal(batch.basin.floors[0],2,'basin has 2 floors (1F/B1)');
 assert.equal(batch.citadels.floors[0],4,'citadels has 4 floors (1F/B1/2F/3F)');
 assert.equal(batch.catacombs.floors[0],2,'catacombs has 2 floors (B1/B2)');

 // 2. Live multi-floor traversal across all 4 outdoor blueprints + drop + save/restore!
 const live=await page.evaluate(()=>{
  const out={};
  const resetCamp=()=>{init();pendingStoryQueue=[];dialogueState=null;leavePanel();readyToSave=true};
  const go=(mapId,seed)=>{
   resetCamp();
   exMapCommand('exmap-theater-'+mapId);
   exMapPrepare({mapId,size:exTheater(mapId).size,prefer:-1,seed,entryIndex:0});
   if(!exTrialDepart())throw Error('depart failed '+mapId);
   return route.exMap
  };
  const takeStair=(id)=>{
   const fl=exFloors.current();
   const st=fl.stairs.find(s=>s.id===id);
   if(!st)throw Error('missing stair '+id+' on '+fl.id);
   p.x=st.x;p.y=st.y;
   if(!exFloorUseStair())throw Error('use stair failed '+id);
   return {floor:exFloors.currentId(),hp:p.hp,maxHp:stat('hp'),chests:chests.length,enemies:enemies.length,exits:exFloors.current().exits?.length||0}
  };

  // Crossing: 1F -> B1 -> emerge east 1F -> 2F -> one-way window drop -> 1F
  go('crossing',1101);
  const crB1=takeStair('cr-b1-inn');
  const cr1Fe=takeStair('cr-b1-up-e');
  const cr2F=takeStair('cr-2f-up');
  p.inv=0;
  const hpBeforeDrop=p.hp;
  const crDrop=takeStair('cr-2f-drop');
  out.crossing={crB1,cr1Fe,cr2F,crDrop,dropChip:hpBeforeDrop-crDrop.hp,chipOk:crDrop.hp>0&&(hpBeforeDrop-crDrop.hp)>0&&(hpBeforeDrop-crDrop.hp)<=Math.ceil(stat('hp')*.05)+1};

  // Ridge: 1F -> B1 (hidden exit) -> 1F -> 2F -> drop
  go('ridge',2202);
  const rgB1=takeStair('rg-b1-pit');
  const rg1F=takeStair('rg-b1-up2');
  const rg2F=takeStair('rg-2f-up');
  const rgDrop=takeStair('rg-2f-drop');
  out.ridge={rgB1,rg1F,rg2F,rgDrop};

  // Basin: 1F -> B1 -> save & restore roundtrip directly on B1 -> return 1F
  go('basin',3303);
  const bsB1=takeStair('bs-b1-sw');
  const rawSave=JSON.stringify(snapshot());
  const decoded=decodeProgress(rawSave);
  if(!decoded)throw Error('decodeProgress failed on basin B1');
  restoreProgress(decoded);
  const afterRestoreFloor=exFloors.currentId();
  const bs1F=takeStair('bs-b1-up2');
  out.basin={bsB1,afterRestoreFloor,bs1F};

  // Citadels: 1F -> B1 (bypass curtain wall) -> 1F palace -> 2F -> 3F bell tower -> 3F drop to 1F!
  go('citadels',4404);
  const ctB1=takeStair('ct-b1-well');
  const ct1Fpal=takeStair('ct-b1-up-e');
  const ct2F=takeStair('ct-2f-up');
  const ct3F=takeStair('ct-2f-to-3f');
  const ctDrop=takeStair('ct-3f-drop');
  out.citadels={ctB1,ct1Fpal,ct2F,ct3F,ctDrop};
  resetCamp();

  return out
 });

 assert.equal(live.crossing.crB1.floor,'B1');
 assert.equal(live.crossing.cr1Fe.floor,'1F');
 assert.equal(live.crossing.cr2F.floor,'2F');
 assert.equal(live.crossing.crDrop.floor,'1F');
 assert.equal(live.crossing.chipOk,true,'crossing 2F drop chip should be non-lethal <=5%');

 assert.equal(live.ridge.rgB1.floor,'B1');
 assert.ok(live.ridge.rgB1.exits>=1,'ridge B1 should have a hidden mine exit');
 assert.equal(live.ridge.rg2F.floor,'2F');
 assert.equal(live.ridge.rgDrop.floor,'1F');

 assert.equal(live.basin.bsB1.floor,'B1');
 assert.equal(live.basin.afterRestoreFloor,'B1','basin B1 save/restore should restore directly on B1');
 assert.equal(live.basin.bs1F.floor,'1F');

 assert.equal(live.citadels.ctB1.floor,'B1');
 assert.equal(live.citadels.ct1Fpal.floor,'1F');
 assert.equal(live.citadels.ct2F.floor,'2F');
 assert.equal(live.citadels.ct3F.floor,'3F');
 assert.equal(live.citadels.ctDrop.floor,'1F');

 assert.equal(errs.length,0,'zero page errors: '+errs.join('; '));

 console.log('PASS check-map-v3'+(touch?' (touch)':''),JSON.stringify({
  assets:assetStatus.ready+'/'+assetStatus.total,
  batch,
  live:{
   crossingDropChip:live.crossing.dropChip,
   ridgeB1Exits:live.ridge.rgB1.exits,
   basinB1Restore:live.basin.afterRestoreFloor,
   citadelsMaxFloor:live.citadels.ct3F.floor
  }
 }))
},touch);
