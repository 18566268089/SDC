// G01–03, G05–07, G13–14. Run on the pinned 3502 client and isolated M6 assets.
import assert from 'node:assert/strict';
import {beforeM6Test,m6Test} from './m6-fixture.mjs';

// Synchronize non-cash random draws only. Each baseline spoils() begins with
// one amount draw and drop() uses two visual scatter draws for each coin.
// Preserve those real baseline drops, but do not let these extra draws change
// the input sequence for unrelated item rolls.
function compareDrops(old){
 empty();
 const oldRandom=Math.random,oldDrop=drop,groups={};
 let seed=908322,first=false,coins=0,samples=0;
 Math.random=()=>{
  if(first){first=false;return .5}
  return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 };
 drop=(enemy,kind,value)=>{
  const before=seed;oldDrop(enemy,kind,value);
  if(kind==='coin')seed=before
 };
 try{
  for(const wt of [0,1,2])for(const md of [0,1,2])for(const type of ['normal','elite','boss','mimic']){
   const group=groups[[wt,md,type]]={};worldTier=wt;mode=md;
   for(let i=0;i<90;i++){
    const e={x:p.x,y:p.y,zone:i%9,type,elite:type==='elite',boss:type==='boss'};
    bonus.scavenger=i%2?4:0;drops=[];first=old;
    spoils(e);samples++;
    const money=drops.filter(g=>g.k==='coin');
    check(money.length===(old?3:0),'coin piles '+[wt,md,type,i]);
    coins+=money.length;
    for(const g of drops)if(g.k!=='coin'){
     const o=g.value,key=g.k+'/'+o?.key+'/'+o?.grade+'/'+o?.tier;
     group[key]=(group[key]||0)+(o.count||1)
    }
   }
  }
  return {groups,coins,samples}
 }finally{drop=oldDrop;Math.random=oldRandom}
}

function combat(old){
 empty();exMapPrepare({size:'small',seed:340629});startExpedition();
 check(exActive(),'departure '+saveError);
 const spawnNear=()=>spawn('mimic',p.x,p.y);
 const mimic=spawnNear(),anchor=enemies.find(e=>e.alive&&!rankOf(e)&&!e.summon&&!e.propUnit);
 const money=()=>drops.filter(g=>g.k==='coin').length;
 const before=money();
 damage(mimic,.1,0,0);
 check(mimic.hp<mimic.max&&mimic.flee>0&&money()-before===Number(old),'mimic hit / flight');
 const afterHit=money();
 damage(mimic,.1,0,0,false,true);
 check(money()===afterHit,'DoT hit created cash');
 defeat(mimic);
 check(money()===afterHit+(old?3:0)&&drops.some(g=>g.value?.kind==='relic'),'mimic death');
 const summoned=spawnNear();summoned.summon=true;
 const prior=drops.length;defeat(summoned);
 check(drops.length===prior,'summon drop');
 // Exercise the real kill hooks, including the four-piece critical branch.
 const blade=loot('sword',4);blade.runes=['runeGreed','runeGreed'];blade.mythicMod='greedBlade';p.gear[0]=blade;
 for(const key of ['mossGreaves','brace','raiderMask','boots','raiderGloves']){
  const o=loot(key);p.gear[o.type]=o
 }
 check(setCount('raider')>=4&&runeProcCount('killGold')===2,'kill build');
 p.st=2;anchor.killedByCrit=true;
 const cashBefore=money(),defeatedBefore=kills;
 defeat(anchor);
 check(kills===defeatedBefore+1,'combat progress');
 check(money()-cashBefore===(old?5:0),'ordinary, greed and critical payout');
 check(p.st===(old?2:6),'critical stamina '+p.st);
 if(!old){
  const other=enemies.find(e=>e.alive&&!rankOf(e)&&!e.summon&&!e.propUnit);
  p.st=stamina()-1;other.killedByCrit=true;defeat(other);
  check(p.st===stamina(),'stamina must clamp');
  check(money()===0&&p.gold===0&&!runStats().gold,'kill cash');
  check(!bestiaryPanel().includes('受击掉金'),'mimic codex')
 }
 return {hits:afterHit-before,coins:money()}
}

