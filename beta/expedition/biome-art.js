'use strict';
// M3: Three-layer outdoor ecology (9-zone baked ground decals, deterministic
// off-road POI clusters with offscreen sprite cache, viewport ambient particle
// pool, and smooth indoor focus vignette). Never mutates serialized exMap.
const exBiomeArt=(()=>{
 const clusterCache=new Map();
 const state={
  decals:Array(9).fill(0),
  clusters:[],
  particles:[],
  activeParticles:0,
  indoorFocus:0,
  insideRoom:'',
  vigCache:null
 };
 const zoneTint=['#a8dcff','#ff9468','#ff7a2e','#8ee0a4','#97c8ff','#dfb472','#7ef0b5','#ffcb66','#d996ff'];

 function drawDecal(kind,x,y,rng){
  const flip=rng(2)>0?1:-1;
  switch(kind){
   case 'snow':
    oval(x,y,14+rng(8),6+rng(3),'#cde6f744');
    oval(x+flip*5,y-1,8+rng(4),3,'#e8f7ff52');
    for(let i=-1;i<=1;i++)rect(x+i*5,y+2+i,3,1,'#3a525e66');
    break;
   case 'stone':
    for(let i=0;i<3;i++){
     const u=x+(i-1)*9+rng(3),v=y+(i%2)*4-2;
     rect(u-4,v-2,8,4,'#1a172466');rect(u-3,v-1,6,2,'#6e687977');rect(u-3,v-1,6,1,'#a79fb055')
    }
    break;
   case 'slag':
    oval(x,y,13+rng(6),5+rng(3),'#1c11187a');
    oval(x+2,y,7,2.5,'#4a231c88');
    rect(x-4,y-1,7,1,'#ff6a2277');rect(x+1,y+1,3,1,'#ffab4088');
    break;
   case 'grave':
    rect(x-11,y-4,22,8,'#1b212655');rect(x-10,y-3,20,6,'#4d575a58');
    line(x-5,y-2,x+4,y+2,'#191e2388',1);oval(x+flip*8,y+2,4,2,'#6aa1754c');
    break;
   case 'star':
    ring(x,y,11+rng(4),5+rng(2),'#88b8ff38',0,TAU,1);
    oval(x,y,4,2,'#d5e8ff44');
    for(let i=0;i<3;i++)dot(x+rng(12),y+rng(5),'#ffe59980');
    break;
   case 'sand':
    for(let i=-1;i<=1;i++){
     const u=x+i*8,v=y+i*2;
     line(u-6,v,u+6,v+1,'#c79e6440',2);line(u-5,v+2,u+5,v+2,'#36241d42',1)
    }
    break;
   case 'marsh':
    oval(x,y,14+rng(5),6+rng(2),'#18352f66');oval(x-2,y-1,8,3,'#3c755755');
    dot(x+flip*6,y-2,'#89ffbc99');dot(x-flip*4,y+2,'#b8ff8a77');
    break;
   case 'carpet':
    rect(x-12,y-4,24,8,'#5e1a2e55');rect(x-10,y-3,20,6,'#8c243d4c');
    rect(x-10,y-3,20,1,'#e6b65566');rect(x-10,y+2,20,1,'#e6b65566');
    break;
   case 'crystal':
    line(x-9,y+2,x+9,y-2,'#9b59e644',2);line(x-5,y-3,x+6,y+3,'#d79eff38',1);
    dot(x,y,'#f5ccff88');dot(x+flip*5,y-1,'#a76eff88');
    break;
  }
 }

 function groundPaint(m){
  state.decals=Array(9).fill(0);
  if(!m||m.form==='dungeon')return;
  const cfg=exCfg('map')?.biomeScenery;
  if(!cfg)return;
  const rng=exRiverStream(m.seed,910);
  const mw=exMapW(m),mMaxY=exMapMaxY(m);
  const stepX=66,stepY=52;
  const insideAny=(x,y)=>m.plots?.structures?.some(s=>s.style!=='annex'&&s.style!=='micro'&&x>=s.left-12&&x<=s.right+12&&y>=s.top-12&&y<=s.y+26);
  for(let y=MINY+18;y<mMaxY-16;y+=stepY){
   for(let x=42;x<mw-42;x+=stepX){
    const px=x+rng(22),py=y+rng(16);
    if(px<26||px>mw-26||py<MINY+8||py>mMaxY-8)continue;
    if(tileAt(px,py)!==LAND||exTrialRoad(px,py)||insideAny(px,py))continue;
    if(rng(100)<-24)continue;
    const z=zoneAt(px,py),kind=cfg.decals[z]||'stone';
    drawDecal(kind,px,py,rng);
    state.decals[z]++
   }
  }
  // Organic roadside edge pebbles & tufts along route roads
  for(const seg of (route?.all||[])){
   const pts=seg.samples||[];
   const stride=seg.mode==='spine'?5:7;
   for(let i=2;i<pts.length-2;i+=stride){
    const a=pts[i],d=rng(2)>0?1:-1,off=(seg.mode==='spine'?34:22)+Math.abs(rng(12));
    const px=a.x+rng(12),py=a.y+d*off;
    if(px<24||px>mw-24||py<MINY+6||py>mMaxY-6)continue;
    if(tileAt(px,py)!==LAND||exTrialRoad(px,py)||insideAny(px,py))continue;
    rect(px-3,py-1,5,3,'#231b2b77');rect(px-2,py-1,3,1,'#a99a8e88');
    if(i%2===0){rect(px+4,py-3,2,4,'#38513c88');rect(px+5,py-4,1,2,'#82a16799')}
   }
  }
 }

 function renderClusterSprite(z,variant){
  const key=z+':'+variant;
  if(clusterCache.has(key))return clusterCache.get(key);
  const w=96,h=80,cv=surface(w,h);
  drawTo(cv,()=>{
   c.translate(w/2,h-14);
   oval(0,2,28,8,'#100b1b88');
   switch(z){
    case 0: // 霜木松林
     if(variant===0){
      // Firewood stack + stump + frost lantern
      for(let j=0;j<2;j++)for(let i=-2;i<=1;i++){
       rect(-18+i*7,-8-j*6,6,6,ink);rect(-17+i*7,-7-j*6,4,4,'#875338');dot(-16+i*7,-6-j*6,'#d8ecfa')
      }
      rect(10,-12,12,12,ink);rect(11,-11,10,10,'#7c4a34');oval(16,-11,6,3,'#cfa277');
      line(17,-12,23,-23,'#a9b7c4',2);
      rect(-26,-24,3,24,ink);rect(-28,-26,7,6,'#9ee4ff');glow(-25,-23,14,'#9ee4ff',.38)
     }else{
      // Frozen pine trio + hunter snare stones
      for(const [dx,sc] of [[-14,.72],[4,1],[18,.68]]){
       rect(dx-2,-10*sc,4,10*sc,'#4e312c');
       for(let k=0;k<3;k++){
        const ty=-10*sc-k*10*sc,tw=(13-k*3)*sc;
        poly(ink,dx-tw,ty,dx,ty-14*sc,dx+tw,ty);
        poly('#2b4a4a',dx-tw+1,ty-1,dx,ty-12*sc,dx+tw-1,ty-1);
        poly('#d6efff',dx-tw*.6,ty-6*sc,dx,ty-12*sc,dx+tw*.5,ty-6*sc)
       }
      }
     }
     break;
    case 1: // 烬月城垣
     if(variant===0){
      // Shattered rampart + torn crimson pennant + spear rack
      for(let j=0;j<3;j++)brick(-22,-6-j*7,22-j*3,7,'#554b5e','#968899',ink);
      rect(6,-42,3,42,ink);rect(7,-41,1,40,'#c6935a');
      poly(ink,9,-40,29,-35,21,-28,25,-21,9,-24);
      poly('#9e2934',10,-39,26,-35,19,-28,23,-22,10,-25);
      line(-6,-2,2,-24,'#b9c5d6',2);line(-2,-2,6,-22,'#b9c5d6',2)
     }else{
      // Charred barricade + iron shield
      for(let i=-2;i<=2;i++)line(i*7,-2,i*7+5,-18,'#6c4334',3);
      rect(-18,-10,36,4,'#8f5c41');
      oval(14,-8,7,8,ink);oval(14,-8,5,6,'#677185');rect(13,-12,2,8,'#c8a05a')
     }
     break;
    case 2: // 赤焰矿坑
     if(variant===0){
      // Derailed ore cart + glowing slag heap + pickaxe
      rect(-20,-18,28,15,ink);rect(-18,-16,24,11,'#5e4347');rect(-18,-16,24,2,'#9c7974');
      for(const wx of [-14,2]){oval(wx,-2,5,5,ink);oval(wx,-2,3,3,'#888a99')}
      oval(14,-3,11,6,'#2d1a1e');oval(14,-4,6,3,'#ff6b1f');glow(14,-4,16,'#ff5e12',.42);
      line(-24,-2,-14,-22,'#a47348',2);line(-20,-22,-10,-19,'#aeb8c9',2)
     }else{
      // Timber pit-frame + coal sacks
      rect(-16,-34,4,34,ink);rect(12,-34,4,34,ink);rect(-19,-34,38,5,'#875338');
      for(const dx of [-8,2,10]){oval(dx,-6,7,6,ink);oval(dx,-6,5,4,'#382c36')}
      glow(0,-24,12,'#ff8c2e',.32)
     }
     break;
    case 3: // 幽影墓园
     if(variant===0){
      // Crooked headstone trio + iron fence + pale candle
      for(const [dx,ht] of [[-16,18],[0,26],[15,16]]){
       rect(dx-6,-ht,12,ht,ink);rect(dx-5,-ht+1,10,ht-2,'#5e646e');rect(dx-4,-ht+2,8,2,'#9aa2ad');
       rect(dx-1,-ht+5,2,7,'#383e47')
      }
      rect(-24,-10,48,2,'#343942');
      rect(22,-8,3,8,'#e8e6d1');glow(23,-10,12,'#96f0b0',.44)
     }else{
      // Stone slab + withered cypress
      rect(-20,-8,26,9,ink);rect(-18,-7,22,7,'#555c63');line(-15,-4,0,-2,'#262b30',2);
      rect(13,-34,4,34,'#3c323b');
      line(15,-28,4,-36,'#4d424c',2);line(15,-22,25,-30,'#4d424c',2);
      glow(15,-14,14,'#8ce6a2',.28)
     }
     break;
    case 4: // 星落遗庭
     if(variant===0){
      // Broken marble pillar + cracked sundial + star shard
      rect(-18,-30,12,30,ink);rect(-17,-29,10,28,'#7c849e');rect(-19,-32,14,4,'#b9c3de');
      oval(8,-6,11,5,ink);oval(8,-6,9,3,'#929cb8');line(8,-6,13,-18,'#e8be6b',2);
      poly('#8bd2ff',20,-2,24,-14,28,-2);glow(24,-8,14,'#7ac4ff',.42)
     }else{
      // Fallen astral arch + blue lantern
      ring(-2,-14,18,16,'#66708f',Math.PI,Math.PI*1.85,5);
      ring(-2,-14,18,16,'#b3c0de',Math.PI,Math.PI*1.8,2);
      rect(14,-24,3,24,'#4e536b');rect(12,-26,7,6,'#7ce3ff');glow(15,-23,16,'#6cc4ff',.45)
     }
     break;
    case 5: // 风蚀营地
     if(variant===0){
      // Supply crates + awning pole + campfire ring
      rect(-22,-16,16,16,ink);rect(-21,-15,14,14,'#8c5838');line(-20,-3,-8,-14,'#bd8858',2);
      rect(-6,-30,3,30,'#6e4332');poly('#c49866',-4,-29,16,-24,10,-15,-4,-20);
      oval(14,-2,10,4,'#4d403d');oval(14,-3,5,2,'#ff7f2a');glow(14,-4,14,'#ff8c2e',.35)
     }else{
      // Weathered signpost + desert scrub
      rect(-4,-32,4,32,ink);rect(-3,-31,2,30,'#9e6e48');
      rect(-16,-28,24,6,'#784f36');rect(-8,-20,22,6,'#69432d');
      for(const dx of [-16,12,18])oval(dx,-4,6,4,'#6d6b3e')
     }
     break;
    case 6: // 萤火沼泽
     if(variant===0){
      // Mossy plank + reed tuft + glowing mushrooms
      rect(-20,-4,28,6,ink);rect(-19,-3,26,4,'#6e503d');rect(-17,-3,10,2,'#508253');
      for(let i=-1;i<=1;i++)line(12+i*4,0,14+i*5,-20,'#4f8054',2);
      for(const [dx,r] of [[-12,5],[-5,4],[6,4]]){
       rect(dx-1,-6,2,6,'#c8d6bd');oval(dx,-7,r,3,'#58e09b');glow(dx,-7,10,'#72ffbd',.38)
      }
     }else{
      // Hollow willow stump + marsh lantern post
      rect(-14,-16,18,16,ink);rect(-12,-15,14,14,'#52463a');oval(-5,-15,8,4,'#382e29');
      rect(10,-28,3,28,'#4f3d32');rect(10,-27,10,2,'#6e533e');
      rect(17,-25,5,6,'#92ffb8');glow(19,-22,16,'#7ef0b5',.45)
     }
     break;
    case 7: // 丧钟王庭
     if(variant===0){
      // Shattered bronze bell fragment + tattered royal banner
      poly(ink,-20,0,-14,-18,2,-22,10,-4,8,0);
      poly('#a86e2e',-18,-2,-12,-16,1,-19,7,-4,5,-1);
      line(-10,-15,0,-16,'#ffe18c',2);
      rect(14,-40,3,40,'#544052');poly('#8a1e38',16,-39,30,-32,24,-22,16,-24)
     }else{
      // Carved stone plinth + golden braziers
      brick(-14,-16,28,16,'#5c475c','#9e8296',ink);
      brick(-10,-28,20,12,'#6e526b','#b896a4',ink);
      for(const dx of [-20,20]){
       rect(dx-3,-14,6,14,'#473545');oval(dx,-15,5,3,'#ffb845');glow(dx,-16,13,'#ffad33',.4)
      }
     }
     break;
    case 8: // 晶骸暗窟
     if(variant===0){
      // Twin violet crystal spires + mining lantern
      for(const [dx,ht,w2] of [[-10,30,6],[4,22,5],[14,14,4]]){
       poly(ink,dx-w2,0,dx-w2+1,-ht*.7,dx,-ht,dx+w2-1,-ht*.7,dx+w2,0);
       poly('#9c4ee6',dx-w2+1,-1,dx-w2+2,-ht*.68,dx,-ht+2,dx+w2-2,-ht*.68,dx+w2-1,-1);
       line(dx,-ht+3,dx-1,-ht*.4,'#f4d4ff',1)
      }
      glow(-2,-14,20,'#c978ff',.42);
      rect(-24,-10,6,9,'#3a3047');rect(-22,-8,2,5,'#ffcb6b')
     }else{
      // Glowing crystal fissure + stone cairn
      poly('#3c1859',-20,0,-6,-6,12,-4,22,0,8,4,-10,4);
      line(-14,-1,16,-1,'#e2a8ff',2);glow(0,-2,18,'#b566ff',.4);
      oval(14,-6,8,5,'#574a66');oval(14,-11,6,4,'#77688a');oval(14,-15,4,3,'#9e8eb3')
     }
     break;
   }
  });
  clusterCache.set(key,cv);
  return cv
 }

 function buildClusters(m){
  state.clusters=[];
  if(!m||m.form==='dungeon')return [];
  const cfg=exCfg('map')?.biomeScenery;
  if(!cfg)return [];
  const rng=exRiverStream(m.seed,930);
  const mw=exMapW(m),mMaxY=exMapMaxY(m);
  const [lo,hi]=cfg.clusterCounts[m.size]||[20,24];
  const target=lo+Math.floor((rng(32767)+32767)/65535*(hi-lo+1));
  const avoidRoad=cfg.avoidRoad||46,avoidBoss=cfg.avoidBoss||160,avoidSite=cfg.avoidSite||58;
  const roadPts=[];
  for(const seg of (route?.all||[])){
   const s=seg.samples||[];
   for(let i=0;i<s.length;i+=2)roadPts.push(s[i])
  }
  const bossAreas=(m.areas||[]).filter(a=>expedition.zones[a.z]?.[4]);
  const avoidPts=[...(m.entries||[]),...(m.exits||[]),...(m.sites||[]),...(m.special||[]),
   ...(m.scouts||[]),...(m.passes||[]),m.survey,m.mural,m.cargo,m.outpost,m.bonus].filter(Boolean);
  const plots=m.plots?.structures||[];
  const out=[];
  const maxTries=target*26;
  for(let attempt=0;attempt<maxTries&&out.length<target;attempt++){
   const x=46+Math.floor((rng(32767)+32767)/65535*(mw-92));
   const y=MINY+26+Math.floor((rng(32767)+32767)/65535*(mMaxY-MINY-52));
   if(tileAt(x,y)!==LAND||exTrialRoad(x,y))continue;
   const pt={x,y};
   if(roadPts.some(q=>Math.hypot(q.x-x,(q.y-y)/.63)<avoidRoad))continue;
   if(bossAreas.some(a=>Math.hypot(a.x-x,(a.y-y)/.63)<avoidBoss))continue;
   if(plots.some(s=>s.style==='annex'||s.style==='micro'
    ?Math.hypot(s.x-x,(s.y-y)/.63)<78
    :(x>=s.left-38&&x<=s.right+38&&y>=s.top-26&&y<=s.y+44)))continue;
   if(avoidPts.some(q=>Math.hypot(q.x-x,(q.y-y)/.63)<avoidSite))continue;
   if(out.some(q=>Math.hypot(q.x-x,(q.y-y)/.63)<96))continue;
   const z=zoneAt(x,y);
   const item={kind:'biomeCluster',prop:true,x,y,z,variant:(attempt+z)&1};
   out.push(item)
  }
  state.clusters=out;
  return out
 }

 function drawCluster(o){
  const cv=renderClusterSprite(o.z,o.variant);
  c.drawImage(cv,Math.round(o.x-cv.width/2),Math.round(o.y-cv.height+14))
 }

 function stepParticles(dt){
  const cfg=exCfg('map')?.biomeScenery;
  const cap=!audioSettings.motion||home||gmTraining?0:(cfg?.particleCaps?.[gfxSettings.quality]??12);
  state.activeParticles=cap;
  while(state.particles.length<cap){
   state.particles.push({
    x:Math.random()*640,y:Math.random()*360,
    phase:Math.random()*TAU,speed:.6+Math.random()*.8,size:Math.random()<.3?2:1
   })
  }
  const kind=(cfg?.particles?.[region])||'dust';
  for(let i=0;i<cap;i++){
   const pt=state.particles[i];
   pt.phase+=dt*(kind==='firefly'?3.2:kind==='wisp'?2.1:1.6)*pt.speed;
   if(kind==='snow'){pt.x=(pt.x+dt*16*pt.speed+640)%640;pt.y=(pt.y+dt*24*pt.speed)%360}
   else if(kind==='ember'){pt.x=(pt.x+Math.sin(pt.phase)*dt*12+640)%640;pt.y=(pt.y-dt*22*pt.speed+360)%360}
   else if(kind==='firefly'){pt.x=(pt.x+Math.cos(pt.phase)*dt*14+640)%640;pt.y=(pt.y+Math.sin(pt.phase*1.3)*dt*10+360)%360}
   else if(kind==='star'){pt.x=(pt.x+dt*6*pt.speed)%640;pt.y=(pt.y+Math.sin(pt.phase)*dt*5+360)%360}
   else if(kind==='wisp'){pt.x=(pt.x+Math.sin(pt.phase*.8)*dt*10+640)%640;pt.y=(pt.y-dt*11*pt.speed+360)%360}
   else{pt.x=(pt.x+dt*18*pt.speed)%640;pt.y=(pt.y+Math.sin(pt.phase)*dt*6+360)%360}
  }
  // Smooth indoor focus transition (~0.22s)
  const room=!home&&!gmTraining&&route?.exMap
   ?(route.exMap.form==='dungeon'?'dungeon':exPlotInside(route.exMap.plots,p.x,p.y)):'';
  state.insideRoom=room;
  const targetFocus=room?1:0;
  const rate=dt/.22;
  if(state.indoorFocus<targetFocus)state.indoorFocus=Math.min(1,state.indoorFocus+rate);
  else if(state.indoorFocus>targetFocus)state.indoorFocus=Math.max(0,state.indoorFocus-rate);
 }

 function drawParticles(){
  const cap=state.activeParticles;
  if(cap<=0)return;
  const cfg=exCfg('map')?.biomeScenery;
  const kind=(cfg?.particles?.[region])||'dust';
  const col=kind==='snow'?'#e6f6ff':kind==='ember'?'#ff9838':kind==='firefly'?'#9effb0':kind==='star'?'#b5dcff':(zoneTint[region]||'#e0d8c8');
  for(let i=0;i<cap;i++){
   const pt=state.particles[i];
   const pulse=.45+.55*Math.sin(pt.phase);
   if(pulse<.18)continue;
   if((kind==='firefly'||kind==='ember'||kind==='wisp')&&gfxSettings.quality==='high'&&i%2===0){
    glow(pt.x,pt.y,kind==='firefly'?7:5,col,pulse*.42)
   }
   c.save();c.globalAlpha=pulse*.72;
   rect(Math.round(pt.x),Math.round(pt.y),pt.size,pt.size,col);
   c.restore()
  }
 }

 function drawIndoorVignette(){
  if(state.indoorFocus<=.01)return;
  if(!state.vigCache){
   const v=surface(640,360);
   drawTo(v,()=>{
    const g=c.createRadialGradient(320,180,158,320,180,358);
    g.addColorStop(0,'rgba(10,6,18,0)');
    g.addColorStop(.68,'rgba(10,6,18,.12)');
    g.addColorStop(1,'rgba(8,5,16,.44)');
    c.fillStyle=g;c.fillRect(0,0,640,360)
   });
   state.vigCache=v
  }
  c.save();
  c.globalAlpha=state.indoorFocus*.64;
  c.drawImage(state.vigCache,0,0);
  c.restore()
 }

 function getState(){
  return {
   decals:state.decals.slice(),
   clusterCount:state.clusters.length,
   clusters:state.clusters,
   activeParticles:state.activeParticles,
   indoorFocus:state.indoorFocus,
   insideRoom:state.insideRoom
  }
 }

 return {groundPaint,buildClusters,drawCluster,stepParticles,drawParticles,drawIndoorVignette,getState}
})();
function exBiomeGroundPaint(m){exBiomeArt.groundPaint(m)}
function exBiomeClusters(m){return exBiomeArt.buildClusters(m)}
function exBiomeClusterDraw(o){exBiomeArt.drawCluster(o)}
function exBiomeParticlesStep(dt){exBiomeArt.stepParticles(dt)}
function exBiomeParticlesDraw(){exBiomeArt.drawParticles()}
function exIndoorVignetteDraw(){exBiomeArt.drawIndoorVignette()}
function exBiomeState(){return exBiomeArt.getState()}
