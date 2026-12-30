// M6.4 G19/G23. Offline real beta client. Baseline price/rate expectations
// are locked here independently of service and economy configurations.
import {m6Test} from './m6-fixture.mjs';
import {economyTest} from './economy-fixture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const out=resolve((process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part2')+'/raven');
mkdirSync(out,{recursive:true});
const evidence={};
function prepare(){
 window.fund=(amount=1500000)=>{
  empty();story.ravenPresent=true;story.ravenHalfUsed=false;
  check(insert(loot('coin',0,amount)),'initial balance');
  panel('raven')
 };
 window.offerById=id=>DB.get('raven_offer',id);
 window.sold=id=>exCargoRavenSold(offerById(id));
 window.ravenState=()=>JSON.stringify([p.bag,vault.items,serial,story.ravenHalfUsed,exProfile.cargo,curioRefreshes,services.tabooRun]);
 window.payment=id=>{
  m6RavenPreview(id);
  check(m6RavenPending?.id===id,'missing confirmation '+id+' '+el('toast').textContent);
  return m6RavenPending.token
 }
}
await m6Test(async page=>{
 await page.evaluate(prepare);
 evidence.prices=await page.evaluate(()=>{
  const rows=[];
  for(const [id,full,total] of [[32301,135000,175000],[32302,120000,160000],[32303,110000,150000]]){
   fund();
   const off=offerById(id),initial=campGold(),pre=ravenState(),normal=exCargoRavenChoices(off);
   m6RavenPreview(id);check(!m6RavenPending&&ravenState()===pre,'restocked unsold goods');
   buyRavenOffer(id);
   check(story.ravenHalfUsed&&sold(id)&&campGold()===initial-Math.round(full/2000)*1000,'ordinary half price '+id);
   const other=id===32302?32303:32302;
   buyRavenOffer(other);
   check(campGold()===initial-Math.round(full/2000)*1000-offerById(other).gold*1000,'second normal discount');
   const before=campGold(),inventory=serial,stock=JSON.stringify(exProfile.cargo.raven),state=ravenState();
   check(el('panel').innerText.includes(Econ.format(total)),'price hidden');
   const token=payment(id);
   check(ravenState()===state&&el('panel').innerText.includes(Econ.format(before-total)),'quote charged');
   const countAll=()=>[...p.bag,...vault.items].filter(o=>o.kind!=='currency').reduce((s,o)=>s+o.count,0);
   const count=countAll();
   check(m6RavenConfirm(token),'commit '+id+' '+el('toast').textContent);
   check(!m6RavenConfirm(token)&&campGold()===before-total&&serial===inventory+1&&countAll()===count+1,'repeated commit');
   check(JSON.stringify(exProfile.cargo.raven)===stock&&sold(id)&&sold(other)&&story.ravenHalfUsed,'restock/discount');
   check(JSON.stringify(exCargoRavenChoices(off))===JSON.stringify(normal),'pool changed');
   const snapshot=JSON.parse(localStorage.getItem(SAVE_KEY));
   check(snapshot.exProfile.cargo.ravenExtra===id&&snapshot.serial===serial,'not durable');
   const after=ravenState();
   leavePanel();panel('raven');m6RavenPreview(other);
   check(!m6RavenPending&&ravenState()===after,'shared cap bypass');
   const cfg=m6Config().service;cfg.raven=false;
   check(replay().exProfile.cargo.ravenExtra===id&&!ravenHTML().includes('rvExtra-'),'rollback erases paid state');
   cfg.raven=true;
   for(const mutate of [o=>o.ravenExtra=32304,o=>o.ravenExtra=32305,o=>o.ravenExtra=String(id),o=>delete o.raven[id],o=>o.raven[id]=2]){
    const broken=structuredClone(snapshot);mutate(broken.exProfile.cargo);
    let rejected=false;try{decodeProgress(JSON.stringify(broken))}catch{rejected=true}
    check(rejected,'invalid stock accepted')
   }
   rows.push({id,before,total,balance:campGold()})
  }
  return rows
 });
 await page.reload();
 await page.evaluate(prepare);
 evidence.cycle=await page.evaluate(()=>{
  check(exProfile.cargo.ravenExtra===32303&&sold(32303)&&story.ravenHalfUsed,'restart reopened offer');
  const stages=[];
  for(const result of ['empty','death','boss']){
   leavePanel();pendingStoryQueue=[];
   exMapPrepare({form:'river',size:'small',seed:340809});
   check(startExpedition()&&exActive(),'depart '+saveError);
   if(result!=='empty'){defeat(enemies.find(e=>e.boss));leavePanel()}
   if(result==='death'){p.hp=0;endRun(false)}
   else{dock();exAction('ex-home')}
   check(home&&!exRetry&&story.ravenHalfUsed,'end '+saveError);
   const consumed=exProfile.cargo.ravenExtra===32303;
   check(consumed===(result!=='boss')&&sold(32303)===consumed,'incorrect reset '+result);
   stages.push([result,consumed]);
   replay()
  }
  story.ravenPresent=true;panel('raven');
  const cash=campGold();buyRavenOffer(32303);
  check(sold(32303)&&campGold()===cash-110000,'discount restored');
  check(m6RavenConfirm(payment(32303))&&campGold()===cash-260000,'new cycle');
  return stages
 });
 evidence.failure=await page.evaluate(()=>{
  fund();buyRavenOffer(32301);
  const cfg=m6Config().service,b=ravenState();
  cfg.raven=false;m6RavenPreview(32301);check(!m6RavenPending&&ravenState()===b,'disabled');
  cfg.raven=true;
  const token=payment(32301);story.ravenPresent=false;
  check(!m6RavenConfirm(token)&&ravenState()===b,'absent purchase');
  buyRavenOffer(32302);check(ravenState()===b,'absent normal purchase');story.ravenPresent=true;
  for(const id of [32304,32305]){
   buyRavenOffer(id);const before=ravenState();m6RavenPreview(id);
   check(!m6RavenPending&&ravenState()===before,'ineligible box '+id)
  }
  const initial=ravenState(),oldPrice=cfg.ravenExtraGold;
  const stale=payment(32301);
  cfg.ravenExtraGold=25000;
  check(!m6RavenConfirm(stale)&&ravenState()===initial,'reprice based on old quote');
  const reduced=campGold();check(m6RavenConfirm(payment(32301))&&campGold()===reduced-160000,'low price control');
  cfg.ravenExtraGold=oldPrice;
  fund(242999);buyRavenOffer(32301);check(campGold()===174999,'near limit');
  check(el('panel').innerText.includes('还差 1 金'),'missing gap');
  const low=ravenState();m6RavenPreview(32301);check(!m6RavenPending&&ravenState()===low,'insufficient');
  fund();buyRavenOffer(32301);
  const changed=payment(32301),wish=career.weaponWish;
  career.weaponWish=career.unlockedWeapons.find(key=>key!==wish);
  check(!m6RavenConfirm(changed)&&!exProfile.cargo.ravenExtra,'stale wish');
  career.weaponWish=wish;
  const cap=payment(32301);
  for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
   while(locate(bag,{w:1,h:1,turned:false},w,h))check(insert(loot('uGreedRing',4,1,2),bag,w,h),'fill')
  }
  // One free cell is not permission to keep rolling for a small item.
  p.bag.pop();
  const packed=ravenState(),draw=exCargoRavenDraw;
  let attempts=0;
  try{
   exCargoRavenDraw=(...a)=>{attempts++;return draw(...a)};
   check(!m6RavenConfirm(cap),'stale space paid');
   m6RavenPreview(32301);
   check(!m6RavenPending&&!attempts&&ravenState()===packed,'partial space filtered outcomes');
  }finally{exCargoRavenDraw=draw}
  fund();buyRavenOffer(32302);
  const before=ravenState(),backup=localStorage.getItem(SAVE_KEY),set=Storage.prototype.setItem;
  try{
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('reject write');return set.call(this,k,v)};
   check(!m6RavenConfirm(payment(32302)),'write refusal ignored')
  }finally{Storage.prototype.setItem=set}
  check(ravenState()===before&&localStorage.getItem(SAVE_KEY)===backup,'refusal consumed assets');
  check(m6RavenConfirm(payment(32302)),'retry after refusal '+el('toast').textContent);
  return {attempts,refused:true,retry:true,lowPrice:160000}
 });
 evidence.margin=await page.evaluate(()=>{
  empty();const defaults=career.unlockedWeapons.slice(),extra=Object.keys(weaponFamilies).filter(k=>!defaults.includes(k));
  check(defaults.length===5&&extra.length===9,'weapon mask changed');
  const peak={32301:0,32302:0,32303:0};
  let cases=0;
  const worn=['raiderMask','raiderGloves','sword'].map(k=>loot(k,4,1,2));
  worn[2].mythicMod='greedBlade';
  const startSerial=serial;
  const all=DB.all('raven_offer').filter(o=>Object.hasOwn(peak,o.id));
  // Independently price every normal unlock mask, weapon wish and world tier,
  // including the highest useful affix floor. No sample item generation.
  for(const high of [false,true]){
   if(high){
    bonus.scavenger=4;camp.watchtower=5;career.ranks[34]=3;discoveredRelics=Object.keys(relicInfo);
    for(const item of worn)p.gear[item.type]=item
   }
   const luck=calcLuckState().playerLuck;
   check(!high||luck>=1,'high luck sample '+luck);
   for(let tier=0;tier<=2;tier++){
    unlockedWorldTier=tier;
    for(let mask=0;mask<1<<extra.length;mask++){
     career.unlockedWeapons=defaults.concat(extra.filter((_,i)=>mask&(1<<i)));
     for(const wish of [null,...career.unlockedWeapons]){
      career.weaponWish=wish;
      for(const off of all){
       if(off.id!==32301&&(mask||wish))continue;
       const q=m6RavenTerms(off);
       let mean=0,sum=0;
       check(q.choices.length===(tier?3:2),'rarity bands');
       for(const c of q.choices){
        const base=c.grade===4?.95:.85,lo=Math.min(1.08,base+Math.min(.15,Math.floor(luck/.25)*.04));
        const quality=(.5+((lo+1.15)/2-base)/(1.15-base))/2;
        let value=0,mass=0;
        for(const key of c.keys){
         const [,,w,h,kind]=catalog[key],weight=wish&&off.id===32301&&family(key)===wish?WR.wishWeight:1;
         check(!uniqueDefs[key]&&!Econ.special(key)&&['gear','rune'].includes(kind),'forbidden pool');
         value+=weight*(kind==='rune'?[0,0,25000,60000,150000][c.grade]:
          [0,0,22400,40000,72000][c.grade]*[1,1.45,2.1][tier]*({1:1,2:1.2,3:1.5,4:1.7,6:2})[w*h]*(1+.5*quality));
         mass+=weight
        }
        check(Math.abs(value/mass-c.value)<=1.51,'incorrect expected price');
        mean+=c.weight*c.value;sum+=c.weight
       }
       const ratio=mean/sum/(off.gold*1000);
       check(ratio<=1/1.1+1e-9,'positive cycle '+off.id);
       peak[off.id]=Math.max(peak[off.id],ratio);cases++
      }
     }
    }
   }
  }
  check(serial===startSerial,'pre-rolled item');
  return {cases,peak}
 })
});
for(const touch of [false,true])await m6Test(async page=>{
 await page.evaluate(prepare);
 await page.evaluate(()=>fund());
 const name=touch?'touch':'desktop',get=cmd=>page.locator('#panel [data-do="'+cmd+'"]');
 const click=async cmd=>{const btn=get(cmd);if(touch)await btn.tap();else await btn.click()};
 await click('rvBuy-32301');
 const shot=part=>page.screenshot({path:resolve(out,name+'-'+part+'.png'),animations:'disabled'});
 await shot('stock');
 await click('rvExtra-32301');
 if(touch)await click('rvCancel');else await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>campGold()),1432000);
 await click('rvExtra-32301');
 await shot('confirm');
 const confirm=await page.locator('#panel [data-do^="rvConfirm-"]').getAttribute('data-do');
 await click(confirm);
 assert.deepEqual(await page.evaluate(()=>[campGold(),exProfile.cargo.ravenExtra]),[1257000,32301]);
 await page.evaluate(()=>{fund(242999);buyRavenOffer(32301)});
 const short=get('rvExtra-32301');
 assert.ok(await short.isDisabled());
 await short.waitFor({state:'visible'});
 await shot('gap')
},{touch});
await economyTest(page=>page.evaluate(()=>{
 empty();story.ravenPresent=true;insert(loot('coin',0,500000));panel('raven');buyRavenOffer(32301);
 check(snapshot().version===31&&campGold()===432000&&exCargoRavenSold(DB.get('raven_offer',32301))&&!el('panel').querySelector('[data-do^=rvExtra]'),'v31 changed')
}));
writeFileSync(resolve(out,'result.json'),JSON.stringify(evidence,null,2)+'\n');
console.log('M6.4 G19 / G23',JSON.stringify(evidence));