function testChests(old){
 empty();exMapPrepare({size:'small',seed:340629});startExpedition();
 const counts={chest:0,corpse:0,cursed:0};
 const ids=new Set(),replace=old?null:m6Replacement;
 if(!old)m6Replacement=(...args)=>{const item=replace(...args);ids.add(item.id);return item};
 function inspect(box,kind){
  const rows=box.items.filter(o=>old?o.kind==='currency':ids.has(o.id));
  check(box.items.length&&(old||box.items.every(o=>o.kind!=='currency')),'empty or money '+kind);
  for(const o of rows)if(!old){
   check(o.grade===0&&o.count===1&&o.w===1&&o.h===1,'invalid filler');
   check(kind==='corpse'?o.key==='bottle':kind==='cursed'?o.key==='dust':o.kind==='material','replacement '+kind);
   if(box.exSearch){
    const slot=box.exSearch.slots[o.id];
    check(slot.fixed&&!slot.supply&&slot.earn===(kind==='corpse'),'fixed slot '+kind)
   }
  }
  counts[kind]+=rows.length
 }
 for(let i=0;i<96;i++){
  inspect(makeChest(p.x,p.y,4),'chest');chests.pop();
  const b=makeCorpse(p.x,p.y);
  exSearchPrepare(b,{purpose:'corpse'});inspect(b,'corpse');chests.pop()
 }
 activeEvent={type:'cursed',x:p.x,y:p.y};eventCommand('cursedOpen');inspect(chests.at(-1),'cursed');
 if(!old)m6Replacement=replace;
 check(Object.values(counts).every(Boolean),'missing seeded chest branch '+JSON.stringify(counts));
 return counts
}

function modes(old){
 const result={rush:[],abyss:[]};
 empty();
 // Compare the real pre-M6 first-boss payout with the isolated rules.
 startBossRush();defeat(enemies.find(e=>e.boss));
 const first=drops.filter(d=>d.k==='coin');check(first.length===(old?3:0),'first boss drops');
 for(const g of first)gather(g);
 exitBossRush(false);result.first=campGold();check((campGold()>0)===old,'rush early exit');
 for(const wt of [0,1,2]){
  empty();unlockedWorldTier=worldTierChoice=wt;
  services.divination={...DB.byCode('divination_pool','star_coin')};
  startBossRush();exitBossRush(true);
  const gold=old?120000+90000*wt:0;
  check(rushResult.wt===wt&&rushResult.gold===gold&&campGold()===gold,'rush cash '+wt);
  check(rushResult.gear&&rushResult.dust===3+2*wt&&!!rushResult.coreKey===!!wt,'rush goods '+wt);
  check(services.divination?.code==='star_coin','rush consumed star');
  if(!old)check(!el('panel').textContent.includes('赏金金币'),'rush UI');
  result.rush.push(gold)
 }
 for(const win of [false,true]){
  empty();services.divination={...DB.byCode('divination_pool','star_coin')};
  startAbyss(1);
  const mimic=spawn('mimic',p.x,p.y);damage(mimic,.1,0,0);
  check(drops.filter(d=>d.k==='coin').length===Number(old),'abyss mimic');
  settleAbyssFloor();check((abyss.pot.gold>0)===old,'first abyss pot');
  leavePanel();abyssSpawnFloor(5);settleAbyssFloor();
  const pot=structuredClone(abyss.pot);
  check(pot.dust&&pot.erodeCore&&pot.items.some(o=>o.kind==='gear'),'boss floor rewards');
  if(!old)check(!/金币|贪婪倍率/.test(abyssLaunchHTML()+abyssChoiceHTML()),'abyss descriptions');
  if(win)exitAbyss(true);else{leavePanel();p.hp=0;endRun(false)}
  const expected=win?pot.gold:Math.floor(pot.gold/1000*.3)*1000;
  check(abyssResult.cashout===win&&abyssResult.gold===expected&&campGold()===expected,'abyss cash');
  check(abyssResult.dust===(win?pot.dust:Math.floor(pot.dust*.3)),'abyss dust');
  check(abyssResult.erodeCore===(win?pot.erodeCore:0),'abyss core');
  check(services.divination?.code==='star_coin','abyss consumed star');
  if(!old)check(!el('panel').textContent.includes('金币'),'abyss UI');
  result.abyss.push(expected)
 }
 return result
}

