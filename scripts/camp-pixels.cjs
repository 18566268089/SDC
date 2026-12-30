'use strict';
// U2-N · Ashmoon under repair. Original integer pixel art, no external sources.
// node scripts/camp-pixels.cjs [--check]   (same dependencies as shop-pixels)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const canvas=require('./shop-pixels/raster.cjs');
const ink='0b0717',deep='180f25',shade='291831',slate='453451',mauve='705263',
 iron='767188',steel='abb1b4',bone='f4e3c1',white='fffae4',
 wine='4c142a',red='892338',vermilion='cf3b37',oak='492136',cedar='783638',
 rust='a34c35',copper='cd7339',gold='f9ab49',light='ffdb77',flame='ff6224';

function ramparts(){
 const g=canvas(240,68),{r,d,l,p,s}=g;
 // Dusk, clouds and the ember moon
 for(const [y,c] of [[0,'231d40'],[5,'37254c'],[11,'573051'],[17,'843852'],[23,'b64b4b'],[29,'d96140'],[34,'f18646']])r(0,y,240,68-y,c);
 for(const [x,y] of [[45,8],[81,3],[73,8],[104,6],[119,2],[130,12],[153,6],[167,11]])d(x,y,'e1a887');
 for(const [x,y,w,c] of [[47,14,48,'432647'],[103,19,54,'5d2a4d'],[33,20,42,'6f3049'],[64,25,33,'963844'],[121,25,36,'8b3144']]){
  p([x,y,x+9,y-3,x+17,y-3,x+25,y-1,x+w,y,x+w-14,y+1,x,y+1],c);
  l(x+w-6,y+3,x+w+5,y+3,c);
 }
 const disc=(cx,cy,rad,c)=>{
  for(let y=-rad;y<=rad;y++){
   const w=Math.floor(Math.sqrt(rad*rad-y*y));
   l(cx-w,cy+y,cx+w,cy+y,c);
  }
 };
 disc(96,21,12,'d85d40');disc(96,21,11,gold);disc(96,21,10,light);disc(96,20,9,'fff0ac');
 p([72,24,86,23,95,24,88,25,72,25],'dc613d');l(83,26,90,26,'f99143');
 l(103,18,117,18,'ec7741');l(101,20,113,20,'ee8842');
 p([36,29,48,25,55,30,65,26,72,34,94,37,105,32,125,38,151,26,154,30,174,20,180,44,36,44],'78304a');
 p([37,29,50,31,60,38,71,36,83,41,100,40,126,35,145,32,155,34,170,24,173,49,37,49],'512944');
 // Distant citadel silhouetted against the moon
 function spire(x,y,w,roof,c){
  r(x,y,w,45-y,c);
  p([x-1,y,x+(w>>1),y-roof,x+w,y],c);
  l(x,y+1,x,y+7,'b44e49');
  for(let i=x+2;i<x+w;i+=3)r(i,y+2,1,2,gold);
 }
 for(const args of [[74,37,4,5],[81,34,4,7],[94,34,6,4],[101,30,5,8],[106,24,7,12],[114,26,5,8],[118,20,7,12],[125,26,9,5],[133,22,4,9],[141,28,5,7],[156,20,5,7]])
  spire(...args,'46203c');
 l(121,9,121,3,shade);p([121,3,127,4,123,5,121,5],wine);
 p([43,37,69,43,87,42,105,36,109,31,122,28,147,36,174,25,174,54,43,54],'2f1c36');
 for(const args of [[56,37,4,7],[67,42,4,5],[87,40,6,6],[99,39,7,5],[111,33,5,8],[119,30,6,5],[129,35,5,10],[138,33,5,6],[146,30,7,8]])
  spire(...args,'2f1c36');
 for(const [x,y] of [[54,42],[71,44],[79,43],[93,43],[96,41],[105,39],[108,36],[119,36],[124,35],[132,40],[139,38],[144,37]])d(x,y,gold);
 // Parapet and stone blocks in courses. The open notch leaves the city visible.
 const block=(x,y,w,h,col,top)=>{
  r(x,y,w,h,col);r(x,y,w,1,top);r(x,y,1,h-1,top);
  d(x+w-1,y,shade);d(x,y+h-1,shade);
  if(w>8)r(x+2,y+1,3,1,slate);
 };
 const wall=(x,y,n,w,h,rows)=>{
  r(x-1,y-1,n*w+2,rows*h+2,deep);
  for(let j=0;j<rows;j++){
   let a=x;
   for(let i=0;i<n+(j%2);i++){
    const size=(j%2&&(i===0||i===n))?w/2:w;
    block(a,y+j*h,size-1,h-1,(i+2*j)%3?'34243b':'2b2038',j?slate:mauve);
    a+=size;
   }
  }
 };
 wall(0,48,16,12,5,4);
 for(const x of [47,67,127,147])wall(x,42,1,12,5,1);
 wall(0,37,3,12,5,3);wall(0,31,2,12,5,2);wall(138,39,2,12,5,3);
 // Carpenter's hoist, scaffold, tie beams and hanging load
 function brace(x,y,u,v){
  for(let j=-2;j<3;j++)l(x+j,y,u+j,v,ink);
  for(let j=-1;j<2;j++)l(x+j,y,u+j,v,oak);
  l(x+1,y,u+1,v,cedar);
 }
 brace(7,46,43,18);brace(5,6,42,37);brace(43,18,59,6);
 for(const [x,y,ht] of [[6,-2,57],[23,2,54],[40,0,59]]){
  r(x-1,y,6,ht,ink);r(x,y,4,ht,oak);r(x+2,y,2,ht,cedar);r(x+3,y,1,ht,rust);
  for(const v of [6,21,39]){r(x-1,v,6,4,ink);r(x,v,4,1,rust);r(x,v+2,4,1,cedar)}
 }
 for(const [y,w] of [[4,69],[19,51],[37,54]]){
  r(0,y,w,4,ink);r(0,y,w-1,2,oak);r(1,y,w-2,1,cedar);r(w-7,y,6,1,copper);
  for(const x of [7,24,41])r(x,y,2,2,deep);
 }
 for(const x of [60,62])l(x,5,x,23,deep);
 r(59,3,5,5,deep);r(60,4,3,2,rust);r(59,21,5,4,deep);d(61,22,gold);
 l(61,24,54,31,shade);l(61,24,68,31,shade);
 r(52,30,19,7,ink);block(53,31,8,4,slate,mauve);block(62,31,8,4,slate,mauve);
 for(const x of [55,67])r(x,30,1,6,shade);
 p([10,7,21,7,21,27,19,29,16,25,14,32,10,29],wine);
 p([17,8,20,8,20,26,18,22],red);l(20,10,20,23,vermilion);
 p([12,15,15,10,18,15,15,21],rust);r(15,14,1,4,gold);
 // Foreground stone flags
 r(0,55,240,13,deep);
 for(const [y,n] of [[55,17],[58,25],[62,34],[67,37]]){
  for(let x=-(y%7)*4;x<240;x+=n){
   r(x,y,n-2,2,shade);r(x+4,y,n-7,1,x>140&&x<210?rust:slate);
  }
 }
 // Forge chimney and layered shingle roof
 wall(194,-7,2,12,5,6);
 p([146,21,179,4,212,4,239,-10,240,51,149,51],ink);
 p([145,21,180,5,210,5,239,-10,239,21],shade);
 for(let i=0;i<4;i++){
  const y=6+i*4,x0=181-i*8;
  for(let x=x0;x<240;x+=10){
   p([x,y,x+8,y,x+6,y+2,x-3,y+2],(x+i)%3?slate:'37223e');
   l(x-3,y+2,x+2,y+2,i%2?mauve:slate);
  }
  l(x0-4,y+1,x0+1,y-1,rust);
 }
 r(147,22,93,4,ink);r(149,22,91,2,oak);r(147,21,93,1,cedar);
 for(const x of [151,162,173,184,195,206,217,228,239]){r(x,22,5,5,ink);r(x+1,23,3,2,cedar)}
 wall(151,27,9,10,5,6);
 for(const x of [152,226]){
  r(x-1,23,10,34,ink);r(x+1,25,5,30,oak);r(x+2,26,2,26,cedar);
  r(x+1,27,1,24,rust);r(x-2,51,12,6,ink);r(x,52,8,4,slate);
 }
 // Firelit lintel, firebox, coals and sparks
 p([169,55,169,37,174,29,183,25,201,25,210,30,215,38,215,55],ink);
 p([170,54,170,37,176,30,184,26,200,26,209,31,213,38,213,54],cedar);
 for(const [x,y,u,v] of [[173,33,181,38],[179,28,184,34],[186,26,188,32],[198,26,196,32],[205,29,200,35],[211,34,205,38]])l(x,y,u,v,deep);
 for(const x of [170,207])for(const y of [39,44,49])r(x,y,7,1,deep);
 p([176,54,176,37,181,32,186,30,198,30,203,32,208,37,208,54],copper);
 p([177,53,177,37,182,32,187,31,197,31,202,32,207,37,207,53],wine);
 p([177,51,177,42,182,46,184,37,189,46,198,33,196,44,201,41,202,47,207,41,207,51],rust);
 p([178,52,178,44,181,49,186,41,184,46,188,46,193,36,193,44,196,48,204,41,202,49,206,46,206,52],flame);
 p([179,51,182,47,185,50,190,42,191,48,194,46,197,50,203,46,203,51],gold);
 p([182,51,190,46,193,50,200,48,203,51],light);
 r(173,52,38,5,oak);r(173,52,38,1,copper);r(176,51,32,1,ink);
 for(const x of [178,182,186,190,194,198,202,206]){r(x,48,1,4,ink);d(x,47,light)}
 for(const [x,y] of [[180,38],[183,35],[188,41],[192,33],[195,39],[198,36],[203,38],[180,46]])d(x,y,gold);
 for(const [x,y,w] of [[166,56,20],[188,55,19],[175,58,15],[180,60,18],[195,63,10],[156,64,18]])r(x,y,w,1,copper);
 // Heavy iron anvil on a stump and a tilted hammer
 r(146,55,21,12,ink);r(148,57,16,8,oak);r(160,56,4,9,cedar);l(164,57,164,64,rust);
 for(const x of [150,154,158])r(x,58,1,6,deep);
 r(145,61,22,2,ink);r(160,61,6,1,slate);d(164,61,iron);
 p([128,43,141,43,141,41,169,41,169,48,161,49,161,52,167,54,167,57,144,57,144,54,150,52,150,49,139,49,132,46],ink);
 r(142,42,26,1,steel);r(142,43,26,1,slate);r(130,43,11,1,iron);
 p([131,44,141,44,146,47,139,47],slate);
 p([165,44,167,44,167,47,160,48,160,52,165,55,157,55,156,49],shade);
 l(162,48,167,47,copper);l(165,55,161,53,rust);l(149,54,153,52,slate);
 p([150,34,153,30,177,39,176,43],ink);l(153,32,175,40,rust);l(154,33,175,41,oak);
 p([145,27,159,31,155,41,141,37],ink);p([146,28,157,31,154,39,143,36],slate);
 l(146,28,157,31,steel);l(157,32,154,39,copper);p([146,30,155,33,154,36,144,33],shade);
 // Left rubble, recessed door and a brazier
 wall(-6,44,3,12,5,5);wall(-7,36,2,12,5,2);
 wall(18,54,2,12,5,3);wall(37,59,2,10,5,2);
 r(31,53,21,3,ink);p([36,55,48,55,46,58,38,58],oak);
 r(39,58,6,7,ink);l(44,58,44,63,cedar);
 s(32,38,[
  '.........f.........','........ff.........','.......frf.........','.......fr..f.......',
  '....f.frf..f.......','....ffrgf..rf......','..f.fggff.ffr..f...','..fffgff.frgf.ff...',
  '...fggf.ffggfff....','..rfggfffggggfr....','..rgggggghggggrf...',
  '...fgghhhwhggff....','...gghwhwwhhggg....','....ghwwwgwhgg.....','..k.kk.kk.kk.k.k...'
 ],{r:rust,f:flame,g:gold,h:light,w:white,k:ink});
 for(const [x,y] of [[32,42],[36,37],[50,45],[44,34],[45,41],[38,32],[54,48]])d(x,y,light);
 r(33,53,17,1,rust);r(37,53,8,1,gold);
 for(const [x,y] of [[17,52],[20,44],[43,59],[27,54]])r(x,y,8,1,rust);
 return g;
}


