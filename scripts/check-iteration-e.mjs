// Run from SDC-pages with playwright-core on NODE_PATH and Chrome or SDC_BROWSER=msedge.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import ExcelJS from 'exceljs';

const counts={class_oath:8,skill_base:12,skill_glyph:24,blessing_def:40,talent_def:40,paragon_def:4,xp_curve:1};
const wb=new ExcelJS.Workbook();
await wb.xlsx.readFile('design/tables/growth.xlsx');
assert.deepEqual(Object.fromEntries(wb.worksheets.map(s=>[s.name,s.rowCount-3])),counts);
const data=JSON.parse(readFileSync('docs/data/growth.json'));
assert.deepEqual(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length])),counts);
assert.deepEqual(data.class_oath.map(r=>r.code),['duelist','vanguard','tempest','berserker','arcanist','blight','summoner','alchemist']);
for(const [name,base] of Object.entries({class_oath:3001,skill_glyph:10501,blessing_def:20001})){
 assert.deepEqual(data[name].map(r=>r.id),data[name].map((r,i)=>base+i));
}
for(const [i,row] of data.skill_base.entries()){
 assert.equal(row.id,10101+Math.floor(i/4)*100+i%4);
 assert.deepEqual(data.skill_glyph.filter(g=>g.skillId===row.id&&g.skillCode===row.code).map(g=>g.branch),[1,2]);
 assert.equal(typeof row.triggersEmpower,'boolean')
}
assert.deepEqual(data.blessing_def.filter(r=>r.weaponFilter!=='all').map(r=>[r.key,r.weaponFilter]),[['wall','melee']]);
assert.equal(new Set(data.blessing_def.map(r=>r.key)).size,40);
for(const row of data.blessing_def){
 assert.ok(row.noRecurse&&row.maxTier===4);
 for(let i=1;i<=4;i++)assert.ok(row['t'+i+'_desc']&&Object.keys(row['t'+i+'_params']).length,row.key)
}
for(const [i,r] of data.talent_def.entries()){
 assert.equal(r.idx,i);assert.equal(r.branch,Math.floor(i/10));
 assert.equal(r.maxRank,[3,3,3,2,2,1,1,2,2,1][i%10]);
 assert.equal(r.parentIdx,[-1,0,0,1,2,3,4,5,6,-2][i%10])
}
assert.ok(JSON.parse(readFileSync('docs/data/manifest.json')).tables.includes('growth'));
const version=JSON.parse(readFileSync('docs/version.json'));
for(const entry of version.files){
 const file=readFileSync(resolve('docs',entry.path));
 assert.equal(file.length,entry.size,entry.path+' size');
 assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,entry.path+' checksum')
}
console.log('WP1 schema, IDs, links and',version.files.length,'manifest hashes');
let checked=0;
for(const [,attrs,body] of readFileSync('docs/index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
 if(/src=|json/.test(attrs)||!body.trim())continue;
 execFileSync(process.execPath,['--check'],{input:body});checked++;
}
assert.ok(checked);
assert.match(readFileSync('docs/index.html','utf8'), /<link rel="icon"[^>]*href="data:image\/png;base64,[^"]+"/);
console.log('Growth sheets',counts,'inline scripts checked',checked);
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome',headless:true});
try{
 const root=resolve('docs'),origin='https://sdc-e.invalid';
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}else if(m.text().startsWith('WP'))console.log(m.text())});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/favicon.ico'&&process.argv.includes('--legacy'))return route.fulfill({status:204});
  return route.fulfill({path})
 });
 await page.goto(origin+'/index.html');
 await page.waitForTimeout(500);
 assert.deepEqual(errors,[]);
 assert.deepEqual(await page.evaluate(()=>window.__SDC_DATA__.growth),data);
 await page.evaluate(counts=>{
  function check(ok,msg){if(!ok)throw Error(msg)}
  const eq=(a,b,msg)=>check(Math.abs(a-b)<1e-6,msg+' got '+a+' expected '+b);
  for(const [k,n] of Object.entries(counts))check(DB.all(k).length===n&&DB.byCode(k,DB.all(k)[0].code),'DB '+k);
  let seed=941;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  init();pendingStoryQueue=[];dialogueState=null;startExpedition();gmMode=true;phase='play';modal='';
  const weapons=['sword','knife','sabre','axe','spear','arcaneBlade','abyssGrimoire','katana','dualRevolvers','moonBow','eclipseStaff','tollHammer','moonScythe','arcaneChakram'];
  const setup=(w='sword')=>{
   home=false;phase='play';modal=null;
   walls=[];relief.fill(LAND);enemies=[];orbs=[];drops=[];stains=[];dummy=null;fx=[];labels=[];
   career=newCareer();career.unlockedWeapons=weapons.slice();p.gear.fill(null);p.gear[0]=loot(w,0);
   clearBlessings();gmCombatReset();gmCombat.crit='off';
   resetHero(W/2,341);Object.assign(p,{hp:100,face:1,combo:0,wait:30,inv:0,cd:{}});
   mouse.aim=false;updateZone();
   check(currentWeapon()===w,'equip '+w);
   return Object.assign(spawn('bone',p.x+48,p.y),{hp:100000,max:100000,baseR:0,face:-1,delay:0,r:6,alive:true,stun:0,speed:0,wait:50})
  };
  const tick=seconds=>{while(seconds>1e-8){hitstop=0;const dt=min(.01,seconds);step(dt);seconds-=dt}};
  for(const w of weapons){
   const e=setup(w),f=trip.flags;
   if(w==='dualRevolvers')f.revAmmo=1;
   if(w==='arcaneChakram'){setAttack('light',0);strike(p.act);check(playerProjectiles.some(q=>q.kind==='chakram'),'throw')}
   action('dash',false,{len:0,angle:0});tick(.21);
   check(labels.some(l=>l.str.includes('瞬充'))&&p.x>e.x-15,'Q feedback '+w+' '+labels.map(l=>l.str));
   check(({sword:f.swordPower===1,knife:f.empowerKnifeHits===2,sabre:f.moonDance===WR.sabre.cap,
    axe:f.instantCharge===1,spear:f.empowerSpear>3,arcaneBlade:playerMinions.length===2,
    abyssGrimoire:playerMinions.some(m=>m.kind==='tentacle'&&m.rampTier>=2),katana:f.katanaIntent===4,
    dualRevolvers:f.revAmmo===revolverCap()&&f.empowerShots===3,moonBow:f.instantCharge===1,
    eclipseStaff:!!f.element1,tollHammer:f.instantCharge===1,moonScythe:f.empowerReap===1,
    arcaneChakram:!playerProjectiles.some(q=>q.kind==='chakram')&&playerProjectiles.some(q=>q.kind==='chakramBomb')&&f.chakramCount===chakramCap()})[w],'Q response '+w+' '+JSON.stringify({f,playerMinions}));
   if(['sword','moonBow','axe','tollHammer','moonScythe'].includes(w)){
    const st=p.st;action('heavy',false,{len:0,angle:0});
    check(w==='sword'?p.act.sureCrit&&p.act.swordTier===1&&p.act.hitAt>0&&!f.swordPower:w==='moonScythe'?p.st===st&&p.act.reap:p.act.chargeFull&&!p.act.charging,'consume '+w)
   }
  }
  console.log('WP2 Q through target + empower 14/14');
  {
   for(const id of Object.keys(skillDefs))for(const glyph of ['A','B']){
    const e=setup(),sk=skillDefs[id];
    career.level=45;career.skills.owned[id]=3;career.skills.equipped[sk.slot]=id;career.skills.glyphs[id]=glyph;
    if(id==='bloodCleave'&&glyph==='B'){e.bleed=4;e.bleedStacks=2;e.bleedTick=.5}
    action(sk.slot,false,{len:0,angle:0});
    check(p.act?.skId===id&&p.act.glyph===glyph,'cast '+id+glyph);tick(.85);
    check(Number.isFinite(e.hp+p.hp+p.st+p.cd[sk.slot])&&p.cd[sk.slot]>0,'combat '+id+glyph);
    if(id==='wheel'&&glyph==='A')check(fx.some(q=>q.k==='lavaRing'&&q.enchant)&&e.burn>0,'enchant');
    if(id==='bloodCleave')check(glyph==='A'?trip.flags.bloodPact>0:!e.bleed&&e.hp<e.max,'pact or bleed explosion '+glyph);
    if(id==='star'&&glyph==='A')check(trip.flags.frostArrival>0,'frost');
    if(id==='mirrorEcho')check(activeMirror()&&summonCount(trip.flags)>0,'mirror');
    if(id==='astralBarrage'&&glyph==='B'){tick(1.5);check(!fx.some(q=>q.k==='astralField')&&gmCombat.hits.filter(h=>h.type==='arcane').length===16,'16 swords')}
   }
  }
  console.log('WP2 all 24 glyph casts, meteor, enchant, pact, mirror and 16-sword volley');
  for(const w of weapons){
   setup(w);resetDummy();
   check(dummyHit('dash')&&dummy.popups.some(x=>x.str.includes('瞬充')),'training empower '+w);
   dummyHit('heavy');stepDummy(.2);
   check(Number.isFinite(dummy.dmg)&&!playerMinions.length&&!playerProjectiles.length&&!Object.keys(trip.flags).some(k=>k.startsWith('empower')),'training isolation '+w)
  }
  console.log('WP2 14 training empower actions isolated from expedition');
  for(const sim of [false,true])for(const code of ['duelist','vanguard','berserker','tempest','arcanist','blight','summoner','alchemist']){
   const mob=setup();
   career.level=45;career.oath=code;career.unlockedOaths=[code];
   if(sim)resetDummy();
   const f=sim?dummy:trip.flags,e=sim?dummy.target:mob;
   const sheet=()=>stat(undefined,f),gear=p.gear[0];
   const mod=(key,value)=>{gear.mods=[{key,value}];syncLegacyMods(gear)};
   const attack=()=>sim?dummyStrike(1,{dmgType:'weapon',actionTag:'light'}):damage(e,1,0,0,false,false,'light',null,{}, {dmgType:'weapon',actionTag:'light'});
   switch(code){
    case 'duelist':
     if(sim)dummyHit('parry');else{p.guard=true;p.parryTime=.1;hurt(100,0,e)}
     check(f.duelTime===3&&f.verdictCd>0&&gmCombat.hits.some(h=>h.label==='裁决断空斩'&&h.crit),'duelist');break;
    case 'vanguard':{
     e.glyphBreak=.7;eq(resolveHit(e,1,'weapon',{}, {training:sim}).rFinal,-.2,'floor');
     const base=sheet().shieldGain;mod('atkPct',.3);const boosted=sheet();
     check(boosted.shieldGain>base,'atk% to shield');eq(boosted.shieldGain,boosted.power*.0002,'shield coefficient');
     if(!sim){gainShield(30);eq(f.shield,round(30+stat('hp')*boosted.shieldGain),'shield')}
     break
    }
    case 'berserker':{
     mod('atkPct',0);const before=sheet().genAmp;mod('atkPct',.4);
     eq(sheet().genAmp-before,.54,'attack x1.35');
     if(!sim){p.hp=1;hurt(500,0,e);check(p.hp===1&&f.lastStand&&p.inv===4,'last stand')}break
    }
    case 'tempest':{
     mod('crit',0);const x=sheet();mod('crit',.9);
     eq(sheet().critDmg-x.critDmg,(x.crit+.9-.85)*2,'crit overflow');
     gmCombat.crit='on';for(let j=0;j<4;j++)attack();check(gmCombat.hits.filter(h=>h.label==='疾风雷刃').length===1,'crit chain');break
    }
    case 'arcanist':
     mod('haste',.9);eq(sheet().cd,.28,'72% cap');
     career.level=25;eq(sheet().cd,.36,'64% cap');break;
    case 'blight':{
     mod('crit',.5);const rand=Math.random;
     const roll=x=>{Math.random=()=>x;return resolveHit(e,1,'dot',{}, {training:sim})};
     const off=roll(sheet().crit*.5+.001),on=roll(sheet().crit*.5-.001);Math.random=rand;
     check(on.crit&&!off.crit,'dot threshold');eq(on.trace.critMul,1.5,'dot crit multiplier');break
    }
    case 'summoner':
     for(let j=0;j<4;j++)attack();check(gmCombat.hits.filter(h=>h.label==='星灵战魂').length===1,'4th hit summon');break;
    case 'alchemist':
     mod('luck',.3);eq(sheet().luckAmp,calcLuckState().playerLuck*.4,'luck conversion');
     mod('luck',2);eq(sheet().luckAmp,.45,'luck cap');break
   }
  }
  console.log('WP3 8 oaths × training and field');
  for(const w of ['dualRevolvers','moonBow','arcaneChakram','eclipseStaff','abyssGrimoire']){
   setup(w);check(eligiblePerks().length===39,'ranged pool '+w);
   for(let j=0;j<50;j++){
    rollChoices();
    const rows=offers.map(i=>PERKS[i]);
    check(new Set(offers).size===3&&!rows.some(r=>r.key==='wall'),'hard filter '+w);
    check(rows[0].cat==='mech'&&['stat','dmgType','skill'].includes(rows[1].cat),'buckets '+w)
   }
  }
  {
   setup();check(eligiblePerks().length===40,'melee pool');
   trip.pending=trip.triggered=1;rollChoices();panel('reward');
   check(document.querySelectorAll('[data-do^="banish-"]').length===3,'banish buttons');
   for(const slot of [0,1]){
    const old=offers.slice();
    document.querySelector('[data-do="banish-'+slot+'"]').click();
    check(trip.banished.includes(PERKS[old[slot]].key)&&offers[slot]!==old[slot]&&offers.every((v,i)=>i===slot||v===old[i]),'single slot '+slot)
   }
   check(trip.banishesLeft===0&&!banishPerk(2),'banish cap');
   insert(loot('coin',0,100));const goldBefore=p.gold;
   for(let i=0;i<2;i++)document.querySelector('[data-do="refresh"]').click();
   check(trip.freeRerolls===0&&goldBefore===p.gold&&refreshPrice()===15,'free rerolls');
   refreshPerk();refreshPerk();
   check(goldBefore-p.gold===15&&trip.roundRerolls===3&&refreshPrice()===25,'paid + round cap');
   for(let j=0;j<50;j++){rollChoices();check(offers.every(i=>!trip.banished.includes(PERKS[i].key)),'banished again')}
   choose(0);check(!trip.roundRerolls,'reset round');
   setup();const a=stat();grantPerk(perkIndex.hp);grantPerk(perkIndex.power);
   check(stat('basePower')===a.basePower+6&&stat('hp')===round((a.hp+35)*1.10),'flat + pct hp/power');
   eq(stat('genAmp')-a.genAmp,.08,'flat + pct power');
   for(const key of ['armor','counter'])grantPerk(perkIndex[key]);
   for(const dodge of [true,false]){trip.flags={};perfectDefense(dodge,null);check(trip.flags.counter&&trip.flags.shield===round(stat('hp')*.15),'dual defense')}
   for(const [i,r] of PERKS.entries()){
    while(trip.stacks[i]<4)check(grantPerk(i),r.key);
    check(!eligiblePerks().includes(i)&&!grantPerk(i),'tier cap '+r.key);
    check(Object.values(stat()).every(Number.isFinite),'finite stats '+r.key)
   }
   rollChoices();check(offers.length===0,'pool exhausted');
   trip.stacks[perkIndex.leech]=2;rollChoices();check(offers.length===1&&offers[0]===perkIndex.leech,'exhausted fallback')
  }
  console.log('WP4 250 draws, wall=0, buckets, banish, reroll, 40 tier caps, fallback');
  {
   for(const code of ['berserker','tempest','arcanist','summoner','blight','alchemist','duelist','vanguard']){
    const e=setup();career.level=60;career.oath=code;gmCombat.crit='on';
    for(const [i,row] of PERKS.entries())for(let n=0;n<4;n++)grantPerk(i);
    for(let i=10;i<40;i++)career.ranks[i]=rankLimit(i);
    career.cores=[15,19,35,39];
    for(const id of skills)career.skills.owned[id]=3;
    p.hp=stat('hp');e.hp=e.max=1e7;
    perfectDefense(true,e);
    for(const k of ['wheel','star','dash','light','heavy']){
     p.st=stamina();p.act=null;p.cd={};e.x=p.x+40;e.y=p.y;action(k,false,{len:0,angle:0});tick(.7);
     check(Number.isFinite(p.st+p.hp+e.hp)&&gmCombat.hits.every(t=>Number.isFinite(t.n))&&Object.values(stat()).every(Number.isFinite),'combined '+code+k)
    }
    trip.flags.shadowChain=0;const saved=gmCombat.count;
    damage(e,1,0,0,false,true,'pulse',null,null,gmExtra('independent'));
    check(gmCombat.count===saved+1,'extra recursion '+code)
   }
  }
  console.log('WP4 combined all tier-IV blessings, 8 oaths and active cores');
  {
   setup();worldTier=mode=unlockedWorldTier=0;xp=xpFrac=0;experienceGoal=experienceFor(1);
   eq(experienceGoal,35,'first level');eq(blessingNeed(1),6,'blessing cadence');
   for(let i=0;i<100;i++)gainXP({});for(let i=0;i<10;i++)gainXP({elite:true});gainXP({boss:true,name:'首领'});
   check(career.level===4&&xp===0&&experienceGoal===95&&trip.kills===111,'155 XP '+JSON.stringify([career.level,xp,experienceGoal,trip.kills]));
   check([5,19,20,39,40,59,60].map(l=>experienceFor(l,0)).join()==='123,515,540,1395,1450,2685,2800','curve edges');
   check([1,19,20,39,40,60].map(l=>coreSlotCap(l,0)).join()==='2,2,3,3,4,4','core slots');
   check([1,24,25,44,45,60].map(l=>oathTier(l,0)).join()==='1,1,2,2,3,3','oath tiers');
   check(coreSlotCap(1,2)===4&&oathTier(1,2)===3,'world tier overrides');
   check(J.cores.join()==='5,6,9,15,16,19,25,26,29,35,36,39'&&maxRanks===80,'tree structure');
   career.level=60;unlockedWorldTier=2;experienceGoal=experienceFor(60);
   for(let i=0;i<30;i++)for(let j=0;j<rankLimit(i);j++){
    check(canInvest(i),'invest '+i);career.ranks[i]++
   }
   career.cores=[9,19,25,29];
   check(available()===0&&totals(career.ranks)===60&&maxRanks-totals(career.ranks)===20&&!canInvest(30)&&coreSlotCap()===4,'60/80');
   xp=2797;for(let i=0;i<5;i++)gainXP({});
   check(career.paragonLevels===1&&experienceGoal===2920&&xp===0&&!canInvest(30)&&canInvest(40),'paragon only');
   const a=stat();career.paragon=[0,1,1,0];career.paragonLevels=2;const b=stat();
   for(const k of ['weaponDmg','dotDmg','extraDmg','magic'])eq(b[k]-a[k],.02,'mastery '+k);
   eq(b.hp,round((H.hp+campBonus().hp)*(1.11)),'ward');
   home=true;const oldGold=p.gold,resets=career.resets;
   for(let j=0;j<3;j++){
    check(saveLoadout(j),'save loadout');career.ranks.fill(0);career.cores=[];
    check(applyLoadout(j)&&totals(career.ranks)===60&&career.cores.join()==='9,19,25,29','apply '+j);
    check(p.gold===oldGold&&career.resets===resets,'free preset')
   }
   for(const id of [0,10,20,30,39,40,41,42,43]){
    focusedTalent=id;const html=U2Stars.html();
    check(html.includes('data-do="node-'+id+'" aria-pressed="true"')&&!/undefined|NaN/.test(html),'talent UI '+id)
   }
  }
  console.log('WP5 155 XP → Lv.4, 60/80, 4 core slots, paragon, 3 free presets');
  {
   gmMode=false;init();readyToSave=true;masterTab='oath';
   const copy=()=>JSON.parse(JSON.stringify(snapshot())),read=s=>decodeProgress(JSON.stringify(s));
   const assertValid=()=>check(read(copy()).version===SAVE_VERSION,'v'+SAVE_VERSION+' roundtrip');
   assertValid();
   // Tabs belong to the shared header. Render the real page, including the
   // glyph preview, instead of inspecting obsolete all-in-one HTML templates.
   const studyGate=(open,label)=>{
    const pane=el('panel'),has=cmd=>pane.querySelector('[data-do="'+cmd+'"]');
    masterTab='weapons';panel('master');
    check(has('mTab-weapons')&&!!has('mTab-oath')===open&&!!has('weaponBranch-B')===open,label+' master');
    if(open)has('mTab-oath').click();
    const master=pane.innerHTML;
    has('mSkills').click();
    check(modal==='tree'&&growthTab==='skills'&&!!has('ukView-glyphs')===open,label+' study');
    if(open)has('ukView-glyphs').click();
    check(!!has('ukGlyph-B')===open&&!!has('ukGlyph-A')===open,label+' glyph previews');
    return [master,pane.innerHTML]
   };
   studyGate(false,'Lv1 gate');
   panel('enchanter');
   const advancedGear=()=>el('panel').querySelector('[data-work=ascend]')&&el('panel').querySelector('[data-work=inherit]')&&el('panel').textContent.includes('共鸣图鉴');
   check(!advancedGear()&&!runeBook(),'tier I gear');
   chronicle.bossKills=1;masterTab='oath';
   const advancedViews=studyGate(true,'first boss');
   unlockedWorldTier=1;panel('enchanter');check(advancedGear(),'tier II gear');
   for(const view of [...advancedViews,U2Stars.html(),boonCard(0,0)])check(view.includes('trackMark')&&!/undefined|NaN/.test(view),'track marks');
   init();pendingStoryQueue=[];dialogueState=null;startExpedition();modal='';phase='play';
   const kill=(type,n,rank)=>{
    for(let i=0;i<n;i++){
     const foe=spawn(type,p.x+35,p.y);
     check(rankOf(foe)===rank,'spawn rank '+type);
     foe.delay=0;foe.hp=1;damage(foe,8,0,0,false,false,'light',null,{}, {dmgType:'weapon',actionTag:'light'});
     check(!foe.alive,'kill '+type)
    }
   };
   kill('bone',100,0);kill(expedition.elites.find(k=>k!=='mimic'),10,1);kill(expedition.bosses[0],1,2);
   check(kills===111&&runStats().elites===10&&runStats().bosses===1&&career.level===4&&!xp&&trip.kills===111&&career.unlockedOaths.includes('vanguard'),'new career kill curve');
   console.log('WP5 real kills 100 + 10 + 1 → 155 XP, Lv.4, 0 XP overflow');
   init();career.level=10;experienceGoal=experienceFor(10);syncOaths(false);
   check(career.unlockedOaths.slice().sort().join()==='arcanist,duelist,vanguard','first three only');
   const startGold=campGold(),startEmbers=career.embers;
   pickOath('tempest');check(!career.oath,'choice requires milestone');
   story.rebuilt.master=true;pickOath('tempest');pickOath('berserker');
   check(career.oath==='tempest'&&career.oathPicks===1,'hall gives exactly one choice');
   bestiary[expedition.bosses[0]]=1;pickOath('berserker');
   check(career.oath==='berserker'&&career.oathPicks===2&&campGold()===startGold&&career.embers===startEmbers,'boss free choice');
   bestiary[expedition.bosses[0]]++;check(!oathProgress('tempest').ready,'repeated boss has no credit');
   story.rebuilt.alchemy=true;career.ailmentKills=29;chronicle.bestLoot=799;syncOaths(false);
   check(career.unlockedOaths.length===5,'other milestones pending');
   career.ailmentKills++;chronicle.bestLoot++;career.skills.owned.mirrorEcho=1;syncOaths(false);
   check(career.unlockedOaths.length===8,'all milestones');assertValid();
   console.log('WP6 all 8 free milestones including one hall choice, unique boss credit only');
   init();saveLoadout(0);
   function legacy(){
    const s=copy();s.version=27;s.experienceGoal=16;s.xp=15;
    delete s.trip.ex;delete s.exProfile;
    Object.assign(s.career,{level:17,resets:2,oath:'templar',unlockedOaths:['templar','shadow','spellblade'],ranks:[3,2,2,2,2,1,...Array(24).fill(0)],cores:[5]});
    for(const lo of s.loadouts)if(lo){lo.oath='shadow';lo.cores=[5];delete lo.ranks}
    s.trip.stacks=Array(30).fill(0);
    for(const k of ['freeRerolls','banishesLeft','banished','paidCount','roundRerolls'])delete s.trip[k];
    return s
   }
   const old=legacy();
   showImport(JSON.stringify(old),'file');check(installSave(),'import v27');
   const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
   check(saved.version===SAVE_VERSION&&!read(saved).refundedTree&&career.level===17&&career.oath==='vanguard'&&career.unlockedOaths.includes('tempest')&&career.unlockedOaths.includes('arcanist'),'migration oath and level');
   check(loadouts[0].oath==='tempest'&&!loadouts[0].cores.length&&career.ranks.length===40&&!totals(career.ranks)&&treePoints()===17&&career.resets===2&&!career.cores.length,'free refund');
   check(experienceGoal===experienceFor(17,0)&&xp===15&&trip.stacks.length===40&&!totals(trip.stacks),'XP + stacks');
   const pg=legacy();pg.career.level=60;pg.career.paragonLevels=11;pg.xp=5000;pg.experienceGoal=6000;
   const end=read(pg);check(end.career.level===60&&end.career.paragonLevels===11&&end.xp===4119&&end.experienceGoal===4120,'paragon and clamp');
   init();pendingStoryQueue=[];dialogueState=null;startExpedition();assertValid();
   {
    const fresh=copy();
    const resume=tag=>{try{assertValid()}catch(err){throw Error(tag+' save '+err.stack)}};
    for(const id of Object.keys(skillDefs))for(const glyph of ['A','B']){
     restoreProgress(read(fresh));modal='';phase='play';const sk=skillDefs[id];
     career.level=45;experienceGoal=experienceFor(45);career.skills.owned[id]=3;career.skills.equipped[sk.slot]=id;career.skills.glyphs[id]=glyph;
     const target=spawn('bone',p.x+32,p.y);Object.assign(target,{hp:100000,max:100000,delay:0,wait:20,speed:0});
     action(sk.slot,false,{len:0,angle:0});resume(id+glyph+' cast');tick(.19);resume(id+glyph+' contact');tick(.56);resume(id+glyph+' active')
    }
    for(const w of weapons){
     restoreProgress(read(fresh));modal='';phase='play';
     career.unlockedWeapons=weapons.slice();p.gear[0]=loot(w,0);resetWeaponState();
     spawn('bone',p.x+40,p.y);
     triggerWeaponEmpower();action('heavy',false,{len:0,angle:0});resume(w+' heavy');tick(.22);resume(w+' released')
    }
    restoreProgress(read(fresh));modal='';phase='play'
   }
   console.log('WP6 mid-action v'+SAVE_VERSION+' validation: 24 glyphs × 3, 14 empowered heavies × 2');
   // A v27 fixture must also contain a v27-compatible world, not the new map.
   init();pendingStoryQueue=[];dialogueState=null;exLegacy=true;startExpedition();exLegacy=false;
   const field=legacy(),r=field.trip;
   for(const j of [5,13,14,15,18,19,24,27]){r.stacks[j]=j===5?4:1;field.bonusIds.push(j)}
   r.pending=1;r.triggered=totals(r.stacks)+1;field.screen='reward';field.offers=[13,15,14];
   showImport(JSON.stringify(field),'file');check(installSave(),'import v27 field');
   check(bonus.magic===4&&bonus.drum===2&&bonus.wall===2&&bonus.shred===1&&bonus.ultDomain===1&&trip.retired===1&&offers.length===3,'merge v27');
   check(trip.freeRerolls===2&&trip.banishesLeft===2&&banishPerk(0),'legacy controls');
   const round=read(copy());check(round.trip.banished.length===1&&round.trip.banishesLeft===1&&round.offers.join()===offers.join(),'save reward');
   const corrupt=copy();corrupt.trip.stacks[0]=5;
   let rejected=false;try{read(corrupt)}catch{rejected=true}check(rejected,'reject tier 5');
   choose(0);assertValid();gmMode=true;
   dispatchGMCommand('banishReset');check(trip.banishesLeft===2&&!trip.banished.length,'GM banish');
   dispatchGMCommand('oath all');check(career.unlockedOaths.length===8,'all oaths');
   for(const row of DB.all('class_oath')){dispatchGMCommand('oath '+row.code);check(career.oath===row.code,'GM '+row.code)}
   for(const lv of [60,1,20,25,40,45]){
    dispatchGMCommand('lv '+lv);check(career.level===lv&&experienceGoal===experienceFor(lv)&&coreSlotCap()===coreSlotCap(lv,0)&&oathTier()===oathTier(lv,0),'GM lv '+lv)
   }
   dispatchGMCommand('empower');check(labels.some(l=>l.str.includes('瞬充')),'GM empower');
   const n=bonus.power;dispatchGMCommand('bless power');check(bonus.power===n+1,'GM grant');assertValid()
  }
  console.log('WP6 gates, badges, v27 camp + mid-reward → v'+SAVE_VERSION+', second load, GM');
 },counts);
 if(process.argv.includes('--legacy')){
  // Use the original v27 writer as an independent fixture, without touching user storage.
  await page.evaluate(()=>{readyToSave=false;localStorage.removeItem(SAVE_KEY)});
  let old=true;
  await page.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1);
   if(!old||!['index.html','data/bundle.js','cloud.js'].includes(name))return route.fallback();
   return route.fulfill({contentType:name.endsWith('.html')?'text/html;charset=utf-8':'application/javascript;charset=utf-8',
    body:execFileSync('git',['show','51b0e86:docs/'+name],{maxBuffer:8e6})})
  });
  await page.goto(origin+'/index.html');
  const ids=await page.evaluate(()=>{
   init();dialogueState=null;pendingStoryQueue=[];
   if(SAVE_VERSION!==27)throw Error('wrong baseline');
   career.level=17;career.oath='templar';career.unlockedOaths=['templar','shadow','spellblade'];
   career.ranks.splice(0,6,3,2,2,2,2,1);career.cores=[5];career.resets=3;
   experienceGoal=experienceFor(17);xp=15;saveLoadout(0);
   startExpedition();trip.stacks[5]=1;trip.stacks[24]=1;trip.triggered=2;
   bonusIds=[5,24];bonus=makeBonus(trip.stacks);
   saveGame({forceDisk:true});
   const s=decodeProgress(localStorage.getItem(SAVE_KEY));
   if(s.version!==27||s.experienceGoal!==16||s.home)throw Error('legacy fixture');
   readyToSave=false;
   return s.hero.bag.map(o=>o.id)
  });
  old=false;
  for(let i=0;i<2;i++){
   await page.reload();
   const state=await page.evaluate(()=>{
    const s=decodeProgress(localStorage.getItem(SAVE_KEY));
    return [s.version,career.level,career.resets,career.ranks.length,treePoints(),career.oath,loadouts[0].oath,bonus.magic,s.xp,p.bag.map(o=>o.id)]
   });
   assert.deepEqual(state,[await page.evaluate(()=>SAVE_VERSION),17,3,40,17,'vanguard','vanguard',2,15,ids])
  }
  console.log('WP6 real v27 writer → automatic disk upgrade → reload');
 }
 await page.waitForTimeout(100);
 assert.deepEqual(errors,[]);
 console.log('console.error + pageerror',errors.length);
}finally{await browser.close()}