function pendingRewards(){
 const result={};
 for(const kind of ['rush','abyss']){
  empty();services.divination={...DB.byCode('divination_pool','star_coin')};
  for(let i=0;i<600&&giveCampItem(loot('ring'));i++){}
  if(kind==='rush'){
   startBossRush();exitBossRush(true)
  }else{
   startAbyss();abyssSpawnFloor(5);settleAbyssFloor();exitAbyss(true)
  }
  const pending=vault.abyssPending;
  check(pending?.length>=2&&pending.every(o=>o.kind!=='currency'),'full '+kind);
  const ids=pending.map(o=>o.id);
  result[kind]=ids.length;
  leavePanel();p.bag=[];vault.items=[];
  deliverPendingAbyss();deliverPendingAbyss();
  check(ids.every(id=>[...p.bag,...vault.items].filter(o=>o.id===id).length===1),'redeem once '+kind);
  check(!vault.abyssPending.length&&!campGold(),'cashless '+kind)
 }
 leavePanel();check(m6BonusBp()===1800,'retained sign');
 exMapPrepare({size:'small',seed:340629});startExpedition();
 check(exActive()&&m6BonusBp()===1800,'sign during expedition');
 dock();exAction('ex-home');
 check(home&&!services.divination&&!m6BonusBp(),'sign spent after expedition');
 return result
}

function builds(){
 const near=(x,y,label)=>check(Math.abs(x-y)<1e-9,label+' '+x+' vs '+y);
 empty();
 check(m6Active()&&m6BonusBp()===0,'new account rates');
 check(runeDefs.runeGreed.weapon.txt.includes('17%')&&!mythicMods.greedBlade.desc.includes('掉落')&&gearSets.raider.b4.includes('耐力'),'updated build labels');
 const blade=p.gear[0]=loot('sword',4);blade.mythicMod=null;
 const original=searchSpeedMul(),luck=gearLuckBonus();
 const sign={...DB.byCode('divination_pool','star_coin')};
 const rates=[];
 for(const [runes,rank,star,expect] of [[1,0,false,1000],[2,0,false,1700],[0,0,true,1800],[0,3,false,0],[0,4,false,1500],[2,4,true,5000]]){
  blade.runes=Array(runes).fill('runeGreed');bonus.goldGuard=rank;services.divination=star?sign:null;
  rates.push(m6BonusBp());check(m6BonusBp()===expect,'ground basis points '+expect)
 }
 services.divination.val=1;
 check(m6BonusBp()===5000,'cap');
 services.divination.val=.18;blade.mythicMod='greedBlade';
 near(searchSpeedMul()-original,.1,'greed blade speed');
 near(gearLuckBonus()-luck,.12,'greed blade luck');
 check(!astrologerHTML().includes('下一次远征或深渊'),'gold sign description');
 services.tabooRun=true;home=false;
 near(searchSpeedMul()-original,.3,'search buffs stack');
 const hp=stat('hp'),power=stat('power');
 services.tabooRun=false;
 check(stat('hp')>hp&&stat('power')<power,'taboo combat tradeoff');
 check(m6BonusBp()===5000,'taboo search only');
 check(attributeNotes('search').includes('50%'),'attribute cap note');
 const ring=p.gear[2]=loot('ring',4);ring.runes=['runeGreed','runeAegis'];
 check(hasRuneword('treasury'),'treasury word');
 const armor=stat('armor'),amp=stat('genAmp');check(insert(loot('coin',0,49999)),'wallet');
 near(stat('armor'),armor,'held before threshold');
 const wallet=p.bag.find(o=>o.key==='coin');
 wallet.count=50000;near(stat('armor')-armor,.015,'held threshold');
 wallet.count=499999;near(stat('genAmp'),amp,'treasury before threshold');
 wallet.count=500000;near(stat('genAmp')-amp,.01,'treasury threshold');
 wallet.count=8000000;near(stat('genAmp')-amp,.15,'treasury ceiling');near(stat('armor')-armor,.30,'guard ceiling');
 return rates
}

