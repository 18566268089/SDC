'use strict';
// U2-T. The foreground is the game's actual 32px item sprite.
// node scripts/relic-niche.cjs [--check] · integer pixels, no image inputs
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const width=160,height=112;
const {r,p,d,l,data}=require('./shop-pixels/raster.cjs')(width,height);
const ink='0b0816',shade='17132a',slate='28243e',ash='464261',tin='666486',ice='a2afca',
 night='1e2244',haze='373b66',cloud='68618b',lilac='aa8498',dusk='cd7379',
 wine='49162b',red='8e2339',scarlet='c03a45',rust='753440',brass='ae6040',gold='f2a45f',sun='ffe8a1';
function sky(){
 r(0,0,width,height,night);
 r(0,32,width,25,'2b3058');r(0,57,width,22,haze);r(0,79,width,24,cloud);
 for(let i=0;i<43;i++)d(19+i*77%123,(i*i*3+i*11)%70,i%4?tin:ice);
 for(let i=0;i<13;i++){
  const x=12+i*59%112,y=48+i*13%31;
  r(x,y,5+i%8,1,cloud);r(x+5,y-1,10,1,haze)
 }
 // The cleft of a red moon behind the right spire.
 for(let y=-16;y<=16;y++)for(let x=-16;x<=16;x++){
  const rr=x*x+y*y;
  if(rr<243)d(109+x,29+y,(x+4)**2+(y-3)**2>211?(rr>206?gold:dusk):'242244')
 }
 for(const [x,y,w] of [[98,37,15],[110,36,23],[36,45,14],[42,43,16],[91,41,18]]){
  r(x,y,w,1,cloud);r(x+4,y+1,w-9,1,lilac)
 }
 p([7,82,39,51,49,57,68,40,79,54,92,52,107,57,123,40,152,65,159,106,0,106],haze);
 p([2,78,25,66,41,57,68,67,82,68,117,52,155,57,158,110,0,110],slate);
 for(const [x,y,w] of [[38,51,5],[43,44,9],[52,55,5],[31,60,8],[97,64,5],[105,49,8],[115,54,7],[122,40,6]]){
  const mid=x+(w>>1);
  r(x,y,w,85-y,shade);r(x+1,y+1,2,76-y,ash);
  p([x-1,y,mid,y-12,mid,y-17,x+w,y],shade);l(x-1,y,mid,y-12,ash);
  r(x-1,y+1,w+2,1,ink);
  for(let j=y+4;j<78;j+=7){r(mid,j,1,2,j%2?gold:brass);d(mid+2,j,brass)}
 }
 for(let x=0;x<width;x+=4){
  const y=70+(x*57)%11;
  r(x,y,5,32,ink);r(x,y,5,1,ash);d(x+1,y+3,brass)
 }
}
function stone(){
 // Draw the left half of the pointed arch, then mirror only the masonry.
 for(let x=0;x<80;x++){
  const h=7+Math.round(50*((80-x)/55)**1.72);
  for(let y=0;y<Math.min(h,height);y++){
   const t=h-y;
   const color=t===1?tin:t<4?slate:t===5?brass:t<=8?ink:t<14&&x%8!==0?slate:t===14?ash:shade;
   d(x,y,color);d(159-x,y,color)
  }
 }
 for(const flip of [false,true]){
  const box=(x,y,w,h,c)=>r(flip?160-x-w:x,y,w,h,c);
  box(0,0,24,103,ink);box(17,0,4,99,shade);box(22,0,2,99,ash);
  for(let y=0;y<95;y+=11){box(0,y,15,10,shade);box(6,y,9,1,slate);box(19,y,4,1,ink)}
  box(23,49,7,47,ink);box(26,48,2,43,ash);box(28,48,1,34,tin);
  for(const y of [45,48,78,83]){
   box(16,y,16,3,ink);box(18,y,13,1,ash);box(23,y,8,1,tin);box(24,y+1,4,1,slate)
  }
  box(1,12,22,2,brass);box(4,14,12,45,wine);
  box(8,15,7,34,red);box(12,15,2,31,scarlet);box(5,14,1,44,brass);
  for(let j=0;j<6;j++)box(5+j,58,11-j*2,1+j,wine);
  box(9,27,2,14,gold);box(7,32,6,3,brass);box(8,33,4,1,sun)
 }
}
function plinth(){
 r(0,87,160,25,ink);
 for(let y=88;y<111;y+=6){
  for(let x=(y*9)%23-26;x<160;x+=27){r(x,y,25,4,shade);r(x+4,y,21,1,slate)}
 }
 for(const x of [18,25,34,41,119,131,137,145]){
  const y=73+(x*17)%16;
  r(x-1,y,3,92-y,brass);r(x,y,1,92-y,gold);r(x+1,y,1,2,sun);
  r(x-1,y-4,3,3,red);r(x,y-6,1,5,gold);r(x,y-3,1,2,sun);
  d(x-1,y-2,gold);d(x+1,y-8,brass)
 }
 for(const [x,y,w,h] of [[29,105,102,7],[35,101,90,4],[43,84,74,17],[38,80,84,6]]){
  r(x,y,w,h,ink);r(x+2,y+1,w-4,h-2,slate);r(x+1,y,w-2,1,ash);
  r(x+6,y,w-12,1,tin);r(x+15,y,w-30,1,ice);
  r(x+2,y+2,6,1,ash);r(x+w-8,y+2,5,1,ash)
 }
 r(42,83,76,1,brass);r(46,86,1,14,brass);r(113,86,1,14,brass);
 p([63,80,96,80,96,99,80,109,63,99],wine);p([68,80,91,80,91,99,80,106,68,99],red);
 r(63,80,34,1,scarlet);r(66,81,1,16,brass);r(93,81,1,16,brass);
 for(const h of [0,1]){
  l(66,98+h,80,106+h,brass);l(93,98+h,80,106+h,gold)
 }
 p([80,84,82,92,87,93,82,94,80,101,78,94,73,93,78,92],gold);
 r(79,90,2,5,sun);r(65,80,30,1,rust)
}
async function build(){
 sky();stone();plinth();
 const file=path.resolve(__dirname,'../docs/assets/codex/relic-niche.webp'),check=process.argv.includes('--check');
 const encoded=check?await fs.readFile(file):await sharp(data,{raw:{width,height,channels:4}}).webp({lossless:true,effort:6}).toBuffer();
 const result=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(result.info.width,width);assert.equal(result.info.height,height);assert.deepEqual(result.data,data);
 if(!check)await fs.writeFile(file,encoded);
 console.log(path.basename(file),width,height,encoded.length,check?'verified':'written')
}
build().catch(e=>{console.error(e);process.exitCode=1});
