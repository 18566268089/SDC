// Sample the same pixel renderer as the battlefield, without spawning a live
// enemy or drawing world effects, health bars or the player's occlusion mask.
const U2Specimens=(()=>{
 const portraits=new Map();
 function portrait(type){
  const actor={type,id:1,step:0,face:1,boss:bossType(type),elite:eliteType(type),
   lampCharges:SUPPORT.lamp.charges,flee:type==='mimic'?1:0};
  const sheet=surface(256,192),clock=t,rng=seed,glows=[..._glowMap];
  try{
   // drawTo restores c. Some monster sprites also use t and seeded brick
   // patterns, so isolate those just as we isolate the drawing surface.
   t=.32;
   drawTo(sheet,()=>local(128,144,1,()=>drawMonster(actor,.86,0)))
  }finally{
   t=clock;seed=rng;
   // New colors can evict the scene's bounded glow cache.
   _glowMap.clear();
   for(const [color,texture] of glows)_glowMap.set(color,texture)
  }
  // Fit wings and weapons too. Keep one source pixel per canvas pixel so
  // the UI only has to scale once, including on small landscape screens.
  const {width:w,height:h}=sheet,frame=sheet.getContext('2d').getImageData(0,0,w,h),{data}=frame;
  let left=w,right=-1,top=h,bottom=-1;
  for(let y=0,i=3;y<h;y++)for(let x=0;x<w;x++,i+=4){
   if(data[i]<8)continue;
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right<0)return null;
  const unit=Math.ceil(Math.max((right-left+5)/5,(bottom-top+5)/4));
  const out=surface(5*unit,4*unit),g=out.getContext('2d');
  const dx=Math.floor((out.width-left-right-1)/2),dy=Math.floor((out.height-top-bottom-1)/2);
  // The battlefield's ink (#0d0916) is also the reading surface's color.
  // Lift only the darkest pixels, catching more light on exposed edges.
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const i=(y*w+x)*4+3;
   if(!data[i]||data[i-3]>70||data[i-2]>24||data[i-1]>45)continue;
   const rim=1-Math.min(data[i-w*4],data[i-4])/255;
   data[i-3]+=32+42*rim;data[i-2]+=31+42*rim;data[i-1]+=45+50*rim
  }
  g.putImageData(frame,dx,dy);
  return out
 }
 function draw(canvas,type){
  if(!canvas||!Object.hasOwn(F,type)||Object.hasOwn(constructs,type))return false;
  if(!portraits.has(type))portraits.set(type,portrait(type));
  const art=portraits.get(type);
  if(!art)return false;
  canvas.width=art.width;canvas.height=art.height;
  canvas.getContext('2d').drawImage(art,0,0);
  return true
 }
 return {draw}
})();
