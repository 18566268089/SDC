// G03-G05, G07 and G17. Real inventory, merchant, archive and settlement flows.
import {m6Test} from './m6-fixture.mjs';
import {validateEconomyTables} from './validate-economy-tables.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const books=Object.fromEntries(['camp','item','world','npc','growth','expedition','story','locale'].map(b=>[b,JSON.parse(readFileSync('docs/data/'+b+'.json'))]));
const rules=books.expedition.expedition_rules;
assert.deepEqual(validateEconomyTables(books),[]);
for(const [k,bad] of [['smallGold',[0]],['largeGold',[4000]],['smallWeights',[50,50,50]],['nextSmall',[1,8]],['capBp',120000],
 ['legacySeal',0],['sealGold',18],['replacement',{living:'coin'}],['pools',{living:['coin']}],['orders',[]]]){
 const row=rules.find(r=>r.code===k),saved=row.settings;
 row.settings=bad;
 assert.ok(validateEconomyTables(books).length,'missing check for '+k);
 row.settings=saved
}
const goldSeed=JSON.parse(readFileSync('scripts/expedition-gold.json'));
assert.deepEqual(Object.fromEntries(rules.filter(r=>r.section==='gold').map(r=>[r.code,r.settings])),goldSeed);
const details=await m6Test(async page=>{
 const search=await page.evaluate(()=>{
  empty();exMapPrepare({form:'river',size:'medium',seed:340809,prefer:0,entryIndex:0});
  check(startExpedition()&&m6Active(),'start '+saveError);
  const ids=new Set(),original=m6Replacement;
  const totals={living:0,production:0,treasure:0,loose:0};
  const source=exCfg('search').pools;
  let n=0,slots=0;
  try{
   m6Replacement=(kind,z)=>{const o=original(kind,z);ids.add(o.id);return o};
   for(const purpose in totals){
    const pool=source[purpose];check(pool.filter(k=>k==='filler').length===1&&!pool.includes('coin'),'invalid pool '+purpose);
    for(let i=0;i<80;i++){
     const box=exSearchSpawn({kind:purpose,size:4,z:i%9,x:p.x,y:p.y});
     n++; check(box.items.length>0&&box.items.every(o=>o.kind!=='currency'),'empty or currency '+purpose);
     slots+=box.items.length;
     for(const o of box.items.filter(o=>ids.has(o.id))){
      const slot=box.exSearch.slots[o.id],item=o.id;
      check(slot.fixed&&slot.earn&&!slot.supply&&o.count===1&&o.grade===0&&o.w===1&&o.h===1,'filler state '+purpose);
      check(purpose==='living'?o.key==='bottle':purpose==='treasure'?o.key==='dust':o.kind==='material','wrong replacement '+purpose);
      const before=exSearchLuck.credit,epic=exSearchLuck.epic,legend=exSearchLuck.legend;
      const first=exSearchLock(box,o).seconds;
      check(exSearchLock(box,o).seconds===first&&first>0&&o.id===item&&!exSearchLuck.claims[item],'reroll or new claim');
      exSearchDiscover(box,o);
      check(exSearchLuck.credit>=before&&epic===exSearchLuck.epic&&legend===exSearchLuck.legend,'unexpected pity');
      totals[purpose]++
     }
     chests.pop()
    }
    check(totals[purpose]>0,'missing deterministic sample for '+purpose)
   }
  }finally{m6Replacement=original}
  check(!p.gold,'test boxes paid');
  return {n,slots,totals}
 });
 const seals=await page.evaluate(()=>{
  const values=[];
  for(let tier=0;tier<3;tier++)for(const marks of [0,1,2,4,6,8,12]){
   empty();worldTier=tier;
   const rows=exSealRewards(marks),n=k=>rows.filter(o=>o.key===k).reduce((s,o)=>s+o.count,0);
   const dust=marks*(tier+1)+(marks>=2?2:0)+(marks>=4?4:0)+(marks>=8?10:0);
   check(n('coin')===0&&!campGold()&&n('dust')===dust&&n('erodeCore')===Number(marks>=6)&&n('nightCore')===Number(marks>=12),'milestones');
   values.push([tier,marks,dust])
  }
  empty();while(locate(vault.items,{w:1,h:1},VW,vaultRows()))check(insert(loot('wraps'),vault.items,VW,vaultRows()),'fill vault');
  const r=exSealRewards(2);check(r.length===3&&r.every(o=>o.pending)&&exProfile.pending.length===3&&!campGold(),'pending seals');
  return values.length
 });
 const orders=await page.evaluate(()=>{
  const outcomes=[];
  for(const code of ['ore','relic','forge','survey']){
   empty();exProfile.cargo.pick=code;
   exMapPrepare({size:'medium',form:'river',seed:340809,prefer:0,entryIndex:0});
   check(startExpedition(),'start order '+saveError);const z=trip.ex.cargo.zone;
   if(code==='survey')check(exCargoSurvey(z),'survey');
   else{
    const sample=code==='ore'?loot('ore',0,2):code==='forge'?loot('exEmber',exCfg('cargo').emberGrade):loot(relicPools[0][0]);
    check(insert(exCargoMark(sample,code==='forge'?'boss':'search',z)),'cargo fit')
   }
   check(exCargoProgress().done,'order progress '+code);
   if(code==='forge'){defeat(enemies.find(e=>e.boss));leavePanel()}
   dock();exAction('ex-home');
   check(home&&!exRetry,'order settlement '+code+' '+saveError);
   const r=exProfile.last,pending=exProfile.cargo.pending,qty=code==='forge'?2:1;
   check(r.credited===0&&r.orderValue===qty*2000&&r.orderGold===0&&r.reward===exTotal(r.rewards)+r.orderValue&&r.cashDelta===0&&r.goldRules===1,'report '+code);
   check(pending.gold===0&&pending.goldRules===1&&pending.key==='dust'&&pending.n===qty,'receipt '+code);
   check(!/王印金币已入仓|含金币 0/.test(exSummaryHTML(r)),'stale cash wording');
   const saved=replay();saved.exProfile.cargo.pending.gold=45000;
   let bad=false;try{decodeProgress(JSON.stringify(saved))}catch{bad=true}check(bad,'M6 positive pending silently accepted');
   const stripped=replay();
   for(const k of ['goldRules','ground','cashFlow'])delete stripped.exProfile.last[k];
   bad=false;try{decodeProgress(JSON.stringify(stripped))}catch{bad=true}check(bad,'M6 report treated as historical');
   leavePanel();pendingStoryQueue=[];
   const bag=p.bag,stock=vault.items;
   p.bag=[];vault.items=[];
   for(const [list,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
    while(locate(list,{w:1,h:1},w,h))check(insert(loot('wraps'),list,w,h),'pack')
   }
   check(!exCargoClaim()&&exProfile.cargo.pending===pending,'full claim lost');
   p.bag=bag;vault.items=stock;
   const write=Storage.prototype.setItem,prior=JSON.stringify([bag,stock,serial]);
   try{
    Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('storage refusal');return write.call(this,k,v)};
    check(!exCargoClaim()&&exProfile.cargo.pending===pending&&JSON.stringify([p.bag,vault.items,serial])===prior,'claim rollback')
   }finally{Storage.prototype.setItem=write}
   const count=()=>[...p.bag,...vault.items].filter(o=>o.key==='dust').reduce((s,o)=>s+o.count,0);
   const dust=count();
   check(exCargoClaim()&&!exCargoClaim()&&count()===dust+qty&&campGold()===0,'claim '+saveError);
   replay();outcomes.push([code,r.orderValue,r.redeemed])
  }
  return outcomes
 });
 await page.reload();
 await page.evaluate(()=>check(!exProfile.cargo.pending&&!exCargoClaim()&&!campGold(),'duplicate claim after restart'));
 const salvage=await page.evaluate(()=>{
  const items=()=>[...p.bag,...vault.items];
  const count=k=>items().filter(o=>o.key===k).reduce((s,o)=>s+o.count,0);
  const stash=(k,g=0,t=0)=>{const o=loot(k,g,1,t);o.birthQuality=.5;check(insert(o),'stash');return o};
  let cases=0;
  empty();
  for(const row of DB.all('item_base').filter(x=>x.kind==='gear')){
   for(const grade of row.category==='暗金'?[4]:[0,1,2,3,4])for(let tier=0;tier<3;tier++)for(const q of [0,.5,1]){
    const g={key:row.code,kind:'gear',count:1,grade,tier,birthQuality:q},plan=Econ.salvage(g);
    check(plan.coinCount===0&&plan.materialGold>0&&plan.materialGold<=price(g),'salvage inflation '+row.code);cases++
   }
  }
  const sword=stash('sword');check(price(sword)===15000,'reference price');
  smithTab='salvage';chosenGear=sword;panel('smith');
  const quote=el('panel').querySelector('.salvageQuote').textContent;
  check(quote.includes('15,000')&&quote.includes('1,000')&&quote.includes('只返实物')&&!el('panel').textContent.includes('金币 +0'),'wrong salvage preview');
  el('panel').querySelector('[data-work="apply"]').click();
  check(count('ingot')===1&&count('sword')===0&&campGold()===0,'sword payout');
  check(!commitEconomySalvage([sword]),'salvage replay');
  leavePanel();panel('merchant');check(sellItem(items().find(o=>o.key==='ingot'))&&campGold()===1000,'manual material sale');
  empty();const a=stash('sword',3,2),b=stash('sword',2,1);
  a.runes=[runesOf(2)[0]];a.sockets=1;setTemper(a,4);
  const state=()=>JSON.stringify([p.bag,vault.items,serial,services.insuredIds]);
  const initial=state(),write=Storage.prototype.setItem;
  try{
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('refuse salvage');return write.call(this,k,v)};
   check(!commitEconomySalvage([a,b])&&initial===state(),'refused salvage changed inventory')
  }finally{Storage.prototype.setItem=write}
  b.locked=true;check(!commitEconomySalvage([a,b]),'lock ignored');b.locked=false;
  check(!commitEconomySalvage([a,a]),'duplicate accepted');
  check(commitEconomySalvage([a,b])&&count('ingot')===4&&count('dust')===5&&count('nightCore')===1&&count(a.runes[0])===1&&!campGold(),'batch salvage '+saveError);
  replay();return {cases,quote,refused:true}
 });
 const trading=await page.evaluate(()=>{
  empty();unlockedWorldTier=worldTierChoice=modeChoice=1;
  for(const k of ['sword','mail','ring','helm','boots','gloves']){
   const o=loot(k,2,1,1);o.birthQuality=.5;check(insert(o)&&equip(o),'gear '+k)
  }
  check(exDepartureQuote().total===336980,'departure');
  exMapPrepare({form:'river',size:'medium',seed:340809,entryIndex:0});
  check(startExpedition(),'depart '+saveError);
  const cheap=DB.all('item_base').find(o=>o.kind==='material'&&o.band===0);
  const base=loot(cheap.code,0);
  check(price(base)===800&&exPeddlerValue(base)===800,'merchant low margin');
  const goods=exCargoMark(loot(cheap.code,4,100),'search',1);
  check(price(goods)===1000000&&insert(goods),'one million');
  const pack=exCargoPeddlerItems();
  check(pack.length===1&&exPeddlerValue(pack[0])===850000,'estimate');
  check(!exCargoSell(pack,1000000)&&exCargoSell(pack,850000)&&!exCargoSell(pack,850000),'price or duplicate');
  check(p.gold===850000&&!trip.ex.ground.picked&&!runStats().gold,'sale is not pickup');
  p.hp=0;endRun(false);leavePanel();pendingStoryQueue=[];
  const r=exProfile.last;
  check(home&&!exRetry&&r.gold===850000&&r.cashDelta===850000&&r.sales===850000&&r.heldValue===336980,'death '+saveError);
  const q=exRedeemQuote('all');
  check(q.ok&&q.total===336980&&exRedeemCommit(q).ok&&campGold()===513020,'redemption');
  replay();return {sale:r.sales,death:r.gold,paid:q.total,left:campGold()}
 });
 const outflows=await page.evaluate(()=>{
  empty();check(insert(loot('coin',0,100000)),'cash seed');
  exMapPrepare({size:'small',seed:340629});
  check(startExpedition(),'start '+saveError);
  activeEvent={kind:'altar',used:false,x:p.x,y:p.y};eventCommand('altarGold');
  activeEvent={kind:'peddler',used:false,z:1,x:p.x,y:p.y};eventCommand('peddlerPot');
  leavePanel();check(p.gold===22000&&trip.ex.cargo.purchases===28000&&trip.ex.cashFlow.paid===78000,'field payments');
  const forged=replay();forged.trip.ex.cashFlow.paid--;
  let rejected=false;try{decodeProgress(JSON.stringify(forged))}catch{rejected=true}
  check(rejected,'cash mismatch accepted');
  panel('inventory');selected=p.bag.find(o=>o.key==='coin');command('dropItem');leavePanel();
  check(trip.ex.cashFlow.discarded===22000&&!p.gold,'ground wallet');
  replay();p.hp=0;endRun(false);
  const r=exProfile.last;
  check(home&&!exRetry&&r.cashDelta===-100000&&r.cashFlow.discarded===22000,'unpaid loss '+saveError);
  check(exSummaryHTML(r).includes('其他支出 50,000 金')&&exSummaryHTML(r).includes('主动遗留 22,000 金'),'wallet report');
  return r.cashFlow
 });
 return {search,seals,orders,salvage,trading,outflows}
});
console.log('M6 material flows and pricing',JSON.stringify(details));
