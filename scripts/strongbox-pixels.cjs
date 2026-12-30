'use strict';
// U2-Q · Barton's strongbox and dispatches. Original integer-pixel scene.
// node scripts/strongbox-pixels.cjs [--check] · no image inputs
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const assert=require('node:assert/strict');
const canvas=require('./shop-pixels/raster.cjs');
const width=240,height=80;
const ink='0a0714',dark='171023',plum='302039',mauve='513042',
 iron='363452',steel='565778',silver='8b91ae',ice='bfd1df',
 umber='482032',oak='733534',rust='aa5332',bronze='ca763e',
 gold='f6af56',sun='ffdb7b',bone='fff0c1',mist='cda193',
 red='b42239',wine='741630',fire='f04b32',navy='1b1c3d';
const g=canvas(width,height),{d,r,l,p,s}=g;
function chain(points,c){
 for(let i=2;i<points.length;i+=2)l(points[i-2],points[i-1],points[i],points[i+1],c)
}
function rivet(x,y,lit){
 r(x-1,y-1,3,3,ink);r(x-1,y-1,2,2,lit?bronze:steel);d(x-1,y-1,lit?sun:ice)
}
function vault(){
 r(0,0,width,height,ink);
 for(let y=-1;y<58;y+=11){
  for(let x=(y%2?-12:0);x<240;x+=26){
   r(x,y,24,10,dark);r(x,y,24,1,plum);r(x,y,1,7,plum);
   if(x<80){r(x,y+1,21,7,plum);r(x,y+1,12,1,mauve)}
  }
 }
 for(const x of [8,45,191,225]){
  r(x,0,7,57,ink);r(x+1,0,2,57,plum);r(x+2,0,1,57,mauve);
  for(const y of [6,30,42]){r(x-1,y,8,5,ink);r(x,y,7,3,plum);r(x,y,5,1,mauve)}
 }
 // A garnet curtain behind the coffer catches the lantern's reflection.
 r(60,0,121,57,ink);r(62,0,116,52,umber);
 for(const x of [63,70,83,97,113,134,146,163,174]){
  p([x,0,x+4,0,x+5,52,x-3,52],wine);r(x,0,1,52,red)
 }
 // Spare brass keys hang in the unlit bay.
 r(181,4,58,8,ink);r(183,5,57,4,mauve);r(184,5,37,1,steel);
 for(const [x,y] of [[190,8],[201,12],[211,7]]){
  l(x,6,x,y+2,ink);d(x,6,silver);
  s(x-3,y,['..mmm..','.m...m.','s.....m','s..m..m','.m...m.','..mmm..','...m...','..sm...','..sm...','..mm...','..mm...','..mm...','..sm..m','..smmmm','..sm...','..smmmm'],{s:bronze,m:mauve})
 }
 for(const x of [180,218]){
  r(x,32,37,22,ink);r(x+1,34,34,15,plum);r(x+2,33,33,1,steel);
  for(const dx of [3,8,28,33]){r(x+dx,34,1,16,dark);d(x+dx,34,mauve)}
  r(x,39,37,2,ink);r(x+15,37,6,8,ink);r(x+16,38,4,5,mauve);d(x+17,38,bronze);
  r(x+17,40,2,2,dark)
 }
 for(const y of [53,62,73]){
  r(0,y,240,9,umber);r(0,y,240,2,oak);
  for(const x of [2,35,57,117,173,206]){
   const z=x+y%7;
   r(z,y+1,13,1,rust);r(z+3,y+6,16,1,dark);r(z-8,y+4,9,1,oak)
  }
 }
 r(0,60,240,2,ink);r(0,71,240,2,ink);
 p([42,58,168,54,207,62,165,70,80,69],ink)
}
function candle(){
 for(const [x,y,w] of [[9,51,53],[14,43,39]]){
  r(x,y,w,9,ink);r(x+1,y+1,w-2,7,wine);r(x+1,y+1,w-3,1,red);
  r(x+2,y+3,w-7,4,rust);r(x+3,y+3,w-8,2,bronze);
  r(x+8,y+3,16,1,gold);r(x+6,y+6,9,1,oak);
  for(const dx of [6,11]){r(x+w-dx,y+1,3,6,umber);r(x+w-dx,y+1,2,6,bronze);d(x+w-dx,y+1,sun)}
 }
 r(20,40,25,3,ink);r(21,40,23,1,gold);r(23,41,19,1,rust);
 p([25,39,27,34,27,22,29,20,38,21,39,34,42,39],ink);
 r(28,23,10,15,bronze);r(29,23,7,15,gold);r(31,23,3,13,sun);
 r(28,21,9,3,sun);r(28,22,2,9,bone);d(29,31,sun);r(34,23,2,5,bone);
 r(27,37,12,2,gold);r(26,38,8,1,bone);r(32,19,1,4,oak);
 p([34,4,34,10,38,16,36,20,30,20,28,16,31,12],fire);
 p([33,9,34,13,36,17,34,20,31,19,30,16],gold);
 p([33,12,34,17,33,19,31,18],bone);
 for(const [x,y] of [[27,9],[38,6],[42,19],[22,24],[21,13],[39,36],[33,2]])d(x,y,gold);
}
function chest(){
 // Arched lid, right cheek and four stepped iron runners.
 p([62,35,62,21,68,12,77,8,156,8,165,13,173,23,173,57,152,67,62,67],ink);
 p([64,21,69,14,76,10,155,10,163,14,171,23,171,56,151,64,64,64],navy);
 p([66,22,71,14,78,10,154,10,160,13,151,19],steel);
 p([66,21,72,14,159,14,153,18,151,21],iron);
 r(64,22,87,12,iron);r(64,27,87,7,navy);
 for(const [x,y,w] of [[68,18,31],[88,17,34],[89,24,22],[118,22,18],[80,30,18],[124,29,13]])r(x,y,w,1,steel);
 r(72,13,76,1,silver);r(77,10,72,1,mist);
 r(89,14,26,1,silver);r(96,11,11,1,ice);r(88,16,8,1,steel);
 r(92,20,8,1,steel);r(115,25,8,1,steel);
 // Side panel recedes out of the light.
 p([152,24,170,21,170,55,152,63],dark);
 p([152,23,169,20,169,24,152,28],iron);
 for(const [z,c] of [[0,steel],[1,navy],[3,ink],[4,iron]])l(152,34+z,170,29+z,c);
 l(152,61,170,53,steel);l(152,62,170,54,iron);
 chain([151,33,151,23,153,17,157,15,162,15,166,18,169,23,169,29],steel);
 r(168,32,3,21,iron);r(170,29,1,21,steel);
 for(const x of [155,163])r(x,38,5,8,ink);
 chain([156,40,156,47,158,49,165,46,165,37],ink);
 chain([157,40,157,46,159,47,164,45,164,38],silver);
 for(const x of [157,164])rivet(x,x===157?39:37,false);
 // Inset front panel.
 r(64,36,87,30,ink);r(65,39,85,23,iron);r(66,39,83,21,navy);
 r(69,40,77,18,dark);r(70,40,75,15,navy);
 r(73,43,70,10,iron);r(75,43,66,8,navy);
 for(const x of [66,84,122,140])r(x,55,9,1,steel);
 r(73,57,72,1,plum);r(68,60,79,1,steel);
 for(const [x,c,h] of [[64,bronze,gold],[79,steel,ice],[130,steel,ice],[145,steel,silver]]){
  p([x-1,63,x-1,20,x+4,12,x+11,9,x+17,9,x+10,14,x+6,22,x+6,63],ink);
  p([x,61,x,20,x+5,12,x+10,10,x+15,10,x+9,14,x+5,22,x+5,61],c);
  r(x+1,28,4,32,iron);r(x+4,26,1,34,navy);
  r(x,20,1,40,c);r(x+1,21,1,19,h);
  chain([x,22,x+1,19,x+5,13,x+10,10,x+13,10],h);
  l(x+4,22,x+5,20,ink);r(x,24,6,2,h);d(x+3,27,c);
  for(const y of [30,45,55])rivet(x+3,y,x<120)
 }
 chain([63,34,63,21,68,13,76,9,95,9],bronze);
 chain([64,29,64,21,69,14,75,11],sun);
 for(const x of [64,79,130,145]){
  r(x+1,40,1,17,x<98?mist:silver);
  r(x+2,49,3,2,x<98?steel:navy);d(x+2,49,x<98?ice:steel)
 }
 r(63,34,89,5,ink);r(64,34,87,2,steel);r(65,34,43,1,mist);
 r(65,34,12,1,sun);r(124,34,9,1,silver);r(143,34,6,1,silver);
 r(63,38,88,1,iron);r(64,62,86,2,iron);r(65,61,56,1,silver);
 for(const x of [63,136]){
  r(x,59,16,7,ink);r(x+1,60,14,5,iron);r(x+1,60,14,1,steel);
  r(x+1,61,2,3,x===63?bronze:silver);rivet(x+10,63,x===63)
 }
 // Brass hasp and inset keyhole.
 p([101,23,113,23,114,29,121,35,121,44,107,56,93,44,93,35,100,29],ink);
 p([102,24,112,24,113,30,119,35,119,43,107,53,95,43,95,35,101,30],oak);
 p([102,25,111,25,111,29,118,36,118,43,107,52,96,43,96,36,102,29],gold);
 p([107,29,117,36,117,42,107,50,97,42,97,36],bronze);
 p([107,29,117,36,107,32,97,36],bone);
 p([107,32,115,37,115,42,107,49,99,42,99,37],rust);
 chain([96,41,96,36,102,31,103,25,111,25],sun);r(104,24,6,1,bone);
 s(103,33,['...xxx...','..xxxxx..','.xxxxxxx.','.xxxxxxx.','..xxxxxg.','...xxxg..','...xxxg..','...xxxg..','...xxxg..','..xxxxx..','..xxxxxg.','.xxxxxxx.','..gggggg.'],{x:ink,g:sun});
 l(100,42,106,48,sun);l(114,40,116,38,gold);
 r(96,35,2,5,bone);r(92,35,8,1,bone);r(96,32,1,7,bone);
 r(132,17,7,1,ice);r(135,14,1,7,ice);d(135,17,bone);
 rivet(107,27,true);rivet(93,37,true);rivet(121,37,true);
}
function dispatch(){
 p([158,60,191,48,230,51,211,69,173,75],ink);
 p([163,59,187,46,226,49,212,67,174,72],oak);
 p([163,58,185,44,225,47,209,65,174,70],bronze);
 p([164,57,185,45,222,47,195,58,173,64],mist);
 p([165,57,183,49,180,53,168,58],bone);
 p([195,58,224,48,208,64,174,69],rust);
 p([164,58,183,61,196,59,173,68],gold);
 chain([173,61,188,63,206,55,220,51],umber);
 chain([162,57,185,44,225,47,211,64],ink);
 r(219,47,5,2,ink);l(209,62,220,51,bronze);
 l(197,46,215,47,gold);l(193,55,211,50,bronze);
 l(196,47,189,52,red);l(190,45,198,46,red);
 p([193,45,198,46,184,58,184,68,180,69,180,58],wine);
 p([191,59,201,62,209,71,202,69,201,73,189,65],wine);
 chain([182,63,183,58,197,46],red);l(191,59,201,64,red);
 p([182,53,190,54,194,59,191,65,184,66,179,61],ink);
 p([183,54,190,55,193,59,190,64,184,65,180,61],wine);
 r(182,56,8,7,red);r(184,55,4,9,red);r(181,58,10,4,red);
 chain([182,61,181,59,184,55,188,55],fire);r(183,56,2,1,sun);
 s(183,56,['...rr.','..r...','.r....','.r....','..r..r','...rr.'],{r:gold});
 // A heavy ward key lies across the foreground.
 s(16,59,['...xxxxx...','..xsssssx..','.xgggggggx.','xsgrxxxrgox','xsgx...xgox','xggx...xrox','xgorxxxroox','.xgoooorox.','..xooorox..','...xxxxx...'],{x:ink,g:gold,s:sun,r:rust,o:oak});
 for(const [y,c] of [[62,ink],[63,gold],[64,bronze],[65,oak],[66,ink]])l(26,y,54,y+5,c);
 for(const x of [29,33,43,50]){
  const y=63+Math.round((x-26)*5/28);
  r(x-1,y-1,3,5,ink);r(x,y-1,2,4,bronze);r(x,y-1,2,1,sun)
 }
 p([44,69,54,71,53,76,49,75,49,73,47,72,46,74,43,73],ink);
 r(44,70,3,3,rust);r(45,70,8,2,bronze);r(50,71,3,4,bronze);
 r(44,70,6,1,gold);d(50,72,sun)
}
async function build(){
 const out=path.resolve(__dirname,'../docs/assets/camp/strongbox.webp');
 const check=process.argv.includes('--check');
 vault();candle();chest();dispatch();
 assert(g.data.every((b,i)=>i%4!==3||b===255),'unexpected transparency');
 const raw={width,height,channels:4};
 const encoded=check?await fs.readFile(out):await sharp(g.data,{raw}).webp({lossless:true,effort:6}).toBuffer();
 const {data,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert(info.width===width&&info.height===height&&g.data.equals(data),'strongbox differs from source');
 if(!check)await fs.writeFile(out,encoded);
 console.log(path.basename(out),width+'×'+height,encoded.length+' bytes',check?'verified':'written')
}
build().catch(error=>{console.error(error);process.exitCode=1});
