// Run from SDC-pages with Node 22+ and playwright-core on NODE_PATH.
// Uses an isolated origin and local assets only. Set SDC_BROWSER=msedge for Edge.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const baseline='5a1583d';
const item=JSON.parse(readFileSync('docs/data/item.json','utf8'));
for(const [sheet,n] of Object.entries({weapon_family:14,affix_def:17,mythic_mod:9,set_def:6,rune_def:12,runeword_def:8,unique_def:8,gear_tier:3})){
 assert.equal(item[sheet].length,n,sheet);
 assert.equal(new Set(item[sheet].map(r=>r.id)).size,n);
}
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
  const randomBefore=Math.random;Math.random=()=>.57;
  p.gear=['wallSword','soulPlate','muteBell','crownHelm','greaves','gauntlets'].map(k=>loot(k,3,1,1));
  for(const [i,key,value] of [[0,'pierce',.12],[1,'maxHp',25],[2,'statusDmg',.18],[3,'magic',.16]]){
   const g=p.gear[i];g.mods=[{key,value,name:key},{key:'crit',name:'暴击',value:.05},{key:'moveSpd',name:'移速',value:.05}];
   g.m3=true;g.plus=3;syncLegacyMods(g)
  }
  p.gear[1].runes=['runeVamp'];p.hp=stat('hp');
  const mail=loot('knife',3);services.salvageMail.push(mail);
  const raw=JSON.stringify(snapshot());decodeProgress(raw);
  localStorage.setItem(SAVE_KEY,raw);Math.random=randomBefore;
  return [SAVE_VERSION,totalGearScore(),p.hp,setCount('watch')]
 });
 assert.equal(old[0],25);
 previous=false;
 await page.reload();
 const migrated=await page.evaluate(()=>{
  const raw=JSON.stringify(snapshot()),s=decodeProgress(raw);
  const keys=s.hero.gear.slice(0,4).map(g=>g.mods[0].key);
  const result=[s.version,totalGearScore(),stat('hp'),setCount('watch'),keys,s.hero.gear[1].mods[0].value];
  if(!readyToSave||!s.hero.gear[0].m3||!s.hero.gear[0].mods[0].native||!s.services.salvageMail[0].name.includes('双匕'))throw Error('migration');
  if(s.hero.gear.some(o=>o.mod.key!==o.mods[0].key||o.mod2.key!==o.mods[1].key))throw Error('mod aliases');
  restoreProgress(s);if(JSON.stringify(snapshot().hero.gear)!==JSON.stringify(s.hero.gear))throw Error('second decode');
  for(const mutate of [g=>g.mods[0].key='pierce',g=>g.mods[0].stars=5,g=>g.ascendFactor=2,g=>g.mods[0].native=false]){
   const bad=JSON.parse(raw);mutate(bad.hero.gear[0]);let rejected=false;
   try{decodeProgress(JSON.stringify(bad))}catch{rejected=true}
   if(!rejected)throw Error('corrupt item accepted')
  }
  return result
 });
 console.log('migration',old,migrated);
 assert.equal(migrated[0],27);assert.ok(migrated[1]>=old[1]&&migrated[2]>=old[2]);assert.equal(migrated[3],5);
 assert.deepEqual(migrated[4],['breakDef','maxHpPct','dotDmg','magic']);assert.equal(migrated[5],.114);
 await page.evaluate(()=>{
  let seed=260507;
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 });
 const report=await page.evaluate(()=>{
  const check=(v,label)=>{if(!v)throw Error(label)};
  const exact=(a,b,msg)=>check(Math.abs(a-b)<1e-7,msg+' '+a+' vs '+b);
  const rand=Math.random;
  const click=k=>{
   const b=el('panel').querySelector('[data-work="'+k+'"]');
   check(b&&!b.disabled,'disabled/missing '+smithTab+'/'+k+' '+b?.textContent);b.click()
  };
  function bench(tab,g){
   modal=['temper','craft'].includes(tab)?'smith':'enchanter';smithTab=tab;
   forgeResult=null;chosenGear=g;reforgeLocks.clear();renderSmith()
  }
  init();dialogueState=null;pendingStoryQueue=[];home=true;
  p.gear=Array(6).fill(null);p.bag=[];vault.items=[];
  unlockedWorldTier=2;worldTier=2;
  for(const k of ['coin','dust','nightCore','erodeCore'])giveCampItem(loot(k,0,k==='coin'?900000:500));
  for(const set of Object.values(gearSets)){
   const slots=set.items.map(k=>catalog[k][5]).sort();
   check(slots.join('')==='12345',set.id+' slots');
   for(const k of set.items)p.gear[catalog[k][5]]=loot(k,4);
   for(const k of [...gearKeys.filter(k=>!catalog[k][5]),'uBloodCleaver','uEmberBlade']){
    p.gear[0]=loot(k,4);check(setCount(set.id)===5,'weapon counted')
   }
  }
  p.gear.fill(null);
  for(const k of uniqueKeys){
   const def=uniqueDefs[k];check(zoneUniques(def.bossZone).length===2,'zone pool');
   for(let j=0;j<25;j++){
    const g=loot(k,4,1,2);p.gear[g.type]=g;
    check(g.unique&&g.grade===4&&g.mods[0].native&&def.nativePool.includes(g.mods[0].key)&&g.mods.every(m=>m.roll>=1),'unique '+k)
   }
  }
  check(totals(Object.values(activeSets()))===0,'unique in set');
  check(bestiaryPanel().includes(catalog.uGreedRing[1]),'codex');
  for(const key of gearKeys){
   const type=catalog[key][5];if(!isFlatGear(type))continue;
   for(const tier of [0,1]){
    const red=gearRange({key,type,grade:4,tier})[1],next=gearRange({key,type,grade:3,tier:tier+1})[0];
    check(round(red)<round(next),'grade overlap '+key+' '+red+' '+next)
   }
  }
  p.gear.fill(null);
  const main=p.gear[0]=loot('sword',4,1,0);
  bench('reforge',main);
  check(el('panel').querySelector('[data-work="lock-0"]').disabled,'native lock');
  const before=JSON.stringify(main.mods.slice(0,2)),third=JSON.stringify(main.mods[2]);
  click('lock-1');click('apply');
  check(JSON.stringify(main.mods.slice(0,2))===before&&JSON.stringify(main.mods[2])!==third,'locked reroll');
  const myth=main.mythicMod,mods=JSON.stringify(main.mods);
  click('rerollMythic');check(myth!==main.mythicMod&&mods===JSON.stringify(main.mods),'mythic reroll');
  bench('temper',main);
  for(let i=0;i<3;i++)click('apply');
  check(totals(main.mods.map(m=>m.stars))===1,'+3');
  const stars=main.mods.map(m=>m.stars).join(',');
  bench('ascend',main);click('apply');exact(main.ascendFactor,.70,'init1');
  check(main.plus===3&&stars===main.mods.map(m=>m.stars).join(','),'keep stars');
  bench('inherit',main);
  for(const target of [.80,.90,.95]){click('restoreRoll');exact(main.ascendFactor,target,'refine')}
  exact(main.rollRatio,.95*main.origRollRatio,'cap1');
  bench('temper',main);for(let i=0;i<4;i++)click('apply');
  bench('ascend',main);click('apply');
  check(main.plus===7&&totals(main.mods.map(m=>m.stars))===2,'keep +7');
  exact(main.ascendFactor,.65,'init2');exact(main.ascendCap,.90,'cap2');
  bench('inherit',main);for(let i=0;i<3;i++)click('restoreRoll');exact(main.ascendFactor,.9,'restored2');
  bench('temper',main);click('apply');click('apply');
  check(main.plus===9&&totals(main.mods.map(m=>m.stars))===3,'+9');
  for(const m of main.mods)exact(m.value,roundMod(m.key,m.unstarred*(1+.25*m.stars)),'star scaling');
  const resetMods=main.mods.map(m=>m.key).join();
  click('resetTemper');
  check(main.val===main.baseVal&&main.plus===0&&!main.m3&&!main.m6&&!main.m9&&main.mods.every(m=>m.stars===0)&&main.mods.map(m=>m.key).join()===resetMods,'reset');
  const donor=loot('sword',4,1,2);donor.origRollRatio=1;donor.mods[0].roll=1.15;
  donor.runes=['runeEmber','runeThunder'];giveCampItem(donor);
  bench('inherit',main);click('donor-'+donor.id);click('apply');
  check(!p.bag.includes(donor)&&main.origRollRatio===1&&main.mods[0].roll===1.15&&countCampItem('runeThunder')===1&&countCampItem('runeEmber')===1,'fusion');
  for(const q of [1,2,3])check(!canAscend(loot('sword',q)),'low quality ascension');
  const legendary=p.gear[1]=loot('mail',3,1,1);bench('temper',legendary);
  for(let i=0;i<6;i++)click('apply');
  check(legendary.sockets===2,'legendary socket');click('resetTemper');check(legendary.sockets===2,'keep sockets');
  const blue=p.gear[2]=loot('ring',1);bench('reforge',blue);
  check(el('panel').querySelector('[data-work="apply"]').disabled,'blue reroll');
  const unique=p.gear[3]=loot('uAegisCrown',4);bench('ascend',unique);click('apply');
  check(unique.tier===1&&unique.unique,'ascend unique');
  const uSac=loot('uAegisCrown',4,1,2);uSac.origRollRatio=.96;uSac.mods[0].roll=1.11;
  unique.origRollRatio=.93;unique.mods[0].roll=1.12;
  uSac.runes=['runeFrost'];giveCampItem(uSac);
  bench('inherit',unique);click('donor-'+uSac.id);click('apply');
  exact(unique.origRollRatio,.99,'unique roll bonus');exact(unique.mods[0].roll,1.15,'native cap');
  check(!p.bag.includes(uSac)&&countCampItem('runeFrost')===1,'unique fusion');
  const bp=loot('bp_sabre',1,8),mat=loot('ingot',1,20);giveCampItem(bp);giveCampItem(mat);
  smithTier=1;chosenPlan=bp;chosenMat=mat;bench('craft');
  Math.random=()=>.01;
  for(let i=0;i<6;i++){click('apply');check(forgeResult?.grade===(i===5?4:craftOddsFor(1,1).findIndex(n=>n>0)),'pity '+i);if(i<5)click('apply')}
  check(!career.forgePity,'pity reset');Math.random=rand;
  decodeProgress(JSON.stringify(snapshot()));
  return [main.tier,main.ascendCount,main.ascendFactor,main.rollRatio,legendary.sockets,forgeResult.grade]
 });
 console.log('sets, native pools, bands, smith controls, ascension, fusion, pity',report);
 const combatReport=await page.evaluate(()=>{
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-7,msg+' '+a+' vs '+b);
  const click=k=>{
   const btn=el('panel').querySelector('[data-work="'+k+'"]');
   check(btn&&!btn.disabled,'not clickable: '+k+' '+btn?.textContent);
   btn.click()
  };
  const rand=Math.random;
  p.bag=[];vault.items=[];p.gear.fill(null);
  const g=p.gear[0]=loot('sword',4,1,2);g.mods=[];g.mythicMod=null;syncLegacyMods(g);
  giveCampItem(loot('coin',0,9999));
  const add=(k,n=1)=>{const o=loot(k,0,n);giveCampItem(o);return String(o.id)};
  const ember=add('runeEmber',6),thunder=add('runeThunder');
  modal='enchanter';smithTab='socket';chosenGear=g;chosenRune=null;forgeResult=null;renderSmith();
  click(ember);click('apply');check(el('panel').textContent.includes('超载炎雷'),'codex');
  check(el('panel').querySelector('[data-work="'+thunder+'"]').textContent.includes('超载炎雷'),'match hint');
  click(ember);click('apply');check(runeProcCount('burn')===2&&hasRuneProc('burn'),'double fire');
  click('unsocket-0');click(thunder);click('apply');
  check(hasRuneword('overload')&&runeSummaryHTML(g).includes('超载炎雷'),'overload');
  for(const w of DB.all('runeword_def')){
   for(const runes of [[w.runeA,w.runeB],[w.runeB,w.runeA]])
    check(gearRuneword({type:w.slotKind-1,runes})?.code===w.code,'pair '+w.code);
   check(!gearRuneword({type:w.slotKind%3,runes:[w.runeA,w.runeB]}),'wrong slot')
  }
  click('fuse');click(ember);click(ember);click(ember);click('apply');
  check(forgeResult.key===runeDefs.runeEmber.fuseTarget,'direct fuse');
  const ice=add('runeFrost',2);renderSmith();
  click(ice);click(ice);click(ember);click('apply');
  check(forgeResult.grade===3,'mixed fuse');
  const red1=add('runeAegis'),red2=add('runePlague');renderSmith();
  click(red1);click(red2);click('apply');click('selectRune-runeEclipse');
  check(countCampItem('runeEclipse')===1&&!countCampItem('runePlague')&&!countCampItem('runeAegis'),'red selection');
  decodeProgress(JSON.stringify(snapshot()));
  g.runes=[];
  modal='arsenal';openArsenal();demo.tab='dummy';demoPanel();
  const pressDummy=k=>el('panel').querySelector('[data-dummy="'+k+'"]').click();
  Math.random=()=>.999;
  pressDummy('light');check(dummy.popups.at(-1).col==='#fffae5','white');
  Math.random=()=>.001;
  pressDummy('light');check(dummy.popups.at(-1).col==='#ffce5c','orange');
  for(const key of ['dash','wheel','star']){pressDummy(key);check(dummy.popups.at(-1).col==='#c796ff','arcane '+key)}
  stepDummy(.5);check(dummy.popups.at(-1).col==='#ff944d','burn tick');
  dummy.target.bleed=2;stepDummy(.5);check(dummy.popups.at(-1).col==='#ff5f6d','bleed tick');
  pressDummy('parry');
  check(dummy.popups.at(-1).col==='#8ef6ff'&&dummy.popups.at(-1).str.startsWith('✦'),'parry popup');
  g.runes=['runeThunder'];const was=dummy.dummyStats.extra;pressDummy('light');check(dummy.dummyStats.extra>was,'lightning popup');
  showDemo(performance.now());
  const stats={...dummy.dummyStats};
  for(const k in stats)check(stats[k]>0&&el('dmBar-'+k).style.width===pct(stats[k]/dummy.dmg),'bar '+k);
  eq(totals(Object.values(stats)),dummy.dmg,'dummy total');
  g.runes=[];Math.random=rand;
  modal=null;leavePanel();unlockedWorldTier=worldTierChoice=2;startExpedition();
  const zones=enemies.filter(e=>e.boss).map(e=>e.zone).sort().join(',');
  check(zones==='0,2,6,7','boss zones '+zones);
  effect('thunderShade',p,.4,{r:combat.shieldWave});
  const saved=decodeProgress(JSON.stringify(snapshot()));
  check(saved.effects.some(f=>f.k==='thunderShade'),'save while lightning shade is pending');
  const e=spawn('bone',p.x+20,p.y);e.hp=e.max=1e7;e.baseR=0;
  const actual=enemies;enemies=[e];Math.random=()=>.999;
  g.mods=[{key:'breakDef',value:.22}];
  const hit=(dmgType,opts={})=>resolveHit(e,1,dmgType,null,opts);
  for(const k of ['weapon','arcane','dot','extra'])eq(hit(k,{pierce:.8}).rFinal,-.1,'floor '+k);
  eq(e.breakDefTime,4,'break');
  g.mods=[];statusStep(e,4,()=>{});eq(e.breakDefVal,0,'expiry');
  g.mods=[{key:'breakDef',value:.05}];g.mythicMod='deepBreak';e.baseR=.2;
  eq(hit('weapon',{pierce:.5}).rFinal,.035,'positive pierce');eq(e.breakDefTime,6,'deep');
  eq(hit('extra',{pierce:1}).rFinal,.07,'extra ignores pierce');
  eq(hit('dot',{pierce:1}).rFinal,.07,'dot ignores pierce');
  eq(hit('arcane',{pierce:2}).rFinal,0,'pierce cap');
  g.mythicMod=null;g.mods=[];statusStep(e,6,()=>{});e.baseR=0;
  const initialMagic=achBonus().magic;
  g.mods=[{key:'atkPct',value:.2},{key:'magic',value:.35},{key:'extraDmg',value:.25}];
  eq(hit('extra',{dualArcaneExtra:true,baseOverride:100}).n,Math.round(100*1.2*(1.6+initialMagic)),'dual additive');
  g.mods=[];g.runes=['runeEmber','runeEmber'];Math.random=()=>.5;
  const punch=(type='weapon')=>damage(e,1,0,0,false,false,'light',null,{},{dmgType:type});
  punch();check(e.burn>0,'double ignition');
  const count=labels.length,pre=e.hp;
  updateEnemyStatuses(e,.49);eq(labels.length,count,'early tick');
  updateEnemyStatuses(e,.01);eq(pre-e.hp,round(stat('basePower')*.29*1.25),'double burn');
  g.runes=['runeEmber'];e.burn=0;punch();check(!e.burn,'single ignition');
  g.runes=['runeEmber','runeThunder'];g.mythicMod='extraEcho';bonus.storm=1;Math.random=()=>.01;
  igniteEnemy(e,3);labels.length=0;
  punch('extra');check(labels.length===1&&labels[0].str.startsWith('✦')&&!trip.flags.overloadCd,'recursive extra');
  damage(e,1,0,0,false,false,'light',null,null,{isExtraSource:true});eq(labels.length,2,'source guard');
  labels.length=0;punch();
  check(labels.filter(x=>x.color==='#8ef6ff').length===3,'direct hit should trigger storm, thunder, overload once');
  const multi=labels.length;
  bonus.storm=0;g.runes=[];g.mythicMod=null;
  for(const type of ['weapon','arcane','dot','extra']){
   g.mods=[{key:'leech',value:.1}];p.hp=20;const hp=e.hp;punch(type);
   eq(p.hp-20,(hp-e.hp)*.1*({dot:0,extra:.5}[type]??1),'leech '+type)
  }
  g.runes=['runeVamp','runePlague'];eq(leechScale('dot'),.5,'scarlet');
  g.runes=[];g.mods=[];enemies=actual;Math.random=rand;
  return {stats,zones,multi}
 });
 console.log('runes, dummy, field, resistance, leech, recursion',combatReport);
 const dropReport=await page.evaluate(()=>{
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const close=(a,b,msg)=>check(Math.abs(a-b)<1e-8,msg);
  const randomBefore=Math.random;
  p.gear.fill(null);worldTier=2;mode=2;activeCovenants=['eliteSwarm','dryFlask','abyssDark','bossFury'];
  const env=modes[mode].luck*worldTiers[worldTier].luck*covenantLuck();
  const samples=10000;
  const capGear=p.gear[1]=loot('mail',4);capGear.val=1;
  capGear.mods=[{key:'haste',value:1},{key:'crit',value:1}];
  close(stat('armor'),.75,'armor cap');close(stat('cd'),.36,'cd cap');close(stat('crit'),.95,'crit cap');
  p.gear[1]=null;
  const series=[()=>tierForEnemy({}),()=>tierForEnemy({elite:true}),()=>tierForEnemy({boss:true}),()=>rollTier(4),()=>rollTier(5)];
  function hist(){
   return series.map((roll,j)=>{
    const a=[0,0,0,0,0];let i=0;
    Math.random=()=>((i++)+.5)/samples;
    for(let k=0;k<samples;k++)a[roll()]++;
    Math.random=randomBefore;
    check(a[4]/samples<=[.015,.04,.18,.04,.12][j],'red limit '+j);
    return a
   })
  }
  const low=hist(),g=p.gear[2]=loot('ring',4,1,2);
  g.mods=[{key:'luck',value:.62}];g.mythicMod='greedBlade';g.runes=['runeGreed','runeGreed'];
  const high=hist(),state=calcLuckState();
  close(state.envLuck,env,'envLuck');close(state.playerLuck,1.02,'playerLuck');
  close(state.rawLuck,env*2.02,'rawLuck');close(state.effectiveLuck,1+2.5*(env*2.02-1)/(env*2.02+1.5),'soft cap');
  for(const idx of [0,2,3,4])check(high[idx][3]+high[idx][4]>low[idx][3]+low[idx][4],'luck not applied '+idx);
  for(const cap of [.015,.04,.12,.18]){
   const v=lootWeights([1,1,1,1,9999],cap);
   close(v[4],cap,'post-normalization cap');close(totals(v),1,'probability mass')
  }
  // Verify the death → spoils → grade path as well as the distribution in isolation.
  const originalTier=tierForEnemy,observed=new Set();
  tierForEnemy=enemy=>{
   close(calcLuckState().playerLuck,1.02,'kill ignored equipped luck');
   observed.add(rankOf(enemy));return originalTier(enemy)
  };
  try{
   Math.random=()=>.001;
   for(const foe of [spawn('bone',p.x+18,p.y),enemies.find(q=>q.boss&&q.alive)]){
    drops=[];foe.hp=1;
    damage(foe,3,0,0,false,false,'light',null,{},{dmgType:'weapon'});
    check(!foe.alive&&drops.some(d=>d.k==='coin')&&drops.some(d=>d.k==='gear'),'missing kill rewards')
   }
   check(observed.has(0)&&observed.has(2),'kill skipped tierForEnemy')
  }finally{tierForEnemy=originalTier;Math.random=randomBefore}
  Math.random=()=>0;
  for(const z of [0,2,6,7]){
   drops=[];spoils({x:p.x,y:p.y,boss:true,zone:z});
   check(drops.some(d=>d.value?.unique&&uniqueDefs[d.value.key].bossZone===z),'boss drop zone '+z)
  }
  Math.random=()=>0;check(luckPrize(0),'extra prize');
  Math.random=()=>.46;check(!luckPrize(0),'compensation limit');
  worldTier=0;
  check(hist().every(a=>a[4]===0),'tier I red');
  Math.random=()=>0;drops=[];spoils({x:p.x,y:p.y,boss:true,zone:2});
  check(!drops.some(d=>d.value?.unique||d.value?.grade===4),'tier I unique');
  g.mods=[];g.mythicMod=null;g.runes=[];
  Math.random=()=>0;
  close(makeAffixObj('magic',3,1,false,0).roll,.85,'roll floor');
  close(makeAffixObj('magic',4,1,false,0).roll,.95,'red floor');
  close(makeAffixObj('magic',4,1,true,0).roll,1,'unique floor');
  close(makeAffixObj('magic',4,1,true,5).roll,1.08,'luck lift cap');
  const tempo=[];
  for(const [tier,cap] of [[0,20],[1,40],[2,60]]){
   unlockedWorldTier=worldTier=tier;
   career.level=cap-1;experienceGoal=experienceFor(career.level);xp=experienceGoal*3;settleXP(false);
   check(career.level===cap,'level cap '+tier);
   check(paragonUnlocked()===(cap===60),'paragon gate');
   const [lo,hi]=gearRange({key:'sword',type:0,grade:3,tier});
   const blade=round((lo+hi)/2);
   const bladePower=H.power+blade;
   const tempered=bladePower+gearTiers[tier].maxPlus*temperStep({type:0,tier,key:'sword',grade:3});
   tempo.push([worldTiers[tier].life,bladePower,tempered])
  }
  check(career.paragonLevels>0,'post 60 progression');
  Math.random=randomBefore;
  return {perSource:samples,redCounts:high.map(a=>a[4]),goldBefore:low.map(a=>a[3]),goldAfter:high.map(a=>a[3]),effectiveLuck:state.effectiveLuck,tempo}
 });
 console.log('luck, zone drops, red guards, level caps and tier HP vs sword power',dropReport);
 assert.deepEqual(errors,[]);
 console.log('browser errors:',errors.length);
}finally{await browser.close()}
