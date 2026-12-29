'use strict';
// U2-F 烬月藏书室 · original pixel drawing for the codex. No imported images.
// node scripts/codex-pixels.cjs [--check]  (same toolchain as shop-pixels)
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const {d,r,l,s,p,data,width,height}=require('./shop-pixels/raster.cjs')(240,100);
const ink='100719',night='170d26',shade='25102c',plum='3b1634',wine='591732',
 oak='752636',wood='a74333',bronze='d36a36',gold='ffac39',flame='ff6a23',glow='ffdc71',
 ivory='fff3bd',claret='720e2a',red='b41d35',sky='174666',teal='277592',ice='7cd9dc';

// Stepped lead arches, towers of Ashmoon beyond the glass.
function lancet(x,moon){
 const arch=(y,w,c)=>p([x-w,69,x-w,y+17,x-w+2,y+10,x-5,y+4,x,y,x+5,y+4,x+w-2,y+10,x+w,y+17,x+w,69],c);
 arch(-3,20,'362343');arch(0,18,ink);arch(4,16,'242751');arch(7,15,sky);
 r(x-15,24,31,37,teal);
 r(x-15,34,31,21,'43a7ac');
 p([x-15,36,x-7,36,x-2,32,x+7,32,x+15,25,x+15,32,x+7,36,x-1,36,x-5,39,x-15,39],teal);
 for(const [u,v] of [[-10,22],[-4,17],[4,11],[9,20],[3,30],[-12,32]])d(x+u,v,ice);
 if(moon)s(x-11,21,[
  '...ii.....','..ii......','.iii......','iii.......','iii.......',
  'iiii.....i','.iiii...ii','.iiiiiiii.','..iiiiii..','....iii...'
 ],{i:'bef8e4'});
 const a=moon?4:-8;
 for(const [u,v,w] of [[-15,46,6],[0,43,5],[8,39,7],[a,33,5],[a+4,41,4]]){
  r(x+u,v,w,23,sky);p([x+u-1,v,x+u+2,v-7,x+u+w,v],sky);
  r(x+u+2,v+2,1,2,ice);
 }
 p([x-15,40,x-8,43,x,49,x+9,46,x+15,40,x+15,72,x-15,72],'1c2144');
 r(x-15,16,31,2,ink);r(x-15,37,31,2,ink);
 for(const u of [-12,0,12])r(x+u,u?14:6,2,63,ink);
 l(x-10,16,x,26,ink);l(x+10,16,x,26,ink);l(x-10,16,x-1,7,ink);l(x+10,16,x+1,7,ink);
 for(const u of [-20,15]){
  r(x+u,22,6,51,ink);r(x+u+1,25,4,37,'332038');r(x+u+1,25,1,37,'464163');
  for(const y of [20,24,59,62]){
   r(x+u-1,y,8,3,ink);r(x+u,y,6,1,'5b4860');r(x+u,y,2,1,'87829f');
  }
 }
}

function stack(x,y,w,colors){
 for(const [i,c] of colors.entries()){
  const a=x+i%2*3,b=y-i*5;
  r(a-1,b-5,w+2,6,ink);r(a,b-4,w,5,c);r(a+2,b-3,w-3,3,'bb6242');
  r(a+3,b-3,w-4,1,'f5ad62');r(a+4,b-2,4,1,'ec9653');d(a,b-1,bronze);
 }
}
function books(x,y,rows){
 const leather=[[plum,oak],[claret,red],['2c1b42','683252'],[oak,wood],['103447','246064'],[wine,bronze]];
 for(const [w,h,i] of rows){
  const [c,t]=leather[i];
  r(x,y-h,w,h,c);r(x,y-h,1,h,t);r(x,y-h+2,w,1,t);r(x,y-2,w,1,t);
  if(w>4){r(x+1,y-h+5,w-2,2,ink);r(x+1,y-h+5,w-2,1,bronze)}
  x+=w+1;
 }
}
function shelf(x,side){
 r(x,0,55,78,ink);
 const narrow=[[2,14,3],[4,15,1],[6,17,0],[3,12,2],[4,14,4],[4,14,4],[6,17,3],[4,14,0],[3,15,5],[2,13,0]];
 const wide=[[5,16,2],[3,16,1],[5,15,1],[2,12,3],[6,14,4]];
 books(x+3,17,side?[...narrow].reverse():narrow);
 books(x+(side?21:3),38,side?wide:[...wide].reverse());
 if(side)stack(x+2,37,15,[wine,sky,claret]);
 else s(x+34,23,[
  '....bbbb....','...giiiib...','....wwww....','....aaaw....','...tatooo...',
  '..tattttoo..','.aattttttoo.','tiittttttooo','aggbbbbbbaab','ttggbbbbbaab',
  '.tttttooooo.','.ttttoooooo.','...ttoooo...','..ggbbbbbb..'
 ],{w:wood,a:ice,t:teal,o:sky,g:gold,i:glow,b:bronze});
 books(x+2,59,side?narrow:[...narrow].reverse());
 for(const y of [17,38,59]){
  r(x,y,55,5,ink);r(x,y,55,3,plum);r(x+2,y,50,1,oak);r(x+8,y,21,1,wood);
  r(x+40,y,10,1,wood);d(x+24,y+1,wood);
 }
 for(const a of [x-3,x+49]){
  r(a,0,8,73,ink);r(a+1,0,6,69,plum);r(a+2,3,2,60,oak);r(a+2,22,1,30,wood);
  for(const y of [0,4,54,58]){
   r(a-2,y,12,4,ink);r(a-1,y,10,3,wine);r(a-1,y,10,1,wood);r(a+2,y,4,1,bronze);
  }
 }
}

