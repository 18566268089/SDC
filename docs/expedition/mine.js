'use strict';
// The river map's six-part foundry plot. All positions in the snapshot are
// world footpoints, including threshold centres. No loot or actor rolls here.
function exMinePlan(a,seed){
 const at=(x,y)=>({x:a.x+x,y:a.y+y}),structures=[],walls=[],doors=[],sites=[];
 const structure=(tag,x,y,variant=0)=>{
  const s={tag,...at(x,y),variant};structures.push(s);return s
 };
 const cover=(x,y,r,kind='tent')=>walls.push({...at(x,y),r,kind,exMine:true});
 // Adjacent posts overlap even after rounding. Measure in the same unprojected
 // coordinates used by movement, line of sight and projectile collision.
 const wall=(x,y,u,v)=>{
  const n=Math.ceil(Math.hypot(u-x,(v-y)/.63)/16);
  for(let i=0;i<=n;i++){
   const px=Math.round(x+(u-x)*i/n),py=Math.round(y+(v-y)*i/n);
   if(!walls.some(o=>o.x===a.x+px&&o.y===a.y+py))cover(px,py,9)
  }
 };
 const room=(tag,l,r,top,bottom,entry,variant,west)=>{
  const s=structure(tag,(l+r)/2,bottom,variant);
  Object.assign(s,{left:a.x+l,top:a.y+top,right:a.x+r,entry:a.x+entry});
  wall(l,top,r,top);wall(r,top,r,bottom);
  wall(l,bottom,entry-38,bottom);wall(entry+38,bottom,r,bottom);
  if(west!==undefined){
   s.west=a.y+west;
   wall(l,top,l,west-30);wall(l,west+30,l,bottom);
   doors.push({...at(l,west),tag:'front'})
  }else wall(l,top,l,bottom);
  doors.push({...at(entry,bottom),tag:west===undefined?'home':'side'});
  return s
 };
 const variant=(((seed>>>0)^(seed>>>15))>>>0);
 const store=room('warehouse',156,406,34,160,272,variant&1,90);
 const aisle=store.variant?109:84;
 Object.assign(store,{partition:a.x+316,aisle:a.y+aisle});
 wall(316,34,316,aisle-29);wall(316,aisle+29,316,160);
 // Shelves and the bookkeeper's desk occupy low cover against the walls.
 for(const x of [185,213,241])cover(x,51,15,'cart');
 for(const x of [351,377])cover(x,store.variant?52:142,13,'cart');
 const home=room('home',-350,-190,-175,-80,-270,(variant>>1)&1);
 const bed=home.variant?-217:-323;
 cover(bed,-147,15,'cart');cover(bed,-127,15,'cart');
 sites.push(
  {...at(359,aisle),z:2,kind:'production',size:5,rich:true,tag:'warehouse'},
  {...at(home.variant?-302:-238,-128),z:2,kind:'living',size:4,rich:false,tag:'home'},
  {...at(-230,132),z:2,kind:'loose',size:3,rich:false,tag:'shed'}
 );
 structure('watch',-378,-42);cover(-378,-47,20);
 structure('forge',0,-108);cover(-24,-126,30);cover(24,-126,30);
 structure('pit',309,-135);for(const x of [267,309,351])cover(x,-155,28);
 structure('shed',-230,100,(variant>>2)&1);for(const x of [-261,-230,-199])cover(x,88,19);
 structure('ore',-143,100);cover(-143,91,18,'crystal');
 structure('well',-140,-62);cover(-140,-67,17,'cart');
 const track=(variant>>3)&1;
 structure('cart',track?211:125,track?-109:-99,track);
 structure('crane',216,-145);cover(216,-153,14);
 return {origin:at(0,0),structures,walls,sites,doors,guard:at(-327,4),
  path:[at(-460,0),at(-413,80),at(-325,174),at(-160,182),at(6,204),at(145,188),at(272,198),at(272,160)]}
}
function exMineInside(mine,x,y){
 if(mine)for(const s of mine.structures)if(s.left!==undefined&&x>=s.left&&x<=s.right&&y>=s.top&&y<=s.y)return s.tag;
 return ''
}
function exMineReserved(mine,x,y){
 return !!mine&&Math.abs(x-mine.origin.x)<=465&&y>=mine.origin.y-229&&y<=mine.origin.y+217
}

