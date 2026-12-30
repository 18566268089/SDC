// End-to-end M6.5 acceptance. No resets between camp planning and second purchase.
import {m6Test} from './m6-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=(process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part3')+'/integration';
mkdirSync(out,{recursive:true});
const result=await m6Test(async page=>{
 const first=await page.evaluate(()=>{
  step=()=>{};empty();modeChoice=unlockedWorldTier=worldTierChoice=1;
  story.rebuilt.vault=story.rebuilt.merchant=story.rebuilt.smith=true;
  chronicle.bossKills=2;story.ravenHalfUsed=true;
  const sword=loot('sword',2,1,1);sword.birthQuality=.5;
  check(insert(sword)&&equip(sword)&&insert(loot('coin',0,120000))&&
   insert(loot('dust',0,1),vault.items,VW,vaultRows()),'seed');
  const m=exMapPrepare({form:'river',size:'medium',seed:340809,entryIndex:0});
  const z=m.order.at(-1);
  panel('gate');exMapCommand('exmap-open');exMapCommand('exmap-intel-'+z);
  const btn=el('panel').querySelector('[data-do^="exmap-confirm-"]');
  check(btn,'quote');exMapCommand(btn.dataset.do);
  check(campGold()===108000&&m.paid.includes(z),'intel');leavePanel();
  check(startExpedition()&&route.exMap.paid.includes(z),'depart');
  const take=m6GroundViews()[0];
  visit(take);m6GroundUpdate(.3);
  const cash=p.gold;check(cash===108000+take.value,'first pickup');
  defeat(enemies.find(e=>e.boss));leavePanel();
  check(p.gold===cash&&!drops.some(d=>d.k==='coin')&&trip.ex.seals===1,'boss direct money');
  const tag=m.sites.find(q=>q.kind==='living'||q.kind==='production').tag;
  const b=chests.find(o=>o.exPlace===tag);visit(b);uncover();exSearchBegin(b);
  for(let i=0;i<b.total&&!b.searched;i++)exSearchTick(10);
  check(b.searched,'search');const real=b.items.find(o=>o.known&&exCargoShip(o));
  check(real&&exchange(real,b.items,p.bag,BW,BH,null,b),'take');exSearchStop();
  // A deterministic consignment tests the 85% rate without making it a natural drop.
  const key=DB.all('item_base').find(o=>o.kind==='material'&&o.band===0&&o.code!==real.key).code;
  const sample=exCargoMark(loot(key,4,100),'search',1);
  check(insert(sample)&&exCargoSell([sample],850000),'sale');
  const posted=p.bag.find(o=>o.key===real.key);
  dock();exAction('ex-ship');exAction('ex-pick-'+posted.id);
  const {fee,value,valid}=exQuote();
  check(valid&&exAdvance()&&cycle===2&&trip.ex.seals===0,'shipment '+saveError);
  const ids=m6GroundViews().map(o=>o.m6Id);
  check(ids.some(id=>id.includes('-1-'))&&ids.some(id=>id.includes('-2-'))&&!ids.includes(take.m6Id),'ground');
  check(p.gold===cash+850000-fee&&saveGame({forceDisk:true}),'second night');
  return {id:sword.id,tag,ids,fee,value,key:real.key,posted:posted.id,after:p.gold,ground:take.value}
 });
 await page.reload();
 const forge=await page.evaluate(f=>{
  step=()=>{};leavePanel();check(!home&&cycle===2&&p.gold===f.after&&
   m6GroundViews().map(o=>o.m6Id).join()===f.ids.join(),'night restore');
  p.hp=0;endRun(false);pendingStoryQueue=[];leavePanel();
  check(home&&campGold()===f.after&&exProfile.last.sales===850000&&exProfile.last.fees===f.fee,'death '+saveError);
  const q=exRedeemQuote(f.id);
  check(q.ok&&q.total===60900&&exRedeemCommit(q).ok,'redeem '+q.error);
  const item=p.bag.find(o=>o.id===f.id);
  check(equip(item),'equip');
  const shipped=vault.items.find(o=>o.key===f.key);
  check(shipped&&exchange(shipped,vault.items,p.bag,BW,BH),'retrieve '+f.key);
  panel('merchant');const o=p.bag.find(o=>o.key===f.key);
  check(price(o)===f.value&&commitEconomySale([o],f.value),'sell consignment');
  const offer=m6ReforgeQuote(item,null);
  check(offer.ok&&offer.gold===52000&&m6ReforgeBuy(offer).ok,'forge '+offer.error);
  check(campGold()===f.after-60900+f.value-52000,'paid choice');
  return {after:campGold(),op:exProfile.reforge.op,choice:exProfile.reforge.choices[1],raven:story.ravenPresent}
 },first);
 await page.reload();
 const last=await page.evaluate(f=>{
  step=()=>{};
  check(modal==='m6Forge'&&m6ReforgeChoose(1,f.op).ok&&!m6ReforgeChoose(0,f.op).ok&&
   m6ReforgeEqual(p.gear[0].mods,f.choice)&&campGold()===f.after,'choice persistence');
  leavePanel();
  for(let i=0;!story.ravenPresent&&i<3;i++){
   exMapPrepare({form:'river',size:'small',seed:340651+i});startExpeditionNow();
   dock();exAction('ex-home');leavePanel();pendingStoryQueue=[]
  }
  check(story.ravenPresent&&campGold()===f.after,'raven rotation '+[chronicle.runs,chronicle.bossKills,campGold(),f.after]);
  panel('raven');buyRavenOffer(32301);m6RavenPreview(32301);
  check(m6RavenPending,'refill offer');m6RavenConfirm(m6RavenPending.token);
  check(campGold()===f.after-135000-175000&&exProfile.cargo.ravenExtra===32301,'refill');
  return campGold()
 },forge);
 await page.reload();
 await page.evaluate(cash=>check(campGold()===cash&&exProfile.cargo.ravenExtra===32301&&!exProfile.reforge,'final restore'),last);
 return {first,forge,last}
});
writeFileSync(out+'/journey.json',JSON.stringify(result,null,2)+'\n');
console.log('M6.5 120000 -> after shipment',result.first.after,'-> after reforge',result.forge.after,'-> after boxes',result.last)
