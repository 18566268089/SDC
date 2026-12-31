'use strict';
// V3 ground details. All art uses the same footpoints as the terrain mask.
function exLandMill(){
 oval(0,1,40,12,'#100d1a9c');
 poly(ink,-29,0,-17,-72,17,-72,29,0);
 poly('#846458',-26,-3,-15,-69,15,-69,26,-3);
 poly('#4e3748',7,-69,16,-69,26,-3,11,-3);
 for(let i=0;i<5;i++){
  const w=26-2*i;
  rect(-w,-4-i*13,w*2,3,'#382533');
  rect(-w,-5-i*13,w*2,1,'#bb926a')
 }
 rect(-7,-23,14,23,ink);rect(-5,-21,10,20,'#553736');rect(-5,-17,9,2,'#b88954');
 rect(-14,-34,7,7,night);rect(-13,-33,4,5,cream);glow(-11,-30,13,'#ff9423',.7);
 poly(ink,-25,-61,0,-90,25,-61);poly('#994538',-21,-64,0,-85,21,-64);
 path('#ef8f54',-20,-65,0,-86,14,-70);
 for(let k=0;k<4;k++){
  c.save();c.translate(0,-59);c.rotate(.57+k*Math.PI/2);
  rect(-3,-55,6,55,ink);rect(-2,-53,3,53,'#a27649');
  rect(1,-52,13,36,'#472f33');rect(2,-51,10,34,'#c7ad7f');
  for(let y=-48;y<-16;y+=8)rect(2,y,11,2,'#895449');
  c.restore()
 }
 oval(0,-59,7,7,ink);oval(0,-59,4,4,gold)
}
function exLandCover(o){
 local(o.x,o.y,1,()=>{
  oval(0,0,o.r+5,8,'#140f1fa6');
  if(o.art==='mill')return exLandMill();
  if(o.art==='pine')return wildTree(62+o.x%17,5);
  if(o.art==='ruin'){
   for(let j=1;j<=5;j++)brick(-10,-j*8,21,8,'#514555','#92808a',ink);
   brick(-16,-46,32,8,'#766065','#b39a82',ink);
   rect(-4,-40,6,24,'#392836');rect(-2,-38,2,12,'#ba5543')
  }else{
   const h=o.art==='rubble'?13:23+o.x%8,w=o.r+1;
   poly(ink,-w,0,-w+2,-h*.58,2,-h,w-1,-h*.6,w,-1);
   poly('#4c4355',-w+2,-2,-w+4,-h*.55,2,2-h,w-3,2-h*.6,w-2,-3);
   poly('#756477',-w+4,-h*.55,2,2-h,w-3,2-h*.6,-2,-h*.35);
   path('#aa9390',-w+4,-h*.55,2,2-h,6,5-h)
  }
 })
}
function exLandSign(x,y,name){
 rect(x-2,y-13,4,16,'#392326');rect(x-18,y-25,36,16,ink);rect(x-17,y-24,34,14,'#624132');
 rect(x-17,y-24,34,1,'#bd8858');
 c.save();c.fillStyle=cream;c.font='bold 10px Microsoft YaHei';c.textAlign='center';
 c.fillText(name,x,y-13);c.restore()
}
function exLandStones(q){
 for(let x=q.left+5;x<q.right-5;x+=12){
  const y=q.y+round(sin(x*.12)*6);
  oval(x,y,6,4,'#101d30');oval(x,y-2,5,3,'#91a594');rect(x-3,y-4,5,1,'#d8d8ba')
 }
}
function exLandBeacon(x,y,s){
 torchStand(x,y,s);
 const top=y-23*s;
 glow(x,top,39*s,'#fe6813',.85);glow(x,top,13*s,'#ffe968',.8);
 poly('#fc832a',x-5,top,x+1,top-18*s,x+6,top);
 rect(x-2,top-8*s,4,8*s,cream)
}
function exLandCliffs(m){
 // Cut the rocks into the abyss itself so no decorative ledge hides a road.
 const random=exRiverStream(m.seed,314),gaps=m.bonus?[...m.passes,m.bonus]:m.passes,mMaxY=exMapMaxY(m);
 for(let y=137;y<mMaxY;y+=8){
  const row=exLandBank(m.land,y);
  if(!row||gaps.some(q=>Math.abs(q.y-y)<=q.radius+14))continue;
  for(const side of [0,1]){
   const sign=side?-1:1,x=row[side],w=Math.min((row[1]-row[0])*.31,31+random(12));
   const edge=x+sign*w,mid=x+sign*w*.55,peak=y-3+random(5),fall=y+5+random(4);
   poly('#201929',x,y,mid,peak,edge,fall,edge-sign*4,y+14,mid,y+18,x,y+9);
   poly(side?'#443244':'#503747',x,y,mid,peak,edge,fall,mid,y+8,x,y+6);
   path(random(2)>0?'#846069':'#63485a',x,y,mid,peak,edge,fall);
   line(edge,y+5,edge-sign*2,y+10,'#332637',2)
  }
 }
}
function exLandMeadow(m){
 // Keep the regional ground colours visible through the grass. The road mask
 // is baked before the canvas, so grass never covers the fast path.
 const random=exRiverStream(m.seed,317),mw=exMapW(m),mMaxY=exMapMaxY(m),sx=mw/2640;
 const x0=Math.round(989*sx),x1=Math.round(mw-990*sx);
 for(let y=142;y<mMaxY+30;y+=17)for(let x=x0;x<=x1;x+=18){
  const px=x+random(8),py=y+random(7);
  if(exTrialRoad(px,py)||random(2)<-1)continue;
  const shade=sin(px*.026+py*.019)+sin(py*.08)*.45;
  for(let j=0;j<3;j++){
   const u=px+random(11),v=py+random(8);
   rect(u-8,v-4,16,9,shade<0?'#1a492c54':'#54663248');
   rect(u-5,v+1,10,2,'#121c1d78')
  }
  if(shade>-.4){
   const tint=shade>1?'#ba9b54':'#7f8554';
   for(let i=-1;i<=1;i++){
    const u=px+i*3,h=5+random(2);
    rect(u,py-h,2,h,'#334333');rect(u+i,py-h-2,2,3,tint)
   }
  }
 }
}
function exLandPass(q){
 const {left:l,right:r,radius:h,y,kind}=q;
 if(kind==='wood'||kind==='bay')drawCrossing(q.x,y,(r-l)/2,h,false);
 if(kind==='ford')exLandStones(q);
 if(kind==='stone'){
  rect(l,y-h,r-l,h*2,ink);
  for(let i=0;i<6;i++){
   const t=y-h+round(i*h/3);
   for(let x=l+(i%2?10:0);x<r-6;x+=21)brick(x,t,min(21,r-x),round(h/3),'#655b68','#ac9e94',ink)
  }
  for(const a of [y-h,y+h]){
   for(let x=l;x<r-6;x+=15)brick(x,a-4,min(15,r-x),10,'#514554','#a28f83',ink);
   for(const x of [l,r]){
    brick(x-9,a-14,18,20,'#655262','#bfa186',ink);
    exLandBeacon(x,a-9,.75)
   }
  }
 }
 if(kind==='rope'){
  rect(l,y-h,r-l,2*h,night);
  for(let x=l;x<r;x+=11){
   const w=min(9,r-x),t=y-h+(x%3);
   rect(x,t,w,h*2-3,'#78503a');rect(x,t,2,h*2-5,'#bd8359');
   rect(x+4,t+7,2,11,'#492832')
  }
  for(const a of [y-h,y+h]){
   let last=a-27;
   for(let i=0;i<=24;i++){
    const x=round(l+(r-l)*i/24),b=a-27+19*sin(Math.PI*i/24);
    if(i%2===0)line(x,a,x,b,'#c68c53',2);
    if(i)line(round(l+(r-l)*(i-1)/24),last,x,b,'#dfa866',3);
    last=b
   }
   for(const x of [l,r])brick(x-4,a-34,9,39,'#6c4034','#e9b669',night)
  }
 }
 if(kind==='gate'||kind==='tunnel'){
  for(const a of [y-h,y+h]){
   rect(l,a-2,r-l,4,'#4e3742');
   if(kind==='gate'){
    for(let x=l+12;x<r-8;x+=18)brick(x,a-7,17,10,'#655262','#ad9384',ink);
    for(const x of [l+20,r-20]){
     for(let j=0;j<3;j++)brick(x-14,a-5-j*9,28,10,'#684952','#ad8370',ink);
     for(let j=-1;j<=1;j++)brick(x+j*10-4,a-29,8,9,'#85636a','#d3ad82',ink);
     exLandBeacon(x,a-3,.7)
    }
   }else{
    for(let x=l+58;x<r-57;x+=65)brick(x,a-12,8,14,'#72483b','#c09055',ink);
    for(const x of [l+68,r-68])exLandBeacon(x,a,.5)
   }
  }
 }
}
function exLandPaint(m){
 if(m.form==='dungeon'&&typeof exDungeonPaint==='function')return exDungeonPaint(m);
 if(m.blueprint&&typeof exOrganicPaint==='function')return exOrganicPaint(m);
 const names=m.input.landforms.passNames,b=m.bonus;
 if(m.form==='canyon')exLandCliffs(m);
 if(m.form==='wild')exLandMeadow(m);
 for(const q of m.passes){
  exLandPass(q);
  for(const x of [q.left-29,q.right+29])exLandSign(x,q.y-q.radius-5,names[q.kind])
 }
 for(const o of m.land.walls.slice().sort((a,b)=>a.y-b.y))exLandCover(o);
 if(b?.kind==='tunnel')exLandPass(b);
 if(b?.kind==='island'){
  exLandStones({...b,...(b.left===b.x?{left:b.x+76}:{right:b.x-76})});
  for(const i of [-1,1]){
   const x=b.x+i*35,y=b.y-20;
   for(let j=0;j<3;j++)brick(x-7,y-8*j,14,9,'#49695f','#88b488',ink);
   rect(x-2,y-21,5,7,'#9cf7cf');glow(x,y-20,24,'#7affda',.6)
  }
 }
}
// Keep the caravan on the live scenery layer. The atlas gets a marker on discovery.
function exCaravanDraw(b){
 local(b.x+33,b.y-12,1,()=>{
  oval(0,1,40,10,'#100d1ba0');rect(-35,-14,64,14,'#704035');
  poly(ink,-35,-13,-28,-38,14,-38,30,-13);
  poly('#b68f68',-32,-15,-26,-36,13,-36,26,-15);
  for(let i=-22;i<15;i+=14)line(i,-35,i-4,-15,'#943835',6);
  rect(-34,-17,64,5,'#57333a');rect(-34,-16,62,1,gold);
  for(const x of [-23,19]){oval(x,-2,9,9,ink);oval(x,-2,6,6,'#90573c');oval(x,-2,3,3,gold)}
 })
}

