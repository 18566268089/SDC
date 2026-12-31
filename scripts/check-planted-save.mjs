// Resume real v31 attacks saved halfway through the old step. No production save IO.
import {isolated} from './expedition-fixture.mjs';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';

const previous='5197626';
let samples;
await isolated(async page=>{
 await page.evaluate(installWeaponFixture);
 samples=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;
  const arena=startWeaponTrial(),rows=[];
  gmMode=true;gmFlags.god=false;phase='play';modal='';
  for(const w of ['sword','katana','spear','sabre']){
   if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
   career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]='A';
   for(const kind of (w==='sword'?['light','heavy','thrust']:['light','heavy'])){
    p.gear.fill(null);p.gear[0]=arena.rollWeapon(w);arena.reset();
    const x=p.x,target=arena.foe(kind==='thrust'?110:52);
    if(kind==='thrust')trip.flags.swordPower=2;
    action(kind==='light'?'light':'heavy',false,{len:0});
    const a=p.act,m=moveFor(a),label=w+' '+kind;
    playAction(a,a.hitAt*.715);
    ensure(!a.hit&&m.advance>0&&abs(p.x-x-m.advance/2)<1e-6,label+' missing old step');
    const raw=JSON.stringify(snapshot());
    decodeProgress(raw);
    rows.push({label,raw,id:target.id,extreme:x+m.advance+m.reach,thrust:kind==='thrust',xEnd:x+m.advance})
   }
  }
  return rows
 })
},false,previous);

await isolated(async page=>{
 const count=await page.evaluate(rows=>{
  function restore(raw){
   const data=decodeProgress(raw);
   init();restoreProgress(data);gmMode=true;gmFlags.god=false;gmCombatReset();gmCombat.crit='off';
   modal='';phase='play'
  }
  for(const {label,raw,id,extreme,thrust,xEnd} of rows){
   restore(raw);
   const x=p.x,st=p.st,hp=enemies[id].hp;
   for(let pass=0;pass<2;pass++){
    const a=p.act,m=moveFor(a);
    ensure(!a.hit&&abs((thrust?xEnd:x)+m.reach-extreme)<1e-5,label+' received extra reach');
    if(!thrust)ensure(m.advance===0,label+' active stride');
    if(!pass)restore(JSON.stringify(snapshot()))
   }
   const a=p.act;
   while(p.act===a&&a.age<a.total){
    playAction(a,.01);
    ensure(thrust||abs(p.x-x)<1e-6,label+' player shifted after loading')
   }
   ensure(abs(p.x-(thrust?xEnd:x))<1e-6,label+' wrong final position');
   ensure(enemies[id].hp<hp&&gmCombat.hits.filter(h=>h.type==='weapon').length===1,label+' contact');
   if(!thrust)ensure(p.st===st,label+' stamina paid twice');
   const after=enemies[id].hp;
   restore(JSON.stringify(snapshot()));heroStep(.01);
   ensure(enemies[id].hp===after,label+' repeated contact')
  }
  return rows.length
 },samples);
 console.log('Resumed '+count+' beta.34 mid-stride snapshots, including full sword thrust.')
});