// Candles on bronze dishes.
function candle(x,y,h){
 r(x-5,y-1,11,2,ink);r(x-4,y-1,9,1,bronze);r(x-2,y-1,5,1,gold);
 const b=y-h;
 r(x-3,b-1,7,h-1,ink);r(x-2,b,5,h-1,bronze);r(x-1,b,3,h-2,glow);
 r(x-2,b,5,2,ivory);r(x-1,b+2,1,4,ivory);
 s(x-4,b-10,[
  '.....r...','....rr...','....hr...','...rhh...','...hhhr..',
  '..rhyhhr.','..rhyyhr.','..rhwwhr.','...ywwy..','....k....'
 ],{r:wood,h:flame,y:glow,w:ivory,k:ink});
}
function lamp(x){
 r(x-3,50,7,28,ink);r(x-1,51,3,27,wood);r(x-1,53,1,23,gold);
 for(const y of [54,64,71,76]){
  r(x-4,y,9,3,ink);r(x-3,y,7,2,wood);r(x-2,y,4,1,gold);
 }
 for(const i of [-1,1]){
  for(let j=0;j<3;j++)l(x,66+j,x+i*9,59+j,j===0?bronze:oak);
  r(x+i*9-1,56,3,5,oak);r(x+i*9-1,57,1,3,gold);
  candle(x+i*9,56,8-i);
 }
 candle(x,50,11);
 r(x-7,77,15,3,ink);r(x-6,77,13,1,bronze);r(x-4,77,7,1,gold);
}

