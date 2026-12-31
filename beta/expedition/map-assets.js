'use strict';
// Map 3.0 Scheme C Art Asset Loader:
// Preloads high-craft dark gothic seamless ground WebP textures & transparent
// architectural/nature/dungeon sprites from docs/assets/maps/.
// Always degrades gracefully to procedural Canvas 2D drawing if assets are still
// loading or unavailable in offline/headless single-frame runs, and automatically
// re-bakes the active floor once textures finish decoding.
const exMapAssets=(()=>{
 const imgs=new Map();
 const patterns=new Map();
 let readyCount=0,rebakeQueued=false;

 const manifest={
  // Seamless ground textures (256x256 / 512x512 WebP)
  groundCrossing:'./assets/maps/ground-crossing.webp',
  groundRidge:'./assets/maps/ground-ridge.webp',
  groundBasin:'./assets/maps/ground-basin.webp',
  groundCitadels:'./assets/maps/ground-citadels.webp',
  groundDungeon:'./assets/maps/ground-dungeon.webp',
  // Modular dark-gothic transparent sprites (WebP with clean alpha)
  pine:'./assets/maps/prop-pine.webp',
  willow:'./assets/maps/prop-willow.webp',
  crag:'./assets/maps/prop-crag.webp',
  inn:'./assets/maps/prop-inn.webp',
  cabin:'./assets/maps/prop-cabin.webp',
  furnace:'./assets/maps/prop-furnace.webp',
  pillar:'./assets/maps/prop-pillar.webp',
  bookshelf:'./assets/maps/prop-bookshelf.webp',
  sarcophagus:'./assets/maps/prop-sarcophagus.webp',
  basin:'./assets/maps/prop-basin.webp',
  stairs:'./assets/maps/prop-stairs.webp',
  arch:'./assets/maps/prop-arch.webp'
 };

 function scheduleRebake(){
  if(rebakeQueued)return;
  rebakeQueued=true;
  setTimeout(()=>{
   rebakeQueued=false;
   if(typeof home!=='undefined'&&!home&&typeof gmTraining!=='undefined'&&!gmTraining&&typeof route!=='undefined'&&route?.exMap?.version===3&&typeof exFloorRebakeVisual==='function'){
    exFloorRebakeVisual()
   }
  },40)
 }

 function preload(){
  if(typeof Image==='undefined')return;
  const ver=window.sdcPlatform?.release?.build||3532;
  for(const [key,url] of Object.entries(manifest)){
   if(imgs.has(key))continue;
   const img=new Image();
   img.decoding='async';
   const entry={img,ready:false,failed:false};
   imgs.set(key,entry);
   img.onload=()=>{
    if(img.naturalWidth>0){
     entry.ready=true;readyCount++;
     patterns.delete(key);
     scheduleRebake()
    }
   };
   img.onerror=()=>{entry.failed=true};
   img.src=url+'?v='+ver
  }
 }

 function get(key){
  const e=imgs.get(key);
  return e&&e.ready?e.img:null
 }

 function pattern(ctx,key){
  const img=get(key);
  if(!img||!ctx)return null;
  let pat=patterns.get(key);
  if(!pat){
   pat=ctx.createPattern(img,'repeat');
   if(pat)patterns.set(key,pat)
  }
  return pat
 }

 function drawSprite(ctx,key,x,y,w,h,anchorY=.85,alpha=1){
  const img=get(key);
  if(!img)return false;
  ctx.save();
  if(alpha<1)ctx.globalAlpha*=alpha;
  ctx.drawImage(img,Math.round(x-w/2),Math.round(y-h*anchorY),Math.round(w),Math.round(h));
  ctx.restore();
  return true
 }

 function status(){
  return {total:Object.keys(manifest).length,ready:readyCount}
 }

 return {preload,get,pattern,drawSprite,status,manifest}
})();
if(typeof window!=='undefined'){
 window.exMapAssets=exMapAssets;
 exMapAssets.preload()
}
