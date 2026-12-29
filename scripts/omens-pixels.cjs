'use strict';
// U2-O · Hand-placed scenery for the observatory, noticeboard and hall of honours.
// node scripts/omens-pixels.cjs [--check]  ·  no image inputs
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const assert=require('node:assert/strict');
const canvas=require('./shop-pixels/raster.cjs');

const width=240,height=80;
const ink='0a0714',dark='171023',plum='302039',mauve='513042',
  iron='534058',steel='846175',mist='cda193',bone='fff0c1',
  umber='482032',oak='733534',rust='aa5332',bronze='ca763e',
  gold='f6af56',sun='ffdb7b',red='b42239',wine='741630',fire='f04b32',
  navy='1b1c3d',indigo='303267',iris='545597',blue='68a6cd',ice='acecfa',snow='edfffa';
function oval({r},x,y,w,h,c){
 for(let j=-h;j<=h;j++){
  const dx=Math.floor((w+.45)*Math.sqrt(1-j*j/((h+.35)*(h+.35))));
  r(x-dx,y+j,dx*2+1,1,c)
 }
}
function chain({l},points,c){
 for(let i=2;i<points.length;i+=2)l(points[i-2],points[i-1],points[i],points[i+1],c)
}
function flash({d,r},x,y,c,light,size=2){
 r(x-size,y,2*size+1,1,c);r(x,y-size,1,2*size+1,c);d(x,y,light)
}
function pin({r,d},x,y,metal=bronze,shine=bone){
 r(x-2,y-1,5,3,ink);r(x-1,y-2,3,5,ink);
 r(x-1,y-1,3,3,oak);r(x-1,y-1,2,2,metal);d(x-1,y-1,shine)
}
function stars(g){
 const {r,l,d,p}=g;
 // Night sky beyond the battlements. Constellation lines join just the named stars.
 r(0,0,width,height,navy);
 for(const [y,c] of [[11,'272759'],[23,indigo],[32,'423e7c'],[39,iris],[46,'966299']])r(0,y,width,56-y,c);
 p([45,1,99,5,116,10,94,8,65,6],indigo);
 p([107,30,131,26,161,26,190,20,146,31,121,31],'504d92');
 for(let i=0;i<62;i++){
  const x=(i*59+7)%229,y=(i*i*7+i*2+1)%43;
  d(x,y,[iris,blue,ice][i%3])
 }
 for(const [x,y,w,c] of [[11,31,27,iris],[87,31,22,'6861a6'],[93,35,42,'876ba8'],[150,38,31,'9266a2'],[178,35,24,iris],[86,43,22,'ae759e']]){
  p([x,y,x+5,y-1,x+10,y-1,x+14,y-3,x+w,y-2,x+w-2,y,x+7,y+1],c)
 }
 const trail=[22,10,41,16,70,6,83,10,129,20,152,8,174,11,189,27,208,19];
 chain(g,trail,iris);
 for(let i=0;i<trail.length;i+=2)flash(g,trail[i],trail[i+1],i%4?ice:blue,snow,1);
 for(const [x,y] of [[32,29],[80,25],[123,10],[157,30],[176,6],[201,11]])flash(g,x,y,blue,snow);
 // Crescent against a blue halo.
 oval(g,103,17,15,15,'394282');oval(g,103,17,13,13,'4763a0');
 oval(g,103,17,11,11,blue);oval(g,103,17,10,10,ice);oval(g,103,16,10,10,snow);
 oval(g,107,13,10,10,'394282');
 flash(g,108,15,ice,snow);d(114,12,blue);d(106,9,blue);
 l(85,24,95,24,'806ca7');l(110,25,124,25,iris);l(121,26,135,26,iris);
 // Mist, rooftops and spires.
 p([0,35,19,29,40,39,55,35,92,45,109,39,122,46,146,37,161,43,192,31,213,42,239,33,239,64,0,67],'373264');
 for(const [x,y,w,h] of [[24,41,7,11],[33,47,6,8],[83,44,7,7],[91,46,5,8],[102,47,8,6],[110,39,7,11],[117,44,5,7],[124,35,7,14],[132,42,9,7],[143,46,5,6],[186,41,8,6],[201,40,7,9],[211,45,7,6]]){
  r(x,y,w,60-y,navy);
  p([x-1,y,x+(w>>1),y-h,x+w,y],navy);l(x-1,y,x+(w>>1),y-h,iris);
  r(x+1,y+1,w-2,1,indigo);
  for(let i=1;i<w-1;i+=3)r(x+i,y+3,1,2,i%2?gold:mist)
 }
 p([0,49,24,46,43,53,87,51,95,48,100,54,117,51,128,46,144,49,159,45,190,51,201,47,239,50,239,60,0,60],dark);
 for(let i=0;i<3;i++)for(let j=-1;j<15;j++){
  const x=18*j+(i%2)*8,y=56+i*7;
  r(x,y,18,7,ink);r(x,y,17,6,navy);r(x,y,17,1,i?indigo:iris)
 }
 for(let x=6;x<240;x+=29){r(x,51,13,5,dark);r(x,51,12,4,indigo);r(x,51,12,1,iris)}
 // Two piers and the springline of the arch.
 for(const side of [0,1]){
  const X=x=>side?239-x:x;
  const block=(x,y,w,h,c)=>r(X(x)-(side?w-1:0),y,w,h,c);
  p([X(0),0,X(51),0,X(21),12,X(15),24,X(14),65,X(0),65],ink);
  for(let j=0;j<6;j++){
   block(0,18+j*8,14,7,plum);block(9,18+j*8,4,7,indigo);block(13,18+j*8,1,6,iris)
  }
  for(const [y,w,c] of [[10,23,plum],[12,21,ink],[14,20,iron],[15,19,indigo],[17,17,ink],[51,17,iron],[53,19,plum]])block(0,y,w,2,c);
  l(X(22),10,X(50),0,iris);l(X(15),8,X(37),0,iron);
  l(X(24),11,X(24),29,plum);r(X(24),29,1,6,bronze);
  p([X(24),32,X(26),36,X(24),41,X(22),36],rust);r(X(24),35,1,3,sun)
 }
 // Oak ledge and a brass armillary dial on the west pier.
 r(0,65,240,15,ink);r(0,65,240,6,umber);r(0,65,240,1,steel);r(0,72,240,1,plum);
 p([30,67,50,66,64,49,72,50,83,65,93,68,93,72,32,72],ink);
 p([40,67,57,63,64,50,70,53,77,64,87,67],oak);
 r(48,66,34,2,bronze);r(49,66,12,1,sun);r(38,68,52,2,umber);r(39,68,51,1,gold);
 for(const [rad,c] of [[28,ink],[26,oak],[25,bronze],[24,gold],[23,oak],[22,ink],[21,indigo],[20,navy],[16,iris],[15,navy]]){
  oval(g,64,36,rad,rad,c)
 }
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=n=>64+Math.round(n*Math.cos(a)),y=n=>36+Math.round(n*Math.sin(a));
  l(x(21),y(21),x(i%3?20:17),y(i%3?20:17),i%3?bronze:sun);
  if(!(i%3))d(x(24),y(24),bone)
 }
 for(const [x,y] of [[58,24],[54,31],[74,30],[70,45],[72,27],[76,41],[62,49],[66,26],[53,44]])d(x,y,ice);
 for(const points of [[47,36,64,30,81,36,64,42],[64,17,70,36,64,55,58,36]]){
  p(points,bronze);l(points[0],points[1],points[2],points[3],bone);l(points[2],points[3],points[4],points[5],gold)
 }
 for(let off=-2;off<=2;off++)l(40,47+off,88,25+off,[ink,gold,rust,oak,ink][off+2]);
 for(const [x,y] of [[38,36],[64,10],[90,36],[64,62],[39,48],[89,24]])pin(g,x,y,gold);
 oval(g,64,36,7,7,ink);oval(g,64,36,6,6,gold);oval(g,64,36,5,5,indigo);oval(g,64,36,3,3,blue);
 flash(g,64,36,ice,snow,4);d(62,34,snow);
 flash(g,44,23,gold,bone);
 // Brass spyglass. Banded sections face the upper left.
 p([149,69,163,46,166,41,171,42,191,68,184,69,168,49,155,70],ink);
 p([151,68,166,43,169,44,188,68,184,67,167,47,154,69],oak);
 l(152,67,166,43,gold);l(169,46,185,66,bronze);
 r(165,45,5,21,ink);r(166,48,2,18,rust);
 p([130,22,137,8,197,48,194,55],ink);
 p([132,21,138,10,196,48,193,53],oak);
 p([133,19,138,10,195,48,194,50],bronze);
 l(136,13,192,49,sun);l(138,13,171,34,gold);l(140,16,149,22,bone);
 l(134,19,194,51,umber);
 for(const [x,y,w,h] of [[131,21,7,13],[146,29,6,12],[158,36,6,11],[178,46,4,7],[191,53,4,6]]){
  p([x-3,y+1,x+w-2,y-h-2,x+w+3,y-h+1,x+1,y+3],ink);
  for(let i=0;i<3;i++)l(x-2+i,y,x+w-1+i,y-h,[bronze,bone,rust][i]);
 }
 p([124,20,125,13,132,6,136,6,136,10,129,22],ink);
 p([125,19,127,12,132,8,134,8,132,15,128,20],iris);
 l(126,17,133,8,blue);l(128,13,131,10,snow);
 flash(g,139,10,gold,bone);
 oval(g,167,42,6,6,ink);oval(g,167,42,5,5,bronze);oval(g,167,42,3,3,umber);pin(g,167,42,gold);
 // A rolled celestial chart and pointed nib.
 p([89,66,131,63,148,77,102,80],plum);
 p([90,65,131,62,146,75,102,78],mist);p([90,65,129,63,141,73,102,76],'e6bd91');
 for(const [x,y] of [[88,67],[129,65]]){
  p([x,y,x+1,y-4,x+4,y-4,x+17,y+8,x+16,y+11,x+13,y+12],oak);
  p([x+1,y-1,x+2,y-3,x+4,y-3,x+16,y+8,x+13,y+9],bone);
  d(x+14,y+10,bronze)
 }
 chain(g,[101,69,108,71,115,68,126,69,130,72],steel);
 for(const [x,y] of [[101,69],[108,71],[115,68],[126,69],[130,72]])d(x,y,umber);
 for(const [x,y] of [[5,66],[1,59],[194,67],[199,61],[194,55]]){
  r(x,y,42,7,ink);r(x+1,y,39,5,y%2?wine:navy);r(x+5,y+1,33,3,steel);r(x+6,y+1,25,1,mist);
  r(x+2,y+1,1,4,bronze)
 }
 p([177,62,182,49,187,41,198,32,196,41,192,43,194,43,190,49,179,57],iris);
 l(177,62,197,33,ice);l(177,62,181,56,gold);
 r(169,62,13,9,ink);r(171,60,9,2,bronze);r(170,64,11,5,indigo);r(171,64,2,4,blue)
}
function seal(g,x,y){
 const {d,r,p}=g;
 p([x-4,y,x-6,y+10,x-3,y+8,x-2,y+10,x,y+4,x+4,y+10,x+4,y+8,x+7,y+9,x+3,y],wine);
 for(const [rad,c] of [[6,umber],[5,red],[4,fire],[3,wine]])oval(g,x,y,rad,rad,c);
 p([x,y-3,x+2,y,x,y+3,x-2,y],gold);d(x,y,red);d(x-3,y-4,bone)
}
function board(g){
 const {d,r,p,l,s}=g;
 const paper='e6a961',yellow='ffcf87',old='bb7644',edge='87503c';
 // The pavilion has an open arcade behind the posts.
 r(0,0,width,height,plum);
 for(let j=0;j<8;j++)for(let i=-1;i<11;i++){
  const a=23*i+(j%2)*11,y=j*11;
  r(a,y,22,10,dark);r(a+1,y,21,1,iron);r(a+2,y+1,4,1,mauve)
 }
 r(16,0,210,80,ink);
 // Contrasting planks and hand-cut oak grain.
 for(let i=0;i<6;i++){
  const y=6+i*12;
  r(27,y,185,11,[umber,'572831',umber][i%3]);r(28,y+1,180,1,oak);
  for(let j=0;j<8;j++){
   const x=28+j*22+i%4,dy=y+4+(i*3+j*5)%6;
   chain(g,[x,dy,x+4,dy,x+8,dy-1,x+15,dy-1],j%2?oak:plum);
   if(!(i%2))l(x+9,dy,x+20,dy,oak);
  }
 }
 for(const x of [19,208]){
  r(x,1,17,79,ink);r(x+1,0,14,80,oak);r(x+2,0,2,80,rust);r(x+5,0,1,80,umber);
  p([x+7,0,x+11,0,x+12,14,x+14,33,x+11,68,x+10,41,x+7,26,x+9,20],umber);
  for(const y of [14,58]){
   r(x-1,y,18,11,ink);r(x,y+1,16,8,plum);r(x,y+1,16,1,steel);r(x,y+7,16,1,mauve);
   pin(g,x+7,y+4,steel,mist)
  }
 }
 r(10,0,221,10,ink);r(11,0,219,7,umber);r(12,1,217,4,oak);r(12,1,216,1,rust);
 // Old bills underneath the three current notices.
 p([35,27,69,24,81,61,43,71],edge);p([182,12,202,15,199,62,171,59],oak);
 p([73,15,117,22,109,43,64,45],old);p([113,31,159,24,170,61,131,67],edge);
 r(18,70,208,12,ink);r(19,71,205,6,umber);r(18,71,206,1,rust);r(22,73,87,1,oak);
 // Left bill. A bounty on a raiding party, marked by crossed swords.
 const left=[45,13,82,17,81,23,80,34,76,37,79,37,76,59,70,58,69,55,68,58,60,58,53,55,50,56,42,55,46,37,46,29,43,28];
 p(left.map((a,i)=>a+(i%2?3:2)),dark);p(left,old);
 p([47,15,80,18,77,34,72,38,76,38,75,49,52,47,43,52,47,30],paper);
 p([47,15,78,18,76,24,62,20,47,22],yellow);
 chain(g,[43,13,60,15,82,17],bone);l(47,20,45,26,bone);
 for(const [x,y,n] of [[52,40,18],[50,42,22],[49,46,8],[59,47,6],[54,49,10]])r(x,y,n,1,edge);
 function sword(x,y,dir){
  l(x-dir,y-1,x+dir*10,y+10,umber);l(x-dir,y,x+dir*10,y+11,umber);
  l(x+dir*4,y+9,x+dir*10,y+4,umber);pin(g,x+dir*10,y+11,oak,rust)
 }
 sword(56,24,1);sword(67,24,-1);pin(g,62,17);
 // East notice, an annotated route with a red cross, fixed by a small knife.
 const right=[150,18,189,12,193,30,191,30,193,32,197,56,189,58,186,55,185,58,163,61,159,58,156,59];
 p(right.map((a,i)=>a+(i%2?3:2)),dark);p(right,old);
 p([152,20,188,14,194,51,168,55,160,54,157,56],paper);
 chain(g,[152,18,173,15,189,12,190,21],yellow);
 chain(g,[158,28,164,30,167,39,172,41,180,50,193,54],edge);
 chain(g,[158,27,165,29,168,39,173,40,180,49,192,53],yellow);
 for(const [x,y] of [[166,24],[171,26],[167,28],[185,35],[188,36],[184,39]]){
  p([x-2,y,x,y-3,x+3,y],edge);l(x-1,y-2,x,y-3,yellow)
 }
 for(const [x,y] of [[163,51],[167,50],[171,49],[173,46],[174,43],[173,40],[174,37],[176,34],[179,33],[180,30]])r(x,y,2,1,umber);
 for(let i=0;i<2;i++){
  l(176+i,22,183+i,29,red);l(176+i,29,183+i,22,red)
 }
 p([184,18,194,7,198,12],dark);p([184,17,193,6,197,10],steel);l(184,17,195,8,bone);
 for(let i=-1;i<=1;i++)l(189+i,4,199+i,14,i?ink:bronze);
 l(195,7,203,0,ink);l(196,7,204,0,rust);l(197,7,205,0,dark);pin(g,194,9);
 // Central broadside. Torn edges, rolled corners, a horned death's head and wax.
 const center=[87,9,143,8,146,11,145,18,142,21,145,21,145,53,150,56,147,63,135,64,131,62,130,65,109,66,108,63,106,66,96,65,85,67,82,62,87,58,88,43,92,40,88,40,90,19,85,15];
 p(center.map((a,i)=>a+(i%2?4:3)),ink);p(center,old);
 p([90,10,143,9,142,16,139,22,143,23,141,52,134,58,129,60,98,59,87,63,91,43,94,39,90,38],yellow);
 p([94,14,138,14,139,19,120,23,95,21],bone);
 p([136,24,140,23,139,52,132,55,114,56,131,52,136,32],paper);
 p([85,9,144,7,148,9,147,13,88,15,85,12],oak);
 p([85,8,144,6,147,8,146,11,86,13,84,10],paper);
 l(86,8,145,6,bone);l(87,12,144,10,old);l(87,9,145,7,yellow);
 oval(g,85,10,2,3,yellow);r(85,9,1,3,oak);
 pin(g,95,10);pin(g,137,8);
 l(90,15,89,27,bone);l(90,16,96,16,bone);
 r(99,17,34,1,old);r(104,19,24,1,edge);
 s(99,21,[
  'z...............................z',
  'zz.............................zz',
  'zzz..........zzzzzzz..........zzz',
  'ozzz.......zzzzzzzzzzz.......zzzo',
  '.zzzz.....zzzozzzzzozzz.....zzzz.',
  '..zzzzz..zzzoozzzzzoozzz..zzzzz..',
  '...zzzzzzzzzzzzzzzzzzzzzzzzzzz...',
  '....ozzzzzzzzzzzzzzzzzzzzzzzo....',
  '......ozzzzzzzzzzzzzzzzzzzo......',
  '........zz..o.zzzzzo...zz........',
  '........zz....ozzzo....zz........',
  '........zz.....ozo.....zz........',
  '........zzzo...zzz...ozzz........',
  '........zzzzz.zz.zz.zzzzz........',
  '.........ozzzzz...zzzzzo.........',
  '............zzzzzzzzz............',
  '............zz.z.z.zz............',
  '.............z.z.z.z.............'
 ],{z:umber,o:edge});
 for(const [x,y,w] of [[102,42,29],[97,45,13],[113,45,8],[123,45,10],[99,47,21],[123,47,7],[98,49,13],[112,49,17],[102,54,20]]){
  r(x,y,w,1,y%2?old:edge)
 }
 p([85,58,143,57,148,60,146,64,85,66,82,64],old);
 p([84,59,144,58,147,60,146,62,83,64],paper);
 l(85,60,139,59,bone);oval(g,84,62,3,4,yellow);oval(g,84,62,1,2,oak);
 seal(g,137,56);
 // Iron lamp suspended by a chain. Its light picks up the nearest post.
 const cx=29;
 for(let y=1;y<36;y+=4){r(cx-1,y,3,4,ink);r(cx-1,y,1,3,bronze);d(cx+1,y+3,rust)}
 oval(g,cx,40,4,5,ink);oval(g,cx,40,2,3,rust);
 p([14,45,24,39,34,39,44,45,42,48,39,68,42,73,16,73,19,67,16,48],ink);
 p([16,45,25,40,33,40,42,45],oak);l(25,40,33,40,gold);l(32,40,41,45,bronze);
 p([18,48,40,48,37,66,21,66],rust);
 p([19,48,39,48,36,65,22,65],fire);
 p([21,49,38,49,35,64,23,64],gold);
 p([24,60,30,50,30,55,33,53,34,62,31,65,26,64],bone);
 for(const x of [24,34])l(x,47,(x+29)>>1,67,umber);
 r(15,46,28,1,bronze);r(19,67,19,1,bronze);r(21,69,16,2,oak);r(17,71,24,1,gold);
 l(22,44,29,41,rust);l(32,47,39,47,gold);l(17,49,19,65,rust);
 l(42,52,39,66,rust);l(20,65,24,65,bronze);l(39,68,47,68,bronze);
 d(42,59,sun);l(47,58,52,58,bronze);d(38,64,bone);l(43,50,44,42,gold);
 // Foreground ivy and a handful of drifting sparks.
 for(const [x,y] of [[200,74],[211,69],[218,63],[224,58],[231,49],[222,72],[233,66]]){
  p([x-7,y-8,x-1,y-6,x,y,x-5,y-1],plum);p([x,y,x+5,y-8,x+9,y-9,x+6,y-3],mauve);
  l(x,y,x+7,y-8,oak);
 }
 for(const [x,y] of [[8,56],[40,40],[37,31],[54,63],[62,66],[157,56],[158,69],[178,65],[208,48],[228,33],[236,60]])d(x,y,gold)
}
function medals(g){
 const {r,p,d,l}=g;
 // Slits of post-dawn light in a stone gallery. Red cloth narrows at the tiebacks.
 r(0,0,width,height,ink);
 for(let side=0;side<2;side++){
  const X=x=>side?239-x:x;
  const block=(x,y,w,h,c)=>r(X(x)-(side?w-1:0),y,w,h,c);
  const half=(points,c)=>p(points.map((a,i)=>i%2?a:X(a)),c);
  for(let j=0;j<8;j++)for(let i=0;i<5;i++){
   block(i*18,j*9,17,8,dark);block(i*18,j*9,15,1,plum)
  }
  for(const x of [6,29,52]){
   half([x,56,x,18,x+6,6,x+12,18,x+12,56],plum);
   half([x+2,55,x+2,18,x+6,11,x+10,18,x+10,55],iron);
   block(x+3,20,6,31,'6c4051');block(x+3,30,6,20,'99504a');
   block(x+3,34,6,15,bronze);block(x+3,40,6,8,gold);
   block(x+6,17,1,34,dark);block(x+3,28,6,1,dark);block(x+3,40,6,2,umber);
   block(x+12,16,2,33,plum);block(x+12,20,1,29,mauve)
  }
  block(0,50,80,13,dark);block(0,50,80,2,iron);block(0,51,80,1,steel);
  block(59,0,62,66,umber);block(84,0,37,65,wine);
  half([66,0,79,0,72,43,85,66,63,66,60,38],wine);
  half([68,0,88,0,65,37,78,68,69,66,59,37],red);
  half([106,0,112,0,116,64,85,65,100,25],red);
  half([91,0,103,0,78,41,94,67,72,65,66,37],umber);
  half([112,0,120,0,120,7,114,26],wine);
  half([97,0,104,0,83,33,77,34],wine);
  l(X(88),0,X(63),36,gold);l(X(87),0,X(62),36,rust);
  l(X(63),36,X(82),69,bronze);
  block(56,35,14,4,ink);block(57,36,12,2,gold);block(57,37,12,1,rust);
  block(60,39,1,13,gold);block(58,51,5,7,oak);block(59,51,2,6,bronze);
  block(0,0,10,73,ink);block(4,0,3,68,plum);block(8,0,1,63,iron);
  for(const y of [8,48,54]){block(0,y,13,4,ink);block(0,y,12,2,iron);block(0,y,11,1,steel)}
 }
 // Awards hang from the same bar, the two ribbons on each side staggered.
 for(const x of [13,162]){
  r(x,9,65,5,ink);r(x+1,10,63,2,bronze);r(x+1,10,63,1,sun);
  pin(g,x,11,gold);pin(g,x+64,11,gold)
 }
 function medal(x,y,style,a,b,border,bright){
  p([x-9,9,x+9,9,x+9,y-11,x,y-3,x-9,y-11],ink);
  p([x-8,9,x+8,9,x+8,y-12,x,y-4,x-8,y-12],a);
  p([x-6,11,x+6,11,x+6,y-14,x,y-5,x-6,y-13],b);
  p([x-8,11,x+6,y-14,x,y-5,x-5,y-10],a);
  l(x-6,11,x-6,y-14,border);l(x+6,11,x+6,y-14,border);
  r(x-8,9,17,1,b);r(x-7,10,15,1,a);r(x-2,y-10,5,3,ink);r(x-1,y-10,3,2,bright);
  if(style!==1){
   oval(g,x,y,9,9,ink);oval(g,x,y,8,8,border);oval(g,x,y-1,7,7,bright);oval(g,x,y,6,6,a)
  }else{
   for(const [rad,c] of [[11,ink],[10,border],[8,bright],[7,a]])p([x,y-rad,x+rad-1,y,x,y+rad,x-rad+1,y],c);
  }
  if(style===0){
   oval(g,x,y,4,4,bright);oval(g,x+2,y-1,4,4,a);d(x+2,y-1,bright)
  }else if(style===1){
   p([x,y-5,x+1,y-1,x+4,y,x+1,y+1,x,y+5,x-1,y+1,x-4,y,x-1,y-1],bright)
  }else{
   p([x-4,y-3,x,y-4,x+4,y-3,x+3,y+1,x,y+4,x-3,y+1],bright);
   r(x,y-2,3,3,border);d(x,y+1,border)
  }
  d(x-4,y-6,bone);d(x-3,y-7,bone)
 }
 medal(28,39,0,plum,steel,steel,mist);medal(52,49,2,wine,red,bronze,sun);
 medal(187,48,1,navy,iris,bronze,sun);medal(211,38,0,plum,steel,steel,mist);
 // Low teak shelf beneath the livery and the gilded trophy.
 r(0,63,240,17,ink);r(0,64,240,6,umber);r(0,65,240,1,oak);
 r(0,70,240,1,rust);r(0,73,240,3,plum);
 for(const [x,w] of [[9,26],[47,22],[143,29],[180,17],[202,11]])r(x,68,w,1,rust);
 for(const x of [21,55,184,218])pin(g,x,74,iron,bronze);
 for(let side=0;side<2;side++){
  const X=x=>side?240-x:x;
  function curve(q,c){chain(g,q.map((a,i)=>i%2?a:X(a)),c)}
  for(const [z,c] of [[3,ink],[-3,ink],[2,oak],[-2,rust],[1,bronze],[-1,sun],[0,gold]]){
   curve([102,23+z,93,19+z,84,19+z,81+z,22,81+z,28,85+z,33,92,37+z,102,40+z,112,45+z],c)
  }
  pin(g,X(85),21,gold);pin(g,X(102),39,gold);
  curve([95,27,91,24,87,25,88,29,91,31,93,30],bronze);
  d(X(87),26,bone)
 }
 // Trophy bowl. Wide, stepped reflections read at the native 240-pixel size.
 p([93,13,147,13,144,21,139,38,135,43,125,48,125,55,132,60,136,61,136,65,104,65,104,61,108,60,115,55,115,48,105,43,101,38,96,21],ink);
 p([95,15,145,15,138,36,134,42,124,47,124,56,132,61,134,63,106,63,115,56,116,46,106,41,102,36],oak);
 p([96,17,144,17,138,32,133,39,121,44,108,39,103,35],bronze);
 p([97,17,129,17,125,40,117,43,107,38,103,34],gold);
 p([101,19,116,19,117,40,110,37,106,33],sun);
 p([103,20,111,20,113,37,108,34],bone);
 p([128,19,139,19,134,33,128,37],rust);
 p([131,20,136,20,133,27,129,32],oak);
 l(142,19,136,36,sun);l(136,36,131,40,gold);
 l(107,42,117,46,gold);
 oval(g,120,14,27,6,ink);oval(g,120,14,25,5,gold);oval(g,120,13,24,4,sun);
 oval(g,120,13,22,3,oak);oval(g,120,14,19,2,rust);l(102,17,118,17,bone);
 // The moon crest is engraved over a wine-red enamel ground.
 oval(g,120,30,10,10,oak);oval(g,120,30,9,9,sun);oval(g,120,30,8,8,wine);
 oval(g,120,30,6,6,gold);oval(g,120,29,5,5,bone);oval(g,122,28,5,5,wine);
 flash(g,123,29,sun,bone);flash(g,102,18,sun,bone,3);flash(g,140,11,sun,bone,2);
 r(117,46,3,12,gold);r(118,49,1,6,bone);r(122,47,1,9,bronze);
 for(const y of [46,54]){r(114,y,13,3,ink);r(115,y,11,2,bronze);r(116,y,7,1,sun)}
 p([117,56,123,56,131,61,108,61],bronze);p([117,56,120,56,118,61,110,61],sun);
 r(105,61,31,3,oak);r(105,61,30,1,gold);
 for(const [x,y,c] of [[99,63,bronze],[95,67,steel],[92,71,plum]]){
  r(x,y,241-x*2,6,ink);r(x+1,y+1,239-x*2,2,plum);r(x+1,y+1,239-x*2,1,c)
 }
 r(112,67,17,5,oak);r(113,67,15,4,gold);r(114,68,12,2,rust);
 for(const x of [73,165]){
  for(const [dx,y] of [[-2,56],[3,60]]){
   r(x+dx-2,y,4,68-y,ink);r(x+dx-1,y,3,67-y,mist);r(x+dx-1,y,1,65-y,bone);
   p([x+dx,y-9,x+dx+2,y-4,x+dx,y-1,x+dx-2,y-4],fire);
   r(x+dx,y-6,1,5,sun);d(x+dx,y-4,bone)
  }
  r(x-6,67,14,2,ink);r(x-6,67,14,1,bronze)
 }
 for(const [x,y] of [[71,21],[99,9],[152,48],[71,47],[89,44],[90,53],[149,58],[161,39],[172,24],[221,48],[201,60],[105,53],[139,54]])d(x,y,gold)
}
async function build(){
 const dir=path.resolve(__dirname,'../docs/assets/omens');
 const check=process.argv.includes('--check');
 if(!check)await fs.mkdir(dir,{recursive:true});
 for(const draw of [stars,board,medals]){
  const out=path.join(dir,draw.name+'.webp');
  const g=canvas(width,height);
  draw(g);
  assert(g.data.every((b,i)=>i%4!==3||b===255),'unexpected transparency');
  const raw={width,height,channels:4};
  const encoded=check?await fs.readFile(out):await sharp(g.data,{raw}).webp({lossless:true,effort:6}).toBuffer();
  const {data,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert(info.width===width&&info.height===height&&g.data.equals(data),draw.name+' differs from source');
  if(!check)await fs.writeFile(out,encoded);
  console.log(path.basename(out),width+'×'+height,encoded.length+' bytes',check?'verified':'written')
 }
}
build().catch(error=>{console.error(error);process.exitCode=1});
