// Run from SDC-pages with Node 22+ and playwright-core on NODE_PATH.
// Uses an isolated origin and local assets only. Set SDC_BROWSER=msedge for Edge.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const baseline='5a1583d';
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.stack);console.error(err.stack)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=resolve('docs'),origin='https://sdc-test.invalid';
 let previous=true;
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  const name=url.pathname.slice(1),path=resolve(root,name);
  if(!path.startsWith(root+sep))return route.abort();
  if(previous&&['index.html','data/bundle.js'].includes(name))
   return route.fulfill({contentType:(name.endsWith('html')?'text/html':'application/javascript')+'; charset=utf-8',
    body:execFileSync('git',['show',baseline+':docs/'+name],{maxBuffer:8e6})});
  if(name==='favicon.ico')return route.fulfill({status:204});
  return route.fulfill({path});
 });
 await page.goto(origin+'/index.html');
 const old=await page.evaluate(()=>{
  Math.random=()=>.55;
  p.gear[0]=loot('knife',3);const raw=JSON.stringify(snapshot());
  decodeProgress(raw);localStorage.setItem(SAVE_KEY,raw);
  return [SAVE_VERSION,p.gear[0].name,p.gear[0].val,totalGearScore(),raw]
 });
 previous=false;await page.reload();
 // Legacy stable and beta are separate slots. Exercise explicit import, never auto-load.
 const next=await page.evaluate(raw=>{
  restoreProgress(decodeProgress(raw));
  return [SAVE_VERSION,p.gear[0].name,p.gear[0].val,totalGearScore(),weaponBranch(),weaponLevel()]
 },old.pop());
 console.log('legacy dagger',old,next);
 assert.equal(old[0],25);assert.ok(next[3]>=old[3]);assert.ok(next[0]>=27);assert.ok(next[1].includes('双匕')&&old[2]===next[2]);assert.deepEqual(next.slice(4),['A',1]);
 const field=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)},eq=(v,t,msg)=>check(Math.abs(v-t)<1e-6,msg+' got '+v+' expected '+t);
  init();pendingStoryQueue=[];dialogueState=null;modal=null;home=true;
  p.gear.fill(null);startExpedition();phase='play';modal=null;
  const rand=Math.random,base={x:p.x,y:p.y},idle={len:0,angle:0};
  Math.random=()=>.99;
  function equipForTest(k,xp=0,b='A'){
   enemies=[];p.gear.fill(null);resetWeaponState();Object.assign(p,base,{hp:100,st:80,inv:0,face:1,guard:false,vx:0,vy:0});
   career.weaponXp[k]=xp;career.weaponBranches[k]=b;
   const g=p.gear[0]=loot(k,0);g.val=100-H.power;
   trip.flags={};p.cd.roll=0;return g
  }
  function foe(d,angle=0){
   const pos=ahead(p,angle,d),q=spawn('bone',pos.x,pos.y);
   Object.assign(q,pos,{hp:100000,max:100000,r:5,face:-1,baseR:0,delay:0,alive:true});
   return q
  }
  function attack(combo=0,heavy=false){
   p.combo=combo;setAttack(heavy?'heavy':'light',0);
   const a=p.act;a.charging=false;strike(a);return a
  }
  const testShape=(w,i,x,y)=>hitTestShape({x:0,y:0},{x,y:y*depth,r:0},0,weaponMove(w,i));
  check(testShape('sword',0,66,21)&&!testShape('sword',0,40,24)&&!testShape('sword',0,-1,0),'sword rectangle');
  check(testShape('sabre',0,10,31)&&!testShape('sabre',0,-5,22)&&testShape('sabre',3,-44,0),'sabre shapes');
  check(!testShape('spear',0,15,12)&&testShape('spear',0,100,4),'spear width');
  check(testShape('axe',0,30,42)&&!testShape('axe',0,20,45),'axe arc');
  equipForTest('knife');let e=foe(28);const marks=[];
  for(let i=0;i<3;i++){attack(i);marks.push(e.knifeMarks)}
  check(marks.join()==='1,2,4','knife marks '+marks);
  eq(100000-e.hp,2*85+2*58,'two separate 58% contacts');
  const st=p.st;labels=[];attack(0,true);
  eq(p.st-st,12,'knife stamina');eq(e.knifeMarks,0,'consume');
  check(labels.some(l=>l.str==='✦ 285'),'five-mark explosion');
  equipForTest('knife');e=foe(20);Math.random=()=>.001;
  const h0=e.hp;attack();eq(e.knifeMarks,2,'crit mark');
  const front=h0-e.hp;e.face=1;const h1=e.hp;attack();
  check(h1-e.hp>front,'flank crit');
  Math.random=()=>.99;statusStep(e,5,()=>{});eq(e.knifeMarks,0,'mark expiry');
  equipForTest('knife',120,'B');e=foe(18);const nearby=foe(24);
  markKnife(e,3,true);e.hp=1;attack();
  check(e.alive===false&&nearby.knifePoison&&nearby.knifeMarks>=4,'contagion on death');
  const poisoned=nearby.hp;updateEnemyStatuses(nearby,.5);check(poisoned>nearby.hp,'poison ticking');
  equipForTest('knife',500);e=foe(25);p.cd.roll=1;markKnife(e,5,false);attack(0,true);
  eq(p.cd.roll,.5,'master roll cd');
  equipForTest('sword');e=foe(25);p.st=55;e.cast={age:.1,d:.5,k:'slash'};
  attack(2);eq(p.st,67,'sword interruption stamina');check(!e.cast&&e.interruptLock===4,'interrupt lock');
  e.cast={age:.1,d:.5,k:'slash'};attack(2);eq(p.st,67,'same target cooldown');
  eq(guardCost(),H.blockCost*.85,'block cost');
  p.guard=true;p.parryTime=1;hurt(10,0,e);eq(trip.flags.swordPower,2,'parry layers');
  const normal=weaponMove('sword',3);
  p.st=50;const thrust=attack(0,true);
  check(thrust.follow&&thrust.sureCrit&&moveFor(thrust).advance===0,'sword close thrust');
  eq(thrust.hitAt,normal.contact*.55,'sword start');eq(p.st,60,'sword refund');
  equipForTest('sword',120,'B');e=foe(96);attack(2);check(e.hp<e.max,'sword ranged wave');
  equipForTest('sabre');e=foe(20);const behind=foe(20,PI);
  p.st=55;action('heavy',false,idle);strike(p.act);
  check(e.hp<e.max&&behind.hp<behind.max,'360 hit');
  eq(p.st,55-A.heavy[7]*.5,'stamina refund');eq(trip.flags.moonDance,4,'stack + bonus');
  eq(stat('moveSpd'),.10,'moon move');eq(stat('speed'),1.30,'moon speed');
  ageWeaponState(trip.flags,3.51);check(!trip.flags.moonDance,'dance timer');
  equipForTest('sabre',500,'B');e=foe(28);keys.add('KeyK');
  setAttack('heavy',0);let spin=p.act;playAction(spin,spin.total);
  keys.delete('KeyK');check(e.bleed>0&&spin.beatIndex===4,'sabre channel');
  moonGain(trip.flags,10,false);check(fx.some(q=>q.moonHeal),'master orb');
  equipForTest('spear');const near=foe(29),mid=foe(54),tip=foe(95);
  labels=[];attack();const curve=[near,mid,tip].map(x=>x.max-x.hp);
  check(curve.join()==='92,123,185'&&labels.some(l=>l.color==='#bfc4ca')&&tip.vx===mid.vx,'spear light curve and even push '+curve);
  tip.baseR=.2;const hp=tip.hp;attack();
  eq(hp-tip.hp,round(112*1.5*(1-.1*.7)),'30% pierce');
  equipForTest('spear');let row=[100,89,79,65,58,46].map(d=>foe(d));attack(0,true);
  check(row[1].max-row[1].hp===row[0].max-row[0].hp&&row[2].hp>row[1].hp,'chain sorted and capped');
  equipForTest('spear',120,'B');e=foe(30,PI);
  setAttack('heavy',0);spin=p.act;playAction(spin,spin.hitAt);
  check(spin.spearPhase==='finish'&&spin.spearH===1&&e.hp<e.max&&!e.vx,'tap, first contact holds target');
  const remaining=e.hp;
  orbs=[{owner:e,x:p.x+10,y:p.y,v:10,a:PI,age:0,r:2}];hitstop=0;step(.01);
  check(orbs.length===0&&e.hp<remaining,'spear projectile reflect');
  playAction(spin,spin.total);check(e.vx<0,'finisher pushes');
  equipForTest('axe',120,'B');e=foe(34);p.st=100;
  action('heavy',false,idle);const twin=p.act;
  check(twin.twin&&!twin.charging&&p.hp<100&&p.st<100,'axe health/stamina');playAction(twin,twin.total*.4);
  const first=e.hp;playAction(twin,twin.total*.6);check(e.max>first&&first>e.hp,'twin beats');
  equipForTest('axe',500);e=foe(32);p.guard=true;p.parryTime=0;hurt(20,0,e);
  eq(trip.flags.axeCounter,2.15,'counter duration');setAttack('heavy',0);
  eq(p.act.chargeRate,1/(.6*.9),'axe speedup');p.act.armored=true;p.guard=false;p.inv=0;
  const before=p.hp;hurt(20,0,e);eq(before-p.hp,round(20*(1-stat('armor'))*.65),'master armour');
  for(const k of ['sabre','knife','spear']){
   equipForTest(k);p.act={k:'roll',age:0,total:.1,a:0,evaded:true};playAction(p.act,.1);
   e=foe(22);const follow=attack();check(follow.follow,'roll follow '+k);
   if(k==='knife')eq(e.knifeMarks,2,'shadow stab');
   if(k==='sabre')eq(moveFor(follow).arc,PI/2,'step cut');
   if(k==='spear')eq(e.max-e.hp,round(112*1.5*1.5*1.1),'perfect roll tip')
  }
  Math.random=rand;
  return {marks,refund:12,curve,branchCount:5}
 });
 console.log('strike, shape, follow-up, branches',field);
 const hooks=await page.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)},eq=(v,t,msg)=>check(Math.abs(v-t)<1e-6,msg+' got '+v+' expected '+t);
  init();pendingStoryQueue=[];dialogueState=null;home=true;p.gear.fill(null);
  modal='arsenal';openArsenal();demo.tab='dummy';
  const rand=Math.random;Math.random=()=>.99;
  const report={};
  function configure(key,mod,value,crit=false){
   const g=p.gear[0]=loot(key,0);g.val=100-H.power;
   if(mod)g.mods=[{key:mod,value}];
   resetDummy();dummy.forceCrit=crit;demo.weapon=key;demoPanel()
  }
  function click(k){
   const b=el('panel').querySelector('[data-dummy="'+k+'"]');
   check(b,'missing button '+k);b.click()
  }
  for(const [k,mod,value] of [['sword','parrySt',10],['knife','crit',.9],['sabre','moveSpd',.1],['spear','speed',.25],['axe','maxHpPct',.1]]){
   const series=[];
   for(const v of [0,value]){
    configure(k,mod,v,['knife','spear'].includes(k));
    if(k==='sword'){
     click('parry');check(dummy.swordPower===2,'dummy sword layers');
     click('heavy');series.push([dummy.dummyStats.extra,dummy.dummyStats.weapon])
    }else if(k==='knife'){
     click('light');eq(dummy.target.knifeMarks,2,'critical marks');
     series.push([dummy.dummyStats.weapon,stat('critDmg')])
    }else if(k==='sabre'){
     const speed=stat('speed',dummy);click('light');eq(dummy.moonDance,1,'dummy moon');
     series.push([dummy.dummyStats.weapon,speed])
    }else if(k==='spear'){
     click('light');const tip=dummy.dummyStats.weapon;
     // Visit the inner preset through the new per-move reach stops.
     const inner=weaponFamilies.spear.innerEnd*min(spearBand({combo:1}),spearBand({combo:2}));
     for(let i=0;i<10&&dummySpearDistance()>=inner;i++)click('distance');
     check(dummySpearDistance()<inner,'inner distance preset');
     click('light');check(dummy.popups.at(-1).col!=='#bfc4ca','sweep has no inner penalty');
     click('light');check(dummy.popups.at(-1).col==='#bfc4ca','grey weak uppercut');
     series.push([tip,dummy.dummyStats.weapon-tip])
    }else{
     click('heavy');eq(dummy.target.shred,5,'full dummy smash');
     series.push([dummy.dummyStats.weapon,stat('speed')])
    }
    check(dummy.dmg>0,'no damage');showDemo(performance.now())
   }
   const [lo,hi]=series;check(hi[0]>lo[0],k+' hook');
   if(k==='sword'){eq(hi[0]-lo[0],56,'10 stamina parry');check(hi[1]>lo[1],'sword heavy')}
   if(k==='knife')eq(hi[1]-lo[1],.3,'95% capped crit converts 15% overflow');
   if(k==='sabre'){eq(hi[1]-lo[1],.1,'move to speed');eq(hi[0],round(100*.88*1.02*1.35),'dance damage')}
   if(k==='spear'){eq(hi[1],lo[1],'no tip bonus inside');eq(hi[0],round(100*1.12*1.5*1.1*(stat('critDmg')+.25)),'tip crit')}
   if(k==='axe')eq(hi[0],round(100*1.48*2.66*1.35*1.22),'HP to heavy');
   report[k]=series
  }
  configure('axe','speed',.4);eq(stat('speed'),1.2,'half speed');
  click('power');click('heavy');check(!dummy.target.shred,'quick hit should not shred');
  eq(dummy.anim.chargeRate,1.2,'charge speed');
  configure('knife');for(let i=0;i<3;i++)click('light');
  eq(dummy.target.knifeMarks,4,'wooden dummy 1 1 2');click('heavy');
  eq(dummy.lastBurst,5,'dummy 5 marks');
  configure('spear');career.weaponXp.spear=500;demoPanel();check(el('panel').textContent.includes('Lv.5'),'master level');
  Math.random=rand;return report
 });
 console.log('dummy hooks [baseline, equipped]',hooks);
 const saves=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;modal=null;p.gear.fill(null);
  startExpedition();phase='play';modal=null;
  const results=[];
  for(const k of baseWeapons())for(const b of ['A','B']){
   career.weaponXp[k]=120;career.weaponBranches[k]=b;resetWeaponState();
   p.gear[0]=loot(k,1);p.combo=2;setAttack('light',0);strike(p.act);
   setAttack('heavy',0);
   if(p.act.charging){keys.add('KeyK');playAction(p.act,.55);keys.delete('KeyK')}
   else playAction(p.act,p.act.total*.48);
   const s=decodeProgress(JSON.stringify(snapshot()));
   if(s.career.weaponBranches[k]!==b||s.career.weaponXp[k]!==120)throw Error('save '+k+b);
   results.push(k+b)
  }
  return results
 });
 assert.equal(saves.length,10);console.log('mid-action save variants',saves.length);
 assert.deepEqual(errors,[]);
 console.log('browser errors:',errors.length);
}finally{await browser.close()}
