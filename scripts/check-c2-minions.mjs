// Isolated local assets. Chrome with playwright-core available on NODE_PATH.
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {strict as assert} from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-c2-minions.invalid';
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),path=resolve(root,u.pathname.slice(1));
  if(u.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(u.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 const result=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  const sword='arcaneBlade',book='abyssGrimoire',summary={};
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;
  const traces=label=>gmCombat.hits.filter(h=>h.label===label);
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const advance=dt=>{while(dt>1e-7){hitstop=0;const d=min(dt,.025);step(d);dt-=d}};
  function setup(key,branch='A',xp=0){
   clearAdvancedState();walls=[];relief.fill(LAND);enemies=[];fx=[];orbs=[];labels=[];particles=[];stains=[];drops=[];
   resetInput();trip.flags={};career.skills=newSkillState();gmCombatReset();gmCombat.crit='off';p.gear.fill(null);
   if(!weaponAvailable(key))career.unlockedWeapons.push(key);
   career.weaponXp[key]=xp;career.weaponBranches[key]=branch;p.gear[0]=loot(key,0);
   resetHero(W/2,341);Object.assign(p,{hp:60,st:100,face:1,combo:0,inv:0,cd:{}});
   phase='play';modal=null;pendingStoryQueue=[];dialogueState=null;updateZone()
  }
  function foe(dx,dy=0){
   return Object.assign(spawn('bone',p.x+dx,p.y+dy),{baseR:0,hp:1e5,max:1e5,r:6,delay:0,speed:0,stun:40,alive:true})
  }
  function hit(k='light'){setAttack(k,0);strike(p.act);p.act=null}
  function roots(){return playerMinions.filter(m=>m.kind==='tentacle')}
  setup(sword);hit();check(!playerMinions.length,'empty swing summoned a sword');
  let e=foe(42);foe(44,3);setAttack('light',0);advance(.14);
  eq(playerMinions.length,1,'one sword per attack, not per victim');
  check(traces('魔能飞剑')[0]?.type==='arcane'&&gmCombat.totals.weapon>0,'blade and sword channels');
  render();save();
  for(let i=0;i<4;i++)hit();
  eq(playerMinions.length,3,'elite sword cap');eq(playerMinions[2].life,10,'sword life');
  const stamp=save().playerMinions;
  check(stamp.length===3&&stamp[0].id!==stamp[1].id,'saved sword IDs');
  hit('heavy');check(!playerMinions.length&&traces('飞剑引爆').every(h=>h.type==='extra')&&traces('飞剑引爆').length===2,'convergence');
  setup(sword,'B');e=foe(34);
  for(let i=0;i<8;i++)hit();
  eq(playerMinions.length,6,'swarm cap');
  const blast=swordBlast(6,'B');check(blast.r>swordBlast(3,'A').r&&blast.mul>2*swordBlast(3,'A').mul,'swarm scaling');
  hit('heavy');eq(traces('飞剑引爆')[0].mul,blast.mul,'swarm burst');
  setup(sword,'A',500);e=foe(66);recordPerfectDodge();
  eq(trip.flags.minionFollow,.75,'master dodge window');
  const start=p.x;setAttack('light',0);advance(.16);
  check(p.x-start>=22&&playerMinions.length===2&&playerMinions[0].maxLife===12,'dodge lunge must land for double summon');
  hit('heavy');eq(playerMinions.length,1,'master sword refund');
  const base=minionTempo({speed:1,cd:1},'A',1),haste=minionTempo({speed:1,cd:.8},'A',1);
  eq(haste.sword/base.sword,.85,'sword haste');
  eq(haste.ramp/base.ramp,1.17,'book haste');eq(base.familiar/haste.familiar,1.17,'familiar haste');
  eq(minionTempo({speed:1.5,cd:1},'A',1).ramp,1.25,'half attack speed');
  summary.swords={elite:3,swarm:6,radius:Math.round(blast.r),hasteRatio:.85};
  setup(book,'B');gmCombat.crit='on';e=foe(112);hit();
  const tent=roots()[0];eq(tent.life,10,'tentacle lifetime');
  stepPlayerMinions(.499);eq(traces('深渊触手').length,0,'early tick');
  stepPlayerMinions(.001);eq(traces('深渊触手').length,1,'first tick');
  for(let i=0;i<9;i++)stepPlayerMinions(.5);
  const ticks=traces('深渊触手').reverse();
  check(ticks.length===10&&ticks.every(t=>!t.crit&&t.type==='dot'),'10 noncritical DOT ticks');
  eq(ticks[0].mul,.30,'first tier');eq(ticks.at(-1).mul,1.75,'final tier');
  eq(tent.rampTier,5,'maximum stage');eq(e.tentaclePower,1.75,'plague synergy');
  const distant=foe(150,20);e.hp=1;
  damage(e,2,0,0,false,false,'light');
  check(!e.alive&&tent.targetId===distant.id,'transfer target');
  eq(tent.rampTime,2.5,'inherit half heat');eq(traces('虚空爆裂').length,1,'single death explosion');
  const far=foe(145);distant.hp=1;
  damage(distant,2,0,0,false,true,'pulse',null,null,gmExtra('extra'));
  check(!distant.alive&&far.alive&&traces('虚空爆裂').length===1,'extra damage must not recurse');
  setup(book,'A',500);e=foe(106);hit();hit('heavy');
  const unbuffed=minionTempo(stat(),'A');
  eq(unbuffed.ramp/minionTempo(stat(),'A',1).ramp,1.15,'master heat rate');
  Object.assign(career.skills.owned,{plagueNova:2});
  career.skills.glyphs.plagueNova='B';career.skills.equipped.wheel='plagueNova';
  const empowered=minionTempo(stat(),'A');
  eq(unbuffed.sword/empowered.sword,1.2,'abyss drain sword attack rate');
  eq(unbuffed.familiar/empowered.familiar,1.2,'abyss drain familiar attack rate');
  stepPlayerMinions(5);eq(traces('深渊触手').length,10,'abyss drain does not accelerate DOT');
  const hpMaster=p.hp;stepPlayerProjectiles(.42);
  check(p.hp>hpMaster&&traces('虚空脉冲').length===1,'master resonance recovery');
  setup(book);e=foe(115);trip.flags.shadowHaste=8;hit();
  stepPlayerMinions(2);
  eq(traces('深渊触手').length,4,'attack speed cannot change DOT frequency');
  eq(roots()[0].rampTime,2*(1+.5*(stat('speed')-1))*(1+.85*(1-stat('cd'))),'live ramp scaling');
  e.x+=270;stepPlayerMinions(.02);eq(roots()[0].rampTime,0,'broken link resets');
  check(roots()[0].targetId===null&&!e.tentacle,'no ghost DOT');
  setup(book);e=foe(136);for(let i=0;i<4;i++)hit();
  check(roots().map(m=>m.id).join() === '2,3,4','oldest root replaced');
  const hp=p.hp;stepPlayerMinions(.5);
  eq(roots()[0].rampTime,.5*minionTempo(stat(),'A').ramp*1.5,'triple link speed');
  eq(minionTargetAmp(e),.15,'furnace vulnerability');check(p.hp>hp,'furnace drain');
  stepPlayerMinions(3);eq(tentaclePower(roots()[0]),2.25,'furnace cap');
  const nearer=foe(50,35);hit('heavy');stepPlayerMinions(.02);render();
  check(playerProjectiles.some(q=>q.kind==='familiar'&&q.targetId===e.id),'prefer rooted target');
  const saved=save();check(saved.playerMinions.length===4&&saved.playerProjectiles.length>0,'save both engines');
  const life=roots()[0].life;stepPlayerProjectiles(.42);
  eq(roots()[0].life,life+.8,'resonance extends roots');eq(traces('虚空脉冲').length,1,'resonance pulse');
  check(traces('深渊浮游')[0]?.type==='arcane'&&nearer.hp===nearer.max,'familiar contact');
  for(let i=0;i<3;i++)hit('heavy');
  eq(playerMinions.filter(m=>m.kind==='familiar').length,3,'familiar cap');
  const raw=JSON.stringify(saved);
  for(const k of ['life','ownerBranch','targetId','rampTier','id']){
   const bad=JSON.parse(raw);bad.playerMinions[0][k]=k==='ownerBranch'?'C':-1;
   let blocked=false;try{decodeProgress(JSON.stringify(bad))}catch{blocked=true}
   check(blocked,'accepted corrupt minion '+k)
  }
  init();restoreProgress(decodeProgress(raw));
  eq(playerMinions.length,4,'restore summon list');eq(roots()[0].life,life,'restore life');render();
  setup(book);e=foe(41);recordPerfectDodge();setAttack('light',0);advance(.025);
  check(roots().length===1&&range(p,roots()[0])===0&&minionSlow(e)<1,'instant mud root');
  stepPlayerMinions(2.51);eq(minionSlow(e),1,'mud timeout');
  e.x+=380;stepPlayerMinions(8);check(!playerMinions.length,'disengaged');
  hit('heavy');resetWeaponState();check(!playerMinions.length,'weapon swap reset');
  hit('heavy');p.hp=0;stepPlayerMinions(.01);check(!playerMinions.length,'death cleanup');
  summary.book={ticks:ticks.length,tiers:[...new Set(ticks.map(q=>q.mul))],furnace:2.25,restore:4};
  return summary
 });
 assert.deepEqual(errors,[]);console.log('C-2 summons, targeting, cooling, DOT, branches, saves and cleanup',result)
}finally{await browser.close()}
