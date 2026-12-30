'use strict';
// Left pane in 160 × 112 world pixels. No labels, prices, trade goods or selection state are baked in.
const ink='100719',night='140820',shadow='210d25',plum='38142d',rafter='532039',
 walnut='72303a',wood='9d4237',red='a00e35',garnet='6b0c2f',brick='ce4934',
 amber='ee882f',gold='ffb53c',cream='ffe59a',pink='ffc18a',skin='e38464';

function lantern({r},x,y,blackMarket=false) {
 const metal=blackMarket?'9a1830':wood,rim=blackMarket?'f43d33':amber;
 r(x-1,y-7,2,8,walnut);r(x-6,y+1,12,11,ink);
 r(x-4,y-1,8,2,ink);r(x-3,y-1,6,1,metal);
 r(x-5,y+1,10,1,metal);r(x-4,y+1,5,1,rim);
 r(x-5,y+3,10,6,rim);r(x-4,y+3,8,6,plum);
 r(x-3,y+3,6,6,blackMarket?'f8392b':'ffb436');r(x-2,y+4,4,4,blackMarket?'ffa744':'ffef91');
 r(x-1,y+4,2,3,'fff6b1');r(x-4,y+10,8,1,metal);r(x-2,y+11,4,1,metal);
}
function skyline({p,r,d},x,y) {
 // A staggered skyline against broad rose dusk bands.
 const far='57224f',mid='270e34';
 p([x,y+22,x+18,y+22,x+26,y+18,x+32,y+18,x+42,y+11,x+56,y+11,x+64,y+17,x+64,y+26,x,y+26],far);
 for(const [dx,w,h] of [[2,6,8],[14,5,3],[24,5,5],[29,5,9],[35,5,10],[41,8,15],[48,6,13],[55,5,11],[61,4,7]]){
  const a=x+dx,b=y+26-h;
  r(a,b,w,h,mid);p([a,b,a+Math.floor(w/2),b-Math.floor(w*.74),a+w-1,b],mid);
 }
 p([x,y+23,x+11,y+25,x+29,y+21,x+38,y+15,x+56,y+14,x+64,y+18,x+64,y+28,x,y+28],night);
 for(const [dx,w,h] of [[3,4,10],[13,4,5],[26,6,5],[36,5,11],[44,6,16],[52,4,13],[59,4,7]]){
  const a=x+dx,b=y+26-h;
  r(a,b,w,h,night); p([a,b,a+2,b-w,a+w-1,b],night); r(a+2,b-w-1,1,w+2,night);
 }
 for(const [u,v] of [[5,20],[29,23],[38,16],[46,12],[46,17],[49,17],[53,18],[60,21]]){
  r(x+u,y+v,1,2,gold);
 }
 d(x+40,y+19,cream);
}
function awning(g,selling) {
 const {r,p,l}=g;
 r(0,0,160,112,ink);
 const x=selling?63:69,y=selling?17:11;
 if(selling)r(x,7,65,10,'4c204e');
 r(x,y,65,27,'4c204e');
 p([x,y+7,x+14,y+7,x+20,y+4,x+36,y+4,x+42,y+1,x+64,y+1,x+64,y+26,x,y+26],'843061');
 p([x,y+14,x+12,y+14,x+18,y+11,x+30,y+11,x+38,y+7,x+53,y+7,x+59,y+5,x+64,y+5,x+64,y+26,x,y+26],'b04366');
 p([x,y+21,x+6,y+21,x+12,y+18,x+21,y+18,x+30,y+14,x+44,y+14,x+44,y+26,x,y+26],'df6266');
 r(x+10,y+9,9,8,'ffbf64');r(x+9,y+11,11,4,'ffbf64');
 skyline(g,x,y);
 r(x,y+26,65,5,night);
 for (const i of [6,150]) {
  r(i,0,5,99,plum);r(i,10,4,25,walnut);r(i,14,1,21,wood);r(i,12,5,4,rafter);
  r(i-1,18,7,4,plum);r(i-1,18,7,1,wood);r(i,19,4,1,walnut);
 }
 lantern(g,28,15);lantern(g,141,15);
 // Scallops share an exact seam, with a thin dark lip at each hem.
 for(let i=0;i<10;i++){
  const a=i*16,skew=4;
  const c=i%2? 'f39735':'ab1034',b=i%2?'d56629':'800d33';
  p([a,0,a+15,0,a+15-skew,9,a+11-skew,12,a+3-skew,12,a-skew,9],b);
  p([a,0,a+15,0,a+15-skew,8,a+11-skew,11,a+3-skew,11,a-skew,8],c);
  l(a+2-skew,10,a+11-skew,10,i%2?'fba537':'ba1533');
 }
 r(0,0,160,1,'661330');
}
function shopkeeper({r,p,l,s},x,y,openHand) {
 const black='0c0417',deep='2f103c',violet='562059',cloth='862f75',edge='a74585';
 const poly=(a,c)=>p(a.map((v,i)=>v+(i%2?y:x)),c);
 // Drooping hood tip, gold braid and a dark face framed by a broad collar.
 poly([-15,21,-12,16,-8,15,-5,11,9,11,13,16,16,19,16,23,-16,23],black);
 poly([-15,21,-11,16,-6,16,-2,15,8,15,15,21],violet);
 poly([-15,21,-11,16,-9,16,-12,21],cloth);
 poly([-12,9,-4,0,3,0,10,8,12,12,12,17,5,22,-1,22,-9,16,-9,10,-7,6,-11,10,-13,10],black);
 poly([-15,9,-5,0,3,0,9,6,11,11,10,16,4,21,0,21,-8,16,-8,10,-5,5,-9,6,-13,10,-15,10],cloth);
 poly([-8,10,-4,5,2,3,9,6,11,14,9,17,4,21,0,21,-8,16],violet);
 l(x-14,y+9,x-5,y,edge);
 poly([-7,12,1,4,5,4,11,11,11,15,8,17,-6,16],amber);
 poly([-6,12,1,6,5,6,10,11,10,16,4,20,0,20,-6,16],black);
 r(x,y+3,5,3,gold);r(x+1,y+3,3,2,'39569d');r(x+1,y+3,2,1,'7094d9');
 r(x-1,y+12,2,2,gold);r(x+5,y+12,2,2,gold);
 l(x-6,y+18,x,y+22,deep);
 const hands={k:black,s:skin,l:pink,h:'ffdc9a'};
 for(const i of openHand?[8]:[-9,8]) s(x+i,y+20,[
  '.kkkkkk.','kkllllkk','kllhlllk','kllsllsk','kkkkkkkk'],hands);
 if(openHand){
  poly([-9,17,-3,20,-4,25,-9,29,-15,26,-15,22],deep);
  poly([-9,17,-4,20,-10,21,-14,26,-14,22],cloth);
  s(x-12,y+21,[
   '..kkkkk......','.kllllsk.....','..kllllkkkk..','kklllhhllllk.',
   'kslllhlsskkk.','.kkssllslllk.','...kkkkskkk..','.......kk....'],hands);
 }
}
function books({r},x,y){
 r(x,y+1,15,3,shadow);r(x,y,14,3,'50204a');r(x+5,y+1,9,2,pink);
 r(x-2,y-3,14,3,red);r(x-1,y-3,12,1,brick);r(x+6,y-2,6,2,amber);
}
function buy(g) {
 const {r,l,p,s}=g;
 awning(g,false);
 r(10,39,140,66,night);
 for(let i=12;i<150;i+=13) {
  r(i,41,11,61,'1e0b22');r(i,43,1,58,'271029');
 }
 for (const x of [7,149]){
  r(x,39,5,63,rafter);r(x,41,4,59,walnut);r(x+1,46,1,12,plum);r(x+3,77,1,9,plum);
  r(x-1,43,6,2,wood);r(x-1,74,6,1,wood);
 }
 r(6,38,149,4,walnut);r(6,38,149,1,wood);r(9,38,21,1,amber);r(47,38,44,1,amber);r(121,38,33,1,amber);
 books(g,20,35);
 r(121,33,14,5,wood);r(121,32,14,2,amber);r(121,34,14,1,shadow);
 r(126,34,4,2,shadow);r(127,34,2,1,gold);
 for (const [x,c,h] of [[103,red,1],[112,'40529d',0]]){
  r(x+2,29+h,3,3,skin);r(x,32+h,7,6-h,'f5c5a1');r(x+1,33+h,5,5-h,c);
  r(x+1,33+h,1,2,'ffcfaf');
 }
 shopkeeper(g,56,16,false);
 // Shelf price strips live at rows 65–71 and 93–99.
 for(const y of [65,93]){
  p([5,y+1,8,y-1,152,y-1,155,y+1,155,y+5,153,y+6,7,y+6,5,y+5],walnut);
  r(6,y,148,1,'a74b43');r(8,y+1,144,5,'42172e');r(8,y+6,144,1,'67243a');
  for (const x of [5,151]) {r(x,y+1,4,1,amber);r(x,y+2,4,2,wood)}
  r(11,y+7,138,1,ink);
 }
 p([82,37,102,37,102,41,99,41,99,42,95,42,95,43,89,43,89,42,85,42,85,41,82,41],red);
 r(82,37,1,5,gold);r(102,37,1,5,gold);
 s(90,38,['..a..','.aaa.','aa.aa','.aaa.','..a..'],{a:gold});
 r(0,102,160,10,ink);r(4,102,152,1,walnut);r(7,101,145,1,rafter);r(10,101,15,1,wood);
}
function sell(g){
 const {r,p,l}=g;
 awning(g,true);
 r(46,43,86,9,night);
 r(10,50,140,4,walnut);r(10,50,140,1,amber);
 books(g,64,47);
 shopkeeper(g,111,28,true);
 r(0,60,160,52,plum);
 for (let y=64;y<112;y+=10){r(0,y,160,1,shadow);r(2,y+1,156,1,rafter)}
 p([77,61,144,61,157,87,153,98,138,98,117,104,98,98,79,98,77,88],ink);
 p([77,61,143,61,154,86,151,96,138,96,117,102,98,96,79,96],garnet);
 p([77,61,143,61,154,85,78,85],'881033');
 l(141,61,151,85,amber);r(78,85,74,1,amber);l(151,85,148,94,amber);
 l(148,94,136,94,amber);l(136,94,117,100,amber);l(117,100,98,94,amber);l(98,94,77,94,amber);
 p([114,92,117,88,120,92,117,96],amber);p([116,92,117,90,118,92,117,94],garnet);
 r(0,107,156,2,walnut);r(0,107,156,1,wood);
}

