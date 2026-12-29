'use strict';
// M7. Original low-resolution pixel art. All motion uses the caller's clock.
// Work on the gem's own grid, never resample a finished frame or consume gameplay RNG.
const exHeartArt=(()=>{
 const ink='#1b0717',gold='#ffc43f',light='#fff398',red='#ff2944',wine='#8c001e';
 const {round,sin,cos,sqrt,PI}=Math;
 const span=x=>Math.max(0,Math.min(x,1));
 const ease=x=>1-(1-span(x))**3;
 function block(c,col,x,y,w=1,h=1){
  c.fillStyle=col;c.fillRect(x,y,w,h)
 }
 function star(c,x,y,r,col=gold){
  if(r<=0)return;
  block(c,col,x-r+1,y,2*r-1);block(c,col,x,y-r+1,1,2*r-1);
  if(r>1)block(c,light,x,y)
 }
 // A scanline fill keeps diagonals opaque even on a GPU-backed canvas.
 function cut(c,col,...pts){
  c.fillStyle=col;
  const ys=pts.filter((_,i)=>i%2);
  for(let y=Math.min(...ys),end=Math.max(...ys);y<end;y++){
   let left=Infinity,right=-Infinity;
   for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
    const y1=pts[i+1],y2=pts[j+1];
    if((y1>y)===(y2>y))continue;
    const x=pts[i]+(pts[j]-pts[i])*(y+.5-y1)/(y2-y1);
    left=Math.min(left,x);right=Math.max(right,x)
   }
   if(left<right)c.fillRect(round(left),y,Math.max(1,round(right)-round(left)),1)
  }
 }
 function disk(c,col,x,y,r,step=1,clearCentre=false){
  c.fillStyle=col;
  for(let i=-r;i<r;i++){
   const w=round(sqrt(r*r-(i+.5)**2))*step,dy=i*step;
   if(clearCentre&&dy<16&&dy+step>-16){
    if(w>16){
     c.fillRect(x-w,y+dy,w-16,step);
     c.fillRect(x+16,y+dy,w-16,step)
    }
   }else c.fillRect(x-w,y+dy,2*w,step)
  }
 }
 // Independently drawn at inventory size. Never shrink the cinematic sprite.
 const glyph=[
  '............lr............',
  '...........shrr...........',
  '...........hlsr...........',
  '..........hlrssr..........',
  '.........hlsr.rrs.........',
  '.........lsr..ssr.........',
  '........hlr....srr...gyy..',
  '.......hls......srr....yg.',
  '.......lr..oorr..sr.....g.',
  '......sl..oorrrr..sr....y.',
  '......ls.orddrrrz.srr..g..',
  '.....rss.ordrrdrz..ss.....',
  '....g.rr.orrrddrz.ssr.yg..',
  '...g..ss.rrdrrroz.sr..g...',
  '..y....r.rrrdrrzz.sr.yy...',
  '..g....rs.rrrzzz.sr.yg....',
  '........r..zzzz..s.yy.....',
  '.y.......r......gygg......',
  '.g.......ss...lygg........',
  '.z...........ggg..........',
  '..ggg..gghygg.rr..........',
  '....yyyygg.rs.rs..........',
  '...........srrr...........',
  '...........zrrr...........',
  '............ro............',
  '............or............'
 ];
 function icon(c,t){
  const pulse=sin(t*3),p={r:'#f41338',s:'#920832',l:'#ff758a',h:'#fff3c3',o:'#ff7629',
   d:'#990a24',z:'#ca2520',y:light,g:gold};
  c.save();
  block(c,'#09050e',1,1,30,30);
  for(let k=0;k<4;k++){
   block(c,'#bc691f',2,0,28);block(c,gold,2,1,28);
   block(c,'#900b24',6,2,20);block(c,red,4,3,5);block(c,wine,5,4,2);
   block(c,'#592020',0,0,3,3);block(c,light,0,0,3);block(c,gold,0,1,2);
   block(c,'#fff4b3',2,2,2);block(c,gold,2,3);
   c.translate(32,0);c.rotate(PI/2)
  }
  if(pulse>.4)p.r='#ff343a';
  for(let y=0;y<glyph.length;y++){
   const row=glyph[y];
   for(let x=0;x<row.length;x++)if(row[x]!=='.')block(c,p[row[x]],x+3,y+3)
  }
  if(t>0){
   const phase=t%2.6;
   if(phase<1)star(c,10+round(11*phase),24-round(4*phase),phase<.7?2:1,light);
   if(phase>1.65&&phase<2.1)star(c,23,7,2,light)
  }
  c.restore()
 }
 function burst(c,t){
  if(t<0||t>=1.5)return;
  c.save();
  const opacity=c.globalAlpha,open=ease(t/.45),fade=span((1.5-t)/.78);
  c.globalAlpha=opacity*fade*.75;
  disk(c,'#640621',48,48,7+round(5*open),3,true);
  c.globalAlpha=opacity*fade*.92;
  const pulse=round(sin(t*10));
  disk(c,'#bb0a28',48,48,6+round(4*open)+pulse,3,true);
  disk(c,'#8c0726',48,48,5+round(4*open)+pulse,3,true);
  disk(c,'#fa1634',48,48,5+round(3*open),3,true);
  for(let j=0;j<4;j++){
   block(c,red,30,30,36,1);block(c,gold,31,31,34,1);
   c.translate(96,0);c.rotate(PI/2)
  }
  for(let i=0;i<13;i++){
   const f=span((t-(i%4)*.045)/(.88+(i%3)*.17));
   if(f<=0||f>=1)continue;
   const a=PI*2*i/13-.29,d=21+(16+i%4*2)*ease(f),w=2+(i%3===0?2:0);
   c.globalAlpha=opacity*span((1-f)*2);
   for(let j=round((1-f)*(i%3===0?11:4));j>=0;j-=2){
    const x=round(48+cos(a)*(d-j))-1,y=round(48+sin(a)*(d-j))-1;
    if(x+w<=32||x>=64||y+w<=32||y>=64)block(c,j>3?'#f8901b':j>0?gold:light,x,y,w,w)
   }
  }
  c.restore()
 }
 // Three planes of masonry, with the centre kept open for the inscription.
 function city(c){
  const shade='#220c20',near='#130917',far='#561634';
  block(c,far,0,75,192,33);
  const arch=(x,y,h,w=2,col='#bd0a35')=>{
   block(c,col,x,y+1,w,h-1);block(c,col,x,y,1)
  };
  function tower(x,y,w,h,col,roof,lit){
   block(c,col,x,y,w,h);
   if(roof){
    cut(c,col,x-1,y,x+Math.floor(w/2),y-roof,x+w+1,y);
    block(c,col,x+Math.floor(w/2),y-roof-2,1,4)
   }else{
    for(let j=0;j<w;j+=4)block(c,col,x+j,y-2,2,2)
   }
   if(lit)for(let j=2;j<w-1;j+=4)arch(x+j,y+2,4,1,lit)
  }
  for(const [x,y,w,h] of [[-2,59,14,12],[16,67,9,9],[37,58,7,13],[44,61,4,7],[52,71,6,0],
    [69,75,5,5],[78,76,9,0],[116,74,7,9],[123,70,10,8],[146,60,7,14],[155,62,8,6],[184,58,8,13]]){
   tower(x,y,w,81-y,far,h,'#9d133d')
  }
  // Left citadel and staircase.
  block(c,shade,0,73,48,35);block(c,shade,0,65,34,16);
  tower(6,41,7,30,shade,14,'#da1530');
  tower(15,55,9,15,shade,10,'#b51937');
  tower(30,62,17,19,shade,0);
  tower(48,67,11,28,shade,9,'#c10e35');
  cut(c,shade,40,65,76,81,76,108,40,108);
  tower(0,50,6,20,shade,0);
  arch(32,65,7,3);arch(39,65,6,2);
  // Right cathedral with a pointed tracery window.
  block(c,shade,132,69,60,39);block(c,shade,151,54,42,17);
  cut(c,shade,119,79,157,62,157,108,119,108);
  tower(164,44,19,27,shade,18);tower(180,39,5,21,shade,8);
  tower(186,46,8,14,shade,0,'#c31336');tower(143,57,7,23,shade,10,'#ca1231');
  block(c,shade,163,40,2,17);block(c,shade,166,37,1,14);
  block(c,shade,182,27,1,13);
  for(let i=0;i<3;i++)arch(169+i*3,44-Math.min(i,2-i),7+i%2,2,'#e51939');
  for(let i=0;i<3;i++)block(c,'#d10e31',169+i*3,41-Math.min(i,2-i)*2,2,2);
  block(c,'#f1243d',172,36,1,3);block(c,'#f1243d',171,37,3);
  arch(154,58,6,2);arch(159,60,4,1);
  for(const [x,y] of [[54,73],[62,78],[64,73],[127,74],[133,77],[138,73],[145,72],[47,72]]){
   block(c,shade,x,y,3,82-y);block(c,shade,x-1,y,5,1)
  }
  // Near ruins bracket the title. Central shadows never obscure a price line.
  block(c,near,0,81,192,27);
  cut(c,shade,0,72,66,83,28,91,0,93);
  cut(c,shade,192,70,126,84,162,93,192,93);
  cut(c,near,0,58,48,77,74,81,74,88,0,88);
  tower(11,69,20,16,near,0);arch(18,73,8,3);arch(24,72,9,3);
  tower(38,76,15,12,near,0);
  cut(c,near,123,81,152,73,192,56,192,85,123,85);
  tower(157,67,21,18,near,0);arch(162,72,10,3);arch(168,71,11,3);
  tower(181,55,11,18,near,0,'#c01932');
  for(const [x,y,w,h] of [[5,88,9,8],[14,94,11,6],[29,100,7,3],[157,98,11,6],[166,91,12,9],[179,83,9,7]]){
   tower(x,y,w,108-y,'#3d1128',h,'#dd1636')
  }
  tower(1,94,17,13,near,0,'#bb102c');tower(174,96,18,12,near,0,'#d60a2f')
 }
 function sky(c,t){
  block(c,'#1e0a20',0,0,192,108);
  for(const [y,col] of [[19,'#280d26'],[35,'#36102a'],[45,'#4e1533'],[57,'#791435'],[69,'#a9133d']])block(c,col,0,y,192,86-y);
  const dx=round(1.4*t);
  function wisp(x,y,col,steps){
   for(const [off,w] of steps){
    block(c,col,x+off,y,w,2);y+=2
   }
  }
  wisp(-3+dx,6,'#89132f',[[17,8],[7,6],[0,29],[2,39],[11,22],[20,26],[34,15]]);
  wisp(126-dx,6,'#8d1231',[[42,13],[36,23],[32,35],[25,44],[15,34],[7,27],[0,22]]);
  wisp(-8+dx,27,'#98183e',[[13,10],[7,23],[2,42],[0,49],[15,43],[0,50],[27,21],[21,20]]);
  wisp(131-dx,22,'#751433',[[46,28],[37,27],[32,34],[16,35],[11,39],[3,34],[1,15]]);
  wisp(23+dx,44,'#8f1638',[[16,13],[3,47],[0,57],[9,34]]);
  wisp(127-dx,43,'#951438',[[23,10],[14,32],[4,35],[0,26]]);
  const r=round(7+ease(t/.85)*10);
  disk(c,'#6a102e',96,37,r,2);disk(c,'#9b0c2d',96,37,r-3,2);disk(c,'#bf0a2c',96,37,r-5,2);
  if(t>.6){
   const g=round(ease((t-.6)/.5)*10);
   disk(c,'#e52934',96,37,g+2,2);
   block(c,'#ff5523',95,3,2,76);
   block(c,'#ef3932',94,10,4,57)
  }
 }
 function rim(c){
  c.save();
  for(let i=0;i<4;i++){
   const len=i%2===0?192:108;
   block(c,'#692d18',3,1,len-6);block(c,'#f9ba3b',3,2,len-6);
   block(c,gold,2,1,2,1);block(c,light,2,2,2,2);block(c,gold,1,3,2,1);
   block(c,gold,4,3);block(c,gold,5,4);block(c,gold,4,5);block(c,gold,3,4);
   c.translate(len,0);c.rotate(PI/2)
  }
  c.restore()
 }
 function crystal(c,t){
  const gap=round(8*(1-ease((t-.42)/.72)));
  for(let side=0;side<2;side++){
   c.save();c.scale(side?1:-1,1);c.translate(gap,0);
   cut(c,ink,0,-30,21,0,0,36);
   cut(c,'#c50929',0,-28,19,0,0,33);
   cut(c,'#6a0325',0,-25,17,-1,0,31);
   cut(c,side?'#f50e2f':'#a70422',0,-28,19,0,14,-3,0,-17);
   cut(c,side?'#a20425':'#f83247',0,-28,10,-13,5,-15,0,-20);
   cut(c,side?'#fc1537':'#ff6272',0,-27,14,-6,6,-12);
   cut(c,side?'#b3022c':'#ff1e42',0,-19,8,-10,11,-9,0,-13);
   cut(c,'#9e062a',19,0,10,15,4,22,13,0);
   cut(c,side?'#ff2b42':'#c80b37',18,1,14,6,5,22,2,28);
   cut(c,side?'#ff5a5d':'#fd223d',0,17,6,13,0,32);
   cut(c,ink,0,-15,14,0,0,22);
   if(!side){
    cut(c,'#fff9bb',1,-27,1,-23,17,-1,19,0);
    cut(c,'#ffb4a9',1,-23,2,-21,16,0);
    cut(c,'#ff915d',0,27,2,25,0,33)
   }else{
    cut(c,'#ff6171',10,-8,11,-7,18,0,15,1);
    cut(c,'#fff299',0,31,3,24,1,30)
   }
   c.restore()
  }
 }
 function moon(c,t){
  const f=ease((t-.12)/.49);
  c.save();c.globalAlpha*=f;
  disk(c,ink,0,0,12);
  disk(c,'#cd0b24',0,0,11);
  disk(c,sin(t*3)>.15?'#ff382a':'#ff2d29',0,-1,10);
  block(c,'#ff6728',-4,-10,7);
  const rust='#910621';
  block(c,rust,-7,-5,5,4);block(c,rust,-5,-7,2,7);block(c,rust,-4,-5,3,2);
  block(c,rust,-6,-1,1,2);block(c,'#ff5528',-2,-3,2,1);
  block(c,'#6a0623',-6,-4,2,2);
  block(c,rust,2,-1,6,4);block(c,rust,4,-2,2,6);block(c,rust,1,0,2,2);
  block(c,rust,7,-2,1,6);block(c,'#e41523',2,1,2,3);
  block(c,'#790324',5,0,2,2);
  block(c,rust,-5,5,4,2);block(c,rust,-4,4,2,4);block(c,'#dc1123',-6,0,3,2);
  block(c,'#e51724',0,-7,3,2);block(c,'#fb671f',-8,-3,1,4);
  c.restore()
 }
 // Occlude the rear half of the broken metal band behind the shell. Gaps
 // travel along the orbit so the fore and aft fragments never swap depth.
 function band(c,t,back){
  const progress=span((t-.45)/.88);
  if(!progress)return;
  const offset=-.36+(1-ease(progress))*1.7+.12*sin(2*t),ticks=152;
  const pieces=[];
  for(let j=0;j<=ticks;j++){
   const a=PI*(j/ticks+(back?1:0)),u=(a+offset+2*PI)%(PI/2);
   if(u<.155||(u>.68&&u<.86)||j>ticks*ease(progress))continue;
   const x=round(31*cos(a)+6.4*sin(a)),y=round(-16*cos(a)+11.4*sin(a))+1;
   if(back&&Math.abs(x)<19)continue;
   pieces.push([x,y])
  }
  c.save();c.globalAlpha*=span(progress*5);
  for(const [col,w,dy,h] of [[ink,2,-2,6],['#e37716',1,-1,4],[gold,1,-1,3],[light,1,-1,1]]){
   c.fillStyle=col;
   for(const [x,y] of pieces)c.fillRect(x-w,y+dy,w*2,h)
  }
  c.restore()
 }
 function scene(c,t,aspect=1){
  c.save();c.scale(2,2);
  sky(c,t);city(c);
  c.save();
  c.translate(96,38+round(5*(1-ease(t/.6))+sin(t*2.5)*.7));
  // Keep the round blood moon round on wide phones and 4:3 windows.
  c.scale(aspect,1);
  band(c,t,true);
  if(t>.42){
   c.save();c.globalAlpha*=span((t-.42)*3.5);
   crystal(c,t);c.restore()
  }
  moon(c,t);
  band(c,t,false);
  c.restore();
  if(t>.68){
   const v=ease((t-.68)/.64);
   c.save();c.globalAlpha*=v;
   for(let i=0;i<8;i++){
    const a=i*PI/4+.45,rad=23+round(13*v),len=round(6+(1-v)*7);
    for(let j=0;j<len;j++){
     const dx=round((rad+j)*cos(a)),dy=round((rad+j)*sin(a)*.8);
     block(c,j>len-3?light:gold,96+dx,37+dy)
    }
   }
   for(const [x,y,r] of [[57,13,3],[80,12,1],[108,17,2],[137,13,1],[149,25,1],[74,26,1],
    [55,47,2],[62,24,1],[71,61,2],[115,54,1],[129,54,3],[53,30,1],[46,33,1],[144,43,1]]){
    star(c,x,y,r+round(sin(x+t*4)*.57))
   }
   c.restore()
  }
  rim(c);c.restore()
 }
 return {icon,burst,scene,crystal,moon,band}
})();
function exHeartIcon(ctx,phase=0){exHeartArt.icon(ctx,phase)}
function exHeartScene(ctx,t,aspect){exHeartArt.scene(ctx,t,aspect)}
function exHeartBurst(ctx,t){exHeartArt.burst(ctx,t)}