// A camp brief always contains only the public connections. An island,
// tunnel or caravan must not change either the roads or the rendered SVG.
function exLandSketch(m,interactive=false){
 if(m.form==='dungeon'&&typeof exDungeonSketch==='function')return exDungeonSketch(m,interactive);
 if(m.blueprint&&typeof exOrganicSketch==='function')return exOrganicSketch(m,interactive);
 const r=exLandRoute(m),xy=a=>a.x+','+a.y,esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const names=m.input.landforms.passNames,land=m.land,cliff=m.form==='canyon',field=m.form==='wild';
 const label=(a,txt,dy,col,size)=>'<text x="'+a.x+'" y="'+(a.y+dy)+'" font-size="'+size+'" fill="'+col+'" stroke="#14111d" stroke-width="13" paint-order="stroke">'+esc(txt)+'</text>';
 const west=[],east=[];
 const mw=exMapW(m),mMaxY=exMapMaxY(m),svgH=mMaxY+147;
 let d='<rect width="'+mw+'" height="'+svgH+'" fill="'+(field?'#253631':'#201f29')+'"/>';
 for(let y=96;y<=mMaxY+57;y+=12){
  const bank=exLandBank(land,y);
  if(bank){west.push(bank[0]+','+y);east.push(bank[1]+','+y)}
 }
 if(west.length){
  d+='<polygon points="'+west.concat(east.reverse()).join(' ')+'" fill="'+(cliff?'#0d0c18':'#1b5169')+'" stroke="'+(cliff?'#a07570':'#5497b0')+'" stroke-width="8"/>'
 }
 for(const road of r.all){
  const spine=road===r.spine;
  d+='<polyline points="'+road.knots.map(xy).join(' ')+'" fill="none" stroke="'+(spine?'#f0c176':'#987752')+'" stroke-width="'+(spine?29:17)+'" stroke-linecap="round" stroke-linejoin="round"/>'
 }
 for(const q of m.passes){
  if(!['trade','north','south','foot'].includes(q.kind)){
   const ford=q.kind==='ford';
   d+='<line x1="'+q.left+'" x2="'+q.right+'" y1="'+q.y+'" y2="'+q.y+'" stroke="'+(ford?'#90dcd4':q.kind==='stone'?'#d3c7ba':'#ca925c')+'" stroke-width="34" '+(ford?'stroke-dasharray="25 18"':'')+'/>'
  }
  d+=label(q,names[q.kind],-39,'#ffebca',75)
 }
 for(const o of land.walls){
  if(o.art==='mill'){
   d+='<path d="M'+xy(o)+' m-33 -24 l66 66 m-66 0 l66 -66" stroke="#edcd91" stroke-width="18"/>';
   d+=label(o,names.mill,-48,'#f6e0b1',64)
  }else if(o.art==='pine')d+='<path d="M'+xy(o)+' m-20 6 l20 -52 20 52Z" fill="#72aa85"/>';
  else d+='<circle cx="'+o.x+'" cy="'+o.y+'" r="'+o.r+'" fill="#998781"/>'
 }
 for(const a of m.areas){
  const known=exMapIntelligence(m,a.z),col=known.known&&a.rich?'#ffd480':'#e4d6c0';
  if(interactive&&!known.known)d+='<g data-do="exmap-peek-'+a.z+'" style="cursor:pointer">';
  d+='<rect x="'+(a.x-224)+'" y="'+(a.y-96)+'" width="448" height="188" rx="16" fill="#17121d" stroke="'+col+'" stroke-width="6"/>';
  d+=label(a,exMapSector(a.z),-10,col,75)+label(a,known.known?known.loot+' · '+known.risk:'情报未知',63,'#ded7cd',56);
  if(interactive&&!known.known)d+='</g>'
 }
 for(const [i,q] of m.entries.entries()){
  const col=i===m.entryIndex?'#ffd282':'#b7aa9b';
  d+='<circle cx="'+q.x+'" cy="'+q.y+'" r="60" fill="'+col+'"/><text x="'+q.x+'" y="'+(q.y+31)+'" font-size="91" fill="#17111a">'+(i+1)+'</text>'
 }
 for(const q of m.exits)d+='<path d="M'+xy(q)+' m0 -60 l60 60 -60 60 -60 -60Z" fill="#74f5d5"/>';
 const title=m.input.world.names[m.form]+' · '+m.passes.map(q=>names[q.kind]).join('、');
 return '<svg role="img" aria-label="'+esc(title).replaceAll('"','&quot;')+'" style="display:block;width:100%;height:24cqw" text-anchor="middle" font-weight="700" viewBox="-12 100 '+(mw+24)+' '+(mMaxY-53)+'">'+d+'</svg>'
}
