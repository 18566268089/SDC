'use strict';
// M1: Distinct pixel silhouettes, offscreen sprite cache, 3 states (closed/open/empty),
// locked chain overlay and value micro-halos for all 11 expedition container archetypes.

const exContainerArt=(()=>{
 const cache=new Map();

 function resolveKind(o){
  if(o.exVault)return 'vault';
  const p=o.exSearch?.purpose;
  if(p==='locked'){
   // Locked containers keep a rich chest/military/magic silhouette when tied to a zone,
   // or fall back to treasure chest + heavy chains.
   const z=o.exSearch?.zone;
   if(z===1||z===5)return 'military';
   if(z===4)return 'magic';
   if(z===2||z===8)return 'production';
   return 'treasure'
  }
  if(p&&['military','medical','magic','production','living','treasure','key','cargo','cursed','loose'].includes(p))return p;
  if(o.kind==='cursed')return 'cursed';
  // Legacy non-expedition chests: differentiate by size (3=living, 4=military, 5=treasure)
  return o.size>=5?'treasure':o.size===4?'military':'living'
 }

 function haloColor(o,kind){
  if(kind==='vault')return '#9ffff1';
  if(kind==='treasure')return '#ffd05c';
  if(kind==='cursed')return '#c578ff';
  if(kind==='medical')return '#7ff2c2';
  if(kind==='magic')return '#94c8ff';
  if(kind==='key')return '#ffe88a';
  if(kind==='cargo')return '#ff9e74';
  if(o.rich||o.size>=5)return '#7ce8ff';
  return '#e6a862'
 }

 function drawLockOverlay(openSafe){
  if(openSafe)return;
  // Crossed iron chains + golden padlock that never obscures the silhouette
  line(-12,-18,12,-4,ink,4);line(12,-18,-12,-4,ink,4);
  line(-11,-17,11,-5,'#8994a8',2);line(11,-17,-11,-5,'#8994a8',2);
  ring(0,-15,4,5,cream,0,TAU,2);
  rect(-6,-13,12,9,ink);rect(-5,-12,10,7,'#e6b84c');
  rect(-4,-11,8,2,'#fff2b2');rect(-1,-10,2,4,ink)
 }

 function drawBody(kind,state,locked){
  const empty=state==='empty',open=state==='open'||empty;
  const dim=empty?1:0;

  if(kind==='loose'){
   // Bulging rope-tied leather satchel with protruding vial/scroll; flat pouch when empty
   if(empty){
    oval(0,-2,11,4,ink);oval(0,-2,9,3,'#4a3b34');rect(-5,-3,10,1,'#6b574c');
    return
   }
   oval(0,-7,12,8,ink);oval(0,-7,10,6,'#8a5d3b');oval(-2,-9,6,3,'#be8a58');
   rect(-3,-14,6,4,ink);rect(-2,-13,4,3,'#b8824e');
   rect(-6,-10,12,2,'#e2b96c'); // rope tie
   // Protruding potion cork / scroll corner
   rect(5,-14,4,6,ink);rect(6,-13,2,4,'#7ce8ff');rect(6,-14,2,1,'#ffe9b3');
   rect(-9,-12,4,5,ink);rect(-8,-11,2,3,'#f4dfb8');
   return
  }

  if(kind==='military'){
   // Wide flat iron-bound munitions/armory crate (40x18)
   const top=open?-22:-18;
   const body=empty?'#323b37':'#3b5244',hi=empty?'#4e5a54':'#5b7c66',trim=empty?'#565c63':'#889bb0';
   rect(-20,top,40,19,ink);
   rect(-18,top+2,36,15,body);
   rect(-18,top+2,36,3,hi);
   // Diagonal steel bracing straps
   rect(-19,top,5,19,ink);rect(-18,top+1,3,17,trim);
   rect(14,top,5,19,ink);rect(15,top+1,3,17,trim);
   rect(-18,-10,36,3,ink);rect(-17,-9,34,1,trim);
   // Side carry handles
   rect(-22,-11,3,6,ink);rect(-21,-10,1,4,'#c99c58');
   rect(19,-11,3,6,ink);rect(20,-10,1,4,'#c99c58');
   if(open){
    rect(-14,top+2,28,6,ink);
    if(!empty){
     // Glint of steel weapon inside
     rect(-12,top+4,24,2,'#b8d4e8');rect(-9,top+3,6,1,white);rect(4,top+4,6,2,'#e6b458')
    }
   }else{
    // Crossed sword-and-shield bronze emblem on front
    rect(-5,-14,10,9,ink);rect(-4,-13,8,7,'#b57e42');
    rect(-1,-13,2,7,'#ffe49e');rect(-3,-10,6,2,'#ffe49e')
   }
  }else if(kind==='medical'){
   // Tall narrow apothecary/medical cabinet (24x34)
   const body=empty?'#636e6d':'#d5e6e2',side=empty?'#465252':'#8eb5ad',trim=empty?'#3a4645':'#3a7d68';
   rect(-12,-34,24,35,ink);
   rect(-10,-32,20,31,body);
   rect(-10,-32,20,4,trim);rect(-10,-4,20,3,side);
   // Bottles sitting on cabinet top
   if(!empty){
    rect(-8,-39,4,6,ink);rect(-7,-38,2,4,'#ff6675');
    rect(4,-38,4,5,ink);rect(5,-37,2,3,'#78f0d0')
   }
   if(open){
    // Opened cabinet doors & shelves
    rect(-16,-29,6,24,ink);rect(-15,-28,4,22,side);
    rect(10,-29,6,24,ink);rect(11,-28,4,22,side);
    rect(-9,-28,18,23,'#1a2426');
    for(const y of [-21,-13])rect(-9,y,18,2,side);
    if(!empty){
     rect(-6,-26,3,5,'#ff6370');rect(-1,-25,3,4,'#78f5c8');rect(4,-26,3,5,'#ffe27a');
     rect(-5,-18,4,5,'#8be3ff');rect(2,-17,4,4,'#ff8278')
    }
   }else{
    // Double door seam + bold medical cross
    rect(-1,-28,2,24,side);
    rect(-2,-24,4,12,ink);rect(-6,-20,12,4,ink);
    rect(-1,-23,2,10,'#e8465a');rect(-5,-19,10,2,'#e8465a');
    rect(-1,-23,1,3,'#ffb3bc')
   }
  }else if(kind==='magic'){
   // Mid-wide arcane carved bookcase / star cabinet (28x32)
   const wood=empty?'#2d243b':'#3c285e',trim=empty?'#5e536e':'#c49a52',glowCol=empty?'#4c465c':'#74e8ff';
   rect(-14,-32,28,33,ink);
   rect(-12,-30,24,29,wood);
   // Ornate pointed pediment crown
   poly(ink,-15,-30,0,-39,15,-30);
   poly(empty?'#3b314a':'#563980',-12,-31,0,-36,12,-31);
   // Trim borders
   rect(-13,-31,26,2,trim);rect(-13,-3,26,2,trim);
   // Floating arcane crystal/orb at top
   poly(ink,-4,-37,0,-43,4,-37,0,-31);
   poly(glowCol,-2,-37,0,-41,2,-37,0,-33);
   if(open){
    rect(-10,-27,20,23,'#160f26');
    for(const y of [-19,-11])rect(-10,y,20,2,trim);
    if(!empty){
     // Glowing scrolls & tomes
     for(let i=0;i<4;i++)rect(-8+i*5,-25,3,6,['#74e8ff','#d68cff','#ffe082','#8cf5c8'][i]);
     for(let i=0;i<3;i++)rect(-7+i*6,-17,4,6,['#b27cff','#74e8ff','#ffb56b'][i])
    }
   }else{
    // Book spines + golden star sigil
    for(let i=0;i<5;i++)rect(-10+i*4,-26,3,8,empty?'#4a4158':['#6b479e','#3e6ca8','#a84d6f','#c98c44','#4a8c7c'][i]);
    rect(-10,-17,20,2,trim);
    poly(glowCol,0,-14,4,-10,0,-6,-4,-10);
    rect(-1,-11,2,2,white)
   }
  }else if(kind==='production'){
   // Heavy timber & iron-hoop workshop supply box (32x24) with pickaxe/ingot silhouette
   const wood=empty?'#4a3b32':'#7a4c2e',hi=empty?'#5e4d42':'#ab6f41',ironC=empty?'#454952':'#5b6475';
   rect(-16,-24,32,25,ink);
   rect(-14,-22,28,21,wood);
   for(let y=-20;y<=-6;y+=6)rect(-14,y,28,2,hi);
   // Heavy horizontal iron hoops + corner brackets
   rect(-16,-20,32,3,ironC);rect(-16,-8,32,3,ironC);
   rect(-15,-23,4,23,ironC);rect(11,-23,4,23,ironC);
   if(open){
    rect(-11,-23,22,7,ink);
    if(!empty){
     // Raw ore chunks & metal ingots peeking out
     rect(-9,-21,7,4,'#d99c52');rect(-1,-22,7,5,'#9fb2c7');rect(6,-20,4,3,'#cf78ff')
    }
   }else{
    rect(-13,-23,26,2,hi);
    // Leaning pickaxe / tool silhouette on right side
    line(12,-2,19,-23,ink,5);line(13,-3,18,-22,'#b8824c',2);
    line(12,-23,22,-19,ink,4);line(13,-22,21,-19,'#9eb0c4',2)
   }
  }else if(kind==='living'){
   // Warm walnut 3-drawer household dresser (26x30)
   const wood=empty?'#4d3b33':'#855136',hi=empty?'#634f46':'#b8794d',knob=empty?'#786c5c':'#ffd67a';
   rect(-13,-30,26,31,ink);
   rect(-11,-28,22,27,wood);
   rect(-14,-31,28,4,ink);rect(-13,-30,26,2,hi); // overhanging tabletop
   // Tabletop cloth & tiny candlestick when closed
   if(!empty){
    rect(-8,-30,10,3,'#d9c39e');
    rect(5,-36,3,6,ink);rect(6,-35,1,4,'#ffe496')
   }
   // Three drawers
   for(let j=0;j<3;j++){
    const dy=-25+j*8,pull=open&&j===0?3:0;
    rect(-10+pull,dy,20,7,ink);
    rect(-9+pull,dy+1,18,5,j===0&&open?'#24161a':wood);
    if(!(j===0&&open)){
     rect(-9+pull,dy+1,18,1,hi);
     rect(-2+pull,dy+3,4,2,knob)
    }else if(!empty){
     rect(-6+pull,dy+2,12,3,'#d6b274')
    }
   }
  }else if(kind==='treasure'){
   // Ornate crimson-velvet & gilded domed treasure coffer (34x25)
   const vel=empty?'#40232c':'#781d33',gld=empty?'#7d6b47':'#ebb94b',gHi=empty?'#9e8c68':'#fff0a6';
   // Domed arched lid
   if(open){
    poly(ink,-17,-20,-15,-30,-8,-33,8,-33,15,-30,17,-20);
    poly(vel,-15,-21,-13,-28,-7,-31,7,-31,13,-28,15,-21);
    rect(-14,-21,28,8,ink);
    if(!empty){
     oval(0,-16,11,4,'#ffcf4d');oval(-4,-17,4,2,white);oval(5,-16,3,2,'#ff5e78')
    }
   }else{
    poly(ink,-17,-14,-16,-24,-9,-28,9,-28,16,-24,17,-14);
    poly(vel,-15,-15,-14,-22,-8,-26,8,-26,14,-22,15,-15);
    rect(-9,-26,18,2,gHi)
   }
   rect(-17,-15,34,16,ink);rect(-15,-13,30,12,vel);
   // Gilded vertical straps & trim
   for(const x of [-14,10]){rect(x,-24,4,24,gld);rect(x+1,-23,1,20,gHi)}
   rect(-16,-15,32,3,gld);rect(-15,-15,30,1,gHi);
   // Jeweled clasp
   rect(-4,-16,8,8,ink);rect(-3,-15,6,6,gld);rect(-1,-13,2,2,empty?'#594a52':'#62f5ff')
  }else if(kind==='vault'){
   // Heavy cast-iron combination safe (34x32) with dial wheel & cyan rune seal
   const steelC=empty?'#28303b':'#2d4154',hi=empty?'#46515e':'#597994',rim=empty?'#5a6673':'#8ccae0';
   rect(-17,-32,34,33,ink);
   rect(-15,-30,30,29,steelC);
   rect(-15,-30,30,3,hi);rect(-15,-30,3,29,hi);
   // Reinforced corners + rivets
   for(const [rx,ry] of [[-14,-29],[11,-29],[-14,-5],[11,-5]])rect(rx,ry,3,3,rim);
   if(open){
    // Thick door swung open to the right revealing golden vault glow
    rect(-12,-26,24,22,'#10151f');
    if(!empty){
     rect(-10,-23,20,17,'#3d2b14');
     oval(0,-14,9,6,'#ffcf54');rect(-5,-16,10,4,'#fff4b8')
    }
    rect(13,-28,9,26,ink);rect(14,-27,7,24,hi);rect(16,-17,3,6,rim)
   }else{
    // Recessed safe door + circular mechanical dial wheel
    rect(-12,-26,24,22,ink);rect(-11,-25,22,20,'#213142');
    ring(0,-15,7,7,rim,0,TAU,2);
    oval(0,-15,4,4,ink);oval(0,-15,2,2,cream);
    for(const [dx,dy] of [[0,-5],[5,0],[0,5],[-5,0]])rect(dx-1,-15+dy-1,2,2,white);
    // Cyan vault seal diamond on top
    poly(ink,-5,-34,0,-40,5,-34,0,-28);
    poly('#9ffff1',-3,-34,0,-38,3,-34,0,-30)
   }
  }else if(kind==='key'){
   // Compact dark-copper key strongbox (22x18) with prominent golden key relief
   const base=empty?'#3b322e':'#523b2c',trim=empty?'#786a52':'#e3b554';
   const top=open?-21:-18;
   rect(-11,top,22,19,ink);rect(-9,top+2,18,15,base);
   rect(-10,top+1,20,2,trim);rect(-10,-3,20,2,trim);
   if(open){
    rect(-7,top+3,14,6,ink);
    if(!empty)rect(-5,top+5,10,2,'#ffe985')
   }else{
    // Prominent golden key emblem across the front
    ring(-4,-9,3,3,trim,0,TAU,2);
    rect(-1,-10,8,2,trim);rect(3,-8,2,3,trim);rect(6,-8,2,2,trim)
   }
  }else if(kind==='cargo'){
   // Wax-sealed rope-bound courier crate (30x22)
   const wood=empty?'#59493b':'#946840',hi=empty?'#705d4d':'#c7945e',rope=empty?'#6e6250':'#e3c68f';
   const top=open?-25:-22;
   rect(-15,top,30,23,ink);rect(-13,top+2,26,19,wood);
   rect(-13,top+2,26,2,hi);
   // Crossed hemp ropes
   rect(-2,top+1,4,21,rope);rect(-14,-12,28,3,rope);
   // Crimson wax seal at center + mini pennant flag
   if(!empty){
    oval(0,-11,4,4,ink);oval(0,-11,3,3,'#d93848');dot(-1,-12,'#ff9ca6');
    rect(11,top-9,2,10,ink);poly('#d93848',13,top-9,20,top-6,13,top-3)
   }
   if(open){
    rect(-11,top+2,22,5,ink);
    if(!empty)rect(-8,top+3,16,3,'#f0d8a8')
   }
  }else if(kind==='cursed'){
   // Spiked obsidian altar coffer (34x25) with purple-crimson glowing cracks
   const obs=empty?'#262030':'#281638',glowC=empty?'#52485e':'#c578ff',coreC=empty?'#52485e':'#ff4d6d';
   const top=open?-28:-23;
   rect(-17,top,34,open?29:24,ink);rect(-15,top+2,30,open?25:20,obs);
   // Spiked corners
   poly(ink,-19,top+1,-15,top-6,-11,top+1);poly(ink,11,top+1,15,top-6,19,top+1);
   if(open){
    rect(-13,top+3,26,8,'#11091a');
    if(!empty){oval(0,top+7,9,3,glowC);rect(-4,top+6,8,2,coreC)}
    rect(-15,-14,30,3,glowC)
   }else{
    rect(-15,-14,30,3,glowC);
    line(-14,-20,14,-1,ink,3);line(14,-20,-14,-1,ink,3);
    line(-13,-19,13,-2,glowC,1.5);line(13,-19,-13,-2,glowC,1.5);
    rect(-4,-15,8,8,ink);rect(-3,-14,6,6,coreC);
    if(!empty)rect(-1,-12,2,2,white)
   }
  }

  if(locked&&!empty)drawLockOverlay(kind==='vault'&&open);
  if(dim){
   // Slight cool desaturation wash for empty containers so they are unmistakable
   c.fillStyle='#0c0a1444';c.fillRect(-24,-44,48,46)
  }
 }

 function spriteFor(kind,state,locked){
  const key=kind+':'+state+':'+(locked?1:0);
  let cv=cache.get(key);
  if(cv)return cv;
  cv=surface(64,64);
  drawTo(cv,()=>{c.translate(32,52);drawBody(kind,state,locked)});
  cache.set(key,cv);
  return cv
 }

 function draw(o){
  const kind=resolveKind(o);
  const used=o.searched&&o.items.length===0&&!(o.exVault?.other&&o.exVault.other.items.length>0);
  const lidOpen=o.searched||exSearchState===o||o.revealed>0||(o.exVault&&exVaultLock(o)?.opened);
  const state=used?'empty':lidOpen?'open':'closed';
  const locked=!!(o.exSearch?.locked||(o.exVault&&!exVaultLock(o)?.opened));
  const halo=used?'#5b5358':haloColor(o,kind);

  local(o.x,o.y,1,()=>{
   const shadowRx=kind==='military'?24:kind==='medical'||kind==='key'||kind==='loose'?16:21;
   oval(0,1,shadowRx,6,'#090716af');
   if(!used){
    const pulse=state==='open'?.18+.05*sin(t*2.4):.34+.09*sin(t*3);
    glow(0,-12,state==='open'?26:36,halo,pulse);
    ring(0,0,shadowRx-2,6,halo+(state==='open'?'55':'88'))
   }
   const sp=spriteFor(kind,state,locked);
   c.drawImage(sp,-32,-52);
   if(!used&&state!=='open'){
    const topY=kind==='medical'||kind==='magic'||kind==='vault'?-38:kind==='living'?-34:-27;
    glint(kind==='military'?13:8,topY+4,2+1.2*sin(t*4),halo);
    for(let i=0;i<3;i++){
     const m=(t*.48+i/3)%1;
     rect(riStatic(i,o.x),topY-m*16,1,2,halo)
    }
    const h=round(topY-7+sin(t*3)*1.5);
    const sz=kind==='vault'||kind==='treasure'?6:4;
    poly(ink,-sz-1,h,0,h-sz-1,sz+1,h,0,h+sz+1);
    poly(halo,-sz+1,h,0,h-sz+1,sz-1,h,0,h+sz-1)
   }
  })
 }

 return {draw,resolveKind,spriteFor,haloColor}
})();

function exContainerDraw(o){return exContainerArt.draw(o)}