// Art is baked per plot when terrain is restored. The only per-frame elements
// are compositing, occlusion, the fire and its chimney smoke.
const exMineArt=(()=>{
 const pine='#593032',lit='#d59050',brown='#904d32',dark='#301b25',edge='#ffcb73';
 function beam(x,y,w,h){
  rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,pine);
  rect(x+1,y+1,w-3,h-3,brown);
  rect(x+1,y+1,w-3,1,lit);rect(x+1,y+1,1,h-3,'#c57038');
  if(w>h){for(let i=5;i<w-9;i+=17)rect(x+i,y+3,8,1,pine)}
  else{for(let i=4;i<h-9;i+=17)rect(x+3,y+i,1,9,pine)}
  for(const d of [2,Math.max(w,h)-4]){
   const a=w>h?x+d:x+2,b=w>h?y+2:y+d;
   rect(a,b,2,2,dark);dot(a,b,'#ead69a')
  }
 }
 function stone(x,y,w,h){
  rect(x,y,w,h,ink);
  for(let j=0;j<h;j+=7)for(let i=j%2?-7:0;i<w;i+=14){
   const a=Math.max(0,i),l=Math.min(i+14,w)-a,k=Math.min(7,h-j);
   if(l<3||k<2)continue;
   rect(x+a+1,y+j+1,l-1,k-1,noise(i,j)>.5?'#55444c':'#45394b');
   rect(x+a+1,y+j+1,l-2,1,'#9c7a71');rect(x+a+1,y+j+2,1,2,'#775a5d')
  }
 }
 function boards(x,y,w,h,flooring=false){
  rect(x,y,w,h,'#301b25');
  for(let j=0;j<h;j+=7){
   const k=Math.min(7,h-j);
   let start=0;
   while(start<w){
    const n=noise(j,start),l=Math.min(w-start,26+Math.floor(n*40));
    const a=x+start,b=y+j;
    if(l>2&&k>1){
     rect(a,b,l-1,k-1,flooring?n>.4?'#864b35':'#744132':n>.5?'#643333':'#532c2f');
     rect(a,b,l-1,1,flooring?'#b87748':'#955437');
     if(k>4&&l>12){
      rect(a+5,b+2,l*n*.6,1,'#180f1c5c');rect(a+9,b+4,l*.13,1,'#fcd08f45');dot(a+2,b+3,ink)
     }
    }
    start+=l
   }
  }
 }
 function lamp(x,y){
  rect(x-1,y-10,3,6,ink);rect(x-5,y-5,11,9,ink);rect(x-4,y-6,9,2,brown);
  rect(x-3,y-4,7,6,'#f5741d');rect(x-1,y-4,3,5,'#fff8af');rect(x-3,y+3,7,1,lit);
  glow(x,y,28,'#ff760f',.42);glow(x,y,10,'#ffd52d',.45)
 }
 function box(x,y){
  oval(x,y,16,5,'#130b18ab');stone(x-12,y-19,24,20);
  boards(x-10,y-15,20,14);beam(x-12,y-21,24,6);
  for(let k of [-12,7])beam(x+k,y-16,5,16);
  line(x-7,y-3,x+6,y-15,ink,4);line(x-7,y-3,x+6,y-15,lit,2);
  rect(x-11,y-1,22,1,lit)
 }
 function barrel(x,y){
  oval(x,y,12,4,ink);rect(x-10,y-20,20,20,ink);rect(x-9,y-19,18,18,pine);
  for(let i=-8;i<=4;i+=4)rect(x+i,y-17,3,16,brown);
  for(let i of [-15,-5]){rect(x-10,y+i,20,3,ink);rect(x-8,y+i,16,1,'#9c9eb7')}
  oval(x,y-20,10,4,ink);oval(x,y-20,9,3,lit);oval(x,y-20,7,2,pine)
 }
 function ore(x,y,r){
  glow(x,y-r*.6,r*1.9,'#ff4b0b',.24);
  for(const [dx,dy,w,h] of [[-8,0,5,11],[7,-1,6,13],[0,0,6,18],[4,2,4,8]]){
   const k=r/18,a=x+dx*k,b=y+dy*k,l=w*k,t=h*k;
   const u=a+dx*.42*k;
   poly(ink,a-l-1,b-1,a-l-1,b-t*.65,u,b-t-2,a+l+1,b-t*.68,a+l+1,b);
   poly('#cf4015',a-l,b,a-l,b-t*.6,u,b-t,a+l,b-t*.6,a+l,b);
   poly('#ff8d21',a-l,b-t*.6,u,b-t,a,b-t*.44,a,b-1);
   poly('#fff673',a-l,b-t*.6,u,b-t,a+l,b-t*.6,a,b-t*.47);
   rect(a-1,b-t*.5,2,t*.36,'#ffc335')
  }
 }
 function flag(x,y){
  rect(x-1,y-42,3,44,ink);rect(x,y-41,1,40,lit);
  poly(ink,x,y-40,x+30,y-36,x+19,y-26,x+25,y-19,x,y-23);
  poly('#a22e2b',x+1,y-38,x+27,y-35,x+16,y-26,x+22,y-21,x+1,y-25);
  poly(edge,x+6,y-31,x+10,y-35,x+14,y-30,x+10,y-27)
 }
 function plaque(x,y,title){
  if(!title)return;
  const w=title.length*11+18;
  rect(x-w/2,y-8,w,17,ink);rect(x-w/2+1,y-7,w-2,15,'#9c6033');
  rect(x-w/2+2,y-6,w-4,13,'#2c1a22');
  for(const d of [-1,1])rect(x+d*(w/2-4)-1,y,2,2,lit);
  c.fillStyle='#ffe199';c.font='bold 10px Microsoft YaHei,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(title,x,y+1)
 }
 function shingles(x,y,w,h,warehouse){
  const colors=warehouse?['#384059','#484962','#616175','#4a516a']:['#763637','#954737','#743438','#a7503b'];
  rect(x-2,y-2,w+4,h+4,ink);
  for(let j=0;j<h;j+=9)for(let i=(j%2?-7:0);i<w;i+=15){
   const a=x+Math.max(0,i),b=y+j,l=Math.min(i+15,w)-Math.max(0,i),n=Math.min(9,h-j);
   if(l<2||n<2)continue;
   rect(a,b,l-1,n-1,colors[Math.floor(noise(i,j)*3.99)]);
   rect(a,b+n-3,l-1,2,'#170f244c');
   rect(a,b,l-1,1,warehouse?'#8d8aa3':'#d1764f');
   if(l>8)rect(a+1,b+1,1,3,'#fed9ab43')
  }
  beam(x-3,y-5,w+6,7);beam(x-3,y+h-3,w+6,6)
 }
 function windowPane(x,y){
  rect(x-13,y-25,27,25,ink);rect(x-11,y-23,23,21,'#8f4536');
  for(const dx of [-9,2])for(const dy of [-20,-11]){
   rect(x+dx,y+dy,8,7,'#f89d33');rect(x+dx,y+dy+4,8,3,'#ffda6b')
  }
  rect(x-14,y-2,29,3,ink);rect(x-13,y-2,27,1,lit);glow(x,y-12,25,'#ff9b28',.2)
 }
 function doorway(x,y){
  rect(x-35,y-46,70,47,ink);
  rect(x-31,y-38,62,38,'#251522');
  for(let i=0;i<5;i++)rect(x-31,y-16+i*4,62,3,['#47252a','#5f3229','#8d502f','#af6937','#cf8948'][i]);
  for(const d of [-1,1]){
   beam(x+d*34-3,y-46,7,46);
   for(let i=0;i<3;i++)beam(x+d*(31-i*4)-2,y-39+i*2,5,40);
   lamp(x+d*41,y-25)
  }
  beam(x-42,y-46,84,8)
 }
 function gable(x,y,width){
  // Stepped hipped roof and a little copper-framed attic vent.
  const crown=Math.floor(width*.57);
  for(let i=0;i<crown;i++){
   const span=Math.floor((i+1)*width/crown),v=y-crown+i;
   rect(x-span-5,v,span*2+10,1,ink);
   rect(x-span-3,v,span*2+6,1,lit);
   if(span>2)rect(x-span+1,v,span*2-2,1,i%6===0?dark:pine)
  }
  beam(x-width-4,y,width*2+8,6);
  rect(x-9,y-10,18,11,ink);
  for(let i=0;i<3;i++)rect(x-7,y-8+i*3,14,2,lit)
 }
 function exterior(s,title){
  const store=s.tag==='warehouse',x=s.left-s.x,w=s.right-s.left,h=s.y-s.top,gate=s.entry-s.x;
  oval(0,1,w*.58,14,'#110b1880');rect(x-8,-h,w+16,h+6,'#120b16a1');
  stone(x-4,-20,w+8,23);boards(x,-58,w,47);
  for(let i=x;i<=-x;i+=w/4)beam(i-4,-60,8,52);
  beam(x-6,-13,w+12,6);
  for(const i of [x+33,-x-31])windowPane(i,-17);
  if(store)windowPane(65,-17);
  const ridge=-h-19;
  shingles(x-7,ridge,w+14,-ridge-52,store);
  for(const d of [-1,1]){
   const u=d*(-x-6);
   line(u,ridge+1,d*(-x-26),-55,'#1b142795',6);
   line(u,ridge,d*(-x-26),-55,'#aa7b64',2)
  }
  for(const u of [x-6,-x])beam(u,ridge,7,-ridge-51);
  if(store){
   for(const i of [x+45,-x-60]){
    rect(i-19,ridge+13,38,29,ink);rect(i-17,ridge+15,34,25,'#382637');
    for(let j=0;j<4;j++)rect(i-15,ridge+17+j*5,30,3,'#aa7751');
    beam(i-21,ridge+9,42,7)
   }
   const west=s.west-s.y;
   rect(x-12,west-26,25,52,ink);
   for(let i=0;i<6;i++)rect(x-15+i*4,west-22,3,44,['#d39751','#a66d39','#74422b','#603328','#3f2122','#301b25'][i]);
   for(const j of [west-27,west+21]){
    beam(x-18,j,35,7);lamp(x-16,j)
   }
   // A lit cut in the western eave marks the freight door even with the roof on.
   for(const d of [-1,1])line(x-29,west+d*6,x-21,west,'#ffd176',3)
  }else{
   stone(x+22,ridge-20,19,35);beam(x+19,ridge-21,25,6)
  }
  doorway(gate,0);gable(gate,-59,store?52:36);plaque(gate,-53,title);
  for(const d of [-1,1])line(gate+d*6,10,gate,5,'#ffdc82',2)
 }
 function interior(s){
  const left=s.left-s.x,right=s.right-s.x,back=s.top-s.y;
  stone(left-7,back-36,right-left+14,42);
  beam(left-8,back-40,right-left+16,7);
  for(let i=left;i<=right;i+=(right-left)/4)beam(i-3,back-36,7,40);
  for(const x of [left+14,right-14])lamp(x,back-20);
  const side=(x,y,h)=>{
   rect(x-7,y-4,15,h+8,ink);rect(x-6,y-4,13,h+7,'#5b4450');
   beam(x-4,y-4,9,h+8)
  };
  side(right,back,-back);
  if(s.tag==='warehouse'){
   const front=s.west-s.y,partition=s.partition-s.x,aisle=s.aisle-s.y;
   for(const [a,b] of [[left,front],[partition,aisle]]){
    side(a,back,b-back-29);side(a,b+29,-b-29);
    for(const k of [-1,1]){beam(a-6,b+k*29-12,13,17);lamp(a,b+k*29-11)}
   }
   // Tool racks, ore bins and a foreman's desk in the second room.
   const rack=left+17;
   boards(rack,back-19,81,36);
   for(let j=0;j<3;j++)beam(rack,back-22+j*17,81,5);
   for(let j=0;j<4;j++)beam(rack+j*26,back-20,5,36);
   for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    const u=rack+9+j*26,v=back-15+i*17;
    for(let k=0;k<3;k++){
     rect(u+k*5,v+3,4,8,i?'#a59689':'#d4a667');
     rect(u+k*5,v+3,4,2,i?'#e8e1d8':'#ffe1a0')
    }
   }
   const desk=right-43,y=s.variant?back+17:-18;
   boards(desk-24,y-21,48,20,true);beam(desk-25,y-5,50,6);
   rect(desk-8,y-18,20,10,'#ffde99');rect(desk+2,y-18,1,10,brown);
   for(const a of [-6,4])for(let j=0;j<3;j++)rect(desk+a,y-16+j*2,6,1,lit);
   lamp(desk-18,y-16)
  }else{
   side(left,back,-back);
   const bed=s.variant?53:-53;
   rect(bed-15,back+14,30,52,ink);rect(bed-13,back+16,26,48,'#cb9466');
   rect(bed-11,back+17,22,10,'#ffe0a2');rect(bed-13,back+30,26,32,'#335465');
   rect(bed-12,back+30,24,4,'#709695');
   for(let k=0;k<4;k++)rect(bed-12,back+46+k*3,24,1,k===1?lit:'#709695');
   beam(bed-16,back+60,32,7);
   windowPane(0,back-4)
  }
 }
 function sill(s){
  const x=s.entry-s.x;
  for(const [a,b] of [[s.left-s.x,x-38],[x+38,s.right-s.x]]){
   stone(a-7,-9,b-a+14,14);beam(a-7,-12,b-a+14,6)
  }
 }
 function ground(mine){
  const {x,y}=mine.origin;
  local(x,y,1,()=>{
   for(let i=0;i<480;i++){
    const u=Math.floor(noise(i,0)*905)-452,v=Math.floor(noise(i,1)*435)-223;
    rect(u,v,3+i%7,2,i%3?'#e2a76d1b':'#0c08152c');rect(u-3,v+3,3,1,'#21141f66')
   }
   const rail=u=>u<210?-99-(u-125)*10/86:-109-(u-211)*26/98;
   boards(12,-112,74,35,true);
   beam(12,-80,74,6);beam(12,-111,7,35);
   for(let k=0;k<4;k++)rect(19+k*17,-79,8,3,edge);
   for(let i=34;i<=309;i+=11){
    const v=rail(i);
    rect(i-3,v-12,7,25,ink);rect(i-2,v-10,5,21,brown);rect(i-2,v-10,1,21,lit)
   }
   for(const d of [-8,8])for(let i=34;i<309;i++){
    const v=rail(i)+d;
    rect(i,v-2,1,5,ink);rect(i,v-1,1,2,steel);rect(i,v-1,1,1,'#e9c59b')
   }
   beam(32,-108,7,33);
   for(const d of [-1,1])line(309+d*8,-143,309+d*8,-125,steel,2);
   glow(0,-111,105,'#ff630a',.45,.75);glow(309,-135,69,'#ff7009',.25,.7)
  });
  for(const s of mine.structures){
   if(s.left===undefined)continue;
   boards(s.left,s.top,s.right-s.left,s.y-s.top,true);
   rect(s.left,s.top,s.right-s.left,10,'#1b101d73');
   if(s.tag==='home'){
    rect(s.x-24,s.y-68,48,51,'#451d22');
    rect(s.x-22,s.y-66,44,47,'#a56c48');
    rect(s.x-20,s.y-64,40,43,'#792832');
    for(let i=0;i<8;i++)rect(s.x-20+i*5,s.y-22,3,5,lit)
   }
   for(let j=0;j<4;j++)beam(s.entry-30-j*2,s.y-2+j*5,60+j*4,6)
  }
 }
 function forge(){
  // Riveted stack and stepped firebrick furnace with an arched mouth.
  stone(-19,-128,38,65);
  for(const v of [-130,-120,-100,-81]){
   rect(-22,v,44,7,ink);rect(-20,v+1,40,4,'#645060');
   rect(-20,v+1,40,1,'#d7a979');rect(-16,v+2,8,2,'#9b7b7b');
   for(let u=-15;u<=15;u+=10)rect(u,v+2,2,2,gold)
  }
  oval(0,-130,22,5,ink);oval(0,-130,18,3,'#ae5135');oval(0,-130,16,2,'#331929');
  for(let j=0;j<6;j++){
   const w=24+j*5;
   stone(-w,-84+j*8,2*w,9)
  }
  stone(-48,-43,96,43);stone(-54,-14,108,16);
  for(const v of [-46,-22]){
   rect(-50,v,100,7,ink);rect(-48,v+1,96,4,steel);
   rect(-45,v+2,90,3,'#573237');rect(-35,v+3,69,1,'#d07737')
  }
  for(const d of [-1,1]){
   beam(d*42-4,-58,8,52);
   rect(d*42-4,-56,8,48,'#19172763');
   for(let i=0;i<3;i++)rect(d*42-1,-47+16*i,3,3,edge)
  }
  for(const [r,col] of [[35,ink],[32,'#ac5133'],[29,'#492332'],[26,'#ff7b18'],[22,'#d9360b']]){
   oval(0,-23,r,r,col);rect(-r,-23,r*2,22,col)
  }
  for(let i=0;i<=12;i++){
   const a=i*Math.PI/12;
   line(Math.cos(a)*27,-23-Math.sin(a)*27,Math.cos(a)*33,-23-Math.sin(a)*33,ink,2)
  }
  oval(0,-18,21,18,'#ffae15');oval(0,-14,19,12,'#fff78a');
  rect(-32,-7,64,10,ink);rect(-29,-5,58,5,'#c8490a');
  rect(-22,-5,44,3,'#ffe863');
  glow(0,-20,70,'#ff5309',.58);
  box(-62,-4);barrel(58,-5)
 }
 function pit(){
  for(let i=-3;i<=3;i++){
   const x=i*22,y=Math.abs(i)*10-87;
   poly(ink,x-18,-3,x-19,y+12,x,y-1,x+16,y+7,x+20,-3);
   poly('#493347',x-16,-6,x-17,y+14,x,y+1,x+14,y+9,x+16,-6);
   poly('#95624c',x-17,y+14,x,y+1,x+14,y+9,x-1,y+20);
   poly('#705064',x-17,y+14,x-1,y+20,x+3,-9,x-13,-6)
  }
  for(const d of [-1,1]){ore(d*53,-11,26);ore(d*35,-46,31)}
  oval(0,-28,30,28,ink);rect(-30,-28,60,29,ink);
  for(let j=0;j<3;j++){
   const w=33-j*9,y=-61+j*11;
   beam(-w,y,w*2,9);
   for(const d of [-1,1]){
    beam(d*(w-5)-4,y,8,-y-4*j);
    line(d*(w-4),y+22,d*(w-23),y+4,ink,8);
    line(d*(w-4),y+22,d*(w-23),y+4,brown,5)
   }
   if(j<2)rect(-w+9,y+10,2*w-18,-y-10,'#090916c5')
  }
  for(const d of [-1,1]){
   lamp(29*d,-26);
   line(8*d,0,4*d,-22,steel,2)
  }
  beam(-41,-63,82,7);glow(0,-15,25,'#ff7712',.26)
 }
 function watch(){
  for(let i=0;i<2;i++){
   const y=-21-i*22;
   for(let d of [-1,1]){
    line(-16*d,y,16*d,y+20,ink,6);line(-16*d,y,16*d,y+20,brown,4)
   }
  }
  for(let x of [-20,12]){beam(x,-71,8,70);stone(x-4,-11,16,13)}
  beam(-27,-46,54,10);boards(-24,-61,48,16);beam(-29,-63,58,6);
  for(let i of [-23,-3,18])beam(i,-85,6,39);
  lamp(10,-70);flag(0,-92);
  for(let j=0;j<5;j++){
   const w=7+j*6;
   rect(-w,-105+j*5,w*2,7,ink);rect(1-w,-104+j*5,w*2-2,4,'#9e4136');
   rect(1-w,-104+j*5,w,1,lit)
  }
  beam(-34,-80,68,6);
  rect(-10,-55,21,27,ink);rect(-8,-54,17,24,'#a4282b');
  poly(edge,-5,-45,0,-51,6,-45,0,-37);poly('#8b2428',-3,-45,0,-48,3,-45,0,-41);
  lamp(-17,-20)
 }
 function shed(variant){
  for(const x of [-34,-10,14,32])beam(x,-44,7,43);
  boards(-35,-30,70,14);beam(-43,-39,86,8);
  for(let i=-4;i<=4;i++){
   if(i===1||variant&&i===-2)continue;
   const y=-52+(4-Math.abs(i))*-2;
   beam(i*9-4,y,9,22+Math.floor(noise(i,y)*9))
  }
  for(const [a,b] of [[-27,-4],[18,-13],[10,-6]]){
   line(a,b,a+33,b-19,ink,8);line(a,b,a+33,b-19,brown,5);
   line(a,b-2,a+33,b-21,lit)
  }
  barrel(-38,-2)
 }
 function landmark(s,title){
  const tag=s.tag;
  oval(0,0,tag==='forge'||tag==='pit'?70:39,9,'#10091aa8');
  if(tag==='forge')forge();
  if(tag==='pit')pit();
  if(tag==='watch')watch();
  if(tag==='shed')shed(s.variant);
  if(tag==='ore'){ore(0,0,35);ore(14,2,21);ore(-19,-1,18)}
  if(tag==='well'){
   stone(-16,-15,32,17);oval(0,-15,18,6,ink);oval(0,-15,16,5,'#a67560');oval(0,-15,12,3,'#387e87');
   for(let x of [-18,13])beam(x,-40,6,33);
   beam(-20,-28,40,5);rect(0,-24,1,10,lit);shingles(-23,-42,46,10,false)
  }
  if(tag==='cart'){
   for(let d of [-1,1]){oval(d*12,0,6,6,ink);oval(d*12,0,4,4,steel);oval(d*12,0,2,2,dark)}
   ore(0,-14,22);boards(-18,-19,36,16);
   for(let x of [-18,-3,13]){rect(x,-19,5,16,ink);rect(x+1,-18,3,14,steel)}
   rect(-21,-20,42,3,steel);rect(-21,-21,42,1,cream)
  }
  if(tag==='crane'){
   stone(-15,-11,30,14);beam(-7,-68,14,59);
   line(-42,-47,1,-15,ink,10);line(-42,-47,1,-15,brown,6);
   beam(-55,-54,69,9);
   for(let i=0;i<3;i++)line(-49+i*3,-45,-49+i*3,-13,i===1?lit:ink,2);
   ring(-46,-10,4,5,steel,0,Math.PI*1.6,2);oval(-45,-50,9,9,ink);oval(-45,-50,6,6,brown);oval(-45,-50,3,3,lit)
  }
  const plaqueAt={forge:[0,-69],pit:[0,-72],watch:[0,-87],shed:[0,-58]}[tag];
  if(plaqueAt)plaque(...plaqueAt,title)
 }
 return {exterior,interior,sill,ground,landmark}
})();
function exMineGround(mine){exMineArt.ground(mine)}
function exMineProps(mine){
 const titles=exCfg('map').mine?.titles||{},out=[];
 for(const s of mine.structures){
  const build=(layer,y,w,h)=>{
   const cv=surface(w,h);
   drawTo(cv,()=>{
    c.translate(w/2,h-24);exMineArt[layer](s,titles[s.tag])
   });
   out.push({kind:'mine',prop:true,x:s.x,y,base:s.y,layer,tag:s.tag,cv})
  };
  if(s.left===undefined)build('landmark',s.y,196,186);
  else{
   const w=s.right-s.left+100,h=s.y-s.top+80;
   build('interior',s.top,w,h);
   build('sill',s.y,w,48);
   build('exterior',s.y,w,h)
  }
 }
 return out
}
function exMineDraw(o,mine){
 const room=exMineInside(mine,p.x,p.y);
 if(o.layer==='exterior'&&room===o.tag)return;
 if((o.layer==='interior'||o.layer==='sill')&&room!==o.tag)return;
 const x=o.x,y=o.base;
 c.save();
 if(o.layer==='exterior'&&p.y<y&&p.y>y-o.cv.height+47&&Math.abs(p.x-x)<o.cv.width/2-46)c.globalAlpha*=.42;
 if(o.layer==='landmark'&&p.y<y&&p.y>y-125&&Math.abs(p.x-x)<62)c.globalAlpha*=.4;
 c.drawImage(o.cv,x-o.cv.width/2,y-o.cv.height+24);
 if(o.tag==='forge'){
  flame(x,y-8,13,x);
  for(let i=0;i<9;i++){
   const v=(t*.6+i/9)%1;
   c.save();c.globalAlpha*=.54*(1-v);
   oval(x+27*v+5*Math.sin(t+i),y-136-v*55,7+10*v,6+8*v,'#8d7080');
   c.restore()
  }
 }
 c.restore()
}
