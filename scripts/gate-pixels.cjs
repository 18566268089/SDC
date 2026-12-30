'use strict';
// U2-G · Three original 216 × 80 altar landscapes. No external images.
// node scripts/gate-pixels.cjs [--check]
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const raster=require('./shop-pixels/raster.cjs');
const width=216,height=80;
const black='0c0818',night='1a102a',shade='322043',plum='563054',wine='6e1835',
 red='b92038',scarlet='e94a34',fire='ff792d',gold='ffb444',sun='ffe176',white='fff3bf';
const steel='574562',pale='93778a';
function oval(draw,x,y,w,h,c){
 for(let j=-h;j<=h;j++){
  const dx=Math.round(w*Math.sqrt(1-j*j/(h*h)));
  draw.r(x-dx,y+j,dx*2+1,1,c)
 }
}
function sparks({d},points,c){for(const [x,y] of points)d(x,y,c)}
function flame({s},x,y){
 s(x-6,y-16,[
  '.......c.....','.....c.......','.....c.......','....cc.......',
  '....cc.....c.','...ccb.....c.','...cbb....c..','.c.cbbcc..c..',
  '.cccbbbcccc..','..cbbabbcbc..','..cbbaabbbc..','..cbaaaabbcc.',
  '.ccbaawaabbc.','.cbaawwwabbc.','..cawwwwaac..','..baawwwaab..',
  '...baaaaab...'
 ],{c:red,b:fire,a:sun,w:white})
}
function expedition(g){
 const {p,r,l,d,s}=g;
 const dusk='663958',cloud='b44d5b',rose='ed7362',amber='ffac69',dawn='ffde92',blue='2b2446',mauve='724063';
 r(0,0,width,height,plum);
 r(0,6,width,10,dusk);r(0,16,width,12,cloud);r(0,28,width,10,rose);
 r(0,38,width,20,amber);
 oval(g,128,23,23,21,rose);oval(g,128,23,20,19,amber);
 oval(g,128,23,17,17,dawn);oval(g,128,23,16,16,white);
 oval(g,131,20,14,14,shade);
 // Long horizontal clouds crossing the moon.
 for(const [y,a,b,c] of [[7,34,87,cloud],[11,41,104,cloud],[15,6,67,rose],[17,73,98,rose],
  [8,158,197,cloud],[14,154,211,rose],[24,138,195,rose],[28,86,121,amber],
  [32,90,134,dawn],[31,139,169,amber],[36,43,102,dawn],[35,120,168,dawn]]){
  const m=(a+b)>>1;
  p([a,y,m-8,y-1,m-5,y-3,m,y-3,m+3,y-5,m+11,y-5,m+16,y-2,b,y],c)
 }
 for(const [a,y,w] of [[37,19,27],[87,23,8],[136,26,21],[152,10,16],[100,36,19],[128,38,26],[45,29,22]])r(a,y,w,1,amber);
 sparks(g,[[103,10],[74,6],[50,13],[149,3],[160,19],[136,12],[100,18],[90,9]],dawn);
 for(const [x,y,w] of [[94,13,3],[100,18,2],[106,13,1],[148,20,1],[154,17,2],[145,15,2]]){
  l(x-w,y,x,y+1,night);l(x,y+1,x+w,y-1,night)
 }
 // Layered peaks, snow on the sunward faces.
 p([0,26,54,24,71,38,89,33,96,38,103,34,108,40,119,42,127,37,130,39,142,30,151,37,166,23,205,30,215,79,0,79],cloud);
 p([0,16,37,12,43,22,47,22,64,37,75,40,82,46,94,39,106,45,116,49,129,45,135,40,139,41,155,28,159,30,174,16,188,25,207,10,215,79,0,79],mauve);
 p([174,16,164,28,164,25,158,31,149,36,155,28,159,30],rose);
 p([174,16,171,22,171,20,166,24],dawn);
 p([37,12,40,22,44,24,41,24,58,33,49,23,44,22],rose);
 p([0,18,44,26,50,35,58,33,68,39,83,44,99,52,112,54,126,51,144,43,149,44,156,38,160,37,168,29,175,32,193,19,215,23,215,79,0,79],shade);
 p([168,29,155,43,151,44,144,48,154,44,161,42],dusk);
 // The keep above the pass.
 const tower=(x,y,w,h)=>{
  r(x,y,w,h,blue);r(x+w-2,y,2,h,dusk);
  p([x-1,y,x+(w>>1),y-w-4,x+w,y],night);l(x+(w>>1),y-w-3,x+w,y,wine);
  r(x-1,y,w+2,2,night);r(x+w,y,1,1,rose);
  for(let j=y+3;j<y+h-1;j+=5){d(x+1,j,amber);d(x+1,j+1,gold)}
 };
 tower(58,31,5,12);tower(66,26,6,18);tower(71,20,7,26);tower(79,31,6,14);tower(85,34,4,11);
 r(74,4,1,6,night);p([74,4,67,4,63,6,71,6,74,7],red);
 r(62,36,22,10,night);
 for(let i=62;i<=83;i+=3)r(i,34,2,2,night);
 for(let i=66;i<=82;i+=4)r(i,38,1,2,gold);
 p([43,38,67,40,81,42,92,41,103,49,128,58,118,61,45,57],blue);
 for(let x=67;x<=91;x+=5)r(x,43,2,5,dusk);
 r(84,40,3,5,amber);d(85,39,dawn);
 // Arch bridge and meandering path.
 r(87,43,40,2,blue);
 for(let i=0;i<5;i++)p([87+i*8,44,91+i*8,44,90+i*8,46,90+i*8,54,88+i*8,54,88+i*8,46],blue);
 p([117,54,125,44,132,43,140,46,154,45,174,42,215,55,215,79,130,79],blue);
 p([0,40,64,49,97,55,128,50,149,49,215,54,215,79,0,79],mauve);
 p([86,43,122,43,134,48,106,54,128,57,137,64,101,79,74,79,127,63,123,59,97,54,130,48,122,44],amber);
 p([87,79,121,67,124,70,105,79],dawn);r(108,54,8,1,dawn);r(121,62,13,1,dawn);
 const pine=(x,y,h,c)=>{
  r(x,y-h,1,h,c);
  for(let i=0;i<3;i++){
   const a=Math.floor(h*i/5),b=Math.ceil(h*(i+2)/5),w=Math.ceil(b*.26);
   p([x,y-h+a,x+w,y-h+b,x,y-h+b-1,x-w,y-h+b],c)
  }
 };
 for(const [x,y,h] of [[61,56,11],[73,55,6],[79,59,11],[89,60,7],[147,56,13],[159,54,19],[168,56,25],[132,56,5]])pine(x,y,h,shade);
 p([0,34,31,38,46,44,57,54,83,57,108,65,75,79,0,79],night);
 p([215,30,182,38,166,51,152,54,132,65,101,79,215,79],night);
 for(const [x,y,h] of [[32,44,34],[47,51,24],[59,61,20],[68,66,14],[179,58,35],[160,63,21],[145,70,16],[171,58,18]])pine(x,y,h,night);
 p([0,52,48,61,63,60,70,63,75,62,93,68,85,72,64,79,0,79],black);
 p([215,45,160,59,143,72,130,71,116,79,215,79],black);
 // Paired stone jambs, framed by the broken vault.
 for(const side of [0,1]){
  const X=x=>side?215-x:x;
  const slab=(x,y,w,h,c)=>r(X(x+(side?w-1:0)),y,w,h,c);
  for(let i=0;i<8;i++){
   const y=i*10;
   slab(0,y,23,10,black);slab(4,y,15,9,night);slab(15,y,6,9,shade);
   slab(20,y,2,9,steel);slab(22,y,1,4,i===6?gold:pale);
   if(i%2)slab(9,y,1,9,black)
  }
  for(const y of [17,21,64,69,76]){
   slab(0,y,26,4,black);slab(0,y,25,1,shade);slab(18,y,6,1,steel);slab(24,y,2,2,rose)
  }
  p([X(0),0,X(52),0,X(42),3,X(33),9,X(25),18,X(0),18],black);
  for(let i=0;i<3;i++){
   const x=18+i*8,y=17-i*6;
   p([X(x),0,X(x+7),0,X(x+7),y-6,X(x),y],shade);
   l(X(x),y,X(x+7),y-6,steel)
  }
  slab(2,23,11,34,wine);slab(5,24,1,31,red);
  p([X(2),56,X(12),56,X(7),62],wine);
  slab(21,52,10,3,steel);slab(23,55,6,3,night);
  slab(25,50,10,2,black);slab(26,50,8,1,gold);
  flame(g,X(30),49)
 }
 // Broken sunlit paving and grass on the shoulder.
 for(const [x,y,w] of [[117,76,18],[120,73,11],[126,70,8],[134,67,10],[145,61,3],[47,62,7],[57,65,8],[72,71,12],[89,66,6],[68,73,8],[41,70,11]])r(x,y,w,1,shade);
 for(const [x,y] of [[53,70],[63,59],[95,66],[129,70],[140,69],[155,63],[164,70],[171,60],[39,61],[66,76]]){
  l(x,y,x-2,y-4,black);l(x,y,x+1,y-3,black);d(x+1,y-4,wine)
 }
 for(const [x,y,w] of [[88,78,8],[98,77,4],[96,74,4],[104,71,5],[113,71,2],[113,68,8],[122,65,6],[119,58,5]])r(x,y,w,1,rose);
 // A lone red plume against the light.
 s(73,49,[
  '..RRRRrr.......','RRr...rRR......','........r......','......bbbb.....','.....bSssSb....',
  '.....bsPPPbb...','.....bssbggb...','......bSSSb....','....brrrrbb....','..brrbSSSSbb...',
  '.brrbsPPPssb...','.rrrbssSSbb....','rrrbbSSbbSb....','rrrbbbbbSSb....','rRrbSSSSbb.b...',
  'RrrbbSSSbb..b..','rrbbSSbbSbb..b.','b..bSb..bSb...b','..bbb....bb....','..bbb....bbb...'
 ],{R:fire,r:red,b:black,S:shade,s:steel,P:'d5a889',g:gold});
 sparks(g,[[13,41],[25,26],[26,37],[34,32],[39,41],[178,32],[193,37],[190,26],[201,49],[49,69],[54,66],[165,72],[137,77]],gold)
}
function abyss(g){
 const {r,p,l,d}=g;
 const rock='181732',deep='192749',sea='1a3e5e',tide='1b5a70',jade='197e93',
  haze='22acb4',mint='6af6ef',star='d9ffe4',ice='3cdddc';
 r(0,0,width,height,rock);
 // Rock bands weathered away into a vertical shaft.
 for(const [w,c] of [[79,deep],[54,sea],[35,tide],[18,jade],[9,haze]]){
  p([108-w,0,108+w,0,113+w,28,130+w,52,91-w,54,105-w,35],c)
 }
 for(const [x,y,h] of [[63,0,15],[81,0,28],[124,0,26],[139,0,12],[163,0,8],[70,11,15],[115,0,6],[133,18,7]]){
  l(x,y,x-2,y+h,tide);l(x+4,y+h-5,x+5,y+h-18,jade)
 }
 for(const i of [0,1]){
  const x=a=>i?215-a:a;
  const bank=(v,c)=>p(v.map((n,j)=>j%2?n:x(n)),c);
  bank([0,0,69,0,68,7,61,14,59,23,70,29,76,22,82,18,92,32,97,39,53,58,0,55],sea);
  bank([0,0,66,0,60,12,55,11,52,23,40,38,61,29,68,31,78,37,93,39,52,47,0,55],deep);
  bank([0,0,37,0,47,7,47,23,55,28,50,35,36,46,0,50],rock);
  for(const [u,v,h] of [[69,20,9],[59,24,18],[52,28,24],[36,20,24],[32,26,17],[77,26,13],[89,34,5]]){
   const b=u+(i?2:-2);
   bank([b,v,b+5,v-6,b+5,v+h,b,v+h],deep);
   l(x(b+4),v-5,x(b+4),v+2,jade);
   l(x(b+3),v-3,x(b+3),v+7,tide)
  }
 }
 // Carved threshold and ancient aqueduct.
 for(const [w,y,c] of [[17,7,deep],[14,9,sea],[11,12,rock],[8,15,ice],[7,16,jade],[6,17,deep]]){
  p([108-w,42,108-w,y+11,108-w+2,y+6,108,y,108+w-2,y+6,108+w,y+11,108+w,42],c)
 }
 for(const x of [91,121]){
  r(x,15,5,27,deep);r(x,17,2,22,rock);r(x,15,1,15,jade);
  for(const y of [14,17,29,35]){
   r(x-1,y,7,2,rock);r(x-1,y,7,1,tide)
  }
 }
 p([108,6,111,10,108,15,105,10],mint);r(108,9,1,3,sea);
 p([108,24,110,27,108,32,106,27],star);
 for(const x of [94,122]){r(x,26,1,3,mint);d(x,25,star)}
 r(53,36,110,6,rock);r(62,36,98,1,jade);r(92,36,32,1,mint);
 for(let y=0;y<3;y++)r(98-3*y,33+2*y,21+6*y,1,haze);
 // Concentric ledges, each layer cut away to reveal the next.
 for(const [w,h,c] of [[90,18,deep],[81,17,sea],[73,15,tide],[63,14,jade],[55,12,sea],
  [47,11,tide],[40,10,jade],[33,9,haze],[28,8,ice]])oval(g,108,55,w,h,c);
 for(const [x,y,a] of [[143,55,28],[82,59,8],[117,48,17],[47,58,14],[125,54,14]])r(x,y,a,1,haze);
 function stair(x,y,u,v,w,n,lip=jade){
  // Split at the bend, lay the outside face before the steps.
  const dx=u-x,dy=v-y;
  p([x,y,u,v,u,v+6,x,y+8],rock);
  p([x,y,x,y-w,u,v-w,u,v],tide);l(x,y,u,v,lip);
  for(let i=0;i<n;i++){
   const X=x+Math.round(dx*i/n),Y=y+Math.round(dy*i/n);
   l(X,Y-w,X,Y-1,sea);d(X,Y,ice);
   if(i%2===0)r(X,Y+2,1,4,deep)
  }
 }
 stair(122,56,144,51,2,4);
 stair(144,51,129,46,3,3);
 stair(113,45,83,47,2,4);
 stair(81,47,62,55,3,4);
 stair(62,55,89,64,4,6,ice);
 stair(89,64,129,65,5,7,ice);
 stair(129,65,168,55,4,7,ice);
 stair(168,55,155,46,5,4,haze);
 stair(143,42,120,39,4,5,haze);
 stair(120,39,79,39,3,8,mint);
 stair(79,39,41,47,4,7,ice);
 stair(41,47,23,60,5,4);
 for(const [x,y,h] of [[24,54,14],[48,43,11],[78,38,7],[133,38,6],[159,48,9],[164,56,10],[98,62,7],[75,58,6],[62,52,6],[141,48,4]]){
  p([x-2,y,x-1,y-h+3,x,y-h,x+2,y-h+3,x+2,y],rock);
  r(x-1,y-h+2,2,2,mint);r(x-1,y-h+4,1,2,haze)
 }
 for(const [w,h,c] of [[27,6,ice],[23,6,haze],[21,5,jade],[18,5,tide],[16,4,sea],[13,4,deep],[10,3,rock],[7,3,black]])oval(g,108,55,w,h,c);
 r(87,50,11,1,mint);r(119,59,8,1,ice);r(80,54,5,1,mint);
 r(102,51,5,1,mint);r(121,54,12,1,haze);r(106,58,5,1,tide);
 p([0,47,27,61,47,66,63,66,81,73,122,74,169,66,191,53,215,52,215,79,0,79],rock);
 // Broken stair rising out of the foreground at right.
 for(let i=0;i<8;i++){
  const x=160-i*7,y=56+i*3;
  p([x,y,x+18,y-1,x+20,y+6,x+1,y+6],black);
  p([x,y+2,x+4,y-1,x+21,y-1,x+15,y+2],deep);
  r(x,y+2,16,1,sea);r(x+4,y-1,7,1,jade);r(x,y+2,4,1,tide)
 }
 for(const side of [0,1]){
  const x=a=>side?215-a:a;
  const bank=(v,c)=>p(v.map((n,j)=>j%2?n:x(n)),c);
  bank([0,0,36,0,24,9,22,24,15,33,19,50,23,36,27,51,29,64,56,74,71,79,0,79],black);
  bank([0,0,28,0,15,11,10,29,11,69,0,71],night);
  for(const [a,h,w] of [[7,32,4],[25,21,3],[31,12,4],[48,16,4],[57,6,3],[73,9,2]]){
   const b=a+(side?4:0);
   bank([b-w,0,b+w,0,b,h],black)
  }
  const b=side?34:38,t=side?19:25;
  for(let j=0;j<t;j+=4){r(x(b),j,1,3,black);r(x(b)-1,j+2,3,3,black);d(x(b),j+3,steel)}
  const a=x(b);
  p([a-5,t+7,a,t+1,a+5,t+7,a+3,t+12,a-3,t+12],black);
  p([a-2,t+7,a,t+4,a+2,t+7,a,t+11],ice);r(a,t+5,1,4,star);
  const crystal=(a,b,h)=>{
   bank([a,b,a-3,b-6,a-2,b-h+4,a+2,b-h,a+3,b-h+6,a+3,b-3],tide);
   bank([a,b-1,a,b-h+5,a+2,b-h,a+2,b-5],haze);
   l(x(a-1),b-h+4,x(a+2),b-h,mint)
  };
  for(const [u,v,h] of [[6,75,14],[15,69,22],[21,76,12],[28,67,13],[40,74,12]])crystal(u,v,h+3*side);
  bank([0,79,3,73,12,72,17,65,22,69,28,67,42,75,52,75,65,79],black)
 }
 sparks(g,[[32,40],[50,22],[67,31],[66,15],[61,47],[35,59],[91,51],[98,48],[99,54],[104,52],[116,56],[125,51],[134,12],[149,31],[153,17],[163,24],[165,32],[175,44],[181,40],[188,39],[75,67],[168,68]],star);
 for(const [x,y] of [[82,16],[56,37],[126,59],[145,23],[87,53],[101,72],[146,49]]){
  r(x-1,y,3,1,ice);r(x,y-2,1,5,ice);d(x,y,star)
 }
}
function rush(g){
 const {r,p,l,d}=g;
 const smoke='45152a',brick='823039',clay='bd4840',ash='351728',cinder='531b29',iron='653144';
 r(0,0,width,height,night);
 // Opposing grandstands, lit along the floor.
 for(const i of [0,1]){
  const X=x=>i?215-x:x;
  const block=(x,y,w,h,c)=>r(X(x+(i?w-1:0)),y,w,h,c);
  const bank=(v,c)=>p(v.map((n,j)=>j%2?n:X(n)),c);
  for(let x=2;x<91;x+=17){
   block(x,0,14,29,smoke);
   bank([x,27,x,10,x+6,4,x+13,10,x+13,27],night);
   block(x+4,17,1,5,clay);block(x+6,18,1,3,red);
   block(x+12,9,1,15,cinder)
  }
  for(const [y,c] of [[19,iron],[23,smoke],[31,brick],[37,smoke],[41,cinder],[47,brick],[52,night],[56,smoke]]){
   bank([0,y+4,108,y-4,108,79,0,79],c);
   l(X(0),y+4,X(106),y-4,ash)
  }
  for(const x of [6,22,38,54,70]){
   const y=30-(x>>4);
   bank([x,y,x+6,y-6,x+12,y-2,x+12,y+3,x,y+3],night);
   for(let k=0;k<5;k++){
    const u=x+2*k;
    block(u,y+6-(k%2),1,3,clay);d(X(u),y+5-(k%2),k===1?gold:red)
   }
   block(x+3,y+9,8,1,red)
  }
  for(let x=0;x<=77;x+=10){
   const y=51-Math.round(x/12);
   block(x,y,5,4,ash);block(x,y-1,5,1,clay)
  }
 }
 // Foundry gate and portcullis.
 for(const [w,y,c] of [[36,-6,night],[33,-2,iron],[32,0,cinder],[29,3,night],[26,7,brick],[24,9,ash],[22,11,night],[19,14,scarlet],[18,15,red]]){
  p([108-w,53,108-w,y+17,108-w+5,y+8,108-w+14,y+2,108,y,108+w-14,y+2,108+w-5,y+8,108+w,y+17,108+w,53],c)
 }
 r(91,31,35,20,scarlet);r(91,43,35,10,fire);r(91,49,35,3,gold);
 for(let x=92;x<127;x+=4){
  const y=15+Math.round((x-108)**2/24);
  r(x,y,2,51-y,smoke);d(x,50,clay);
  p([x-1,28,x+2,28,x,34],night)
 }
 r(89,26,39,2,night);r(89,38,39,2,smoke);
 for(const i of [0,1]){
  const X=x=>i?215-x:x;
  const block=(x,y,w,h,c)=>r(X(x+(i?w-1:0)),y,w,h,c);
  const bank=(v,c)=>p(v.map((n,j)=>j%2?n:X(n)),c);
  const stroke=(x,y,u,v,c)=>l(X(x),y,X(u),v,c);
  // Massive block piers flanking the entrance.
  block(71,0,12,53,night);block(72,0,6,52,smoke);
  for(const y of [3,11,19,27,35,43]){
   block(79,y,3,7,iron);block(82,y,1,6,clay);block(84,y+2,2,5,brick)
  }
  for(const y of [12,17,44,49]){
   block(69,y,16,3,night);block(71,y,12,1,brick);block(80,y,5,1,scarlet)
  }
  // Split tails and folded cloth, a gold blade stitched onto the standard.
  block(10,0,12,62,black);block(17,0,5,60,iron);
  block(16,6,48,3,black);block(19,6,42,1,clay);block(58,5,3,3,gold);
  bank([24,8,53,8,52,47,46,42,43,51,39,45,36,55,31,50,24,58],black);
  bank([26,8,51,8,50,42,46,39,43,47,38,40,35,50,31,47,26,54],wine);
  bank([28,8,48,8,47,38,44,36,43,41,38,37,34,45,32,43,28,49],red);
  bank([30,8,32,8,31,33,28,48],scarlet);
  bank([44,8,47,8,43,13,44,36,40,31],wine);
  for(const x of [27,35,45])block(x,5,3,5,brick);
  block(27,11,23,1,gold);block(27,14,23,1,brick);
  bank([38,16,40,21,38,36,36,21],gold);
  bank([30,19,36,23,38,28,32,24],gold);bank([45,19,39,23,38,28,43,24],gold);
  block(38,19,1,6,sun);block(34,28,9,1,fire);
  // Halberds along the portcullis.
  stroke(68,56,63,7,black);stroke(69,56,64,7,black);stroke(70,56,65,7,brick);
  bank([63,3,66,11,64,16,61,11],black);stroke(63,5,65,11,clay);
  bank([65,15,70,10,73,17,71,22,67,18,65,18],black);
  stroke(70,11,72,17,clay);stroke(72,17,70,20,iron);block(62,21,6,2,fire);
  // Sentinel emerging in the backlight, horn and pauldron on each side.
  bank([108,54,94,54,96,39,91,41,92,33,99,30,103,29,108,30],black);
  bank([108,37,98,31,101,35,104,33,108,34],shade);
  bank([92,34,99,30,101,33,97,33,92,39],shade);
  stroke(92,33,99,30,scarlet);stroke(92,33,92,38,brick);
  bank([108,34,101,29,102,20,94,18,92,12,93,5,96,12,103,16,108,13],black);
  bank([93,7,95,14,104,17,102,19,94,17],iron);
  stroke(93,8,93,14,fire);stroke(94,16,100,18,clay);
  bank([108,15,103,17,101,22,104,29,107,32,105,24,108,21],shade);
  stroke(101,20,104,16,clay);stroke(102,23,107,25,red);
  stroke(103,23,107,24,gold);block(105,24,2,1,white);
  bank([108,12,104,7,105,16,108,21],night);
  stroke(105,10,107,17,brick);block(107,16,1,6,iron);block(107,26,1,5,steel);
  bank([108,43,100,39,108,41],iron);bank([108,48,100,44,108,46],smoke)
 }
 // Steps leading to the sand.
 for(let j=0;j<4;j++){
  const y=50+j*3;
  r(78-j*5,y,60+j*10,3,ash);r(78-j*5,y,60+j*10,1,brick);
  r(84-j*5,y,9,1,fire);r(125+j*5,y,7,1,fire)
 }
 for(const [w,h,c] of [[117,19,brick],[113,18,ash],[103,16,night],[92,14,red],[89,13,smoke],[76,11,clay],[71,10,ash],[68,9,smoke]])oval(g,108,77,w,h,c);
 for(const [x,y,w] of [[67,67,6],[63,69,5],[80,65,9],[117,64,4],[145,67,7],[153,69,6],[68,75,7],[110,74,4],[130,71,11],[87,70,8]])r(x,y,w,1,brick);
 for(const x of [5,37,62,87,129,154,179,211])l(108+Math.round((x-108)*.3),62,x,79,night);
 // Two round braziers and fallen spikes in the foreground.
 for(const side of [0,1]){
  const X=x=>side?215-x:x;
  const block=(x,y,w,h,c)=>r(X(x+(side?w-1:0)),y,w,h,c);
  const bank=(v,c)=>p(v.map((n,j)=>j%2?n:X(n)),c);
  bank([0,40,8,59,10,30,16,63,23,55,28,71,55,79,0,79],black);
  bank([51,61,58,61,61,73,68,79,41,79,48,72],black);
  block(54,58,3,16,smoke);block(57,63,1,10,clay);
  block(43,74,22,3,night);block(45,74,18,1,brick);
  bank([36,52,72,52,64,60,60,62,47,62],black);
  bank([45,56,67,56,62,60,51,60],iron);
  block(49,58,12,2,night);
  for(const x of [42,48,54,60,66])flame(g,X(x),52-(x===48?2:0));
  flame(g,X(53),44+3*side);flame(g,X(58),49-5*side);
  block(36,53,37,3,black);block(37,53,35,1,fire);block(47,53,15,1,sun);
  for(const x of [39,46,62,68])block(x,50,2,6,black);
  for(const [x,y] of [[15,42],[19,33],[26,22],[36,37],[38,43],[45,33],[53,29],[55,24],[63,34],[67,28],[74,35],[83,26],[76,46],[74,70],[85,60],[87,75]]){
   const h=(x+y+side)%4;
   block(x,y-h,1,1+h,scarlet);d(X(x),y,side?gold:sun)
  }
 }
}
async function build(){
 const check=process.argv.includes('--check');
 const dir=path.resolve(__dirname,'../docs/assets/gate');
 if(!check)await fs.mkdir(dir,{recursive:true});
 for(const draw of [expedition,abyss,rush]){
  const out=path.join(dir,draw.name+'.webp');
  const g=raster(width,height);
  draw(g);
  assert(g.data.every((b,i)=>i%4!==3||b===255),'unexpected transparency');
  const raw={width,height,channels:4};
  const encoded=check?await fs.readFile(out):await sharp(g.data,{raw}).webp({lossless:true,effort:6}).toBuffer();
  const {data,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert(info.width===width&&info.height===height&&g.data.equals(data),draw.name+' differs from source');
  if(!check)await fs.writeFile(out,encoded);
  console.log(path.basename(out),width+'x'+height,encoded.length+' bytes',check?'verified':'written')
 }
}
build().catch(error=>{console.error(error);process.exitCode=1});
