// Paired tests for rules M6 deliberately retains. No writes outside the
// disposable browser profile and the C3-M6 evidence directory.
import {beforeM6Test,m6Test} from './m6-fixture.mjs';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=(process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part1')+'/';
const reference=JSON.parse(readFileSync('../docs/reviews/C3-M6/baseline/summary.json'));
const history=readFileSync('../docs/reviews/C3-M5/part3/balance/routes.json');
assert.equal(createHash('sha256').update(history).digest('hex'),reference.routes.sha256);
const {rows}=JSON.parse(history);
assert.equal(rows.length,136);
const routes=rows.map(({options,weapon,nights,metrics,result})=>({
 options,weapon,result,nights:nights.map(({seed,night,total})=>({seed,night,seconds:total})),
 // Historical measurements. Do not treat goods valuation as cash received.
 cash:metrics.cash,sales:metrics.sales,newGoods:metrics.newGoods,liquidate:metrics.liquidate,
 supply:metrics.supply,fee:metrics.fee,loss:metrics.loss
}));
function run(page){
 return page.evaluate(()=>{
  empty();unlockedWorldTier=worldTierChoice=modeChoice=1;
  for(const k of ['sword','mail','ring','helm','boots','gloves']){
   const o=loot(k,2,1,1);o.birthQuality=.5;check(insert(o)&&equip(o),'prepare '+k)
  }
  const ids=p.gear.filter(Boolean).map(o=>o.id);
  exMapPrepare({form:'river',size:'medium',seed:340809,entryIndex:0});
  check(startExpedition()&&exActive(),'departure '+saveError);
  const raw=JSON.stringify(replay()),bytes=new TextEncoder().encode(raw).length;
  const nearLimit=raw+' '.repeat(MAX_SAVE_BYTES-bytes-1);
  check(decodeProgress(nearLimit).version===SAVE_VERSION,'near-limit fixture');
  let capacity=false;try{decodeProgress(nearLimit,true)}catch(e){capacity=e.message.includes(exRiskText('capacity'))}
  check(capacity,'no M5 death reserve');
  const cheap=DB.all('item_base').find(o=>o.kind==='material'&&o.band===0);
  const goods=exCargoMark(loot(cheap.code,4,100),'search',1);
  check(price(goods)===1000000&&insert(goods),'marketing lot');
  check(exCargoSell(exCargoPeddlerItems(),850000)&&p.gold===850000,'sale');
  p.hp=0;endRun(false);leavePanel();pendingStoryQueue=[];
  check(home&&!exRetry&&campGold()===850000&&exProfile.priest.length===6,'priest '+saveError);
  const receipts=[];
  for(const key of [ids[0],'all']){
   const quote=exRedeemQuote(key),before=campGold();
   check(quote.ok&&exRedeemCommit(quote).ok,'redemption '+key+' '+saveError);
   check(!exRedeemCommit(quote).ok&&campGold()===before-quote.total,'repeat redemption');
   receipts.push({paid:quote.total,balance:campGold(),held:exProfile.priest.length})
  }
  check(!exProfile.priest.length&&campGold()===513020&&ids.every(id=>[...p.bag,...vault.items].filter(o=>o.id===id).length===1),'originals or total');
  const s=replay();check(s.exProfile.last.gold===850000&&s.exProfile.last.sales===850000,'archived death changed');
  empty();p.gear[0]=null;
  check(!campGold()&&saveGame({forceDisk:true}),'zero balance '+saveError);
  const free=exMercyQuote();check(free.ok&&exMercyCommit(free,free.keys[0]).ok,'mercy '+free.error);
  const blade=p.gear[0],plan=Econ.salvage(blade);
  check(!exMercyQuote().ok&&Econ.mercy(blade)&&!price(blade)&&!plan.coinCount&&!plan.matCount&&!plan.dustCount&&!campGold(),'mercy arbitrage');
  return {cashAtDeath:s.exProfile.last.gold,receipts,mercy:blade.key,reserveRejected:capacity}
 })
}
const legacy=await beforeM6Test(run);
const candidate=await m6Test(run);
assert.deepEqual(candidate,legacy);
mkdirSync(out+'candidate',{recursive:true});
writeFileSync(out+'candidate/ledger.json',JSON.stringify({legacy,candidate,historicalRouteCount:routes.length},null,2)+'\n');
writeFileSync(out+'routes-3502.json',JSON.stringify(routes,null,2)+'\n');
console.log('3502 and M6: merchant, death, two redemptions, relief, capacity',JSON.stringify(candidate));
