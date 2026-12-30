// Run in SDC-pages with playwright-core on NODE_PATH. No network or persistent profile.
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { resolve,sep } from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const root=resolve('docs'),origin='https://sdc-ecology-support.invalid',errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 // Prepare the v28 container with legacy inventory. A current save with only
 // the version changed still has modern item metadata and cannot be imported.
 const oldArena=await page.evaluate(()=>{
  readyToSave=false;if(Econ.enabled)Econ.switchMode(false);
  exLegacy=true;init();exLegacy=true;pendingStoryQueue=[];dialogueState=null;startExpedition();
  const raw=snapshot();raw.version=28;
  delete raw.economyVersion;delete raw.exProfile;delete raw.exSearchLuck;
  return raw
 });
 await page.reload();
 const report=await page.evaluate(legacy=>{
  let checks=0;
  const check=(condition,msg)=>{checks++;if(!condition)throw Error(msg)};
  const save=()=>decodeProgress(JSON.stringify(snapshot()));
  const invalid=alter=>{
   const state=save();alter(state.level.enemies);
   try{decodeProgress(JSON.stringify(state));return false}catch{return true}
  };
  // This synthetic arena replaces the entire enemy list, including all regional bosses.
  exLegacy=true;
  let state=712;
  Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;
  const reset=()=>{
   phase='play';modal=null;enemies=[];walls=[];relief.fill(LAND);fx=[];labels=[];particles=[];orbs=[];drops=[];stains=[];dummy=null;
   trip.flags={};career.skills=newSkillState();p.gear.fill(null);gmCombatReset();gmCombat.crit='off';
   resetHero(W/2,341);resetInput();clearPlayerProjectiles();Object.assign(p,{hp:100,st:100,face:1,combo:0,wait:30,inv:0,cd:{},vx:0,vy:0});
   camera.x=320-p.x;camera.y=180-p.y;updateZone()
  };
  const unit=(type,dx,squadId=0)=>Object.assign(spawn(type,p.x+dx,p.y),{
   squadId,hp:1000,max:1000,aggro:true,wait:0,baseR:0
  });
  const complete=o=>{specialCast(o);attack(o)};
  const live=type=>enemies.filter(o=>o.alive&&o.type===type);
  const index=bestiaryPanel();
  check(index.includes('/ 41 种敌人')&&!index.includes('灰烬战旗'),'bestiary count or banner');
  for(const id of ['standardBearer','lampHealer','oathStatue'])check(index.includes(F[id][0])&&foeTips[id],'bestiary '+id);

  reset();
  let bone=unit('bone',91),leader=unit('standardBearer',63),outsider=unit('bone',105,2);
  check(supportGoal(leader,p)?.x>bone.x,'bearer retreats behind ally');
  enemyStep(leader,.01);check(leader.cast?.k==='standardBearer','AI channel');
  check(nearScreen(leader)&&inSight(leader),'support rendering fixture');
  render();save();applyControl(leader,'freeze',1);
  check(!leader.cast&&!live('warBanner').length,'interrupt bearer');
  leader.freeze=0;complete(leader);
  let flag=live('warBanner')[0];
  check(flag?.ordered&&bone.cast?.orderFlag===flag.id&&!outsider.cast,'one order, squad zero');
  check(supportTravel(bone)>1&&supportTravel(outsider)===1&&supportTravel(leader)===1,'speed recipients');
  check(invalid(l=>l[0].cast.orderFlag=1),'reject flag pointing at bearer');
  check(invalid(l=>l[flag.id].life=-1),'reject negative flag duration');
  check(invalid(l=>l[flag.id].ordered=false),'reject duplicate order after reload');
  check(invalid(l=>l[flag.id].master=0),'reject banner with wrong owner');
  const oldKills=kills,oldXp=xp,oldDrops=drops.length;
  render();defeat(flag);
  check(kills===oldKills&&xp===oldXp&&drops.length===oldDrops&&!bestiary.warBanner,'no construct rewards');
  check(!bone.cast&&supportTravel(bone)===1&&bone.stun>0,'destroy banner cancels order with counter-bounty');
  bone.stun=0;bone.counterVuln=0;
  const previousId=flag.id;
  Object.assign(playerTrail,{vx:-70,vy:38,time:.5});
  complete(leader);flag=live('warBanner')[0];
  check(flag.id===previousId&&bone.cast.area.y>p.y,'reuse expired slot and predict retreat');
  const locked=bone.cast.area.y;resetTrail();
  enemyStep(bone,.03);check(bone.cast.area.y===locked,'charge lane locks while winding up');
  enemyStep(bone,SUPPORT.flag.wind+.01);check(bone.lunge&&!bone.cast,'order launches after tell');
  enemyStep(bone,.18);enemyStep(flag,.02);check(!bone.cast&&!bone.lunge,'only one charge');
  defeat(leader);check(!flag.alive&&supportTravel(bone)===1,'leader death cleans banner');

  reset();
  bone=unit('bone',108);leader=unit('standardBearer',143);
  bone.guardLine={};complete(leader);flag=live('warBanner')[0];
  check(!bone.cast&&!flag.ordered,'guard excluded');
  const spear=unit('ashSpear',86);specialCast(spear);delete bone.guardLine;enemyStep(flag,.01);
  check(!bone.cast&&!flag.ordered,'do not overlap another charge line');
  attack(spear);enemyStep(flag,.01);check(bone.cast?.orderFlag===flag.id,'delayed order');
  enemyStep(flag,6);check(!flag.alive&&!bone.cast,'timeout cancels order');

  reset();
  bone=unit('bone',97);bone.hp=100;
  let healer=unit('lampHealer',124),other=unit('lampHealer',153),fighter=unit('ashSpear',76);
  healer.hp=other.hp=1;fighter.hp=320;
  const boss=spawn('lord',p.x+135,p.y);boss.hp=1;
  specialCast(healer);check(healer.cast?.allyId===0&&bone.hp===100,'lamp priority, no instant heal');
  render();check(invalid(l=>l[1].cast.allyId=2),'reject support target');
  applyControl(healer,'stun',.1);
  check(!healer.cast&&healer.lampCharges===2,'interrupt preserves charges');
  healer.stun=0;specialCast(healer);bone.x+=200;enemyStep(healer,.01);
  check(!healer.cast&&healer.lampCharges===2,'out of range cancels');
  bone.x-=200;complete(healer);
  check(bone.hp===380&&healer.lampCharges===1,'lamp heals once');
  cancelMonsterSupport(healer,true);check(healer.lampCharges===1,'no refuel on return');
  check(invalid(l=>l[1].lampCharges=3),'reject overfilled lamp');
  specialCast(healer);check(healer.cast.allyId===3,'reevaluate most injured');
  restoreProgress(save());walls=[];relief.fill(LAND);
  healer=enemies[1];fighter=enemies[3];check(healer.lampCharges===1&&healer.cast.allyId===3,'mid-heal reload');
  attack(healer);check(healer.lampCharges===0&&fighter.hp===600,'last charge');
  specialCast(healer);check(healer.cast.k==='volley','spent lamp fallback');
  check(save().level.enemies[1].lampCharges===0,'save exhausted lamp');
  other=enemies[2];specialCast(other);defeat(enemies[0]);
  check(!other.cast&&other.lampCharges===2,'death cancels heal');
  fighter.hp=fighter.max;specialCast(other);check(other.cast.k==='volley','no eligible patient fallback');

  reset();
  bone=unit('bone',105);const statue=unit('oathStatue',143);outsider=unit('bone',100,2);
  const hit=()=>{const hp=bone.hp;damage(bone,1,0,100);return hp-bone.hp};
  const raw=hit();specialCast(statue);render();check(!statueProtects(bone),'no ward during tell');attack(statue);
  check(statueProtects(bone)&&!statueProtects(statue)&&!statueProtects(outsider),'ward exclusions');
  render();check(invalid(l=>l[1].wardTime=-1),'reject invalid duration');
  const reduced=hit();check(reduced===round(raw*.7)&&bone.vx===30,'damage and knockback');
  const overlap=unit('oathStatue',132);complete(overlap);
  check(hit()===reduced&&bone.vx===30,'no stacking');
  defeat(overlap);bone.counterVuln=0;bone.stun=0;bone.x+=210;check(hit()===raw&&bone.vx===100,'exit area');
  bone.x-=210;const x=statue.x;enemyStep(statue,.2);check(statue.x===x,'anchored statue');
  enemyStep(statue,SUPPORT.statue.duration);check(!statueProtects(bone)&&statue.wait>0,'ward expires with downtime');

  reset();
  bone=unit('bone',99);bone.hp=500;const stitch=unit('stitch',145);
  outsider=unit('bone',102,2);outsider.hp=1;
  specialCast(stitch);check(stitch.cast?.allyId===0&&stitch.thread==null,'prefer wounded squadmate, delayed link');
  legacy.level.enemies=save().level.enemies;
  for(const foe of legacy.level.enemies)delete foe.squadId;
  legacy.level.enemies[1].thread=0;delete legacy.level.enemies[1].cast.allyId;
  check(decodeProgress(JSON.stringify(legacy)).level.enemies[1].thread===0,'legacy active thread, no squad');
  attack(stitch);check(stitch.thread===0,'link to ID zero');render();save();
  const share=floor(raw*.35);
  check(hit()===raw-share&&stitch.hp===1000-share,'direct share');
  damage(bone,1,0,0,false,true);check(stitch.hp===1000-share,'no DOT transfer');
  bone.x+=200;enemyStep(stitch,.01);check(stitch.thread==null,'distance breaks link');bone.x-=200;
  complete(stitch);applyControl(stitch,'stun',.3);check(stitch.thread==null,'control breaks link');
  stitch.stun=0;complete(stitch);stitch.hp=1;hit();check(!stitch.alive&&stitch.thread==null,'transfer may kill doll');

  reset();
  outsider=unit('bone',68);outsider.alive=false;
  const priest=unit('priest',129,1),corpse=unit('bone',91,1);corpse.alive=false;
  specialCast(priest);let grave=enemies[priest.cast.grave];
  check(grave?.alive&&corpse.raised&&!outsider.raised,'corpse priority and reservation');
  render();save();check(invalid(l=>l[grave.id].master=0),'reject marker with wrong owner');
  defeat(grave);check(!priest.cast&&!live('shadeGuard').length,'broken marker cancels');
  complete(priest);check(live('shadeGuard').length===1&&outsider.raised,'one shade');
  check(invalid(l=>l[live('shadeGuard')[0].id].life=-1),'reject negative summon life');
  const reserve=unit('bone',88,1);reserve.alive=false;
  specialCast(priest);check(priest.cast.grave==null&&!reserve.raised,'shade cap and ground fallback');
  attack(priest);enemyStep(live('shadeGuard')[0],7);specialCast(priest);grave=enemies[priest.cast.grave];
  check(grave?.alive&&reserve.raised,'expired shade clears slot');
  applyControl(priest,'freeze',.3);check(!grave.alive&&!priest.cast,'freeze cancels grave');
  priest.freeze=0;specialCast(priest);check(priest.cast.grave==null,'no recycling');
  const last=unit('bone',99,1);last.alive=false;specialCast(priest);grave=enemies[priest.cast.grave];
  defeat(priest);check(!grave.alive&&!live('shadeGuard').length,'priest death cancels grave');
  return {checks,raw,reduced,share}
 },oldArena);
 assert.deepEqual(errors,[]);console.log('ecology support OK',report)
}finally{await browser.close()}