function contractsAndOneOff(){
 init();check(campGold()===120000,'starting coins');
 chronicle.rushClears=1;checkAchievements();claimAchievement('rushWin');claimAchievement('rushWin');
 check(campGold()===270000,'achievement paid exactly once');
 empty();
 const types=new Set();
 for(let n=0;n<30;n++)for(const c of rollContracts()){
  check(c.goldRules===1&&c.rewardGold===0&&c.rewardKey!=='coin'&&c.rewardCount>0,'new board');
  types.add(c.kind)
 }
 check(types.size===6&&!boardPanel().includes('金币 +'),'all six kinds');
 for(const c of contracts)advanceContract(c.kind,c.target,c.zone);
 check(chronicle.contractsDone===3,'contract milestone');
 const c=contracts[0],count=()=>[...p.bag,...vault.items].filter(o=>o.key===c.rewardKey).reduce((a,o)=>a+o.count,0);
 check(saveGame({forceDisk:true}),'save completed contracts '+saveError);
 const oldWrite=Storage.prototype.setItem;
 try{
  Storage.prototype.setItem=function(key,value){
   if(key===SAVE_KEY)throw new DOMException('full','QuotaExceededError');
   oldWrite.call(this,key,value)
  };
  claimContract(0);
  check(!c.claimed&&count()===0,'reject failed claim')
 }finally{Storage.prototype.setItem=oldWrite}
 claimContract(0);claimContract(0);
 check(c.claimed&&count()===c.rewardCount&&!campGold(),'contract claim '+saveError);
 check(JSON.parse(localStorage.getItem(SAVE_KEY)).contracts[0].claimed,'claim persisted');
 leavePanel();const remaining=contracts[1];
 // Remove existing stacks before filling all cells so there is no room
 // to merge a second reward of the same type.
 p.bag=[];vault.items=[];
 for(let i=0;i<600&&giveCampItem(loot('ring'));i++){}
 claimContract(1);check(!remaining.claimed,'no space must preserve reward');
 return {types:[...types].sort(),paid:c.rewardCount}
}

async function exercise(page,old){
 const drops=await page.evaluate(compareDrops,old);
 const result={coins:drops.coins,samples:drops.samples};
 result.combat=await page.evaluate(combat,old);
 result.chests=await page.evaluate(testChests,old);
 result.modes=await page.evaluate(modes,old);
 if(!old){
  result.pending=await page.evaluate(pendingRewards);
  result.bp=await page.evaluate(builds);
  result.board=await page.evaluate(contractsAndOneOff);
  await page.reload();
  await page.evaluate(()=>{
   check(contracts[0].claimed&&!contracts[1].claimed,'claim restart');const amount=campGold();
   claimContract(0);check(campGold()===amount,'duplicate claim')
  })
 }
 console.log(old?'3502':'M6',JSON.stringify(result));
 return drops
}
const [before,after]=await Promise.all([
 beforeM6Test(page=>exercise(page,true)),
 m6Test(page=>exercise(page,false))
]);
assert.equal(before.samples,3240);
assert.equal(after.samples,before.samples);
assert.deepEqual(after.groups,before.groups,'non-cash monster rewards changed');
console.log('M6 G01–03 / G05–07 / G13–14 · matched 3,240 ordinary, elite, boss and mimic rolls, 9 tier/difficulty combinations');
