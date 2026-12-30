// Continuous G24 trials. Every step uses the resident camp and wallet.
// Seeded scenarios model behaviour and failures. No fabricated battle durations.
import {m6Test} from './m6-fixture.mjs';
import {installJourney} from './m6-journey.mjs';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=(process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part3')+'/campaign';
const quick=process.argv.includes('--quick');
const cohorts=['new','relief','growth','endgame'];
const variants=['middle-none','middle-need','middle-often','low-none','low-need','low-often','middle-need-sell'];
function historyRun({group,index,variant,days}){
 const [band,policy,liquidate]=variant.split('-'),low=band==='low',often=policy==='often';
 const tier=[0,1,1,2][group],initial=[120000,0,120000,0][group],start=660000+group*10000+index*100;
 const rows=[],refs=[],gifts=new Set();
 let visits=0;
 seedRun(start);empty();resetInput();
 story.rebuilt.merchant=story.rebuilt.smith=story.rebuilt.vault=true;
 if(group){chronicle.bossKills=2;story.ravenHalfUsed=true}
 if(group===3){vault.level=VAULT_MAX_LEVEL;BH=BAG_MAX_ROWS}
 const cfg=m6Config().service;
 cfg.advancedReforgeBp=low?15000:20000;cfg.ravenExtraGold=low?25000:40000;
 exCfg('map').discoveries.price=low?8:12;
 modeChoice=unlockedWorldTier=worldTierChoice=tier;
 if(initial)check(insert(loot('coin',0,initial)),'seed cash');
 if(group>=2)check(insert(loot('dust',0,group===3?20:4),vault.items,VW,vaultRows()),'seed dust');
 for(const key of ['sword','mail','ring','helm','boots','gloves'].slice(0,group?6:1)){
  const o=loot(key,[0,2,4][tier],1,tier);o.birthQuality=.5;
  check(insert(o)&&equip(o),'seed equipment');refs.push(o.id)
 }
 const bill=exDepartureQuote(),sword=price(p.gear[0]);
 const items=()=>[...p.gear,...p.bag,...safe.items,...vault.items].filter(Boolean);
 const asset=()=>campGold()+items().reduce((n,o)=>n+(o.kind==='currency'||Econ.mercy(o)?0:price(o)),0);
 const mercy=()=>{
  if(p.gear[0])return 0;
  const old=exMercyWeapon();
  if(old){
   const o=old.item;
   if(vault.items.includes(o))check(exchange(o,vault.items,p.bag,BW,BH),'retrieve spare');
   check(equip(o),'equip spare');return 0
  }
  const q=exMercyQuote();check(q.ok&&exMercyCommit(q,'sword').ok,'mercy '+q.error);return 1
 };
 if(group===1){
  exMapPrepare({seed:start,form:'river',size:'small'});startExpeditionNow();
  p.hp=0;endRun(false);pendingStoryQueue=[];leavePanel();
  check(exProfile.last.heldValue===bill.total&&mercy()&&!campGold(),'relief setup')
 }
 const startAsset=asset();
 for(let day=1;day<=days;day++){
  const seed=start+day,before=campGold(),ops=[],outstanding=()=>exProfile.priest.reduce((n,r)=>n+r.fee,0);
  const die=day%7===(index+group)%7;
  const opts={seed,size:['small','medium','medium','large'][group],form:['river','lake','canyon','wild'][(index+day)%4],
   prefer:(index+day)%9,entryIndex:(index+day)%3,bonus:false};
  seedRun(seed);
  const m=exMapPrepare(opts);
  const log=(kind,old,cost,state,detail={})=>{
   const delta=campGold()-old;
   check(delta===cost,'cash mismatch '+[seed,kind,delta,cost]);
   ops.push({kind,state,delta,...detail})
  };
  const shop=()=>{if(modal!=='merchant')panel('merchant')};
  const wants=(interval,fee,clock=day)=>policy!=='none'&&(often||clock%interval===0&&campGold()>=outstanding()+sword+fee);
  const zone=m.order.find(z=>!exMapIntelligence(m,z).known);
  const intel=m6ServiceConfig().intelGold;
  if(zone!==undefined){
   const old=campGold(),want=wants(3,intel);
   if(want&&old>=intel){
    panel('gate');exMapPanel=true;
    check(exIntelBuy(m,zone,{op:'intel',m,value:zone,price:intel}),'intel '+seed);
    exMapPanel=false;leavePanel();log('intel',old,-intel,'paid',{zone})
   }else log('intel',old,0,want?'short':'skip',{quote:intel})
  }
  const gear=p.gear[0],offer=m6ReforgeQuote(gear,null);
  if(offer.gold){
   const old=campGold(),want=wants(5,offer.gold);
   if(want&&offer.ok){
    const paid=m6ReforgeBuy(offer);
    check(paid.ok&&m6ReforgeChoose(0).ok,'forge '+seed+' '+paid.error);
    log('reforge',old,-offer.gold,'paid',{dust:offer.dust})
   }else log('reforge',old,0,!want?'skip':offer.after<0?'short':'material',{quote:offer.gold})
  }
  if(story.ravenPresent){
   const id=32301,off=DB.get('raven_offer',id),q=m6RavenTerms(off),base=Econ.gold(story.ravenHalfUsed?off.gold:Math.round(off.gold*.5));
   const old=campGold(),want=wants(2,q.total+base,++visits);
   if(want&&!exCargoRavenSold(off)&&old>=base){
    panel('raven');buyRavenOffer(id);
    log('box',old,exCargoRavenSold(off)?-base:0,exCargoRavenSold(off)?'paid':'space')
   }
   const now=campGold(),possible=m6RavenEligible(off)&&q.left>0;
   if(want&&possible&&now>=q.total){
    panel('raven');m6RavenPreview(id);if(m6RavenPending)m6RavenConfirm(m6RavenPending.token);
    log('raven',now,exProfile.cargo.ravenExtra===id?-q.total:0,exProfile.cargo.ravenExtra===id?'paid':'space')
   }else log('raven',now,0,!want?'skip':possible?'short':'stock',{quote:q.total});
   leavePanel()
  }
  // Deposit retained valuables and resources before each new trip.
  const store=()=>{for(const o of p.bag.slice())if(o.kind!=='currency')exchange(o,p.bag,vault.items,VW,vaultRows())};
  store();
  const owned=new Set(items().map(o=>o.id));
  const departure=campGold(),carried=exDepartureQuote().total,unlock=career.unlockedWeapons.slice();
  const overflow=p.bag.filter(o=>o.kind!=='currency').length;
  if(modal==='trophy')finishCelebration();
  seedRun(seed);startExpeditionNow();
  // In hard mode neither camp scroll is usable. Budget one real field refill
  // with a vacant quick slot. This policy assumes access, not a walk to the trader.
  let field=0;
  if(tier===1){
   const ev=events.find(e=>e.kind==='peddler'),fee=28000;
   if(ev&&p.gold>=fee&&p.gear[0]?.id===refs[0]){
    const old=p.gold;p.pots=Math.max(0,p.pots-1);activeEvent=ev;
    eventCommand('peddlerPot');leavePanel();activeEvent=null;
    field=old-p.gold;check(field===fee,'pot '+seed)
   }
   ops.push({kind:'supply',state:field?'paid':!ev?'absent':p.gold<fee?'short':'reserve',delta:-field,quote:fee})
  }
  const routeRow=journey(seed,group===3?'deep':'normal',die);
  log('ground',departure-field,routeRow.base+routeRow.bonus,'picked');
  for(const key of career.unlockedWeapons.filter(k=>!unlock.includes(k))){
   for(const o of items())if(!owned.has(o.id)&&(o.key==='bp_'+key||o.key===key&&o.grade===1))gifts.add(o.id)
  }
  const retained=[],basket=[];
  for(const o of p.bag.slice()){
   if(owned.has(o.id)||o.kind==='currency'||!o.known||o.locked||Econ.mercy(o)||o.kind==='escort')continue;
   const special=!!Econ.special(o.key),value=price(o);
   if(!value)continue;
   const row=[o.key,o.kind,o.count,value,special];
   if(special||gifts.has(o.id)||(!liquidate&&!['treasure','relic'].includes(o.kind))){
    retained.push(row);continue
   }
   basket.push([o,row])
  }
  if(basket.length){
   shop();const old=campGold(),value=basket.reduce((n,[o])=>n+price(o),0);
   check(commitEconomySale(basket.map(([o])=>o),value),'camp sale '+seed);
   log('sales',old,value,'paid',{lines:basket.map(([,row])=>row)});leavePanel()
  }
  store();
  let aid=0;
  for(const id of refs){
   if(id!==refs[0]&&exProfile.priest.some(entry=>entry.item.id===refs[0]))break;
   const q=exRedeemQuote(id);
   if(!q.ok)continue;
   const old=campGold(),res=exRedeemCommit(q);check(res.ok,'redeem '+res.error);
   const original=items().find(o=>o.id===id);
   if(vault.items.includes(original))check(exchange(original,vault.items,p.bag,BW,BH),'retrieve');
   check(equip(original),'re-equip '+id);log('redeem',old,-q.total,'paid',{id})
  }
  aid+=mercy();
  // Budget a scroll in camp on normal / dark. The use is modelled, not cast.
  if(tier!==1){
  const slot=tier?1:0,row=stock[slot],fee=shopPrice(row.cost,row.o),old=campGold();
  if(old>=fee&&p.gear[0]?.id===refs[0]){
   shop();shopIndex=slot;shopCommand('purchase');
   const o=p.bag.find(o=>o.key===row.o.key);
   if(old!==campGold()){check(o,'scroll');useStack(o,1)}
   log('supply',old,old!==campGold()?-fee:0,old!==campGold()?'paid':'space',{quote:fee});leavePanel()
  }else log('supply',old,0,old<fee?'short':'reserve',{quote:fee});
  }
  check(campGold()-before===ops.reduce((n,q)=>n+q.delta,0),'untracked funds '+seed);
  check(saveGame({forceDisk:true}),'save '+seed+' '+saveError);replay();
  rows.push({...routeRow,day,before,after:campGold(),ops,retained,aid,stock:exProfile.cargo.ravenExtra||0,
   weapon:p.gear[0]?.id===refs[0],fullSet:refs.every(id=>p.gear.some(o=>o?.id===id)),
   held:outstanding(),carried,overflow,asset:asset(),dust:countCampItem('dust'),inventory:items().length,
   exceptional:items().filter(o=>Econ.special(o.key)||gifts.has(o.id)).map(o=>[o.key,price(o),gifts.has(o.id)])})
 }
 return {group,index,variant,start,initial,startAsset,sword,full:bill.total,rows}
}

mkdirSync(out,{recursive:true});
const subset=process.argv.find(v=>v.startsWith('--group='))?.slice(8);
const count=quick?1:10;
async function run(group,offset=0,stride=1){
 await m6Test(async page=>{
  await page.evaluate(installJourney);
  for(let index=offset;index<count;index+=stride){
   if(process.argv.includes('--resume')&&existsSync(out+'/'+cohorts[group]+'-'+index+'.json'))continue;
   const trials=[];
   for(const variant of quick?['middle-often']:variants){
    const start=Date.now();
    let timer;
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timed out '+[group,index,variant])),60000)});
    const row=await Promise.race([page.evaluate(historyRun,{group,index,variant,days:quick?9:30}),timeout]).finally(()=>clearTimeout(timer));
    console.log(cohorts[group],index,variant,Date.now()-start,row.rows.at(-1).after);
    trials.push(row)
   }
   if(!quick){
    const cashPath=t=>t.rows.map(r=>[r.seed,r.before,r.after,r.base,r.asset,r.held,r.dust]);
    assert.deepEqual(cashPath(trials[0]),cashPath(trials[3]));
    writeFileSync(out+'/'+cohorts[group]+'-'+index+'.json',JSON.stringify(trials)+'\n')
   }
  }
 })
}
const stride=process.argv.includes('--parallel')?2:1;
const checks=await Promise.allSettled(cohorts.flatMap((_,g)=>subset===undefined||+subset===g?
 Array.from({length:stride},(_,offset)=>run(g,offset,stride)):[]));
for(const check of checks)if(check.status==='rejected'){console.error(check.reason);process.exitCode=1}