// Frayed curtains around a dark alcove. The live specimen spans x=95..144, y=37..85.
function alcove(){
 r(0,0,width,height,ink);
 r(92,0,56,75,night);
 for(let i=0;i<2;i++){
  const f=x=>i?239-x:x;
  const wedge=(points,c)=>p(points.map((n,j)=>j%2?n:f(n)),c);
  wedge([86,0,119,0,119,4,112,14,102,22,97,35,91,62,86,60],wine);
  wedge([88,0,116,0,108,10,95,20,92,28],claret);
  wedge([87,0,110,0,97,8,89,18],red);
  wedge([90,0,104,0,90,9],wine);
  wedge([85,27,94,24,94,66,91,63,89,70,87,64,86,67],claret);
  l(f(85),24,f(94),22,bronze);l(f(85),25,f(94),23,wood);
  l(f(92),28,f(92),59,red);l(f(89),28,f(88),62,wine);
  for(const [x,y,u,v] of [[118,4,111,13],[111,13,98,23],[98,23,94,30]]) l(f(x),y,f(u),v,bronze);
  for(const [x,y] of [[109,18],[101,25],[97,33]]){
   l(f(x),y-2,f(x),y+2,wood);d(f(x),y+2,gold);
  }
 }
}
function desk(){
 r(0,72,240,28,ink);
 p([0,73,239,73,239,95,0,95],wine);
 r(0,74,240,1,wood);r(0,78,240,1,plum);r(0,83,240,1,plum);
 r(0,91,240,2,plum);r(0,94,240,1,bronze);r(0,95,240,2,wood);
 for(const [a,b,w] of [[60,75,22],[157,76,18],[4,90,26],[200,87,10],[69,84,12],[165,88,25],[22,82,24],[154,81,33]]){
  r(a,b,w,1,wood);r(a+2,b,6,1,bronze);
 }
 // Cardinal runner and three planes of carved plinth. Front lip at y=89.
 p([92,73,147,73,165,95,165,99,74,99,74,95],claret);
 for(let i=0;i<2;i++){
  const f=x=>i?239-x:x;
  l(f(93),74,f(77),95,bronze);l(f(77),95,f(77),99,bronze);
  l(f(91),81,f(80),95,red);
 }
 p([90,81,149,81,155,88,155,94,151,94,151,99,88,99,88,94,84,94,84,88],ink);
 r(89,92,62,8,plum);r(91,96,58,4,wine);r(94,97,52,3,ink);
 p([91,82,148,82,154,88,85,88],'412443');
 p([97,83,142,83,147,87,92,87],'653451');
 r(97,83,46,1,'8a5060');r(85,89,70,3,oak);r(86,89,68,1,bronze);r(95,89,50,1,gold);
 r(87,92,66,1,wood);r(104,89,32,1,glow);
 p([106,89,133,89,133,95,119,102,106,95],claret);
 l(106,95,114,99,bronze);l(133,95,125,99,bronze);
 for(const [x,c] of [[109,wood],[113,bronze],[119,gold],[125,bronze],[129,wood]]){
  const i=x===119?4:1;
  p([x-i,94,x,94-i,x+i,94,x,94+i],c);
 }
 r(118,93,3,3,red);d(118,93,'ff8b7b');
}
function ledger(){
 // An open folio catching the candlelight.
 p([28,90,34,77,49,76,54,78,66,75,74,77,80,90,57,92,53,94,47,92],ink);
 p([30,89,35,78,72,78,78,89,56,91,51,93,47,91],wood);
 p([31,87,36,76,47,76,53,79,53,91,46,88],bronze);
 p([53,79,61,75,70,76,76,87,62,88,53,91],bronze);
 p([32,85,36,75,45,75,52,78,52,89,46,86],glow);
 p([54,79,60,75,70,74,75,85,63,85,54,89],'ffb85f');
 l(36,75,45,75,ivory);l(45,75,52,78,ivory);l(54,79,60,75,ivory);l(60,75,70,74,ivory);
 for(let i=0;i<4;i++){
  r(37-i,77+i*2,7+i%2*3,1,bronze);r(61,77+i*2,5+i,1,bronze);
 }
 l(53,88,53,95,red);r(52,93,1,4,claret);
}
function quill(){
 s(169,67,[
  '...............ggg','............ggggg.','..........gggwwgg.','.........gggwwgg..','.........ggwwgg...',
  '........g.wwg.....','.......ggwggg.....','.......gwgg.......','.......wgg........','......wg..........',
  '.....w............','....g.............','...g..............','..g...............'
 ],{g:teal,w:ice});
 r(168,80,9,3,ink);r(169,80,7,1,gold);r(166,83,13,7,ink);
 r(167,83,11,5,sky);r(169,83,6,2,teal);r(168,84,2,2,ice);r(176,83,2,4,night);
}
function key(){
 r(220,0,1,23,bronze);
 for(let i=1;i<23;i+=4)r(219,i,3,2,wood);
 s(216,22,[
  '..ggbbb..','.igkkkbb.','igkkkkkbb','igkkkkkbb','.ggkkkbb.',
  '..bgggb..','...bgb...','....gb...','....gb...','....gb...',
  '....gggb.','....gb...','....gggb.','....bb...'
 ],{k:ink,g:gold,b:bronze,i:glow});
}
alcove();
lancet(71,true);lancet(168,false);
shelf(-2,false);shelf(187,true);key();
desk();
lamp(71);lamp(168);
stack(0,85,27,[plum,claret,sky]);candle(13,70,16);candle(24,70,9);
ledger();quill();
stack(183,88,32,[sky,wine,claret,plum]);stack(189,68,21,[claret,sky]);
candle(224,83,17);candle(234,85,8);
for(const [x,y] of [[8,45],[35,59],[43,51],[62,32],[91,43],[83,60],[98,30],[103,20],[113,31],[127,22],
 [139,32],[150,37],[155,59],[173,30],[174,60],[183,43],[201,48],[221,55],[233,59]]){
 d(x,y,y%2?gold:bronze);
}

async function build(){
 const out=path.resolve(__dirname,'../docs/assets/codex/reading-room.webp');
 const check=process.argv.includes('--check');
 assert(data.every((b,i)=>i%4!==3||b===255),'unexpected transparency');
 const raw={width,height,channels:4};
 const encoded=check ? await fs.readFile(out) : await sharp(data,{raw}).webp({lossless:true,effort:6}).toBuffer();
 const {data:decoded,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert(info.width===width && info.height===height && data.equals(decoded),'reading room differs from source');
 if(!check){
  await fs.mkdir(path.dirname(out),{recursive:true});
  await fs.writeFile(out,encoded);
 }
 console.log('reading-room.webp',width+'×'+height,encoded.length+' bytes',check?'verified':'written');
}
build().catch(error=>{console.error(error);process.exitCode=1});
