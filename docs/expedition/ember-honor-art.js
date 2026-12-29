'use strict';
// M7.4 • Pixel scenery for the camp and the hall. Original Canvas artwork
// based on plate C. Pixel alignment and cached stonework are independent of
// viewport scale. All animation is driven by the caller's clock, in seconds.
const exHeartHonorArt=(()=>{
 const {round,sin,sqrt}=Math;
 const ink='#14061a',edge='#251329',slate='#443557',plum='#322541',
  lilac='#62516d',rose='#946477',copper='#b6552a',brass='#ed9132',
  gold='#ffd052',sun='#fff496',velvet='#500a29',scarlet='#cf1539';
 function box(c,k,x,y,w=1,h=1){c.fillStyle=k;c.fillRect(x,y,w,h)}
 function bar(c,k,x,y,half,h=1){box(c,k,x-half,y,half*2,h)}
 function twin(c,x,fn){
  for(const d of [-1,1]){c.save();c.translate(x,0);c.scale(d,1);fn();c.restore()}
 }
 function gleam(c,x,y,r){
  if(r<1)return;
  box(c,gold,x-r+1,y,r*2-1);box(c,gold,x,y-r+1,1,r*2-1);box(c,sun,x,y)
 }
 function diamond(c,k,x,y,r){
  for(let j=1-r;j<r;j++)bar(c,k,x,y+j,r-Math.abs(j))
 }
 function gemSeal(c,x,y,r,lit){
  diamond(c,ink,x,y,r+2);diamond(c,lit?brass:lilac,x,y,r+1);
  diamond(c,lit?gold:slate,x,y,r);diamond(c,lit?velvet:plum,x,y,r-2);
  if(lit){diamond(c,scarlet,x,y,r-3);box(c,sun,x-1,y-1,2,2);box(c,sun,x-2,y-r+2,4)}
 }
 function trim(c,x,y,r){
  bar(c,ink,x,y-1,r+1,5);bar(c,copper,x,y,r,3);
  bar(c,gold,x,y,r-1,2);bar(c,sun,x,y,r-3);bar(c,brass,x,y+2,r-3)
 }
 function carpet(c,x,y,w,wide){
  for(let i=0;i<3;i++){
   const h=wide?6:4,r=w+i*(wide?4:2),v=y+i*h;
   bar(c,ink,x,v,r+2,h+1);bar(c,velvet,x,v,r,h);
   bar(c,i===2?'#a90b30':scarlet,x,v,r,h/2);
   bar(c,'#f43a49',x,v,r-1);
   for(const s of [-1,1]){
    const u=x+s*(r-(wide?23:2))-(wide?2:1);
    box(c,brass,u,v,wide?4:2,h);box(c,gold,u,v,wide?4:2,h/2);
    box(c,sun,u,v,wide?4:2)
   }
  }
 }
 // Concentric stepped light pools, with no interpolated edges.
 function oval(c,k,x,y,rx,ry){
  for(let j=-ry;j<ry;j++)bar(c,k,x,y+j,round(rx*sqrt(1-((j+.5)/ry)**2)))
 }
 function halo(c,x,y,r,t){
  const p=round(1.3*sin(3*t));
  oval(c,'#e6062829',x,y,r+6+p,r+7+p);
  oval(c,'#f611304d',x,y,r+2+p,r+3+p);
  oval(c,'#ff234875',x,y,r-3+p,r-1+p);
  oval(c,'#ff2027bf',x,y,r-8,r-6)
 }
 function flame(c,x,y,t){
  const a=round(sin(t*9+x)),b=round(1.5*sin(t*13+x));
  oval(c,'#fb381936',x,y-6,9,11);
  bar(c,'#b21d1e',x,y-7,5,6);bar(c,'#ea351a',x,y-10,4,8);
  bar(c,'#ef3718',x+a,y-13-b,2,5+b);box(c,'#fa4719',x+b,y-17-b,2,2);
  bar(c,'#ff861b',x,y-7,4,6);bar(c,'#ff9a1b',x+a,y-10,2,6);
  bar(c,gold,x,y-5,3,5);bar(c,sun,x-a,y-7+b,1,5-b);
  bar(c,'#fffcd2',x,y-3,2,3)
 }
 function altarStone(c){
  // Origins are ground centres, with the last step just below the player's feet.
  oval(c,'#180717a6',0,1,48,7);
  bar(c,ink,0,-26,22,28);bar(c,plum,0,-23,20,21);
  bar(c,slate,0,-21,17,17);bar(c,edge,0,-21,13,17);
  bar(c,ink,0,-31,16,6);bar(c,lilac,0,-28,15,3);trim(c,0,-32,16);trim(c,0,-25,20);
  // A crescent in the central block.
  oval(c,ink,0,-14,7,7);oval(c,gold,0,-14,5,5);oval(c,edge,2,-16,5,5);
  box(c,sun,-5,-16,1,4);bar(c,brass,0,-10,3);trim(c,0,-6,16);
  twin(c,0,()=>{
   box(c,copper,15,-21,2,14);box(c,gold,15,-20,1,10);
   box(c,ink,19,-5,19,8);box(c,slate,21,-4,15,5);box(c,lilac,21,-4,15);
   box(c,ink,21,-34,15,31);box(c,slate,23,-30,11,25);box(c,edge,24,-30,8,25);
   box(c,copper,23,-30,1,24);box(c,rose,33,-30,1,24);
   trim(c,28,-35,7);trim(c,28,-20,7);
   diamond(c,'#ff4729',28,-12,3);box(c,velvet,27,-12,2);
   diamond(c,brass,28,-26,2)
  });
  carpet(c,0,-5,17,false)
 }
 function drawCamp(c,t){
  c.save();c.imageSmoothingEnabled=false;
  oval(c,'#ed0e2e36',0,0,59,14);oval(c,'#ff213354',0,0,55,12);
  oval(c,'#ff4a4dbb',0,0,52,10);oval(c,'#530a23ba',0,0,50,8);
  for(const d of [-1,1]){
   box(c,'#ff645b',d*55-3,0,6,2);box(c,'#ff5b38',d*40-2,9,5);
   flame(c,d*28,-36,t)
  }
  altarStone(c);
  // Keep the lower facet above the equipped title on the altar approach.
  // Only the floating jewel moves. The pedestal stays on the street.
  c.translate(0,-10);
  halo(c,0,-64,24,t);
  bar(c,'#f53a27',0,-95,2,72);box(c,gold,-1,-94,2,71);
  for(const [x,y] of [[-28,-73],[25,-63],[18,-86],[-16,-50],[20,-48]])
   gleam(c,x,y,2+round(sin(3*t+x)));
  jewel(c,0,-65+round(sin(2*t)*1.5),t,54);
  c.restore()
 }
 // One half of the doorway. Each voussoir steps inwards towards the keystone.
 function arch(c,lit){
  const drape=lit?'#8c0c30':'#311427',fold=lit?'#510624':'#220f21',
   edgeLight=lit?scarlet:'#4a2038';
  box(c,fold,52,34,14,104);box(c,drape,54,58,5,76);box(c,edgeLight,54,78,2,40);
  box(c,drape,61,52,4,76);
  // Dark knife pleats behind the raised swags.
  for(const [x,y] of [[44,54],[47,60],[50,64],[53,68],[56,71],[59,73],[62,75]]){
   box(c,ink,x,29,3,y-27);box(c,drape,x,29,3,y-29);
   box(c,edgeLight,x,y-10,3,9)
  }
  box(c,fold,47,38,2,17);box(c,fold,56,45,3,19);
  const hems=[16,22,28,32,35,38,40,41,42,42,42,42];
  for(let i=0;i<hems.length;i++){
   const x=28+i*3,y=hems[i];
   box(c,ink,x,10,3,y-8);box(c,fold,x,10,3,y-10);
   box(c,edgeLight,x,10,3,y-14);
   if(i>1)box(c,drape,x,10,3,hems[i-2]-12);
   if(i>3)box(c,fold,x,10,3,hems[i-4]-14)
  }
  box(c,ink,64,40,16,99);
  for(let i=0;i<4;i++){
   const y=45+i*21;
   box(c,slate,65,y,13,20);box(c,lilac,66,y+1,9,18);
   box(c,i%2?slate:'#564464',68,y+1,8,18);
   box(c,lit?rose:lilac,65,y+1,2,18);box(c,lilac,66,y,12);
   box(c,plum,76,y+1,2,18);box(c,plum,67,y+19,11)
  }
  const archTop=[-2,-2,-2,-2,-2,-2,-2,-1,-1,-1,0,0,1,1,2,3,4,5,6,8,10,12,15,18,21,26,32];
  for(let i=0;i<archTop.length;i++){
   const x=3*i,y=archTop[i],h=Math.min(39-y,14+(i>18?i-18:0));
   box(c,ink,x,y,3,h+3);box(c,plum,x,y+1,3,h);
   box(c,slate,x,y+1,3,h-5);box(c,lilac,x,y+2,3,2);
   if(i%5===3)box(c,plum,x,y,1,h-4)
  }
  if(lit){box(c,copper,2,15,22,2);box(c,brass,3,15,20)}
  box(c,ink,61,39,22,10);box(c,lilac,63,40,18,7);
  if(lit){trim(c,72,40,10);box(c,brass,64,46,15)}
  for(const [x,y,w,h] of [[62,119,19,10],[60,127,23,10],[58,136,28,8]]){
   box(c,ink,x-1,y-1,w+2,h+2);box(c,slate,x,y,w,h);
   box(c,lilac,x,y,w,2);box(c,lit?rose:lilac,x,y,3,2)
  }
  bar(c,ink,48,111,3,18);bar(c,lit?brass:slate,48,111,2,18);
  box(c,lit?sun:lilac,47,112,1,15);
  for(const y of [106,127]){
   if(lit)trim(c,48,y,6);else bar(c,slate,48,y,6,3)
  }
  bar(c,ink,48,130,11,14);bar(c,slate,48,132,10,10);
  bar(c,lit?brass:lilac,48,131,9,2);bar(c,lit?sun:lilac,48,131,7)
 }
 function doorway(c,lit){
  box(c,'#120816',0,0,192,160);
  c.save();c.translate(96,0);
  oval(c,lit?'#310c21':'#1d0e21',0,88,74,81);
  if(lit){
   oval(c,'#440722',0,82,55,69);bar(c,brass,0,10,30,4);bar(c,gold,0,10,29)
  }
  twin(c,0,()=>arch(c,lit));
  gemSeal(c,0,10,6,lit);
  for(let i=0;i<3;i++){
   const h=79+i*5,y=142+i*6;
   bar(c,ink,0,y,h+2,6);bar(c,i?plum:slate,0,y+1,h,5);
   bar(c,i?slate:lilac,0,y+1,h,2);
   for(const s of [-1,1])box(c,edge,s*(68+i*3),y+1,2,5)
  }
  bar(c,ink,0,110,27,31);bar(c,plum,0,112,25,27);
  bar(c,slate,0,120,21,18);bar(c,'#362944',0,122,19,14);
  for(const d of [-1,1]){
   box(c,lit?brass:lilac,d*21-1,119,3,18);
   box(c,lit?gold:slate,d*21,120,1,16)
  }
  gemSeal(c,0,129,5,lit);
  for(const [y,r] of [[109,23],[117,32],[138,37]]){
   if(lit)trim(c,0,y,r);else{bar(c,ink,0,y-1,r+1,5);bar(c,lilac,0,y,r,2);bar(c,slate,0,y+2,r)}
  }
  carpet(c,0,142,46,true);
  if(!lit)box(c,'#100c254a',-96,0,192,160);
  c.restore()
 }
 let stone,empty,crystal;
 function jewel(c,x,y,t,size){
  // Draw the original cut and its two orbital depths on their native grid,
  // then sample once with nearest neighbour to fit the smaller camp pedestal.
  crystal??=surface(74,74);
  const g=crystal.getContext('2d'),u=t+2;
  g.clearRect(0,0,74,74);g.save();g.translate(37,37);
  exHeartArt.band(g,u,true);exHeartArt.crystal(g,u);exHeartArt.moon(g,u);
  exHeartArt.band(g,u,false);g.restore();
  c.drawImage(crystal,x-size/2,y-size/2,size,size)
 }
 function drawHall(c,t,lit){
  let base=lit?stone:empty;
  if(!base){
   base=surface(192,160);doorway(base.getContext('2d'),lit);
   if(lit)stone=base;else empty=base
  }
  c.save();c.imageSmoothingEnabled=false;c.drawImage(base,0,0);
  if(lit){
   halo(c,96,64,35,t);
   bar(c,'#fa291b',96,23,2,86);bar(c,gold,96,23,1,86);
   for(const d of [-1,1]){
    flame(c,96+d*48,106,t);
    for(const dy of [-1,1])for(let i=0;i<7;i++)
     box(c,i>4?sun:gold,95+d*(21+i),64+dy*(24+i),2,2);
    box(c,gold,95+d*38-3,73,7,2)
   }
   for(const [x,y,r] of [[63,46,3],[109,23,2],[132,55,2],[80,96,1]])
    gleam(c,x,y,r+round(sin(3*t+x)));
   jewel(c,96,63+round(sin(2*t)*2),t,74)
  }
  c.restore()
 }
 return {drawCamp,drawHall}
})();
function exHeartDrawAltar(ctx,t=0){exHeartHonorArt.drawCamp(ctx,t)}
function exHeartDrawExhibit(ctx,t=0,lit=false){exHeartHonorArt.drawHall(ctx,t,lit)}
