'use strict';
// Settlement sockets for the nine districts. All positions are world footpoints.
// Region selection and resource potential belong to the parent layout generator.
function exPlotsInit(m,cfg){
 // Both the source table and saved layout inputs arrive here. Reject invalid
 // dimensions before iterating over wall samples or allocating art surfaces.
 const bounds={micro:[100,108,54,60],small:[130,156,80,104],medium:[218,270,94,144],
  large:[304,344,96,152],special:[312,368,96,164]};
 const validText=s=>typeof s==='string'&&s.length>0&&s.length<=16&&!/[<>]/.test(s);
 const nine=xs=>Array.isArray(xs)&&xs.length===9;
 if(!nine(cfg.types)||!cfg.types.every((v,z)=>Object.hasOwn(bounds,v)&&(z===7)===(v==='special'))||
  !nine(cfg.districts)||!cfg.districts.every(([name,pool])=>validText(name)&&['living','production','medical','military','magic','treasure'].includes(pool))||
  !nine(cfg.density)||!cfg.density.every(v=>Number.isFinite(v)&&v>0)||
  ![cfg.guestTitles,cfg.sourceTitles].every(xs=>nine(xs)&&xs.every(validText))||
  !Number.isInteger(cfg.extras[m.size])||cfg.extras[m.size]<0||cfg.extras[m.size]>9||
  !Number.isFinite(cfg.ruinChance)||cfg.ruinChance<0||cfg.ruinChance>1||
  !Number.isFinite(cfg.secret.radius)||cfg.secret.radius<=0||cfg.secret.radius>91||
  !validText(cfg.secret.hint)||!validText(cfg.secret.title))throw Error('远征聚落配置无效');
 for(const [style,[wMin,wMax,hMin,hMax]] of Object.entries(bounds)){
  const [w,h]=cfg.plans[style];
  if(!Number.isInteger(w)||w%2||w<wMin||w>wMax||!Number.isInteger(h)||h<hMin||h>hMax)
   throw Error('远征建筑超出户型范围 '+style)
 }
 const {structures,sites,walls,doors}=m.plots={structures:[],sites:[],walls:[],doors:[]};
 // Pre-theater v3 saves carry the original single-door plans in input.plots.
 // Reconstruct their exact walls and object shape for the normal save comparison.
 const multiRoomHeight=112;
 const singleDoor=!m.mapId&&!m.bounds&&['medium','large','special'].every(k=>cfg.plans[k][1]<multiRoomHeight);
 // Weighted sampling without replacement. Rich and ordinary settlements use
 // exactly the same pool of secondary buildings and never roll extra chests.
 const ranking=m.areas.map(({z})=>{
  const n=exRiverStream(m.seed,800+z)(32767);
  return {z,priority:-Math.log((n+32768)/65536)/cfg.density[z]}
 }).sort((a,b)=>a.priority-b.priority||a.z-b.z);
 const annexes=new Set(ranking.slice(0,cfg.extras[m.size]).map(a=>a.z));
 const cover=(x,y,r,kind='tent')=>walls.push({x,y,r,kind,exPlot:true});
 function wall(x,y,u,v){
  // Overlap disks along walls for continuous projectile blocking. Use floor
  // distance (vertical axis compressed) exactly as in combatBlockDistance.
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,(v-y)/.63)/18));
  for(let k=0;k<=n;k++){
   const a=Math.round(x+(u-x)*k/n),b=Math.round(y+(v-y)*k/n);
   if(!walls.some(w=>w.x===a&&w.y===b))cover(a,b,10)
  }
 }
 for(const a of m.areas){
  const {z,rich,danger}=a,tag='plot-'+z,style=cfg.types[z],[title,kind]=cfg.districts[z];
  const [width,height]=cfg.plans[style],stream=exRiverStream(m.seed,820+z),flip=stream(100)<0?-1:1;
  const micro=style==='micro',special=style==='special',large=style==='large'||special;
  const variant=stream(100)<0?0:1;
  const wide=exMapW(m)>=3000;
  const deepened=!micro&&height>=multiRoomHeight&&(large||style==='medium');
  const effW=wide||micro||singleDoor?width:Math.min(width,style==='special'?328:style==='large'?312:style==='medium'?220:136);
  const rawH=wide||micro||singleDoor?height:Math.min(height,style==='special'||style==='large'?102:style==='medium'?98:84);
  const drift=Math.max(0,Math.min(72,174-effW/2));
  const x=a.x+(drift>0?stream(drift):0),y=a.y-(micro?75:40);
  const left=x-effW/2,right=x+effW/2,top=micro||singleDoor?y-rawH:Math.max(MINY+14,y-rawH),effH=y-top;
  const entry=x+(style==='medium'?-43*flip:large?stream(14):0);
  const hall=y-Math.floor(effH/2),aisle=hall+(variant?7:-7);
  const sideGap=deepened?Math.max(30,Math.min(34,Math.floor(effH*.29))):0;
  const sideY=deepened?Math.max(top+sideGap+14,Math.min(y-sideGap-14,y-Math.round(effH*.44))):aisle;
  const sideDoor=deepened?{x:flip>0?right:left,y:sideY,side:flip,gap:sideGap}:null;
  const s={x,y,z,left,right,top,entry,tag,title,style,flip,variant,aisle,...(singleDoor?{}:{sideDoor}),partitions:[],furniture:[]};
  structures.push(s);
  function furniture(dx,dy,r,type){
   const o={x:x+dx,y:y+dy,type};
   s.furniture.push(o);cover(o.x,o.y,r,'cart')
  }
  if(micro){
   for(const dx of [-29,0,29])cover(x+dx,y-18,21)
  }else{
   wall(left,top,right,top);
   if(sideDoor&&sideDoor.side<0){wall(left,top,left,sideDoor.y-sideDoor.gap);wall(left,sideDoor.y+sideDoor.gap,left,y)}
   else wall(left,top,left,y);
   if(sideDoor&&sideDoor.side>0){wall(right,top,right,sideDoor.y-sideDoor.gap);wall(right,sideDoor.y+sideDoor.gap,right,y)}
   else wall(right,top,right,y);
   wall(left,y,entry-39,y);wall(entry+39,y,right,y);
   if(large||style==='medium'){
    const dividers=large?[-56,56]:[flip*14];
    for(const offset of dividers){
     const xx=x+offset,yy=offset*flip>0?aisle:2*hall-aisle;
     s.partitions.push({x:xx,y:yy});
     wall(xx,top,xx,yy-29);wall(xx,yy+29,xx,y)
    }
    furniture(large?0:-flip*62,top-y+16,12,'rack');
    if(large)furniture(-flip*(wide&&special?140:130),-20,11,special?'urn':'barrel');
    if(!special)furniture(flip*(large?(wide?134:130):wide?84:83),variant?-18:top-y+17,singleDoor?12:11,'crate')
   }else{
    furniture(-flip*39,-Math.min(55,effH-24),12,z===6?'herbs':'bed');
    furniture(-flip*39,-Math.min(33,Math.floor(effH*.4)),11,'end')
   }
  }
  const goalX=micro?x:x+flip*(special?(wide?114:105):large?(wide?108:102):style==='medium'?(wide?66:59):30);
  const goalY=micro?y+35:style==='small'?hall:aisle;
  doors.push({x:entry,y:micro?goalY:y,z,tag});
  if(sideDoor)doors.push({x:sideDoor.x,y:sideDoor.y,z,tag,side:true});
  sites.push({x:goalX,y:goalY,z,kind,size:kind==='medical'?3:rich?5:4,rich,danger,tag,title:cfg.sourceTitles[z]});
  if(deepened){
   const foyerKinds=['living','military','production','living','magic','living','medical','military','production'];
   const foyerTitles=['门厅木柜','卫兵补给箱','前厅工具箱','守夜杂物柜','前厅书案','营帐粮箱','候诊药柜','侍卫军需箱','前厅矿料箱'];
   const fx=style==='medium'?x-flip*(wide?74:68):x-flip*22;
   const fy=style==='medium'?y-Math.min(34,Math.floor(effH*.34)):y-Math.min(52,Math.floor(effH*.36));
   sites.push({x:fx,y:fy,z,kind:foyerKinds[z]||'living',size:3,rich:false,danger,tag:'foyer-'+z,title:foyerTitles[z]||'前厅储箱'})
  }
  if(special){
   // A single loose object in the opposite wing. Discovery is derived from
   // position, so a replay can never duplicate the cache or reroll its contents.
   const secret={x:x-(wide?112:105)*flip,y:2*hall-aisle,z,kind:'loose',size:3,rich:false,
    danger,tag:'secret-7',title:cfg.secret.title};
   sites.push(secret);
   m.plots.secret={x:secret.x,y:secret.y,room:tag,radius:cfg.secret.radius,hint:cfg.secret.hint}
  }
  if(annexes.has(z)){
   const midX=Math.round(exMapW(m)/2);
   const side=a.x<midX?-1:1,rng=exRiverStream(m.seed,850+z);
   const u=a.x+side*(285+rng(11)),v=a.y-77+rng(7);
   const damaged=(rng(32767)+32767)/65535<cfg.ruinChance;
   structures.push({x:u,y:v,z,tag:'annex-'+z,title:cfg.guestTitles[z],style:'annex',damaged});
   if(damaged){
    // A broken palisade has a passable gap between its surviving posts.
    cover(u-40,v-9,12);cover(u+40,v-9,12)
   }else for(const dx of [-26,0,26])cover(u+dx,v-10,18)
  }
 }
 return m.plots
}
function exPlotInside(plots,x,y){
 if(plots)for(const s of plots.structures){
  if(s.style!=='annex'&&s.style!=='micro'&&x>=s.left&&x<=s.right&&y>=s.top&&y<=s.y)return s.tag
 }
 return ''
}
function exPlotSecretVisible(plots,player,o){
 const q=plots?.secret;
 return !!q&&o.x===q.x&&o.y===q.y&&exPlotInside(plots,player.x,player.y)===q.room&&
  Math.hypot(o.x-player.x,(o.y-player.y)/.63)<=q.radius
}

