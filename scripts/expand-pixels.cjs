'use strict';
// U2-R · Original integer-pixel scenes for the traveller's pack and the storehouse.
// node scripts/expand-pixels.cjs [--check] · no image inputs
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const canvas=require('./shop-pixels/raster.cjs');
const width=240,height=80;
const ink='0a0714',dark='171023',plum='302039',mauve='513042',
 iron='363452',steel='565778',silver='8b91ae',ice='bfd1df',
 umber='482032',oak='733534',russet='914332',rust='aa5332',bronze='ca763e',
 tan='e18f50',gold='f6af56',sun='ffdb7b',bone='fff0c1',
 red='b42239',wine='741630',fire='f04b32',rose='ff9461',
 midnight='18182f',navy='23234b',blue='384475',azure='5473a2';
const {r,d,l,p,s,data}=canvas(width,height);
function trace(points,col){
 for(let i=2;i<points.length;i+=2)l(points[i-2],points[i-1],points[i],points[i+1],col)
}
function pin(x,y,lit=false){
 r(x,y,2,2,ink);r(x,y,2,1,lit?bronze:steel);d(x,y,lit?sun:ice)
}
function wood(y,step){
 for(let j=y;j<80;j+=step){
  r(0,j,width,step-1,umber);r(0,j,width,2,oak);r(16,j,145,1,rust);
  for(let i=0;i<5;i++){
   const x=i*51-6+(j*13+i*7)%19;
   r(x,j+2,18,1,oak);r(x-14,j+step-3,24,1,dark);
   r(x+10,j+step-4,14,1,mauve);r(x+24,j+3,12,1,oak);
   if(j===y)r(x+8,j,15,1,bronze)
  }
 }
}
function bricks(){
 r(0,0,width,height,ink);
 for(let y=-3;y<60;y+=11){
  for(let x=y%2?-15:0;x<240;x+=30){
   r(x,y,29,10,dark);r(x+1,y,27,1,plum);r(x,y+1,1,8,plum);
   r(x+1,y+1,7,1,midnight);r(x+14,y+5,8,1,midnight)
  }
 }
}
function dusk(){
 // A far ridge and watchtowers through the tailor's window.
 bricks();
 r(46,0,148,53,ink);r(51,0,138,49,navy);
 r(51,7,138,41,blue);r(51,16,138,26,azure);
 for(const [x,y] of [[55,11],[63,3],[76,8],[165,4],[159,10],[180,12],[185,3]])d(x,y,ice);
 trace([171,5,169,6,168,8,169,10,171,11,173,11,175,10],ice);
 trace([170,6,169,8,170,10,173,10],silver);
 r(51,18,13,1,silver);r(154,16,21,1,silver);r(179,19,10,1,silver);
 p([51,32,62,23,71,29,85,17,102,24,152,20,165,27,184,19,188,24,188,42,51,43],blue);
 p([51,30,64,34,76,25,84,36,142,32,158,37,177,25,188,29,188,49,51,49],navy);
 for(const [x,y] of [[60,12],[73,22],[160,21],[174,13],[184,24]]){
  r(x-3,y+9,7,26,midnight);p([x-5,y+10,x,y,x+5,y+10],dark);
  l(x-4,y+9,x,y,blue);r(x,y+12,1,3,bronze);d(x,y+12,sun)
 }
 for(const x of [42,187]){
  r(x,0,11,53,ink);r(x+1,0,8,53,plum);r(x+2,0,1,53,mauve);
  r(x+6,0,1,51,dark);r(x+8,0,1,53,steel);
  for(const y of [8,37]){r(x-1,y,13,6,ink);r(x,y+1,11,3,iron);r(x,y+1,11,1,steel);pin(x+3,y+2)}
 }
 for(const x of [-21,197]){
  for(const y of [6,31,48]){
   r(x,y,63,7,ink);r(x,y+1,63,3,umber);r(x,y+1,63,1,mauve)
  }
  for(let j=0;j<6;j++){
   const h=[12,15,11,14,16,13][j],m=x+4+8*j;
   r(m,31-h,6,h-1,[plum,iron,mauve,umber,plum,iron][j]);
   r(m,33-h,5,1,steel);r(m,27,5,1,dark);r(m,28,5,1,mauve)
  }
 }
 wood(53,9);
 p([51,65,76,55,168,54,194,66,181,73,83,76],dark);
 p([68,68,90,57,164,58,175,69,129,75,91,74],ink)
}
function straps(){
 // The loose shoulder straps peek from behind the pack.
 for(const [x,dir] of [[83,-1],[151,1]]){
  const path=[0,26,8,23,16,27,23,41,24,52,20,60,9,66,0,65,-3,59,7,55,13,50,12,40,7,32,0,32];
  const at=pts=>pts.map((n,i)=>i%2?n:x+n*dir);
  p(at(path),ink);
  p(at([1,27,8,24,15,28,22,41,23,52,19,59,9,64,1,64,0,60,7,57,15,51,13,40,8,31,1,31]),oak);
  trace(at([4,26,9,25,15,29,21,41,22,51]),bronze);
  trace(at([0,61,8,58,16,51,14,40,10,33]),umber);
  trace(at([17,37,19,41,20,47]),russet);
  for(const [dx,y] of [[17,42],[18,46],[18,50]])d(x+dx*dir,y,umber)
 }
}
function bedroll(){
 // Dyed wool, the spiral end and two narrow leather ties.
 p([79,8,84,5,155,5,162,8,166,14,165,23,160,29,154,30,80,29,73,25,71,19,72,13],ink);
 p([80,9,85,6,154,6,161,9,164,14,164,22,159,28,79,28,74,24,72,18,74,13],wine);
 p([81,9,85,6,153,6,145,11,141,18,80,17,76,21,75,15],red);
 trace([75,16,77,12,84,7,109,7],fire);r(84,7,8,1,rose);
 trace([77,19,87,14,109,14,119,12,146,12],wine);
 r(102,8,26,1,fire);r(129,7,13,1,rose);r(79,16,6,1,fire);
 p([145,9,150,6,157,7,162,10,164,15,164,21,161,26,156,29,148,28,143,23,142,15],umber);
 p([146,10,151,7,157,8,161,11,163,16,163,21,159,26,154,28,148,26,144,21,144,14],red);
 trace([146,11,151,8,157,9,161,12],rose);
 trace([149,26,145,20,146,15,150,11,156,11,160,15,160,20,157,24,151,24,148,20,149,16,152,14,155,14,157,17,156,20,153,21,152,18,154,17],umber);
 trace([145,18,148,14,151,12,156,12,158,14],fire);
 trace([151,22,155,23,158,20],fire);r(153,15,2,1,rose);
 for(const x of [88,129]){
  p([x,5,x+9,5,x+5,15,x+7,27,x-2,27,x-4,16,x-3,11],ink);
  p([x+1,6,x+7,6,x+4,14,x+5,24,x,24,x-3,16,x-2,11],umber);
  p([x+1,6,x+6,6,x+3,13,x-1,13],rust);
  trace([x-2,16,x-1,11,x+2,6,x+6,6],gold);
  r(x-4,14,10,3,ink);r(x-3,14,8,2,bronze);r(x-3,14,8,1,sun);d(x-1,12,ink)
 }
}
function bag(){
 dusk();straps();
 // Thick outer hide and a side pouch.
 p([84,17,138,17,153,23,158,34,158,64,150,71,88,73,78,70,75,65,75,36],ink);
 p([85,20,138,19,152,24,156,34,156,63,149,69,88,71,80,69,77,64,77,35],oak);
 p([86,29,134,27,142,37,142,66,138,69,87,69,80,65,80,36],rust);
 p([77,58,85,67,125,67,143,61,154,60,150,68,131,70,86,70,78,65],umber);
 trace([84,49,89,54,125,54,137,49],bronze);
 trace([83,61,96,65,133,64,140,61],oak);
 bedroll();
 // Twin front pockets and a side pouch, lit from the upper left.
 for(const [x,y,w,h] of [[82,48,24,19],[113,48,24,19],[143,39,19,25]]){
  p([x,y+1,x+w-2,y,x+w,y+3,x+w,y+h-3,x+w-3,y+h,x+2,y+h,x,y+h-3],ink);
  r(x+1,y+2,w-1,h-4,umber);r(x+2,y+3,w-4,h-4,russet);
  r(x+2,y+4,w-8,h-6,rust);r(x+2,y+7,1,h-10,tan);
  p([x,y+1,x+2,y-1,x+w-1,y-1,x+w,y+5,x+w-4,y+9,x+5,y+9,x,y+6],ink);
  p([x+1,y+1,x+2,y,x+w-2,y,x+w-1,y+5,x+w-5,y+7,x+5,y+7,x+1,y+5],bronze);
  r(x+2,y,w-4,1,tan);r(x+3,y,5,1,gold);
  trace([x+3,y+5,x+6,y+6,x+10,y+6],tan);
  trace([x+w-2,y+h-6,x+w-4,y+h-4,x+w-8,y+h-3],oak);
  const mid=x+(w>>1);
  r(mid-2,y+4,5,9,ink);r(mid-1,y+4,3,8,oak);pin(mid-1,y+7,true)
 }
 // Main flap, seam, folded edge, and a cast brass buckle.
 p([78,25,84,21,135,20,145,23,150,28,148,36,141,36,138,40,118,47,98,47,83,43,76,37,76,29],ink);
 p([79,25,85,22,135,21,144,24,147,28,147,35,140,35,137,39,118,45,98,45,83,41,77,36,77,29],oak);
 p([80,25,85,22,135,21,140,23,137,35,120,42,98,43,84,39,78,34,78,29],bronze);
 p([81,26,85,23,130,22,134,25,130,30,116,35,97,35,81,32],tan);
 trace([79,34,79,28,85,23,119,22],gold);
 trace([80,34,85,38,98,42,120,41,134,36],rust);
 for(const [x,y] of [[82,34],[85,36],[89,37],[93,38],[97,39],[120,38],[124,37],[128,36],[132,35]])r(x,y,2,1,sun);
 p([102,22,115,22,115,45,110,52,106,52,101,47],ink);
 p([103,23,113,23,113,45,109,50,106,50,103,46],oak);
 r(103,23,2,23,rust);r(104,23,8,1,gold);r(107,26,2,2,ink);
 r(99,30,18,12,ink);r(100,31,16,10,rust);r(100,31,16,8,gold);r(102,33,12,5,ink);r(104,33,8,5,oak);
 r(100,31,14,1,bone);r(100,32,1,6,sun);r(106,35,3,6,umber);r(106,34,2,6,sun);pin(107,44,true);
 sewing();coins()
}
function sewing(){
 // Thread on a wooden reel, a loose loop, pin cushion and two needles.
 p([12,58,34,53,62,59,49,65,17,66],dark);
 r(19,35,17,22,ink);r(20,36,15,20,navy);r(21,37,10,19,blue);
 for(const y of [34,55]){
  r(16,y,23,5,ink);r(17,y+1,21,3,rust);r(18,y+1,18,1,gold);
 }
 for(let i=0;i<5;i++)l(20,40+i*3,34,39+i*3,azure);
 r(22,49,3,5,silver);r(22,40,2,7,ice);r(25,39,3,1,silver);
 trace([34,48,39,54,39,62,32,67,23,67,19,64,26,62,35,63,46,70,60,71,67,67,69,68],silver);
 l(28,67,33,67,ice);l(47,70,54,70,ice);l(55,70,57,70,ice);
 l(47,56,45,46,silver);l(50,54,59,39,ice);l(51,56,58,41,silver);
 trace([57,42,58,39,61,38,61,40,58,42],ice);
 r(43,44,4,4,wine);r(44,44,2,2,rose);
 s(40,52,['.....xxxxxx.....','...xxbbrrrrxx...','..xbbhhrwwrrrx..','.xrrbrwwwwrrrrx.','xbrwrwwwwrwwrrrx','xbrwrwwwrrwwwwrx','xrrwwwwwrwwwwwwx','.xwwwummmmummmx.','..xxxxxxxxxxxx..'],{x:ink,r:red,w:wine,b:fire,h:rose,u:umber,m:mauve})
}
function coins(){
 for(const [x,y,n] of [[176,64,3],[189,61,5],[201,64,1],[186,69,2],[211,69,1],[167,72,1]]){
  r(x-2,y,19,2,dark);
  for(let i=0;i<n;i++){
   const u=x+(i%2),v=y-i*4;
   r(u,v-4,14,5,ink);r(u+1,v-4,12,4,rust);r(u+1,v-3,3,3,gold);r(u+6,v-3,3,3,bronze);
   r(u+1,v-4,11,1,gold);d(u+3,v-3,bone);d(u+5,v-2,sun);
   if(i===n-1){r(u+2,v-6,9,3,ink);r(u+1,v-4,12,2,gold);r(u+2,v-5,9,2,sun);r(u+5,v-4,5,1,bronze);r(u+2,v-5,4,1,bone)}
  }
 }
}
function rack(){
 bricks();
 // Recessed wood and iron shelves, with a dim row of supplies at the back.
 for(const x of [-4,54,114,174,234]){
  for(let j=0;j<2;j++){
   const y=8+j*23;
   for(let i=0;i<2;i++){
    const k=x+i*27+7,h=i?16:13;
    r(k,y+17-h,25,h,ink);r(k+1,y+18-h,23,h-2,i?plum:umber);
    for(const m of [4,12,20]){r(k+m,y+18-h,2,h-2,dark);d(k+m,y+20-h,mauve)}
    r(k+1,y+17-h,22,1,mauve);r(k+1,y+14,23,1,dark)
   }
  }
  r(x,0,10,60,ink);r(x+1,0,7,60,iron);r(x+1,0,1,60,steel);r(x+5,0,2,60,midnight)
 }
 for(const y of [-2,25,48]){
  r(0,y,240,7,ink);r(0,y+1,240,4,mauve);r(0,y+2,240,2,plum);
  for(const x of [0,55,115,175,235]){r(x,y,8,5,iron);r(x,y,8,1,steel);pin(x+2,y+1)}
 }
 wood(57,8);
 p([10,65,33,57,149,54,201,64,192,73,112,76,27,71],dark);
 p([56,61,99,53,160,55,176,66,146,73,60,72],ink)
}
function lantern(){
 for(let i=0;i<3;i++){
  const y=4*i;
  r(33,y,5,6,ink);r(34,y+1,3,4,steel);r(35,y+2,1,2,ink);d(34,y+1,silver)
 }
 p([31,12,39,12,39,15,49,22,49,26,46,26,44,43,47,44,47,48,23,48,23,44,25,43,23,26,21,26,21,22,31,15],ink);
 r(32,13,6,3,bronze);r(32,13,5,1,gold);
 p([23,22,32,16,38,16,47,22],oak);p([27,22,33,16,36,16,39,22],bronze);
 l(23,22,32,16,bronze);l(28,21,33,16,sun);
 r(22,23,27,2,rust);r(25,24,20,1,gold);
 p([24,26,45,26,43,42,26,42],fire);
 p([25,26,44,26,43,39,26,39],gold);
 p([29,26,41,26,40,42,30,42],sun);
 p([31,39,32,35,34,34,35,29,38,34,39,39,37,42,33,42],bone);
 for(const x of [28,41]){r(x,25,2,19,umber);r(x,29,1,10,rust)}
 r(26,43,18,1,bronze);r(24,45,22,2,oak);r(25,45,16,1,gold);
 for(const [x,y] of [[16,28],[17,39],[50,35],[47,15],[24,10]])d(x,y,bronze)
}
function ladder(){
 // Rails follow the same incline as the ends of the rungs.
 for(let y=3;y<75;y+=12){
  const x=211-Math.floor(y/3);
  r(x,y,25,6,ink);r(x,y+1,25,4,oak);r(x,y+1,25,1,bronze);r(x+3,y+2,15,1,rust)
 }
 for(const x of [208,233]){
  p([x,0,x+8,0,x-16,73,x-24,73],ink);
  p([x+1,0,x+7,0,x-17,71,x-23,71],oak);
  l(x+1,0,x-22,70,tan);l(x+2,0,x-21,70,rust);l(x+6,2,x-16,68,umber);
  for(let y=5;y<72;y+=12)pin(x+3-Math.floor(y/3),y,true);
  r(x-23,68,7,5,iron);r(x-23,68,7,1,silver);r(x-23,69,2,3,steel)
 }
}
function crate(x,y,w,h,crest=false){
 // Every crate shares the same perspective, a six-pixel top and nine-pixel side.
 const end=x+w,b=y+h;
 p([x,y,x+10,y-6,end+1,y-6,end+1,b-5,end-9,b+1,x,b+1],ink);
 p([x+3,y,x+11,y-5,end-2,y-5,end-10,y],bronze);
 p([x+9,y-1,x+14,y-4,end-9,y-4,end-14,y-1],rust);
 for(let i=15;i<w-6;i+=9)l(x+i-5,y-1,x+i,y-4,oak);
 p([end-8,y+1,end,y-4,end,b-6,end-8,b-1],umber);
 for(const j of [y+3,b-5])l(end-8,j,end-1,j-4,oak);
 l(end-2,y+1,end-2,b-8,dark);
 const right=end-10;
 r(x+1,y+1,w-11,h-1,oak);
 for(let i=x+4;i<right-3;i+=7){
  const sz=Math.min(6,right-3-i);
  r(i,y+5,sz,h-10,i%2?rust:russet);r(i,y+5,1,h-10,bronze);
  d(i+2,b-7,oak)
 }
 r(x+1,y+4,w-11,2,umber);r(x+1,b-5,w-11,2,umber);
 r(x+1,y+1,w-11,3,bronze);r(x+1,b-4,w-11,3,rust);
 r(x+1,y+1,w-11,1,gold);r(x+1,b-4,w-11,1,tan);
 for(const i of [x+1,right-4]){
  r(i,y+2,4,h-5,rust);r(i,y+2,2,h-5,bronze);r(i,y+6,1,h-12,tan)
 }
 // Two bevelled braces over the planks.
 for(const mirror of [false,true]){
  for(let i=-3;i<=3;i++){
   const low=mirror?b-7:y+5,high=mirror?y+5:b-7;
   l(x+6,low+i,right-5,high+i,[umber,tan,bronze,bronze,rust,oak,umber][i+3])
  }
 }
 for(const m of [x+1,right-6]){
  p([m,y+1,m+9,y-5,m+15,y-5,m+6,y+1],steel);
  l(m,y+1,m+9,y-5,silver);
  for(const j of [y+1,b-7]){
   r(m,j,6,7,ink);r(m+1,j,5,6,iron);r(m+1,j,4,4,steel);r(m+1,j,5,1,silver);
   r(m+1,j,1,4,ice);pin(m+2,j+2)
  }
 }
 if(crest){
  // The night watch shipping mark is painted onto a hanging cloth.
  const a=x+Math.floor((w-11)/2)-8;
  p([a,y+1,a+17,y+1,a+17,b-4,a+9,b-8,a,b-4],umber);
  p([a+1,y+1,a+16,y+1,a+16,b-6,a+9,b-10,a+1,b-6],wine);
  r(a+2,y+1,3,h-10,red);r(a+13,y+1,2,h-10,red);r(a+2,y+1,14,1,fire);
  s(a+3,y+6,['....ooo....','..ogg......','.ogg.......','.og........','ogg........','ogg.......g','ogg......gb','.ogg....gb.','..ogggggb..','...obbbb...'],{o:bone,g:sun,b:bronze})
 }
 // Grain and iron edging on the shaded end of each box.
 l(end-7,y+2,end-7,b-3,oak);
 l(end-6,y+6,end-3,y+4,mauve);
 for(const j of [y+2,b-5]){
  l(end-8,j,end,j-5,dark);l(end-8,j-1,end,j-6,iron);
  d(end-7,j-2,steel)
 }
}
function vault(){
 rack();lantern();ladder();
 crate(55,44,67,26);
 crate(126,42,56,26);
 crate(77,11,65,29,true);
 crate(15,56,41,18);
 // A small bill of lading and a red wax seal.
 p([146,42,163,38,174,43,171,53,154,53,150,46],ink);
 p([148,42,162,39,172,43,169,52,155,52,151,45],tan);
 p([149,42,162,39,171,43,169,47,155,47,152,44],sun);
 l(156,43,166,43,oak);l(157,45,162,45,bronze);r(155,49,11,1,rust);
 r(163,46,6,5,wine);r(164,45,4,6,red);d(165,46,rose)
}
async function build(){
 const check=process.argv.includes('--check'),raw={width,height,channels:4};
 for(const [key,paint] of Object.entries({bag,vault})){
  data.fill(0);paint();
  assert(data.every((b,i)=>i%4!==3||b===255),'unexpected transparency in '+key);
  const out=path.resolve(__dirname,'../docs/assets/camp/expand-'+key+'.webp');
  const encoded=check?await fs.readFile(out):await sharp(data,{raw}).webp({lossless:true,effort:6}).toBuffer();
  const result=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(result.info.width,width);assert.equal(result.info.height,height);
  assert(data.equals(result.data),'pixels differ from source in '+out);
  if(!check)await fs.writeFile(out,encoded);
  console.log(path.basename(out),width+'×'+height,encoded.length+' bytes',check?'verified':'written')
 }
}
build().catch(error=>{console.error(error);process.exitCode=1});
