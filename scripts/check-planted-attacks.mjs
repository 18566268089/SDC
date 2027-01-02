// Run with playwright-core on a local, seeded expedition. No server or saved player.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 const results=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),{foe,start}=arena;
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  const report={seed:arena.seed,stationary:0,spear:[],exceptions:{}};
  const near=(a,b,label)=>ensure(abs(a-b)<1e-6,label+' expected '+b+' got '+a);
  const neutral={len:0,angle:0},side={len:1,angle:PI/2};
  const reach={sword:[73,73,83,90],katana:[80,80,82,91],spear:[108,110,117,138],sabre:[65,62,74,74]};
  function equip(w,branch='A',level=3){
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   career.weaponXp[w]=mastery.kills[level-1];career.weaponBranches[w]=branch;
   p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);
   arena.reset();camera.x=200;camera.y=50;
   ensure(currentWeapon()===w&&weaponBranch()===branch,w+branch+' loadout');
   return trip.flags
  }
  function begin(k,m=neutral){
   action(k,false,m);ensure(p.act?.k===k,'cannot start '+currentWeapon()+' '+k);return p.act
  }
  // Check every simulation tick. A forward step followed by a reset would still cross hazards.
  function planted(k,hz=60,world=false){
   const a=begin(k),label=a.weapon+a.branch+' '+k+' '+a.combo+' @'+hz;
   for(let n=0;p.act&&n<hz*3;n++){
    hitstop=0;
    if(world)step(1/hz);else heroStep(1/hz);
    near(range(p,start),0,label)
   }
   ensure(!p.act,label+' stalled');report.stationary++;return a
  }
  for(const hz of [30,60,120])for(const w of Object.keys(reach))for(const b of ['A','B']){
   equip(w,b);
   for(let i=0;i<3;i++)near(planted('light',hz).combo,i,w+b+' combo');
   planted('heavy',hz)
  }
  // Hold down light, including sword waves and the sabre's neutral second slash.
  for(const w of Object.keys(reach)){
   equip(w,'B');foe(40);keys.add('KeyJ');
   let last,count=0;
   for(let i=0;i<300&&count<9;i++){
    heroStep(1/60);
    if(p.act&&p.act!==last){last=p.act;near(last.combo,count%3,w+' held light');count++}
    near(range(p,start),0,w+' held drift')
   }
   keys.delete('KeyJ');ensure(count===9&&gmCombat.count>=8,w+' held attacks')
  }
  // The hit test includes the enemy radius. Check actual blade contacts on both sides.
  function single(w,i,d,level=3){
   equip(w,'A',level);foe(d);
   if(i===1||i===2){p.link=.5;p.combo=i-1}
   const a=planted(i===3?'heavy':'light');
   near(moveFor(a).reach,reach[w][i],w+' reach '+i);
   return gmCombat.hits.find(t=>t.type==='weapon')
  }
  for(const [w,list] of Object.entries(reach))for(const [i,r] of list.entries()){
   ensure(single(w,i,r+5)&&!single(w,i,r+5.01),w+' hit limit '+i)
  }
  // Sweep has a 110 px radius but the tip threshold still uses its 98 px band.
  for(const [i,r] of [102,98,106,115].entries())for(const [level,fraction] of [[1,.65],[3,.58]]){
   const d=r*fraction;
   ensure(single('spear',i,d,level)?.spearTip==='距离'&&single('spear',i,d-.01,level)?.spearTip==='','tip '+i+'/'+level)
  }
  for(const hz of [30,60,120]){
   equip('spear','A',1);foe(78);
   for(const k of ['light','light','light','heavy'])planted(k,hz);
   ensure(gmCombat.hits.length===4&&gmCombat.hits.every(t=>t.spearTip==='距离'),'stationary tip combo');
   const tipChain=gmCombat.hits[0].spearChain;
   near(tipChain,2,'lift into thrust');
   // Advance the whole world here so the enemy actually gets knocked back.
   equip('spear');const e=foe(100);
   for(let i=0;i<3;i++)planted('light',hz,true);
   ensure(gmCombat.hits.length===3&&range(e,p)>110,'pushed target @'+hz);
   report.spear.push({hz,tipChain,afterPush:+range(e,p).toFixed(2)})
  }
  equip('spear');foe(138);
  walls.push({x:p.x+43,y:p.y,r:6,kind:[...highCover][0]});
  try{planted('heavy');ensure(!gmCombat.count,'thrust through wall')}finally{walls.pop()}

  // Start the attack facing right, then walk independently of that aim.
  for(const [code,sign] of [['KeyA',-1],['KeyD',1],['KeyS',0]]){
   equip('spear');foe(68);p.link=.5;p.combo=1;const a=begin('light');keys.add(code);
   near(a.combo,2,'lift selected');
   for(let n=0;p.act&&n<120;n++){
    const x=p.x,y=p.y,stride=H.speed*stat('move')*terrainRate(p)*.39/60;
    heroStep(1/60);
    near(p.x-x,sign*stride,code+' forward drift');
    near((p.y-y)/depth,sign?0:stride,code+' lateral drift')
   }
   keys.delete(code);
   ensure(!p.act&&gmCombat.count===1&&range(p,start)>10,code+' attack walk');
   if(sign<0)report.retreat=+(start.x-p.x).toFixed(2)
  }
  // Deliberate movement, follow-ups and unmodified families must keep their own rules.
  function finish(k,m){
   const a=begin(k,m);playAction(a,a.total);return a
  }
  for(const d of [20,102]){
   equip('sword').swordPower=2;foe(d);
   const thrust=finish('heavy');
   ensure(thrust.follow&&moveFor(thrust).reach===78,'sword thrust reach');
   near(range(p,start),d===20?0:39,'target-limited sword thrust')
  }
  equip('katana').katanaIntent=KR.cap;keys.add('KeyK');
  const iai=begin('heavy');playAction(iai,.75);keys.delete('KeyK');playAction(iai,.01);playAction(iai,.22);
  ensure(iai.iaiDash&&iai.iaiDistance>0,'iai dash started');near(range(p,start),iai.iaiDistance,'iai travel');
  report.exceptions.iai=iai.iaiDistance;
  equip('spear').returnThrust=.5;foe(60);p.link=.5;p.combo=0;
  const back=planted('light');
  ensure(back.follow&&moveFor(back).reach===98&&gmCombat.hits[0].spearTip==='回马枪','return thrust');
  equip('spear','B');foe(45);keys.add('KeyK');
  const spin=begin('heavy');
  for(let i=0;i<45;i++){heroStep(1/60);near(range(p,start),0,'idle spin')}
  ensure(spin.spearPhase==='hold'&&spin.spearBeat>1,'sustained spin');
  keys.add('KeyD');heroStep(1/60);keys.delete('KeyK');
  const end=p.x;ensure(end>start.x,'manual spin walk');
  for(let i=0;p.act&&i<60;i++){heroStep(1/60);near(p.x,end,'spin finish drift')}
  keys.delete('KeyD');ensure(!p.act&&spin.spearPhase==='finish','release spin');
  equip('sabre');foe(40);p.link=.5;p.combo=0;
  const cut=finish('light',side);
  ensure(cut.moonTriggered&&moveFor(cut).reach===62,'deliberate step');
  near(range(p,start),WR.sabre.sideStep,'sabre step');
  equip('sabre');foe(40);
  const arc=finish('heavy',side);
  ensure(arc.sabreArc&&moveFor(arc).reach===68,'arc reach');
  near(range(p,start),WR.sabre.arcStep,'arc landing');
  ensure(sabreExit(trip.flags)==='return','return window at landing');
  const landing={x:p.x,y:p.y};
  controlDown('light','test');heroStep(.001);controlUp('light','test');
  const light=p.act;
  ensure(light?.k==='light'&&light.combo===0&&!light.sabreVariant&&moveFor(light).reach===reach.sabre[0],'neutral light after arc');
  near(range(p,landing),0,'neutral arc follow-up start');
  for(let i=0;p.act&&i<60;i++){heroStep(1/60);near(range(p,landing),0,'neutral arc follow-up drift')}
  ensure(!p.act&&light.hit,'neutral arc follow-up stalled');
  equip('sabre');foe(40);finish('heavy',side);
  keys.add('KeyW');controlDown('light','test');heroStep(.001);controlUp('light','test');keys.delete('KeyW');
  const reverse=p.act;ensure(reverse?.sabreVariant==='return'&&moveFor(reverse).reach===60,'return reach');
  playAction(reverse,reverse.total);near(range(p,start),0,'arc return');
  for(const [w,stride] of [['knife',4],['axe',6],['arcaneBlade',5],['tollHammer',6],['moonScythe',4]]){
   equip(w);finish('light');near(range(p,start),stride,w+' legacy stride')
  }
  return report
 });
 console.log('Planted attacks',JSON.stringify(results))
})
