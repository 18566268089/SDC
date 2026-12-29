'use strict';
// The gap above the street between the forge (+180) and enchanter (+320)
// remains open from the first return through a fully restored camp. The
// short red carpet is the interaction point. No new resident or service.
function exHeartAltar(){
 if(!home||gmTraining||exRetry||!exHeartHonored())return null;
 return {job:'emberAltar',name:exHeartText('altar'),x:W/2+258,y:198}
}
function exHeartAltarAvailable(){
 return !modal&&!exBusy&&!draftPads&&!exHeartPlaying()&&
  !(typeof m6AwaitingChoice==='function'&&m6AwaitingChoice())&&exHeartAltar()
}
function exHeartTapAltar(){
 const a=exHeartAltarAvailable();
 if(!a)return false;
 const x=mouse.x-camera.x-a.x,y=mouse.y-camera.y-a.y;
 if(!(abs(x)<35&&y>=-100&&y<14))return false;
 callResident(a);
 return true
}

// Keep the walkway in front of the altar usable. Draw before actors, even
// when the hero stands on the back edge of the carpet. The sign sits above
// the scene, away from the two adjacent shop nameplates.
let emberAltarSprite=null,emberAltarFrame=-1,emberAltarStatic=false;
function exHeartPaintAltar(a){
 if(!nearScreen(a,110))return;
 const still=!audioSettings.motion||gfxSettings.quality==='low'||exHeartReduced();
 const frame=still?0:floor(t*24);
 if(!emberAltarStatic&&frame!==emberAltarFrame){
  try{
   if(!emberAltarSprite)emberAltarSprite=surface(120,134);
   const g=emberAltarSprite.getContext('2d');
   g.setTransform(1,0,0,1,60,110);g.clearRect(-60,-110,120,134);
   exHeartDrawAltar(g,frame/24)
  }catch{
   // Keep the label and entrance usable even without the optional art.
   emberAltarStatic=true;
   try{
    emberAltarSprite=surface(120,134);
    const g=emberAltarSprite.getContext('2d');
    g.translate(0,10);
    g.fillStyle='#3d1b32';g.fillRect(34,77,52,23);
    g.fillStyle='#e5a54c';g.fillRect(31,76,58,3);g.fillRect(28,99,64,2);
    g.translate(36,23);g.scale(1.5,1.5);exHeartDrawIcon(g)
   }catch{emberAltarSprite=null}
  }
  emberAltarFrame=frame
 }
 if(emberAltarSprite)c.drawImage(emberAltarSprite,a.x-51,a.y-101,102,114)
}
function exHeartAltarLabel(z,dx,dy,drawPill){
 const a=exHeartAltar();
 if(!a||modal)return;
 const x=a.x+dx,y=a.y+dy-110;
 if(x<32||x>608)return;
 const near=guideTarget?.job===a.job;
 z.save();
 z.textAlign='center';z.font='bold 9px "Microsoft YaHei"';
 drawPill(x,y,z.measureText(a.name).width+18,16,'#280b1af2',near?'#ffdf86':'#d58d54',3);
 z.fillStyle=near?'#fff0be':'#ffcc75';z.fillText(a.name,x,y+3);
 z.restore()
}
