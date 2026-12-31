'use strict';
// M4: Four lightweight interactive terrains (tallGrass stealth, shallowWater
// burn-extinguish puddles, explosiveProp braziers/oil casks with 0.35s telegraph
// & brokenProps save persistence, lowCover straight-projectile blockers).
const exInteract=(()=>{
 const state={
  tallGrass:[],
  puddles:[],
  explosives:[],
  lowCovers:[],
  stealthBreak:0,
  concealed:false,
  inPuddle:false,
  lastExplosion:null
 };

 function cfg(){
  return exCfg('map')?.terrainInteract||{
   tallGrass:{sightMul:.65,alertMul:.5,revealDist:48,disengageDist:130},
   shallowWater:{puddleSpeed:.85,extinguishBurn:true},
   explosiveProp:{hp:20,delay:.35,radius:78,mobDmgPct:.18,eliteCap:260,bossCap:420,postureDmg:28,playerDmgCapPct:.05},
   lowCover:{blockProjectiles:true,blockSight:false}
  }
 }

 function brokenList(){
  if(!trip?.ex)return [];
  if(!Array.isArray(trip.ex.brokenProps))trip.ex.brokenProps=[];
  return trip.ex.brokenProps
 }

 function clear(){
  state.tallGrass=[];state.puddles=[];state.explosives=[];state.lowCovers=[];
  state.stealthBreak=0;state.concealed=false;state.inPuddle=false;state.lastExplosion=null
 }

 function init(m){
  clear();
  if(!m||m.version!==3)return [];
  const broken=new Set(brokenList());
  const props=[];
  // Dungeon mode can inject curated room-level interactive points directly.
  if(m.form==='dungeon'&&m.dungeon?.interact){
   const d=m.dungeon.interact;
   state.tallGrass=(d.tallGrass||[]).map((o,i)=>({...o,id:i,shadow:true}));
   state.puddles=(d.puddles||[]).map((o,i)=>({...o,id:i}));
   state.explosives=(d.explosives||[]).map((o,i)=>{
    const item={...o,id:i,r:o.r||14,state:broken.has(i)?'broken':'intact',timer:0,prop:true,kind:'exExplosive'};
    props.push(item);return item
   });
   state.lowCovers=(d.lowCovers||[]).map((o,i)=>{
    const item={...o,id:i,r:o.r||15,prop:true,kind:'exCover'};
    props.push(item);return item
   });
   return props
  }
  const rng=exRiverStream(m.seed,960);
  const mw=exMapW(m),mMaxY=exMapMaxY(m);
  const th=m.mapId?exTheater(m.mapId):null;
  const boost=th?.bonusBoost||{};
  const bossAreas=(m.areas||[]).filter(a=>expedition.zones[a.z]?.[4]);
  const avoidPts=[...(m.entries||[]),...(m.exits||[]),...(m.sites||[]),...(m.special||[]),
   ...(m.scouts||[]),...(m.passes||[]),m.survey,m.mural,m.cargo,m.outpost,m.bonus].filter(Boolean);
  const plots=m.plots?.structures||[];
  const roadPts=[];
  for(const seg of (route?.all||[])){
   const s=seg.samples||[];
   for(let i=0;i<s.length;i+=2)roadPts.push(s[i])
  }
  const occupied=[];
  const unit=()=>((rng(32767)+32767)/65535);
  const canPlace=(x,y,minGap,avoidRoad=44)=>{
   if(x<48||x>mw-48||y<MINY+28||y>mMaxY-28)return false;
   if(tileAt(x,y)!==LAND||exTrialRoad(x,y))return false;
   if(bossAreas.some(a=>Math.hypot(a.x-x,(a.y-y)/.63)<160))return false;
   if(avoidRoad>0&&roadPts.some(q=>Math.hypot(q.x-x,(q.y-y)/.63)<avoidRoad))return false;
   if(plots.some(s=>s.style==='annex'||s.style==='micro'
    ?Math.hypot(s.x-x,(s.y-y)/.63)<70
    :(x>=s.left-32&&x<=s.right+32&&y>=s.top-22&&y<=s.y+36)))return false;
   if(avoidPts.some(q=>Math.hypot(q.x-x,(q.y-y)/.63)<52))return false;
   if(occupied.some(q=>Math.hypot(q.x-x,(q.y-y)/.63)<minGap))return false;
   return true
  };
  const pickPoint=(preferZones,minGap,avoidRoad=44)=>{
   for(let k=0;k<44;k++){
    let x,y;
    if(k<24&&preferZones.length&&m.areas.length){
     const pool=m.areas.filter(a=>preferZones.includes(a.z));
     const a=pool.length?pool[Math.floor(unit()*pool.length)]:m.areas[Math.floor(unit()*m.areas.length)];
     x=Math.round(a.x+(unit()*2-1)*340);
     y=Math.round(a.y+(unit()*2-1)*200)
    }else{
     x=Math.round(56+unit()*(mw-112));
     y=Math.round(MINY+32+unit()*(mMaxY-MINY-64))
    }
    if(canPlace(x,y,minGap,avoidRoad))return {x,y,z:zoneAt(x,y)}
   }
   return null
  };

  const szIdx=m.size==='large'?2:m.size==='medium'?1:0;
  // 1. Tall grass / shadow thicket
  const grassBase=[13,20,30][szIdx];
  const grassCount=Math.round(grassBase*(boost.grassBoost||1));
  for(let i=0;i<grassCount;i++){
   const pt=pickPoint([0,6,3,4],72,38);
   if(!pt)continue;
   const rx=32+Math.floor(unit()*10),ry=18+Math.floor(unit()*6);
   state.tallGrass.push({id:state.tallGrass.length,x:pt.x,y:pt.y,rx,ry,z:pt.z,shadow:pt.z===3||pt.z===4});
   occupied.push(pt)
  }
  // 2. Shallow water puddles
  const puddleCount=[7,10,14][szIdx];
  for(let i=0;i<puddleCount;i++){
   const pt=pickPoint([6,0,3,1],84,42);
   if(!pt)continue;
   const rx=28+Math.floor(unit()*10),ry=15+Math.floor(unit()*6);
   state.puddles.push({id:state.puddles.length,x:pt.x,y:pt.y,rx,ry,z:pt.z});
   occupied.push(pt)
  }
  // 3. Explosive braziers / mine oil casks
  const expBase=[8,12,18][szIdx];
  const expCount=Math.round(expBase*(boost.brazierBoost||1));
  for(let i=0;i<expCount;i++){
   const pt=pickPoint([2,1,5,7,8],76,34);
   if(!pt)continue;
   const id=state.explosives.length;
   const item={
    id,x:pt.x,y:pt.y,z:pt.z,r:14,
    art:(pt.z===2||pt.z===8||id%3===0)?'cask':'brazier',
    state:broken.has(id)?'broken':'intact',timer:0,
    prop:true,kind:'exExplosive'
   };
   state.explosives.push(item);props.push(item);occupied.push(pt)
  }
  // 4. Low cover (stone walls / barricades / bookshelves / sarcophagi)
  const coverCount=[9,13,19][szIdx];
  for(let i=0;i<coverCount;i++){
   const pt=pickPoint([1,4,3,2,7],80,44);
   if(!pt)continue;
   const id=state.lowCovers.length;
   const art=pt.z===4?'bookshelf':pt.z===3?'sarcophagus':pt.z===2?'minecart':'wall';
   const item={id,x:pt.x,y:pt.y,z:pt.z,r:15,art,prop:true,kind:'exCover'};
   state.lowCovers.push(item);props.push(item);occupied.push(pt)
  }
  return props
 }

 function insideEllipse(o,el){
  const dx=(o.x-el.x)/el.rx,dy=(o.y-el.y)/el.ry;
  return dx*dx+dy*dy<=1
 }

 function inTallGrass(o=p){
  if(!o||!state.tallGrass.length)return false;
  for(const g of state.tallGrass)if(insideEllipse(o,g))return true;
  return false
 }

 function inPuddle(o=p){
  if(!o||!state.puddles.length)return false;
  for(const w of state.puddles)if(insideEllipse(o,w))return true;
  return false
 }

 function isStealthed(foe=null){
  if(home||gmTraining)return false;
  if(typeof exFloors==='object'&&exFloors.inDarkCorner(foe))return true;
  if(!state.concealed)return false;
  if(foe&&range(foe,p)<(cfg().tallGrass.revealDist||48))return false;
  return true
 }

 function breakStealth(dur=.65){
  state.stealthBreak=Math.max(state.stealthBreak,dur);
  state.concealed=false
 }

 function ignite(prop){
  if(!prop||prop.state!=='intact')return false;
  prop.state='primed';
  prop.timer=cfg().explosiveProp.delay||.35;
  sound('fire',prop.x,1.15);
  burst(prop.x,prop.y-10,'#ffae42',8);
  label(prop.x,prop.y-28,'! 引爆','#ff9044',10);
  return true
 }

 function detonate(prop){
  const cExp=cfg().explosiveProp;
  prop.state='broken';prop.timer=0;
  const list=brokenList();
  if(!list.includes(prop.id)){list.push(prop.id);saveSoon()}
  const rad=cExp.radius||78;
  sound('shatter',prop.x,.88);sound('fire',prop.x,.92);jolt(3.2);
  effect('shockwave',prop,.42,{r:rad,col:'#ff7a2e',w:3.5});
  burst(prop.x,prop.y-10,'#ff8a2e',22);burst(prop.x,prop.y-14,'#ffe07a',10);
  let hitEnemies=0,playerHurt=0;
  for(const e of enemiesUp()){
   if(e.propUnit||range(prop,e)>rad+e.r)continue;
   hitEnemies++;
   const pctDmg=Math.round(e.max*(cExp.mobDmgPct||.18));
   const dmg=e.boss?Math.min(pctDmg,cExp.bossCap||420):e.elite?Math.min(pctDmg,cExp.eliteCap||260):Math.max(12,pctDmg);
   e.hp=Math.max(0,e.hp-dmg);e.flash=.18;e.burn=Math.max(e.burn||0,4);
   e.burnDmg=Math.max(e.burnDmg||0,Math.max(4,Math.round(dmg*.15)));
   e.aggro=true;
   label(e.x,e.y-e.h-10,'🔥 -'+dmg,'#ff9438',11);
   if(typeof MonsterDefense==='object'&&e.postureMax>0){
    MonsterDefense.damagePosture(e,cExp.postureDmg||28,1,monsterDefenseCbs())
   }
   if(e.hp<=0&&typeof killEnemy==='function')killEnemy(e)
  }
  if(!gmFlags?.god&&p.inv<=0&&range(prop,p)<=rad){
   const maxHp=stat('hp');
   const cap=Math.max(1,Math.floor(maxHp*(cExp.playerDmgCapPct||.05)));
   const selfDmg=Math.min(cap,Math.max(0,p.hp-1));
   if(selfDmg>0){
    p.hp-=selfDmg;p.flash=.16;playerHurt=selfDmg;
    label(p.x,p.y-46,'-'+selfDmg,'#ff9b6b',10)
   }
  }
  if(typeof exAlertCombatNoise==='function')exAlertCombatNoise(prop);
  state.lastExplosion={id:prop.id,hitEnemies,playerHurt,at:t}
 }

 function hitArea(origin,radius,angle=null,arc=Math.PI){
  if(!state.explosives.length)return 0;
  let n=0;
  for(const prop of state.explosives){
   if(prop.state!=='intact')continue;
   const d=range(origin,prop);
   if(d>radius+prop.r)continue;
   if(angle!=null&&arc<Math.PI-.05){
    const diff=Math.abs(Math.atan2(Math.sin(dir(origin,prop)-angle),Math.cos(dir(origin,prop)-angle)));
    if(diff>arc+.35&&d>28)continue
   }
   if(ignite(prop))n++
  }
  return n
 }

 function onPlayerStrike(act){
  breakStealth(.7);
  if(!act||!state.explosives.length)return;
  const mv=act.weapon&&typeof moveFor==='function'?moveFor(act):null;
  const reach=act.k==='wheel'?(typeof skillRadius==='function'?skillRadius('wheel'):96):Math.max(54,mv?.reach||68);
  hitArea(p,reach+10,act.a,act.k==='wheel'?Math.PI:1.3)
 }

 // Straight-projectile check against lowCover & intact explosiveProp (never blocks sight!)
 function projectileHit(from,a,length,pad=0,penetrating=false){
  if(home||gmTraining)return null;
  const dx=Math.cos(a),dy=Math.sin(a);
  const checkCircle=(o,r)=>{
   const x=o.x-from.x,y=(o.y-from.y)/depth;
   if(Math.abs(x)>length+r||Math.abs(y)>length+r)return Infinity;
   const along=x*dx+y*dy,off=x*dy-y*dx;
   if(along<0||along>length+r||Math.abs(off)>r)return Infinity;
   const hit=Math.max(0,along-Math.sqrt(Math.max(0,r*r-off*off)));
   return hit<=length?hit:Infinity
  };
  let best=null;
  for(const prop of state.explosives){
   if(prop.state!=='intact')continue;
   const at=checkCircle(prop,prop.r+pad);
   if(at<Infinity&&(!best||at<best.at))best={at,kind:'explosive',obj:prop}
  }
  if(!penetrating&&cfg().lowCover.blockProjectiles){
   for(const cv of state.lowCovers){
    const at=checkCircle(cv,cv.r+pad);
    if(at<Infinity&&(!best||at<best.at))best={at,kind:'lowCover',obj:cv}
   }
  }
  if(!best)return null;
  if(best.kind==='explosive'){
   ignite(best.obj)
  }else{
   const hx=from.x+dx*best.at,hy=from.y+dy*best.at*depth;
   burst(hx,hy-12,best.obj.art==='bookshelf'?'#c79a6b':'#b6acb8',7);
   sound('step',hx,.85)
  }
  return best
 }

 function step(dt){
  if(home||gmTraining){state.concealed=false;state.inPuddle=false;return}
  if(state.stealthBreak>0)state.stealthBreak=Math.max(0,state.stealthBreak-dt);
  if(p.act&&['light','heavy','wheel','dash','skill'].includes(p.act.k))breakStealth(.65);
  const inGrass=inTallGrass(p);
  const revDist=cfg().tallGrass.revealDist||48;
  const tooClose=inGrass&&enemiesUp().some(e=>!e.propUnit&&range(e,p)<revDist);
  state.concealed=inGrass&&state.stealthBreak<=0&&!tooClose;
  state.inPuddle=inPuddle(p);
  for(const prop of state.explosives){
   if(prop.state==='primed'){
    prop.timer-=dt;
    if(prop.timer<=0)detonate(prop)
   }
  }
 }

 function drawFloor(){
  if(home||gmTraining)return;
  // 1. Shallow puddles
  for(const w of state.puddles){
   if(!nearScreen(w,60))continue;
   oval(w.x,w.y,w.rx+3,w.ry+2,'#19364770');
   oval(w.x,w.y,w.rx,w.ry,'#2c6d8278');
   oval(w.x-3,w.y-2,w.rx*.68,w.ry*.58,'#5db8c958');
   rect(w.x-w.rx*.3,w.y-w.ry*.2,w.rx*.45,1,'#b8f3ff66');
   if(insideEllipse(p,w)){
    const sz=10+(t*16)%14;
    ring(p.x,p.y,sz,sz*.42,'#a4edf599',.2,2.8)
   }
  }
  // 2. Tall grass / shadow thicket floor layer + sway blades (drawn below telegraphs!)
  for(const g of state.tallGrass){
   if(!nearScreen(g,60))continue;
   const sh=g.shadow;
   oval(g.x,g.y,g.rx,g.ry,sh?'#1a142d88':'#1838287c');
   oval(g.x,g.y,g.rx*.75,g.ry*.7,sh?'#2a204877':'#28593c66');
   const sway=Math.sin(t*2.4+g.id)*2.2;
   const n=9;
   for(let i=0;i<n;i++){
    const a=i*TAU/n+g.id*.7,r=(i%2?.65:.35);
    const bx=g.x+Math.cos(a)*g.rx*r,by=g.y+Math.sin(a)*g.ry*r;
    const h=sh?11:13+(i%3)*2;
    line(bx,by,bx+sway,by-h,sh?'#49386b':'#2f6b46',2);
    line(bx+sway*.5,by-h*.5,bx+sway*1.2,by-h-2,sh?'#8a70c2':'#6cb872',1)
   }
  }
  // Subtle stealth ring under player when concealed
  if(state.concealed){
   ring(p.x,p.y,17,8,'#7cf0b4aa',0,TAU,1.5);
   glow(p.x,p.y-8,22,'#5fe0a5',.18)
  }
  // 3. Primed explosive red telegraph circle (0.35s shrink warning!)
  const rad=cfg().explosiveProp.radius||78,delay=cfg().explosiveProp.delay||.35;
  for(const prop of state.explosives){
   if(prop.state!=='primed'||!nearScreen(prop,100))continue;
   const frac=1-Math.max(0,prop.timer/delay);
   oval(prop.x,prop.y,rad,rad*depth,'rgba(255,66,24,.18)');
   ring(prop.x,prop.y,rad,rad*depth,'#ff5428',0,TAU,2);
   ring(prop.x,prop.y,rad*frac,rad*frac*depth,'#ffd066',0,TAU,1.5)
  }
 }

 function drawProp(o){
  if(o.kind==='exExplosive'){
   local(o.x,o.y,1,()=>{
    if(o.state==='broken'){
     oval(0,0,15,6,'#140d18aa');oval(0,-1,10,4,'#2b1e24');
     rect(-6,-3,4,2,'#543c38');rect(3,-2,5,2,'#3c2b2c');
     return
    }
    oval(0,1,15,5,'#100b1a99');
    if(o.art==='cask'){
     rect(-10,-22,20,22,ink);rect(-8,-21,16,20,'#78362a');
     rect(-10,-16,20,3,'#cf3c2e');rect(-10,-7,20,3,'#cf3c2e');
     oval(0,-21,9,3.5,ink);oval(0,-21,7,2,'#c76238');
     if(o.state==='primed')glow(0,-16,22,'#ff6622',.75)
    }else{
     poly(ink,-11,0,-8,-12,8,-12,11,0);poly('#474252',-9,-1,-7,-11,7,-11,9,-1);
     oval(0,-12,11,5,ink);oval(0,-12,9,3.5,'#5e4548');
     oval(0,-13,6,2.5,'#ff8c28');
     const fl=12+Math.sin(t*14+o.id)*3;
     poly('#ff6d1f',-5,-13,0,-13-fl,5,-13);poly('#ffe97a',-2,-13,0,-13-fl*.6,2,-13);
     glow(0,-16,o.state==='primed'?28:19,'#ff7a22',o.state==='primed'?.75:.38)
    }
   });
   return true
  }
  if(o.kind==='exCover'){
   if(o.art==='bookshelf'&&typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'bookshelf',o.x,o.y+2,44,44,.86))return true;
   if(o.art==='sarcophagus'&&typeof exMapAssets==='object'&&exMapAssets.drawSprite(c,'sarcophagus',o.x,o.y+2,48,34,.82))return true;
   local(o.x,o.y,1,()=>{
    oval(0,1,19,6,'#100b1a90');
    if(o.art==='bookshelf'){
     rect(-15,-22,30,22,ink);rect(-14,-21,28,20,'#4e3345');
     rect(-15,-22,30,3,'#b89368');
     for(let i=-11;i<=9;i+=5)rect(i,-17,3,7,i%2?'#6988cc':'#a8648f');
     for(let i=-11;i<=9;i+=5)rect(i,-8,3,6,i%2?'#c49a52':'#5ca39c')
    }else if(o.art==='sarcophagus'){
     rect(-16,-16,32,16,ink);rect(-15,-15,30,14,'#5b626b');
     rect(-15,-15,30,3,'#aeb7c2');rect(-2,-11,4,8,'#3a404a')
    }else if(o.art==='minecart'){
     rect(-15,-16,30,14,ink);rect(-14,-15,28,12,'#5c4344');rect(-14,-15,28,3,'#b59384');
     oval(-9,-1,4,4,ink);oval(9,-1,4,4,ink)
    }else{
     // Waist-high stone low cover with bright lit top rim to distinguish from high walls
     rect(-16,-16,32,16,ink);
     for(let i=-15;i<15;i+=10)rect(i,-15,9,7,'#5c5364');
     for(let i=-15;i<15;i+=10)rect(i,-7,9,6,'#494152');
     rect(-16,-16,32,3,'#d9c5a9')
    }
   });
   return true
  }
  return false
 }

 // GM helper: spawn one of each interactive terrain right next to player for testing
 function spawnTestCluster(kind='all'){
  const base={x:p.x,y:p.y,z:zoneAt(p.x,p.y)};
  const spawned=[];
  if(kind==='all'||kind==='grass'){
   const g={id:state.tallGrass.length,x:Math.round(base.x-44),y:Math.round(base.y),rx:38,ry:22,z:base.z,shadow:false};
   state.tallGrass.push(g);spawned.push('grass')
  }
  if(kind==='all'||kind==='puddle'){
   const w={id:state.puddles.length,x:Math.round(base.x+44),y:Math.round(base.y),rx:34,ry:18,z:base.z};
   state.puddles.push(w);spawned.push('puddle')
  }
  if(kind==='all'||kind==='brazier'){
   const item={id:state.explosives.length,x:Math.round(base.x),y:Math.round(base.y-46),z:base.z,r:14,art:'brazier',state:'intact',timer:0,prop:true,kind:'exExplosive'};
   state.explosives.push(item);sceneryProps.push(item);spawned.push('brazier')
  }
  if(kind==='all'||kind==='cover'){
   const item={id:state.lowCovers.length,x:Math.round(base.x),y:Math.round(base.y+42),z:base.z,r:15,art:'wall',prop:true,kind:'exCover'};
   state.lowCovers.push(item);sceneryProps.push(item);spawned.push('cover')
  }
  return spawned
 }

 function getState(){
  return {
   tallGrass:state.tallGrass,
   puddles:state.puddles,
   explosives:state.explosives,
   lowCovers:state.lowCovers,
   concealed:state.concealed,
   inPuddle:state.inPuddle,
   lastExplosion:state.lastExplosion
  }
 }

 function syncBroken(){
  const broken=new Set(brokenList());
  for(const prop of state.explosives){
   if(broken.has(prop.id)){prop.state='broken';prop.timer=0}
  }
 }

 return {init,clear,syncBroken,inTallGrass,inPuddle,isStealthed,breakStealth,ignite,hitArea,onPlayerStrike,projectileHit,step,drawFloor,drawProp,spawnTestCluster,getState}
})();
function exInteractInit(m){return exInteract.init(m)}
function exInteractSyncBroken(){exInteract.syncBroken()}
function exInteractStealth(e){return exInteract.isStealthed(e)}
function exInteractInPuddle(o){return exInteract.inPuddle(o)}
function exInteractStep(dt){exInteract.step(dt)}
function exInteractDrawFloor(){exInteract.drawFloor()}
function exInteractDrawProp(o){return exInteract.drawProp(o)}
function exInteractOnPlayerStrike(act){exInteract.onPlayerStrike(act)}
function exInteractProjectileHit(from,a,len,pad,pen){return exInteract.projectileHit(from,a,len,pad,pen)}
function exInteractState(){return exInteract.getState()}