// Reading order on the 4 × 3 sheet. A transparent gutter separates the silhouettes.
const actors=['priest','knight','merchant','vault','smith','master','alchemy','enchanter','antiquary','archive','raven','astrologer'];
const plum=['281433','50244a','85376a','cb6d94'],
 teal=['112033','16404a','276567','64aca1'],
 blue=['181536','2e3366','425299','83a1db'],
 ruby=[wine,red,vermilion,'ff8360'],
 ash=[shade,slate,iron,steel],
 pearl=[slate,'84665e','cba379',bone],
 violet=['201339','412161','7446a0','bc81d3'],
 green=['101e2a','14423d','267451','6bc985'];

function portrait(who){
 const g=canvas(48,48),{r,d,l,p,s}=g;
 function gem(x,y,c,h){
  p([x,y-4,x+4,y,x,y+5,x-4,y],ink);
  p([x,y-3,x+3,y,x,y+4,x-3,y],copper);l(x-3,y,x,y-3,light);
  p([x,y-2,x+2,y,x,y+2,x-2,y],c);d(x,y-1,h);d(x-1,y,h);
 }
 function mantle([a,b,c,h],trim){
  p([2,45,5,39,15,33,16,27,32,27,35,33,42,36,45,45],a);
  p([3,45,6,39,16,34,13,40,22,45],b);
  p([31,36,38,35,42,37,45,45,38,45],b);
  p([3,45,6,39,14,35,11,39,6,41],c);
  l(6,39,14,35,h);l(39,36,43,39,c);
  p([15,29,33,30,36,34,27,45,17,37],ink);
  p([11,31,19,35,27,42,38,32,37,38,30,45,23,45,16,40],b);
  p([11,31,19,35,26,42,18,39,14,36],c);l(12,32,19,35,h);
  l(14,38,23,45,trim);l(31,44,37,38,trim);
 }
 function hood([a,b,c,h],trim){
  const pointed=who==='priest'||who==='astrologer';
  if(pointed){
   p([7,22,11,12,24,2,31,5,38,14,40,27,37,35,28,40,13,35,9,25],b);
   p([7,22,11,12,24,2,29,5,20,7,17,15,10,22],c);
   l(8,19,11,12,h);l(11,12,24,2,h);
  }else{
   p([5,15,12,7,22,3,31,5,38,14,40,27,37,35,28,40,13,35,9,25,12,13],b);
   p([5,15,12,7,22,3,29,5,20,7,17,15,10,22,13,11],c);
   l(6,14,13,7,h);l(14,7,22,3,h);
  }
  p([10,25,20,11,23,7,31,6,38,14,39,22,33,16,24,16,15,22,14,30],c);
  l(23,3,30,5,h);l(10,22,17,13,h);
  p([10,23,15,27,17,33,26,39,15,36,11,31],a);
  p([11,25,16,29,18,35,14,32],c);l(11,25,14,31,h);
  p([16,22,22,13,28,9,32,10,39,19,39,28,34,35,29,39,21,35,16,29],trim);
  p([17,23,23,14,29,11,32,12,38,20,38,28,33,34,29,37,22,34,17,29],ink);
  l(16,22,22,13,h);l(23,13,28,9,h);
 }
 function eyes(c,h){
  r(22,22,4,2,c);r(32,22,3,2,c);r(23,22,2,2,h);r(33,22,1,2,h);
 }
 function face(bronzed=false){
  const skin=bronzed?'b06346':'d1865d',hi=bronzed?'e8995c':'ffc98a';
  p([15,13,24,9,32,11,36,17,35,23,37,26,35,28,34,32,30,36,24,35,17,30,15,26,12,25,12,21,15,21],oak);
  p([19,15,31,13,35,17,34,22,36,26,34,27,33,32,30,35,24,33,20,29],skin);
  p([20,16,24,13,31,14,33,17,28,18,28,21,25,18,21,18],hi);
  p([20,24,25,25,22,28,20,27],hi);l(29,22,31,26,hi);r(24,32,4,1,hi);
  p([19,19,25,19,28,21,25,24,20,23],cedar);p([31,21,35,19,35,23,32,24],cedar);
  r(21,21,5,2,ink);r(32,21,3,2,ink);r(22,22,2,1,light);d(33,22,light);
  l(30,27,32,27,oak);r(26,30,6,1,wine);l(13,22,15,24,copper);
 }
 function beard([a,b,c,h]){
  p([16,24,23,29,29,27,33,28,35,25,36,31,34,39,28,44,27,42,23,43,18,38,15,32],a);
  p([17,25,22,30,24,34,28,35,34,32,33,38,28,43,28,39,24,41,19,36],b);
  p([18,26,22,30,25,37,20,34],c);
  p([32,33,28,36,27,40,30,38],c);l(28,37,28,39,h);
  p([20,31,25,27,30,27,34,29,35,32,30,30,27,30,24,32,19,33],c);
  l(23,29,28,27,h);r(26,31,6,1,ink);r(27,32,3,1,cedar);
  l(16,25,18,33,h);
 }
 function specs(c,h){
  for(const x of [19,30])s(x,19,['.kkkkkk.','khcccchk','kcaaahck','kcaahack','kcaaaack','khcccchk','.kkkkkk.'],{k:ink,c:gold,h,a:c});
  r(27,21,3,1,gold);
 }
 function cap([a,b,c,h]){
  p([8,15,16,7,25,4,34,8,39,15,37,20,29,17,17,17,11,21],a);
  p([8,15,16,7,25,4,32,7,23,8,17,14],b);
  p([12,14,18,7,24,5,18,11,26,9,22,13],c);
  l(11,12,16,7,h);l(17,7,25,4,h);
  p([10,16,23,13,35,14,38,17,22,16,11,19],b);
  l(11,17,23,14,copper);l(23,14,35,15,gold);l(11,18,21,16,gold);
 }
 function locks([a,b,c,h]){
  p([10,43,9,33,12,24,10,16,14,10,23,6,31,7,38,16,37,27,40,35,38,42,30,37,21,38],a);
  p([10,41,13,28,12,16,17,10,26,7,16,22,18,33],b);
  l(11,33,13,23,c);l(13,16,16,11,h);
  face();
  p([12,35,15,25,13,19,18,11,26,8,34,10,38,17,30,13,26,18,20,20,23,16,18,19,19,27,17,32],b);
  p([12,36,15,27,14,18,21,12,29,10,22,14,17,20,17,28],c);
  l(14,19,19,13,h);l(21,13,26,11,h);
 }
 if(who==='priest'){
  mantle(ruby,gold);hood(pearl,gold);face();
  p([17,24,20,17,30,12,37,17,33,19,29,21,24,20,21,23],oak);
  l(20,19,26,20,bone);l(32,20,35,19,bone);beard([slate,iron,steel,bone]);gem(28,10,red,light);
  // Brass stave and hanging soul lantern
  r(10,21,3,25,ink);r(11,22,1,24,copper);r(4,19,10,2,ink);r(5,19,8,1,gold);
  s(2,21,['...g...','...c...','..ccc..','.kgcgk.','kkgggkk','kggghgk','kghwhgk','kghwhgk','kghwhgk','kghhhgk','kkgggkk','.kccck.','..kkk..','...g...'],{g:gold,c:copper,w:white,h:light,k:ink});
 }else if(who==='knight'){
  mantle(ash,copper);
  // Plume and cheek plates
  p([2,25,5,11,11,5,19,2,26,3,30,9,21,11,14,10,7,19,7,15],wine);
  p([3,17,7,8,15,3,23,2,29,7,19,5,10,9],red);
  p([5,11,12,4,20,2,25,3,15,5],vermilion);l(8,7,15,3,'ff8455');
  p([8,30,8,18,15,11,26,7,35,12,40,20,41,30,34,39,25,40,14,35],ink);
  p([10,27,10,17,16,11,25,9,32,11,38,17,26,18,15,23,15,30],slate);
  p([11,21,12,15,18,11,24,10,18,15,17,20],iron);
  l(11,17,17,11,steel);l(18,11,24,9,bone);
  p([16,19,27,16,36,15,40,18,33,19,30,24,23,21,16,21],iron);
  l(17,19,29,16,steel);r(28,16,8,1,bone);
  p([17,23,28,25,27,27,21,26],flame);l(20,24,26,25,light);l(22,25,26,26,white);
  p([33,24,39,21,37,24,33,26],gold);l(34,24,37,22,white);
  p([16,27,24,29,30,28,33,22,35,27,40,25,39,31,34,38,29,38,17,33],slate);
  p([30,28,33,22,32,36,29,38],iron);l(30,28,32,23,steel);l(17,27,24,29,iron);
  for(const x of [20,23,26])l(x,30,x+1,33,ink);
  r(12,23,3,4,copper);d(13,24,light);
  p([7,28,16,33,26,38,39,36,35,43,26,45,13,37],wine);
  p([8,28,18,33,24,38,14,35],red);l(8,28,17,33,vermilion);
  p([2,45,4,37,11,33,18,37,19,43,10,40],slate);l(4,37,11,33,steel);l(11,33,17,36,iron);
  p([4,38,11,34,16,37,10,36],iron);r(7,38,2,2,copper);d(7,38,light);
  l(19,37,26,40,red);l(28,40,36,38,red);l(23,42,30,44,red);
  l(34,31,37,28,iron);l(33,34,37,30,iron);
 }else if(who==='merchant'||who==='raven'){
  const bird=who==='raven',cloth=bird?ruby:plum;
  mantle(cloth,copper);hood(cloth,bird?rust:gold);
  eyes(bird?vermilion:gold,bird?'ff8795':white);
  if(bird){
   for(let j=0;j<3;j++){
    const y=32+j*4;
    p([2,y+4,11,y-3,23,y+3,10,y,5,y+4],slate);l(3,y+2,11,y-3,iron);
   }
   p([21,28,29,24,38,33,30,31,28,34],shade);l(29,24,37,32,iron);
   p([29,25,36,32,30,30],slate);
   p([9,16,3,11,8,12,5,7,10,10,10,3,16,11],shade);l(11,6,13,10,iron);
   l(11,13,5,10,slate);
   p([17,29,24,34,35,35,41,31,38,37,25,40],wine);l(18,29,26,34,red);
  }else{
   gem(29,10,'198e95','abffdc');
   for(const x of [16,38]){r(x,26,1,4,gold);r(x-1,30,3,3,copper);d(x,31,light)}
   p([18,26,26,29,37,26,34,32,29,36,24,34],plum[0]);
   l(18,26,26,29,plum[1]);l(27,29,36,26,plum[1]);
   for(const [x,y] of [[21,29],[25,31],[29,32],[33,30],[36,28]])d(x,y,gold);
   gem(26,40,'429899','abffdc');
  }
 }else if(who==='vault'){
  mantle(teal,gold);face(true);cap(teal);gem(26,14,'2f997d','b0ffe6');
  p([19,30,24,27,31,27,36,30,31,30,28,29,23,31],shade);
  l(20,29,25,27,iron);r(26,31,6,1,oak);
  p([24,33,31,33,29,37,27,37],shade);l(26,34,27,36,slate);
  l(20,19,26,18,shade);r(32,18,3,1,shade);
  l(38,38,42,40,light);l(38,40,42,42,copper);l(38,42,41,44,copper);
  s(5,31,['..kkkk..','.kghhgk.','kggkkggk','kgkkkkgk','kggkkggk','.kggggk.','..kggk..','..kggk..','..kgggk.','..kggk..','..kghggk','..kkkkk.'],{g:gold,h:light,k:ink});
 }else if(who==='smith'){
  mantle([oak,cedar,rust,gold],iron);face(true);
  p([12,20,15,13,22,9,29,8,35,12,37,18,31,16,21,16,18,24],rust);
  p([16,15,22,9,29,9,33,12,26,12,23,15],copper);
  l(16,14,22,9,gold);l(22,9,28,8,light);
  r(13,13,25,4,shade);r(15,14,22,1,iron);
  for(const x of [17,28]){r(x,11,9,7,ink);r(x+1,12,7,5,copper);r(x+2,13,5,3,slate);l(x+2,15,x+4,13,steel)}
  beard([oak,cedar,rust,gold]);
  p([17,31,20,37,25,40,32,39,35,35,34,42,22,44,17,40],cedar);
  l(18,35,21,39,rust);l(24,39,25,41,rust);l(31,39,34,37,rust);
  l(12,21,13,25,gold);l(21,19,26,20,oak);
  p([4,43,4,38,11,33,17,36,13,42],slate);l(5,37,11,33,gold);r(7,38,2,2,copper);
 }else if(who==='master'){
  mantle([shade,wine,red,vermilion],gold);face();beard(ash);
  p([10,10,9,5,13,2,19,2,22,7,14,13],slate);p([10,8,12,3,17,2,13,6],steel);
  p([20,35,24,40,29,40,34,36,31,42,25,45],iron);l(24,39,25,44,steel);
  p([10,28,10,15,14,8,20,5,31,6,37,14,27,12,17,18,15,29],iron);
  p([11,17,15,9,22,6,26,7,17,12],steel);l(12,13,19,6,bone);
  p([5,31,9,22,13,17,16,19,10,31,10,26],red);
  p([10,14,23,11,35,12,38,17,24,16,10,19],wine);
  l(10,14,22,11,vermilion);l(12,16,26,13,red);r(26,13,9,1,red);
  l(20,18,26,20,bone);l(32,20,35,18,bone);l(24,23,23,26,red);
  p([3,44,4,37,11,31,16,34,19,41,11,39],slate);l(4,37,11,31,light);l(11,31,16,34,copper);
 }else if(who==='alchemy'){
  mantle(green,gold);locks([wine,'792238','b44236','fc9658']);
  p([10,15,12,8,19,3,21,7,30,10,36,15],green[1]);
  p([11,12,12,8,18,4,16,10,24,11],green[2]);l(11,9,18,3,green[3]);
  p([2,20,12,13,31,12,43,17,27,16,13,19],green[0]);
  l(4,18,13,13,green[3]);l(14,13,32,12,copper);gem(19,14,green[2],light);
  s(5,31,['...ggg...','...dhh...','...dhh...','..daahh..','.ddaaahh.','..ahaahh.','.ggahhhg.','ggggahhgg','ggghhhggg','aggggggga','.aaaaaaa.'],{d:slate,h:bone,a:green[2],g:'81f57b'});
 }else if(who==='enchanter'){
  mantle(blue,steel);hood(blue,steel);
  p([4,18,6,9,14,4,18,7,12,11,11,19],blue[1]);
  p([4,18,6,9,14,4,11,10],blue[2]);l(6,9,14,4,blue[3]);
  face();l(19,20,26,20,blue[0]);l(32,20,35,19,blue[0]);eyes('72bfff','b4fdff');
  p([18,25,27,28,37,24,37,30,30,37,24,35,19,31],blue[0]);
  p([19,26,28,29,37,25,31,31,23,30],blue[1]);l(24,32,30,34,blue[1]);gem(29,10,'4594e2','8efcff');
  for(const [x,y] of [[15,26],[18,31],[35,33]]){l(x-1,y,x+1,y,'65dbff');l(x,y-2,x,y+2,'65dbff')}
  p([3,35,9,26,14,35,9,44],blue[1]);p([4,35,9,27,8,40],blue[3]);
  p([9,27,13,35,9,39],'46a4df');l(4,35,9,27,'87ffff');l(9,27,9,40,'86f2ff');
 }else if(who==='antiquary'){
  mantle(teal,copper);face(true);beard(pearl);cap(teal);specs('344969','9ddbe4');
  p([25,35,28,37,33,34,30,42,28,45,26,41],bone);l(25,36,27,41,pearl[2]);
  l(15,39,21,44,teal[3]);r(13,35,2,2,gold);
  r(21,4,9,2,oak);r(22,4,7,1,light);
 }else if(who==='archive'){
  mantle(plum,gold);locks([shade,'54223c','8f4940','e19762']);specs('#603854','f2c6ab');
  p([10,13,16,6,24,4,33,6,38,12,22,10],shade);l(10,13,24,10,iron);
  p([10,10,11,5,17,3,21,5,19,9],cedar);l(11,6,15,3,rust);
  r(14,7,6,1,gold);l(32,8,37,6,copper);r(37,6,1,9,gold);r(36,12,3,4,vermilion);
  r(15,21,1,4,gold);r(14,25,3,3,light);d(15,26,rust);
  r(25,30,7,1,red);d(32,29,red);r(28,31,3,1,'fba17b');
  p([6,45,4,29,6,22,12,30,10,38],bone);l(6,23,9,44,copper);l(8,31,11,35,iron);
  l(5,29,7,31,iron);l(8,38,11,36,shade);
 }else if(who==='astrologer'){
  mantle(violet,gold);locks(ash);hood(violet,copper);face();
  p([13,36,17,19,21,16,18,24,19,30],iron);l(15,33,18,21,steel);
  p([34,31,37,23,39,37,36,32,35,34],steel);
  p([17,21,26,17,37,18,37,24,26,25,18,27],violet[0]);
  l(18,21,27,18,violet[2]);l(20,23,35,20,violet[1]);
  gem(29,10,'9467db','ffc7ef');
  for(const [x,y] of [[9,22],[14,11],[13,32],[36,16],[23,22]]){
   l(x-1,y,x+1,y,gold);l(x,y-2,x,y+2,light);d(x,y,white);
  }
  gem(27,40,'9467db','ffc7ef');
 }else throw Error('Missing dialogue portrait '+who);
 // Single-pixel silhouette stroke, including over bright in-world backgrounds.
 const outline=canvas(48,48);
 for(let y=0;y<48;y++)for(let x=0;x<48;x++){
  if(!g.data[(y*48+x)*4+3])continue;
  assert(x>=2&&x<=45&&y>=2&&y<=45,who+' intrudes into atlas gutter');
  outline.r(x-1,y,3,1,ink);outline.r(x,y-1,1,3,ink);
 }
 for(let i=0;i<g.data.length;i+=4)if(!g.data[i+3])g.data.writeUInt32BE(outline.data.readUInt32BE(i),i);
 return g;
}
function cast(){
 const sheet=canvas(192,144);
 for(const {avatar} of require('../docs/data/story.json').story_dialogue)assert(actors.includes(avatar),'Unknown speaker '+avatar);
 actors.forEach((actor,index)=>{
  const {data}=portrait(actor);
  for(let y=0;y<48;y++)data.copy(sheet.data,((Math.floor(index/4)*48+y)*sheet.width+(index%4)*48)*4,y*192,(y+1)*192);
 });
 return sheet;
}
async function encode(label,{width,height,data}){
 const out=path.resolve(__dirname,'../docs/assets/camp',label+'.webp');
 const check=process.argv.includes('--check');
 const raw={width,height,channels:4};
 const encoded=check ? await fs.readFile(out) : await sharp(data,{raw}).webp({lossless:true,effort:6}).toBuffer();
 const {data:decoded,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert(info.width===width && info.height===height && data.equals(decoded),label+' differs from source');
 if(!check){
  await fs.mkdir(path.dirname(out),{recursive:true});
  await fs.writeFile(out,encoded);
 }
 console.log(label+'.webp',width+'×'+height,encoded.length+' bytes',check?'verified':'written');
}
async function build(){
 await encode('ramparts',ramparts());
 await encode('portraits',cast());
}
build().catch(error=>{console.error(error);process.exitCode=1});