// The open trunk is the rack. Two wide steps leave room for variable prices and sold tags.
function raven(g) {
 const {r,p,l,s}=g;
 const black='0b0416',stone='3b1c48',violet='271338',caseRed='530929',lip='920f34';
 r(0,0,160,112,ink);
 // Arch and alley, edged by a red vine.
 p([81,43,81,12,85,5,93,0,119,0,128,6,133,13,133,45],stone);
 p([86,43,86,12,90,6,98,0,116,0,123,5,127,12,127,41],'372060');
 p([86,19,93,19,98,16,106,16,109,13,115,13,118,11,126,11,126,39,86,39],'713371');
 p([86,27,90,23,98,23,104,20,108,20,112,17,126,17,126,40,86,40],'b04468');
 p([87,31,93,29,105,26,111,22,125,22,125,39,87,39],'f16b69');
 for (const [x,y] of [[90,31],[96,35],[114,23],[118,18],[122,19],[124,12]]) {
  r(x-2,y,5,39-y,night);p([x-2,y,x,y-5,x+2,y],night);
  r(x,y+1,1,2,gold);
 }
 r(114,24,13,10,night);r(119,23,1,2,amber);
 s(98,4,['..aa....','...aa...','....aa..','....aa..','....aa..','...aaa..','..aaa...','aaaa....'],{a:cream});
 for (const x of [81,127,6]) {
  for(let i=0;i<9;i++){r(x,14+i*6,7,6,night);r(x,14+i*6,6,5,i%2?violet:stone)}
  r(x-1,31,9,3,'572347');r(x,31,7,1,'883346');
 }
 l(84,6,89,9,night);l(91,0,95,4,night);l(125,8,130,5,night);
 p([0,22,0,12,10,0,31,0,23,3,15,4,7,11],stone);
 for (const [x,y] of [[21,-1],[27,1],[33,0],[21,5],[17,9],[13,14],[20,12],[13,20],[10,25]]) {
  s(x,y,['..rrr..','.brrr..','brrrrr.','..rr.rs','..s..s.'],{b:brick,r:'a50f35',s:garnet});
 }
 // Crooked copper hook and red travelling lamp.
 p([70,35,71,9,74,9,73,35],wood);l(71,12,70,34,amber);
 p([71,10,72,7,75,7,78,4,81,4,83,6,83,9,81,9,81,7,79,6,76,10],wood);
 l(74,7,78,3,amber);r(78,3,4,1,amber);
 lantern(g,82,13,true);
 // A small red-eyed figure with a feathered mantle.
 p([23,39,31,27,43,22,47,17,58,16,67,23,71,35],black);
 p([28,13,37,5,46,2,55,4,64,13,65,21,57,28,45,26,36,20,40,13,34,11],garnet);
 p([27,13,36,5,45,2,54,3,63,13,60,15,50,9,42,17,39,21,34,19,39,11,33,11],'ae103a');
 l(30,11,37,5,'db2242');l(37,5,45,2,'db2242');
 p([40,20,51,11,55,11,64,18,64,22,56,27,46,25],amber);
 p([42,20,51,13,55,13,63,19,63,23,57,27,47,26],black);
 r(49,19,2,2,'ff3046');r(56,19,2,2,'ff3046');
 p([41,23,52,27,58,27,65,23,60,29,48,31],red);
 p([40,25,52,30,61,29,67,27,70,37,41,35],garnet);
 for(const [x,y,z,w] of [[19,21,37,20],[19,26,32,23],[24,31,34,25],[29,36,39,27],[38,35,41,27]]) {
  p([x,y,z,w,45,27,z+2,w+3,x+3,y+1],'35203e');l(x,y,z,w,'5c3156');
 }
 r(41,25,6,5,amber);r(42,25,4,1,gold);r(43,26,2,3,red);r(43,26,1,1,cream);
 // A raven perched above the seal.
 p([93,23,98,19,102,19,106,23,110,23,120,31,114,31,116,32,110,30,104,30,99,26,99,23],black);
 p([103,25,108,24,114,29,109,29],'422042');l(94,22,98,19,brick);
 l(102,19,106,23,'883346');l(110,23,119,30,'883346');r(100,21,1,1,'fb2946');
 l(104,30,103,34,black);l(110,30,109,34,black);
 // Raised lid, folded interior and two tiered velvet steps.
 p([2,95,10,65,19,35,143,35,151,66,159,94,156,109,3,109],black);
 p([6,94,21,36,140,36,154,94],wood);
 p([9,93,23,38,138,38,151,93],caseRed);
 p([16,60,24,39,137,39,144,60],shadow);
 p([14,60,145,60,148,67,12,67],lip);
 r(16,62,128,5,'720c2d');r(20,37,121,1,amber);
 r(101,35,4,1,black);r(107,35,4,1,black);
 p([11,68,148,68,153,85,7,85],caseRed);
 p([7,85,153,85,156,93,4,93],lip);
 r(11,86,137,6,'750c2f');
 r(3,93,154,17,plum);r(5,93,150,1,wood);r(5,96,150,12,shadow);
 for(const x of [24,126]){
  r(x,94,7,16,black);r(x+1,94,5,16,walnut);
  r(x-1,98,9,6,amber);r(x,99,7,4,black);r(x+1,100,5,2,wood);
 }
 for(const [x,y] of [[19,34],[133,34],[5,91],[146,91],[12,64],[142,64]]){
  r(x,y,9,4,wood);r(x,y,9,2,amber);r(x+1,y,4,1,gold);r(x+2,y+2,2,1,walnut);
 }
 r(72,92,16,10,wood);r(73,92,14,9,amber);r(74,92,12,1,gold);
 r(78,94,4,3,black);r(79,97,2,2,black);
 s(50,31,['..kkkkkkk..','.kllllllkk.','kllhhllslk.','kllsllsllk.','.kksllskk..','...kkkk....'],{k:black,s:'b06465',l:pink,h:'ffda9f'});
}
module.exports={buy,sell,raven};