// The same structural points drive the roof, thresholds, sills and partitions.
// All random-looking colour variation uses coordinate noise, never the combat RNG.
const exPlotArt=(()=>{
 const timber='#824530',oak='#bc7b45',light='#ffca71',iron='#717289';
 // Roof, illuminated edge, emblem colour, masonry.
 const tones=[
  ['#445c78','#bddcde','#a1e8ff','#4d4350'],['#71313e','#ba6256','#ff7259','#554554'],
  ['#583747','#a37c70','#ff9334','#6a4141'],['#35433f','#689085','#a1d493','#453f54'],
  ['#303b6a','#687cb3','#88cffb','#4e4866'],['#b0713d','#f6bf65','#ff7237','#734033'],
  ['#27574c','#7caa79','#86f3b5','#4b5655'],['#3e304c','#99697b','#ffcb54','#574054'],
  ['#522b77','#9355aa','#f7a0ff','#513c62']
 ];
 function beam(x,y,w,h){
  rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,'#4b2930');rect(x+1,y+1,w-3,h-3,timber);
  rect(x+1,y+1,w-3,1,oak);rect(x+1,y+1,1,h-3,oak);
  for(const j of [2,Math.max(w,h)-4]){
   const u=w>h?x+j:x+2,v=w>h?y+2:y+j;
   rect(u,v,2,2,ink);dot(u,v,light)
  }
 }
 function blocks(x,y,w,h,tone,wood=false){
  const unit=wood?34:15;
  rect(x,y,w,h,ink);
  for(let v=0;v<h;v+=7){
   for(let u=v%2?-(unit>>1):0;u<w;u+=unit){
    const at=x+Math.max(0,u),top=y+v,b=Math.min(w,u+unit)-Math.max(0,u),k=Math.min(h-v,7);
    if(b<3||k<3)continue;
    rect(at+1,top+1,b-1,k-1,tone);rect(at+1,top+1,b-1,1,wood?'#f9be753e':'#fdd9cc42');
    if(noise(u,v)<.46)rect(at+1,top+1,b-1,k-1,'#0a0a2047');
    rect(at+2,top+3,Math.max(1,(b-4)*noise(v,u)),1,'#12091947')
   }
  }
 }
 function lantern(x,y,col){
  rect(x-1,y-9,3,6,ink);rect(x-5,y-6,11,12,ink);
  rect(x-3,y-4,7,8,col);rect(x-1,y-3,3,5,'#fff8ce');rect(x-4,y-6,9,1,oak);
  glow(x,y,23,col,.35);glow(x,y,11,col,.31)
 }
 function plaque(x,y,title){
  const w=title.length*10+18;
  rect(x-w/2-1,y-8,w+2,18,ink);rect(x-w/2,y-7,w,16,'#b17746');
  rect(x-w/2+1,y-6,w-2,14,'#27151d');
  for(const d of [-1,1])rect(x+d*(w/2-4)-1,y,2,2,light);
  c.fillStyle='#ffe9a2';c.font='bold 10px Microsoft YaHei,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(title,x,y+1)
 }
 function sigil(x,y,z){
  const glowCol=tones[z][2];
  poly(ink,x-13,y,x,y-15,x+13,y,x,y+15);
  poly(glowCol,x-11,y,x,y-13,x+11,y,x,y+13);
  poly('#261825',x-9,y,x,y-11,x+9,y,x,y+11);
  if(z===6){rect(x-2,y-7,4,14,glowCol);rect(x-6,y-2,12,4,glowCol)}
  else if(z===7){
   poly(glowCol,x-6,y-4,x-3,y-1,x,y-6,x+3,y-1,x+6,y-4,x+4,y+4,x-4,y+4);
   rect(x-3,y+4,7,1,cream)
  }else{
   poly(glowCol,x-4,y,x,y-7,x+4,y,x,y+7);rect(x-1,y-3,1,4,white)
  }
  glow(x,y,20,glowCol,.21)
 }
 function crystal(x,y,z,scale){
  const col=tones[z][2];
  for(const d of [-1,1,0]){
   const u=x+d*8*scale,v=y-(d?13:24)*scale,w=6*scale;
   poly(ink,u-w,y,u-w,v+6,u+d*6,v-2,u+w,v+6,u+w,y);
   poly(col,u-w+1,y,u-w+1,v+6,u+d*6,v,u+w-1,v+6,u+w-1,y);
   poly('#370b4a88',u,y,u+d*6,v,u+w-1,v+6,u+w-1,y);
   line(u+d*6,v,u-2,v+7,cream)
  }
  glow(x,y-8,24*scale,col,.33)
 }
 function bell(x,y,k){
  local(x,y,1,()=>{
   c.scale(k,k);
   poly(ink,-15,0,-11,-8,-9,-20,0,-26,9,-20,11,-8,15,0);
   poly('#a86728',-12,-2,-9,-7,-7,-19,0,-24,7,-19,9,-7,12,-2);
   poly('#fcca67',-8,-4,-5,-19,0,-22,-2,-5);
   rect(-14,-4,28,5,ink);rect(-12,-3,24,2,light);oval(0,2,3,3,oak)
  })
 }
 function flag(x,y,col){
  rect(x-2,y-48,4,49,ink);rect(x-1,y-47,1,47,oak);
  poly(ink,x,y-46,x+31,y-41,x+22,y-33,x+27,y-23,x,y-28);
  poly(col,x,y-45,x+28,y-41,x+19,y-33,x+24,y-25,x,y-29);
  poly('#ffeaae',x+5,y-37,x+11,y-41,x+16,y-36,x+10,y-32)
 }
 function windowPane(x,y,z){
  const col=[3,4,6,8].includes(z)?tones[z][2]:'#ffa633';
  rect(x-11,y-23,23,24,ink);rect(x-9,y-21,19,21,'#401d2a');
  for(let dx of [-7,1])for(let dy of [-19,-11]){
   rect(x+dx,y+dy,6,7,col);rect(x+dx,y+dy+5,6,2,'#fff5ba')
  }
  rect(x-13,y-3,27,4,ink);rect(x-12,y-3,25,1,oak);
  glow(x,y-11,23,col,.26)
 }
 function tiles(x,y,w,h,z){
  const [mid,edge]=tones[z];
  rect(x-2,y-1,w+4,h+3,ink);
  for(let j=0;j<h;j+=8)for(let i=j%3?-7:0;i<w;i+=15){
   const u=x+Math.max(0,i),v=y+j,l=Math.min(i+15,w)-Math.max(0,i),k=Math.min(h-j,8);
   if(l<3||k<3)continue;
   rect(u,v,l-1,k-1,mid);rect(u,v,l-1,1,edge);
   rect(u+1,v+1,1,k-2,'#efeaef30');rect(u,v+k-3,l-1,2,'#100a1a54');
   if(noise(i,j)<.42)rect(u,v,l-1,k-1,'#100a1a35')
  }
  beam(x-2,y-5,w+4,7);beam(x-2,y+h-3,w+4,6);
  for(let i=0;i<=w-4;i+=Math.round(w/4)){
   rect(x+i,y+2,5,h-5,ink);rect(x+i+1,y+2,2,h-5,edge)
  }
 }
 function gable(x,y,w,z){
  const h=Math.floor(w*(z===3?1.32:.68)),col=tones[z][1];
  for(let j=0;j<h;j++){
   const r=Math.floor(w*(j+1)/h),v=y-h+j;
   rect(x-r-4,v,2*r+9,1,ink);rect(x-r-2,v,2*r+5,1,col);
   if(r>1)rect(x-r+1,v,2*r-1,1,j%5?'#39222d':ink)
  }
  beam(x-w-3,y,2*w+6,5);
  if(w>24)sigil(x,y-13,z)
 }
 function threshold(x,y){
  rect(x-35,y-42,70,42,ink);
  for(let j=0;j<5;j++)rect(x-30,y-16+4*j,60,3,['#451429','#693225','#905133','#bc7946','#e0994d'][j]);
  for(const d of [-1,1]){
   const u=x+35*d;
   beam(u-4,y-44,8,45);
   beam(u-4-7*d,y-37,7,38);
   line(u,y-22,u-16*d,y-39,ink,6);line(u,y-22,u-16*d,y-39,oak,3);
   lantern(u+d*8,y-24,'#ffaf49');
   line(x+d*7,y+9,x,y+4,light,2)
  }
  beam(x-42,y-44,84,7)
 }
 function roof(s){
  const {z}=s,r=s.right-s.x,t=s.top-s.y-19,door=s.entry-s.x;
  const fort=z===1||z===7,wood=[0,2,6].includes(z),tone=tones[z][3];
  oval(0,0,r+8,12,'#100b19aa');
  blocks(-r,-53,r*2,56,wood?'#754133':tone,wood);
  blocks(-r-2,-10,2*r+4,14,tone);
  for(const d of [-1,1]){
   beam(d*r-4,-58,8,57);
   if(Math.abs(d*(r-21)-door)>49)windowPane(d*(r-21),-12,z)
  }
  const h=-t-48;
  tiles(-r-7,t,2*r+14,h,z);
  if(fort){
   for(const d of [-1,1]){
    const u=d*(r-19);
    blocks(u-28,t-4,56,h+53,tone);
    for(let i=-2;i<=2;i++)blocks(u+i*12-5,t-13,10,18,tone);
    beam(u-30,t+4,60,7);beam(u-29,-13,58,7);
    rect(u-17,t+12,34,h-10,ink);rect(u-15,t+12,30,h-14,'#7c2235');
    if(z===1){sigil(u,t+35,z);flag(u,t-10,'#a1252d')}
    else{gable(u,t+10,30,z);bell(u,-64,1.12)}
    windowPane(u,-14,z)
   }
  }
  if(z===0){
   for(let i=-r;i<r;i+=9){rect(i,t-4,10,4,'#ddf1ff');rect(i,-49,9,5,'#dbecf5');rect(i,-46,2,5+noise(i,z)*7,'#bbd7ed')}
   blocks(-r+13,t-18,16,31,tone)
  }
  if(z===2){
   const u=door<0?r-27:-r+27;
   blocks(u-13,t-22,26,52,tone);
   for(let j=0;j<3;j++)beam(u-16,t-21+j*12,32,6);
   for(let i=0;i<3;i++)rect(u-7+i*6,t+16,3,9,'#ffb020');
   glow(u,t+17,31,'#ff5200',.5)
  }
  if(z===3){
   const u=-r+21;blocks(u-13,t-26,26,51,tone);gable(u,t-21,14,z);
   rect(u-2,t-17,5,21,cream);rect(u-7,t-12,15,4,cream)
  }
  if(z===4){
   const u=door<0?r-42:-r+42;
   oval(u,t+15,37,30,ink);oval(u,t+15,34,28,'#253c64');
   for(const rx of [13,24,33])ring(u,t+15,rx,28,'#e1aa5b',Math.PI,Math.PI*2,2);
   beam(u-39,t+12,78,8);sigil(u,t-12,z);
   for(const j of [-1,1])line(u+18*j,t,u+23*j,t+10,'#627eb2',2)
  }
  if(z===6)for(let i=-r;i<r;i+=6){
   const v=noise(i,z)*14;
   rect(i,-50,6,2+v*.5,'#406036');rect(i,-48,2,v,'#78a564')
  }
  if(z===8)for(const dx of [-r+26,r-26])crystal(dx,t+7,z,1.5);
  if(s.sideDoor){
   const sd=s.sideDoor,sx=sd.side>0?r:-r,sy=sd.y-s.y,d=sd.side;
   rect(sx-4,sy-22,8,34,ink);rect(sx-2,sy-20,5,30,'#22131d');
   beam(sx-5,sy-26,10,6);lantern(sx+d*9,sy-16,tones[z][2]);
   line(sx+d*10,sy+2,sx+d*4,sy+2,light,2)
  }
  threshold(door,0);gable(door,-49,Math.min(40,r*.52),z);plaque(door,-44,s.title)
 }
 function contents(s){
  for(const q of s.furniture){
   if(q.type==='end')continue;
   const u=q.x-s.x,v=q.y-s.y,z=s.z;
   local(u,v,1,()=>{
    switch(q.type){
     case 'bed':
      if(z===3){
       blocks(-16,-14,32,48,'#4f4b5e',false);rect(-12,-10,24,40,'#3b3849');
       rect(-2,-4,4,24,'#939aa6');rect(-8,4,16,4,'#939aa6');
       glow(0,-14,14,'#a1d493',.32);break
      }
      rect(-15,-16,30,54,ink);rect(-13,-14,26,50,'#b98869');
      rect(-11,-13,22,10,'#ffdfaf');rect(-12,-2,24,34,tones[z][0]);
      for(let i=0;i<3;i++)rect(-12,19+3*i,24,1,i===1?gold:tones[z][1]);
      beam(-16,30,32,7);break;
     case 'herbs':
      blocks(-15,-12,30,42,timber,true);beam(-17,29,34,7);
      for(let i=0;i<5;i++)for(let d of [-1,1])line(0,i*7,12*d,i*7-13,i%2?'#4ebe75':'#c6d27f',3);
      glow(0,4,18,'#86f3b5',.28);break;
     case 'rack':
      blocks(-26,-32,52,32,z===4?'#3d2e5c':z===2?'#4e3330':'#663631',z!==4&&z!==2);
      for(let j=0;j<=2;j++)beam(-27,-34+j*15,54,6);
      if(z===1){
       for(let i=0;i<5;i++){rect(-20+i*9,-30,2,26,'#b8c7d9');rect(-21+i*9,-32,4,4,'#e3efff')}
       oval(0,-14,7,8,ink);oval(0,-14,5,6,'#9b323d');dot(0,-14,light)
      }else if(z===2){
       rect(-18,-14,36,10,'#2b2630');rect(-14,-22,28,8,'#565363');rect(-10,-24,20,3,'#8e90a4');
       glow(0,-12,20,'#ff7224',.35)
      }else if(z===4){
       for(let j=0;j<2;j++)for(let i=0;i<7;i++)rect(-22+i*7,-28+j*15,5,10,i%2?'#5b74b8':'#8c62b5');
       ring(0,-20,10,10,'#88cffb',0,TAU,1.5);glow(0,-20,20,'#88cffb',.35)
      }else{
       for(let j=0;j<2;j++)for(let i=0;i<8;i++){
        rect(-23+i*6,-28+j*15,4,9,i%2?tones[z][2]:'#ac7759');
        rect(-23+i*6,-27+j*15,4,1,'#ffebb9')
       }
      }
      break;
     case 'barrel':
      rect(-10,-23,20,24,ink);rect(-8,-22,16,22,timber);
      for(let j=0;j<2;j++)rect(-10,-15+j*11,20,3,iron);
      oval(0,-22,10,4,ink);oval(0,-22,7,2,oak);break;
     case 'urn':
      oval(0,-13,10,13,ink);oval(0,-13,8,11,'#bd7337');
      rect(-7,-27,14,5,ink);rect(-6,-26,12,2,light);rect(-9,-13,18,2,light);
      if(z===7)glow(0,-18,16,'#ffcb54',.26);break;
     case 'crate':
      blocks(-13,-20,26,21,timber,true);
      beam(-14,-23,28,6);beam(-14,-3,28,5);line(-11,-4,11,-17,oak,3);
      if(z===8)crystal(0,-21,z,.65);
      break
    }
   })
  }
 }
 function inside(s,plots){
  const x=s.left-s.x,r=-x,y=s.top-s.y,stone=tones[s.z][3];
  blocks(x-8,y-38,2*r+16,42,stone);
  beam(x-9,y-41,2*r+18,7);
  for(const u of [x,r]){
   const sd=s.sideDoor&&(u<0?s.sideDoor.side<0:s.sideDoor.side>0)?s.sideDoor:null;
   if(sd){
    const sy=sd.y-s.y,g=sd.gap;
    beam(u-4,y-38,8,Math.max(8,sy-g-(y-38)));
    beam(u-4,sy+g,8,Math.max(6,-(sy+g)));
    blocks(u-7,sy-g-8,14,10,stone);blocks(u-7,sy+g-2,14,10,stone);
    rect(u-3,sy-g+2,6,g*2-4,'#ffe2a040');
    lantern(u+(u<0?15:-15),sy-g-6,tones[s.z][2])
   }else{
    beam(u-4,y-38,8,38-y);lantern(u+(u<0?17:-17),y-21,tones[s.z][2])
   }
  }
  for(const part of s.partitions){
   const u=part.x-s.x,v=part.y-s.y;
   beam(u-4,y-26,8,v-29-y+26);beam(u-4,v+24,8,-v-24);
   for(const d of [-1,1]){
    blocks(u-8,v+d*29-11,16,17,stone);rect(u-8,v+d*29-12,16,2,light)
   }
  }
  if(s.style==='small')windowPane(0,y-4,s.z);
  if(s.style==='special'){
   const q=plots.secret;
   sigil(q.x-s.x,y-17,7);plaque(0,y-25,q.hint)
  }
  contents(s)
 }
 function sill(s){
  const gate=s.entry-s.x;
  for(const [l,r] of [[s.left-s.x,gate-39],[gate+39,s.right-s.x]]){
   blocks(l-7,-8,r-l+14,12,tones[s.z][3]);beam(l-7,-10,r-l+14,6)
  }
 }
 function camp(s){
  oval(0,-9,60,17,'#130c1d9c');
  flag(-14,-64,'#ad3630');
  for(let d of [-1,1]){
   poly(ink,0,-81,58*d,-14,44*d,-4,0,-3);
   poly(d<0?'#dfa65c':'#8b4534',d,-77,54*d,-16,41*d,-8,d,-8);
   poly(d<0?'#93423a':'#703333',d,-70,40*d,-13,32*d,-8,d,-8);
   line(d*53,-15,d*60,-3,light,2)
  }
  poly(ink,0,-55,-24,-5,23,-5);
  lantern(-32,-19,light);plaque(0,-63,s.title)
 }
 function annex(s){
  const {z}=s;
  oval(0,-6,55,11,'#10091b96');
  if(s.damaged){
   for(let d of [-1,1]){
    const u=40*d;
    blocks(u-10,-31,21,28,tones[z][3]);beam(u-5,-50,10,48);
    line(u,-43,u+12*d,-29,ink,7);line(u,-43,u+12*d,-29,oak,3);
    if(z===2||z===8)crystal(u,-19,z,.8);
    else lantern(u,-22,tones[z][2])
   }
   return
  }
  switch(z){
   case 2:exMineArt.landmark({tag:'forge'},s.title);return;
   case 1:exMineArt.landmark({tag:'watch'},s.title);return;
   case 8:crystal(0,-9,z,2.3);crystal(-27,-3,z,.9);break;
   case 5:
    for(let d of [-1,1]){oval(d*24,-9,11,11,ink);oval(d*24,-9,8,8,oak);oval(d*24,-9,4,4,ink)}
    oval(0,-30,34,22,'#dbab71');blocks(-35,-27,70,15,timber,true);
    beam(-32,-31,64,6);flag(23,-41,'#9b3731');break;
   case 0:
    blocks(-37,-33,74,34,'#6f3426',true);
    for(let i=0;i<5;i++){oval(-28+i*14,-9,7,7,ink);oval(-28+i*14,-9,6,6,oak);oval(-28+i*14,-9,3,3,timber)}
    tiles(-40,-44,80,16,z);break;
   case 4:
    blocks(-25,-15,50,17,tones[z][3]);beam(-4,-42,8,32);
    ring(0,-30,18,18,light,0,TAU,3);ring(0,-30,27,8,iron,0,TAU,2);sigil(0,-30,z);break;
   case 6:
    for(let d of [-1,1])beam(32*d-4,-51,8,51);
    beam(-41,-44,82,6);
    for(let i=-2;i<3;i++){
     rect(i*12,-39,1,16,light);
     poly(i%2?'#78bd5d':'#abbb4f',i*12,-31,i*12-6,-12,i*12+5,-13)
    }
    break;
   case 7:
    blocks(-25,-14,50,16,tones[z][3]);
    for(let d of [-1,1])beam(d*22-4,-55,8,53);
    beam(-34,-55,68,8);bell(0,-15,1.3);break;
   case 3:
    blocks(-28,-16,56,18,tones[z][3]);blocks(-13,-46,26,32,tones[z][3]);
    sigil(0,-33,z);lantern(-23,-18,tones[z][2]);lantern(23,-18,tones[z][2]);break
  }
  plaque(0,-61,s.title)
 }
 function ground(plots){
  const floorTones=['#6e503d','#464a56','#483434','#3c4344','#4c4f69','#7c533c','#3d5244','#523c4e','#413152'];
  const floorWood=[true,false,false,false,false,true,true,false,false];
  for(const s of plots.structures){
   const {x,y,z,style}=s;
   if(style==='annex'||style==='micro')continue;
   const w=s.right-s.left,h=y-s.top,palace=style==='special'||style==='large';
   // Front paved courtyard & half-open low courtyard border corners (non-blocking)
   const cy0=y-2,ch=26,cl=s.left-22,cw=w+44;
   rect(cl,cy0,cw,ch,'#16101e42');
   for(let u=cl+4;u<cl+cw-10;u+=18)for(let v=cy0+3;v<cy0+ch-4;v+=9){
    const tone=(u+v)%3?tones[z][3]:'#564b5a';
    rect(u,v,15,7,'#1a142466');rect(u+1,v+1,13,5,tone+'88');rect(u+1,v+1,13,1,'#f2dec428')
   }
   for(const d of [-1,1]){
    const px=d<0?cl+2:cl+cw-14;
    rect(px,cy0+ch-6,12,5,'#2a2030');rect(px+1,cy0+ch-5,10,3,tones[z][3]);
    rect(px+1,cy0+ch-5,10,1,tones[z][1]+'99')
   }
   // Distinct 9-zone indoor floor pattern
   blocks(s.left,s.top,w,h,floorTones[z]||'#834737',!!floorWood[z]);
   rect(s.left,s.top,w,9,'#0d081749');
   if(z===0){rect(x-22,s.top+16,44,h-28,'#4f677d55');rect(x-19,s.top+18,38,h-32,'#8db6cc22')}
   else if(z===1){rect(x-20,s.top+20,40,h-36,'#252933');for(let i=-16;i<=16;i+=8)rect(x+i,s.top+20,2,h-36,'#677285')}
   else if(z===2){rect(x-6,s.top+12,12,h-22,'#2c1414');rect(x-3,s.top+14,6,h-26,'#d9531e88')}
   else if(z===3){for(let i=-1;i<=1;i++)rect(x+i*28-8,s.top+18,16,h-34,'#2b333488')}
   else if(z===4){ring(x,s.top+h/2,Math.min(34,h*.36),Math.min(26,h*.28),'#88cffb66',0,TAU,2);ring(x,s.top+h/2,14,10,'#e1aa5b88',0,TAU,1)}
   else if(z===6){rect(x-18,s.top+16,36,h-28,'#2c4d3a77');rect(x-14,s.top+20,28,h-36,'#68b87833')}
   else if(z===8){for(let i=-2;i<=2;i++)line(s.left+18+i*36,s.top+14,s.left+44+i*36,y-12,'#c07eff44',2)}
   if(palace){
    rect(x-29,s.top+3,58,h-3,'#b38548');rect(x-26,s.top+3,52,h-3,'#731c36');
    for(let d of [-1,1])rect(x+23*d,s.top+3,1,h-3,light)
   }
   for(let i=0;i<3;i++)beam(s.entry-33-i*2,y-3+i*4,66+i*4,5);
   if(s.sideDoor){
    const sd=s.sideDoor,sx=sd.x,sy=sd.y,d=sd.side;
    for(let i=0;i<3;i++)rect(sx+(d>0?i*5:-5-i*5),sy-18,5,36,'#3d282c'),rect(sx+(d>0?i*5+1:-4-i*5),sy-17,3,34,tones[z][1]+'77')
   }
  }
 }
 return {ground,roof,inside,sill,camp,annex}
})();
function exPlotGround(plots){exPlotArt.ground(plots)}
function exPlotProps(plots){
 const out=[];
 for(const s of plots.structures){
  const build=(layer,y,w,h)=>{
   const cv=surface(w,h);
   drawTo(cv,()=>{c.translate(w/2,h-19);exPlotArt[layer](s,plots)});
   out.push({kind:'plot',prop:true,layer,x:s.x,y,base:s.y,tag:s.tag,cv})
  };
  if(s.style==='annex')build('annex',s.y,176,167);
  else if(s.style==='micro')build('camp',s.y,150,146);
  else{
   const w=s.right-s.left+84,h=s.y-s.top+112;
   build('inside',s.top,w,h);build('sill',s.y,w,44);build('roof',s.y,w,h)
  }
 }
 return out
}
function exPlotDraw(o,plots){
 const room=exPlotInside(plots,p.x,p.y);
 if(o.layer==='roof'&&room===o.tag)return;
 if((o.layer==='inside'||o.layer==='sill')&&room!==o.tag)return;
 const {x,base:y,cv}=o;
 c.save();
 if(o.layer!=='inside'&&p.y<y&&p.y>y-cv.height+28&&Math.abs(p.x-x)<cv.width/2-26)c.globalAlpha*=.37;
 c.drawImage(cv,x-cv.width/2,y-cv.height+19);
 c.restore()
}
