// Exit and sell, including the first kill in rush. Arena durations are
// sensitivity inputs. Time a human takes to win or fail is not measured here.
import {mkdirSync,writeFileSync} from 'node:fs';
import {m6Test} from './m6-fixture.mjs';
const out=(process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part3')+'/modes';
mkdirSync(out,{recursive:true});
const rows=[];
function trial({tier,scenario,seed}){
 let state=seed;
 Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 empty();resetInput();story.rebuilt.merchant=true;
 const deliver=deliverWeaponGifts,gifts=new Set();
 // Observe only the objects delivered by the one-time weapon unlock function.
 deliverWeaponGifts=()=>{
  const prior=new Set([...p.bag,...vault.items].map(o=>o.id));
  deliver();
  for(const o of [...p.bag,...vault.items])if(!prior.has(o.id))gifts.add(o.id)
 };
 modeChoice=unlockedWorldTier=worldTierChoice=tier;
 const start=1+tier*5,lootRows=[];
 let seconds=0;
 if(scenario.startsWith('rush')){
  startBossRush();
  for(let n=0;n<(scenario==='rushFirst'?1:4);n++){
   const b=n===0?enemies.find(e=>e.boss):spawn(bossRush.roster[n],p.x+100,p.y);
   bossRush.elapsed=seconds=(n+1)*35+1.35*n;
   defeat(b);
   for(const d of drops.filter(d=>!d.gone)){
    check(d.k!=='coin','rush drop');
    if(d.k==='gear')gather(d)
   }
  }
  if(scenario==='rushFirst'){check(bossRush.stage===1,'first');exitBossRush(false)}
  else check(!bossRush&&rushResult.wt===tier&&!rushResult.gold,'win')
 }else{
  chronicle.abyssBest=start-1;startAbyss(start);
  check(abyss.floor===start,'checkpoint');
  for(let floor=start;floor<start+5;floor++){
   if(floor!==start)abyssSpawnFloor(floor);
   for(const e of enemies.slice().filter(e=>e.alive&&!e.summon&&!e.propUnit)){
    seconds+=e.boss?35:e.elite?10:4;defeat(e)
   }
   check(!drops.some(d=>d.k==='coin'),'abyss drop');
   abyss.elapsed=seconds;settleAbyssFloor();leavePanel()
  }
  const win=scenario==='abyssTurn';
  if(win)exitAbyss(true);
  else{abyssSpawnFloor(start+5);seconds+=4;p.hp=0;endRun(false)}
  check(abyssResult.cashout===win&&!abyssResult.gold,'abyss result')
 }
 const direct=campGold();
 check(home&&!direct&&!vault.abyssPending?.length,'mode cash or pending');
 leavePanel();if(modal==='trophy')finishCelebration();
 for(const o of vault.items.slice())check(exchange(o,vault.items,p.bag,BW,BH),'withdraw');
 panel('merchant');
 for(const o of p.bag.slice()){
  if(o.kind==='currency')continue;
  const quote=price(o),old=campGold(),sold=commitEconomySale([o],quote);
  check(campGold()-old===(sold?quote:0),'sale mismatch');
  lootRows.push({key:o.key,kind:o.kind,count:o.count,quote,sold,gift:gifts.has(o.id)})
 }
 const sale=campGold();
 check(sale===lootRows.reduce((n,r)=>n+(r.sold?r.quote:0),0),'cash drift');
 check(saveGame({forceDisk:true}),'save '+saveError);replay();
 deliverWeaponGifts=deliver;
 const oneTime=lootRows.reduce((n,r)=>n+(r.sold&&r.gift?r.quote:0),0);
 const repeat=sale-oneTime;
 return {tier,scenario,seed,direct,sale,oneTime,repeat,lootRows,seconds,rate:Math.round(60*repeat/seconds)}
}
await m6Test(async page=>{
 await page.evaluate(()=>{step=()=>{}});
 for(const tier of [0,1,2])for(const scenario of ['rushFirst','rushAll','abyssTurn','abyssFail']){
  const cases=[];
  for(let i=0;i<12;i++)cases.push(await page.evaluate(trial,{tier,scenario,seed:682000+tier*100+i}));
  rows.push(...cases);
  const q=k=>cases.map(r=>r[k]).sort((a,b)=>a-b)[5];
  console.log(tier,scenario,cases.length,q('sale'),q('repeat'),q('seconds'),q('rate'))
 }
});
writeFileSync(out+'/cases.json',JSON.stringify(rows,null,2)+'\n')
