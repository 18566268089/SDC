// C3-M2. Compare the same ordinary expedition on 3408 and the isolated C3 client.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

const mapSeed=340629,combatSeed=41305;
function exercise({scale,mapSeed,combatSeed}){
 const near=(a,b,label)=>check(Math.abs(a-b)<1e-9,label+' '+a+' vs '+b);
 const count=key=>p.bag.filter(o=>o.key===key).reduce((n,o)=>n+o.count,0);
 const give=n=>check(insert(loot('coin',0,n)),'insert coins');
 const depart=()=>{
  exMapPrepare({form:'river',size:'small',prefer:2,seed:mapSeed,entryIndex:0});
  startExpedition();
  check(exActive()&&mode===0&&worldTier===0&&cycle===1&&route.exMap.seed===mapSeed,'normal route');
 };
 init();
 check(campGold()===120*scale,'starter gold');
 // No starting money, saleable items or subsidies. Assume an already rebuilt merchant.
 empty();story.rebuilt.merchant=true;depart();
 const victims=enemies.filter(e=>e.alive&&!rankOf(e)&&!e.summon&&!e.propUnit&&e.type!=='mimic').slice(0,12);
 check(victims.length===12,'missing ordinary targets');
 // Keep the combat stream independent of the number of random draws in map generation.
 const randomBefore=Math.random;
 let seed=combatSeed;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const piles=[];
 for(const victim of victims){
  defeat(victim);
  const coins=drops.filter(g=>!g.gone&&g.k==='coin');
  const total=coins.reduce((n,g)=>n+g.value,0)/scale;
  check(coins.length===3&&Number.isInteger(total)&&total>=4&&total<=9,'normal kill payout');
  const split=Math.floor(total/3);
  check(coins.every((g,i)=>g.value===(i?split:total-2*split)*scale),'rounding before splitting');
  piles.push(coins.map(g=>g.value));
  for(const g of coins)gather(g)
 }
 Math.random=randomBefore;
 const gross=piles.flat().reduce((n,v)=>n+v,0);
 check(kills===12&&runStats().gold===gross&&p.gold===gross&&p.bag.every(o=>o.key==='coin'),'pickup ledger');
 leavePanel();dock();exAction('ex-home');
 const r=exProfile.last;
 check(home&&modal==='summary'&&!exRetry&&r.regular===12&&!r.elite&&!r.earned&&!r.initialGold,'exit');
 check(r.gold===gross&&r.lootVal===gross&&r.net===gross&&campGold()===gross,'camp and report ledger');
 leavePanel();panel('merchant');
 const paid=[];
 for(const [index,key,price] of [[0,'home',18],[1,'flash',26]]){
  const before=campGold();
  shopIndex=index;shopCommand('purchase');
  paid.push(before-campGold());
  check(count(key)===1&&paid[index]===price*scale,'restock '+key)
 }
 const remaining=campGold();
 check(remaining===gross-44*scale&&remaining>=0,'restock deficit');
 replay();

 // Test the exact marginal unit below each threshold, including every guard rank.
 empty();
 const ring=loot('ring',4);ring.runes=['runeGreed','runeAegis'];p.gear[2]=ring;
 check(hasRuneword('treasury'),'treasury rune pair');
 const baseAmp=stat('genAmp'),baseArmor=stat('armor');
 give(1);
 const wallet=p.bag.find(o=>o.key==='coin');
 for(const [n,delta] of [[500*scale-1,0],[500*scale,.01],[8000*scale,.15]]){
  wallet.count=n;near(stat('genAmp')-baseAmp,delta,'treasury')
 }
 for(const [rank,cap] of [[1,.12],[2,.18],[3,.24],[4,.30]]){
  bonus.goldGuard=rank;
  for(const [n,delta] of [[50*scale-1,0],[50*scale,.015],[1200*scale,cap]]){
   wallet.count=n;near(stat('armor')-baseArmor,delta,'guard '+rank)
  }
 }
 empty();give(7*scale);depart();bonus.goldGuard=4;
 // Force a successful double on a world pickup, then re-pick the merged wallet.
 const gatherLucky=g=>{
  const prev=Math.random;
  try{Math.random=()=>.1;gather(g)}finally{Math.random=prev}
 };
 drop(p,'coin',5);gatherLucky(drops.at(-1));
 const fresh=10*scale,shield=trip.flags.shield;
 check(shield>0&&p.gold===17*scale&&runStats().gold===fresh&&exCargoValue(p.bag)===fresh,'world pickup');
 panel('inventory');selected=p.bag.find(o=>o.key==='coin');command('dropItem');
 const own=drops.at(-1);
 check(own.exOwn&&own.value===17*scale&&!p.gold,'drop merged wallet');
 leavePanel();gatherLucky(own);
 check(own.gone&&p.gold===17*scale&&runStats().gold===fresh&&trip.flags.shield===shield&&
  exCargoValue(p.bag)===fresh,'own coin re-roll or new income');

 empty();
 chronicle.bestLoot=800*scale-1;
 check(!oathProgress('alchemist').ready,'early alchemist');
 near(oathProgress('alchemist').progress,chronicle.bestLoot/(800*scale),'alchemist progress');
 chronicle.bestLoot++;check(oathProgress('alchemist').ready,'missing alchemist');
 chronicle.bestLoot=1000*scale-1;checkAchievements();
 check(!achievements.unlocked.includes('richRun'),'early wealth achievement');
 chronicle.bestLoot++;checkAchievements();claimAchievement('richRun');claimAchievement('richRun');
 check(achievements.claimed.includes('richRun')&&campGold()===120*scale,'wealth reward or repeat claim');

 empty();give(15*scale);contributeRebuild('merchant','gold');
 near(rebuildPct('merchant'),15/32,'half merchant payment');
 check(campGold()===0&&story.contributed.merchant.gold===15*scale,'first payment');
 give(16*scale);contributeRebuild('merchant','gold');
 near(rebuildPct('merchant'),30/32,'materials still needed');
 check(campGold()===scale&&!npcRebuilt('merchant'),'overpayment or missing material check');
 check(insert(loot('ingot',1,2)),'rebuild materials');contributeRebuild('merchant','mats');
 check(npcRebuilt('merchant')&&campGold()===scale&&!count('ingot'),'merchant rebuild');
 return {types:victims.map(e=>e.type),piles,gross,paid,remaining}
}

const run=history=>economyTest(page=>page.evaluate(exercise,{scale:history?1:1000,mapSeed,combatSeed}),{history,seed:combatSeed});
const old=await run(true),current=await run(false);
assert.deepEqual(current.types,old.types);
assert.deepEqual(current.piles,old.piles.map(row=>row.map(n=>n*1000)));
assert.deepEqual(current.paid,old.paid.map(n=>n*1000));
assert.equal(current.remaining,old.remaining*1000);
const summary=({gross,paid,remaining})=>({gross,paid,remaining});
console.log('C3 income OK',{mapSeed,combatSeed,kills:12,baseline:summary(old),current:summary(current)});
