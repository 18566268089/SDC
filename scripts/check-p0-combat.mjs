// From SDC-pages. --baseline replays the exact old entry with its matching local assets.
import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {installWeaponFixture} from './p0-weapon-fixture.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24*1024*1024}).trimEnd();
const baseline=process.argv.includes('--baseline'),base='142f560';
const version=JSON.parse(baseline?git('show',base+':docs/version.json'):readFileSync('docs/version.json'));
console.log({baseline,head:git('rev-parse','--short','HEAD'),version:version.version,build:version.build,
 entry:baseline?git('rev-parse',base+':docs/index.html'):git('hash-object','docs/index.html'),
 data:baseline?git('rev-parse',base+':docs/data/bundle.js'):git('hash-object','docs/data/bundle.js')});

const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],origin='https://p0-combat.invalid',root=resolve('docs');
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
  if(baseline&&/\.(html|css|js|json)$/.test(path)){
   const type={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json'}[path.split('.').pop()];
   return route.fulfill({contentType:type+'; charset=utf-8',body:git('show',base+':docs'+url.pathname)})
  }
  return route.fulfill({path})
 });
 await page.addInitScript(installWeaponFixture);
 await page.clock.install({time:Date.UTC(2026,0,1)});
 await page.clock.pauseAt(Date.UTC(2026,0,1,0,0,1));
 await page.goto(origin+'/index.html');
 assert.deepEqual(errors,[]);
 const arena=await page.evaluate(()=>{
  init();pendingStoryQueue=[];dialogueState=null;modal='';
  const {reset,foe,start,seed,rollWeapon}=startWeaponTrial();
  gmMode=true;phase='play';modal='';el('veil').hidden=true;
  window.fight={
   foe,heavy:()=>action('heavy',false,{len:0,angle:0}),
   setup(w,b){
    if(!career.unlockedWeapons.includes(w))career.unlockedWeapons.push(w);
    gmFlags.god=gmFlags.oneHit=false;bonus=makeBonus(trip.stacks);
    career.skills=newSkillState();p.gear.fill(null);p.gear[0]=rollWeapon(w);
    career.weaponXp[w]=mastery.kills[2];career.weaponBranches[w]=b;
    reset();p.st=100;
    if(currentWeapon()!==w||weaponBranch()!==b||weaponLevel()!==3)throw Error('fixture '+w+b)
   },
   result:()=>({k:p.act?.k,paid:p.act?.paid??null,st:p.st})
  };
  return {start,seed}
 });
 console.log('arena',arena);
 const matrix=[];
 for(const w of ['sword','katana','spear','sabre'])for(const b of ['A','B']){
  const direct=await page.evaluate(([w,b])=>{
   fight.setup(w,b);let error;
   try{fight.heavy()}catch(e){error=e.message}
   return {...fight.result(),error}
  },[w,b]);
  const fee=!baseline&&w==='spear'&&b==='B'?10*.94:15.04;
  assert.equal(direct.k,'heavy');assert(Math.abs(direct.st-(100-fee))<1e-7);
  assert.equal(direct.paid,baseline?null:fee);
  assert.equal(direct.error,baseline?'hStam is not defined':undefined);
  matrix.push([w,b,direct.paid,direct.st,direct.error]);
  if(baseline)continue;
  await page.evaluate(([w,b])=>fight.setup(w,b),[w,b]);
  await page.keyboard.down('k');
  const real=await page.evaluate(()=>{heroStep(1/120);return fight.result()});
  await page.keyboard.up('k');
  assert.deepEqual(real,{k:'heavy',paid:direct.paid,st:direct.st},'real key '+w+b);
  await page.evaluate(([w,b])=>{
   const {setup,heavy}=fight;
   const check=(ok,msg)=>{if(!ok)throw Error(w+b+' '+msg)};
   setup(w,b);trip.flags.drum=true;bonus.drum=4;
   heavy();check(p.act?.paid===0&&p.st===100&&!trip.flags.drum,'free');
   setup(w,b);trip.flags.qHeavyDisc=1;
   const regular=(w==='spear'&&b==='B'?10:16)*.94,expected=regular*(1-nodeRule(7).cost);
   heavy();check(expected<regular&&Math.abs(p.act.paid-expected)<1e-8&&Math.abs(100-p.st-expected)<1e-8&&!trip.flags.qHeavyDisc,'discount');
   setup(w,b);p.st=0;trip.flags.qHeavyDisc=1;trip.flags.shadowStrike=true;
   heavy();check(!p.act&&!p.st&&trip.flags.qHeavyDisc===1&&trip.flags.shadowStrike&&!gmCombat.events.length,'insufficient');
   setup(w,b);gmFlags.god=true;heavy();check(p.st===100&&p.act.paid===0,'god');
   setup(w,b);p.st=regular-.005;heavy();check(p.act.paid===regular-.005&&p.st===0,'epsilon');
   setup(w,b);heavy();const prev=p.act;p.st=0;
   action('roll',false,{len:0});check(p.act===prev&&gmCombat.events.length===1,'failed cancel');
   p.st=80;action('roll',false,{len:0});
   check(p.act.k==='roll'&&gmCombat.events.filter(e=>e.phase==='取消'&&e.id===1).length===1,'cancel once')
  },[w,b])
 }
 console.table(matrix);
 if(!baseline)console.log('journal',await page.evaluate(()=>{
  const {setup,foe,heavy}=fight;
  const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify(gmCombat.events.slice(0,6)))};
  const events=phase=>gmCombat.events.filter(v=>v.phase===phase);
  const tick=dt=>playAction(p.act,dt);
  const report={};
  setup('sabre','B');keys.add('KeyK');foe(30);foe(42);heavy();
  // A large simulation step crosses four contacts. Refund once across all targets.
  tick(p.act.total);
  const hits=events('命中'),refund=events('返耐');
  check(hits.length===8&&hits.every(v=>v.id===1&&v.type==='weapon'&&v.hpLoss>0),'four beats, two targets');
  const dance=events('月舞结算');
  check(dance.length===4&&hits.filter(v=>v.beat===1).every(v=>v.resourceBefore===0&&v.resource===0)&&
   dance.at(-1).resource===4&&dance[0].resource===10,'settle moon stacks after all targets in beat');
  for(let i=1;i<=4;i++)check(new Set(hits.filter(v=>v.beat===i).map(v=>v.target)).size===2,'per enemy '+i);
  check(refund.length===1&&abs(refund[0].refund-7.52)<1e-7&&abs(p.st-92.48)<1e-7,'refund once');
  check(gmCombatHTML().includes('已返 7.52'),'journal UI');
  report.sabre={hits:hits.length,refund:gmFixed(refund[0].refund),st:gmFixed(p.st)};
  setup('katana','A');trip.flags.katanaIntent=10;controlDown('heavy','test');heroStep(.01);
  check(p.act?.charging,'actual hold');
  hurt(15,0,foe(48));heroStep(.01);
  check(events('中断').length===1&&!p.act&&!heavyHeld(),'enemy hit cancels unarmored charge');
  setup('sabre','B');controlDown('heavy','test');heroStep(.01);
  resetWeaponPose();heroStep(.01);
  check(events('中断').length===1&&!p.act&&!heavyHeld(),'equipment change cannot restart held spin');
  setup('sword','A');gmFlags.god=true;action('roll',false,{len:0});
  check(p.act.paid===0&&p.st===100,'no phantom GM roll cost');
  for(const free of [true,false]){
   setup('sabre','A');foe(30);foe(42);
   if(free){bonus.drum=4;trip.flags.drum=true}else trip.flags.qHeavyDisc=1;
   p.st=50;heavy();const paid=p.act.paid;tick(p.act.total);
   const drum=free?12:0;
   check(abs(p.st-(50-paid*.5+drum))<1e-7&&events('返耐').length===1&&abs(events('返耐')[0].refund-paid*.5)<1e-7,'free/discounted refund');
   if(free)check(events('回耐').length===1&&events('回耐')[0].gain===drum,'drum recovery is separate')
  }
  setup('sword','A');heavy();tick(p.act.total);
  check(events('挥空').length===1&&!gmCombat.count,'miss');
  setup('sword','A');const wallTarget=foe(65);heavy();
  walls.push({x:p.x+44,y:p.y,r:5,kind:[...highCover][0]});
  try{tick(p.act.total)}finally{walls.pop()}
  check(events('遮挡').some(v=>v.target===wallTarget.id)&&!gmCombat.count,'occluded');
  setup('sword','A');
  const shield=foe(44),immune=foe(50),lethal=foe(56);
  shield.wardHp=999;immune.boss=true;immune.phaseLock=1;lethal.hp=1;
  heavy();tick(p.act.total);
  const blocked=events('命中').find(v=>v.target===shield.id);
  check(blocked?.hpLoss===0&&blocked.absorbed===999-shield.wardHp&&blocked.absorbed>0,'ward');
  check(events('转阶段免疫').some(v=>v.target===immune.id),'immune');
  check(events('命中').some(v=>v.target===lethal.id&&v.killed&&v.hpLoss===1),'overkill');
  check(gmCombat.count===2&&gmCombat.hits.every(t=>t.actionId===1&&t.beat===1),'join to raw GM hits');
  report.ward=blocked.absorbed;
  setup('sword','B');const victim=foe(52);p.combo=1;p.link=.3;
  action('light',false,{len:0});tick(p.act.total);
  check(gmCombat.hits.some(h=>h.label==='剑气'&&h.actionId===1&&h.targetId===victim.id),'blade + wave');
  setup('katana','A');const target=foe(109);trip.flags.katanaIntent=10;
  keys.add('KeyK');heavy();tick(.75);keys.delete('KeyK');tick(.08);hurt(90,0,target);
  tick(p.act.total);action('light',false,{len:0});
  for(const f of fx.filter(f=>f.k==='katanaBloom')){
   f.age=f.delay;D5Live.within(f,()=>{stepKatanaEffect(f,0);stepKatanaEffect(f,0)})
  }
  const blooms=gmCombat.hits.filter(h=>h.label==='见切刀花');
  check(blooms.length>0&&blooms.every(t=>t.actionId===1&&t.type==='extra'&&t.targetId===target.id)&&gmCombat.serial===2,'delayed credit');
  report.late=blooms.length;
  setup('spear','B');resetDummy();dummyHit('heavy');
  const practiceHits=2+Math.floor(1/spearTiming(dummy).interval);
  check(events('命中').length===practiceHits&&events('命中').every(v=>v.training&&v.st===null&&v.hpLoss===null),'training vs real');
  gmCombat.frozen=true;dummyHit('heavy');check(events('命中').length===practiceHits,'frozen');
  gmCombat.frozen=false;for(let i=0;i<50;i++)dummyHit('heavy');
  check(gmCombat.events.length===96&&gmCombat.hits.length===36,'bounded');
  setup('sword','A');gmMode=false;foe(45);heavy();tick(p.act.total);
  check(!gmCombat.events.length&&!gmCombat.hits.length&&p.st<100,'ordinary mode');
  // All other families share these entry points. Only verify starts and cancellations here.
  const rest=Object.keys(weaponFamilies).filter(w=>!['sabre','spear','katana','sword'].includes(w));
  check(rest.length===10,'weapon family count');
  for(const w of rest)for(const k of ['light','heavy']){
   setup(w,'A');
   if(w==='eclipseStaff')Object.assign(trip.flags,{element1:1,element2:2});
   action(k,false,{len:0});
   check(p.act?.weapon===w&&p.act.k===k&&(k==='light'||p.act.paid===15.04),w+' '+k);
   check(canStart('roll'),w+' cancel eligibility');
   action('roll',false,{len:0});check(p.act.k==='roll',w+' roll')
  }
  report.otherStarts=rest.length*2;
  return report
 }));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
