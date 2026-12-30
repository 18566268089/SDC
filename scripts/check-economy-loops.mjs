// C3-M2 / T06. Real inventory and store commands in disposable browsers.
// Numerical expectations are fixed to candidate A, independent of the quote helpers.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';

const guard=async legacy=>economyTest(page=>page.evaluate(scale=>{
 empty();bonus.goldGuard=4;
 const coin=loot('coin',0,1);insert(coin);
 return [49,50,51,499,500,501].map(n=>{coin.count=n*scale;return stat('armor')})
},legacy?1:1000),{legacy});
const oldArmor=await guard(true),newArmor=await guard(false);
assert.deepEqual(newArmor,oldArmor);
assert(oldArmor[0]<oldArmor[1]);

for(const m6 of [false,true]){
const results=await economyTest(page=>page.evaluate(enabled=>{
 ensure(M6_ENABLED===enabled,'unexpected rules');
 const pay=n=>ensure(insert(loot('coin',0,n)),'cash');
 const give=(k,g=0,n=1,t=0)=>{const o=loot(k,g,n,t);ensure(insert(o),'give '+k);return o};
 empty();pay(120000);panel('merchant');
 for(const i of [0,1]){shopIndex=i;shopCommand('purchase')}
 ensure(campGold()===76000&&p.bag.some(o=>o.key==='home')&&p.bag.some(o=>o.key==='flash'),'basic supplies');
 shopCommand('expand');ensure(BH===6,'unaffordable expansion');
 pay(17999);shopCommand('expand');ensure(BH===6,'one short');
 pay(1);shopCommand('expand');ensure(BH===7&&campGold()===0,'exact payment');
 empty();pay(200000);panel('merchant');discoveredRelics=Object.keys(relicInfo).slice(0,8);
 const sword=loot('sword',3);sword.birthQuality=0;
 const row={o:sword,sold:false,cost:Econ.shopPrice(69,60000)};
 stock[4]=row;shopIndex=4;
 ensure(row.cost===102600&&shopPrice(row.cost,sword)===92340,'full and discounted quote');
 shopCommand('purchase');shopCommand('purchase');
 const purchased=p.bag.find(o=>o.key==='sword');
 ensure(row.sold&&purchased&&campGold()===107660&&price(purchased)===60000,'repeat or changed purchase');
 ensure(sellItem(purchased)&&campGold()===167660,'buy-sell gain');
 let checked=0;
 for(let i=0;i<200;i++)for(const {cost,o} of shopRoll()){
  const paid=shopPrice(cost,o);
  ensure(paid>price(o),'direct resale margin '+o.key);
  if(o.kind==='gear')ensure(salvageYield(o).budget<paid,'salvage resale margin');
  checked++
 }
 // Check all 512 advanced unlock masks, each wish and all tiers.
 empty();const all=Object.keys(weaponFamilies),start=career.unlockedWeapons.slice(),adv=all.filter(k=>!start.includes(k));
 ensure(start.length===5&&adv.length===9,'weapon population');
 const offers=DB.all('raven_offer').filter(o=>o.kind!==3);
 discoveredRelics=Object.keys(relicInfo);
 const serial0=serial,curio=[];let cases=0,peak=0;
 for(const wt of [0,1,2]){
  unlockedWorldTier=wt;
  for(let mask=0;mask<2**adv.length;mask++){
   career.unlockedWeapons=start.concat(adv.filter((k,i)=>mask&(1<<i)));
   for(const wish of [null,...career.unlockedWeapons]){
    career.weaponWish=wish;
    for(const off of offers){
     // Only weapon offers depend on the wish or the weapon unlock mask.
     if(off.code!=='box_weapon'&&(mask||wish))continue;
     const choices=exCargoRavenChoices(off);
     ensure(choices.length===(wt?3:2),'unexpected grade count '+off.code);
     let sum=0,weights=0;
     for(const c of choices){
      ensure(c.keys.length&&(wt||c.grade<4)&&c.weight>0,'mythic or empty pool');
      let value=0,n=0;
      for(const k of c.keys){
       const [,,w,h,kind]=catalog[k];
       ensure(!uniqueDefs[k]&&!Econ.special(k)&&kind!=='treasure','exclusive in blind box '+k);
       const weight=off.code==='box_weapon'&&wish&&family(k)===wish?WR.wishWeight:1;
       if(off.code==='box_weapon')ensure(weaponAvailable(k),'locked weapon leaked');
       if(kind==='gear'){
        const unit=[0,0,22400,40000,72000][c.grade],base=unit*[1,1.45,2.1][wt]*({1:1,2:1.2,3:1.5,4:1.7,6:2})[w*h];
        value+=weight*base*1.25
       }else if(kind==='rune')value+=[0,0,25000,60000,150000][c.grade];
       else value+=Math.round(Econ.meta(k).relic.unitGold*w*h*1.1);
       n+=weight
      }
      // The first character has 0.1 player luck with all sets, below roll floor step.
      ensure(Math.abs(c.value-value/n)<=1.51,'wish or weighted grade mean '+off.code);
      sum+=c.weight*c.value;weights+=c.weight
     }
     const ev=sum/weights;
     if(off.code==='box_relic'){
      const raw=[48,36,16].slice(0,choices.length);
      const holdPrice=Math.ceil(choices.reduce((s,c,i)=>s+raw[i]*c.value,0)*1.10/raw.reduce((s,v)=>s+v,0));
      const mix=choices.map(c=>(100*c.weight/weights).toFixed(2));
      ensure(holdPrice===(wt?391891:248353)&&mix[0]===(wt?'90.01':'84.19'),'curio price alternative');
      ensure(ravenHTML().includes('史诗 '+mix[0]+'%'),'real box odds not shown');
      curio.push({tier:wt+1,mix,holdPrice})
     }
     ensure(ev<=off.gold*1000/1.10+1e-6,'black market budget '+off.code+' '+ev);
     peak=Math.max(peak,ev/(off.gold*1000));cases++
    }
   }
  }
 }
 ensure(serial===serial0,'preview generated real items');

 // The luck floor changes the expected natural quality. The main roll stays
 // uniform; every secondary roll has the same mean, independent of its name.
 career.weaponWish='spear';
 const offer=DB.byCode('raven_offer','box_weapon');
 const normal=exCargoRavenChoices(offer);
 bonus.scavenger=4;camp.watchtower=5;career.ranks[34]=3;
 const lucky=exCargoRavenChoices(offer);
 ensure(playerTreasure()>=.75&&lucky[0].weight>normal[0].weight,'luck did not affect box budget');
 for(const c of lucky){
  const lower=c.grade===4?.95:.85;
  const ratio=(1.15+Math.min(1.08,lower+.12)-2*lower)/(2*(1.15-lower));
  const q=(.5+ratio)/2;
  const w=c.keys.map(k=>family(k)==='spear'?WR.wishWeight:1);
  const estimate=c.keys.reduce((sum,k,i)=>{
   const [,,width,height]=catalog[k];
   return sum+w[i]*[0,0,22400,40000,72000][c.grade]*2.1*({1:1,2:1.2,3:1.5,4:1.7,6:2})[width*height]*(1+.5*q)
  },0)/w.reduce((s,n)=>s+n,0);
  ensure(Math.abs(estimate-c.value)<=1.51,'luck-adjusted grade estimate '+c.grade)
 }
 ensure(lucky.reduce((s,c)=>s+c.value*c.weight,0)/lucky.reduce((s,c)=>s+c.weight,0)<=135000/1.10+1e-6,'lucky box loop');

 empty();pay(500000);story.ravenPresent=true;story.ravenHalfUsed=false;
 const weapon=DB.byCode('raven_offer','box_weapon'),armor=DB.byCode('raven_offer','box_armor');
 panel('raven');buyRavenOffer(weapon.id);ensure(campGold()===432000&&story.ravenHalfUsed,'half price first roll');
 buyRavenOffer(weapon.id);ensure(campGold()===432000,'same stock purchased twice');
 buyRavenOffer(armor.id);ensure(campGold()===312000,'half price repeated');
 restoreProgress(replay());panel('raven');buyRavenOffer(weapon.id);
 ensure(campGold()===312000&&story.ravenHalfUsed,'reloaded discount');
 empty();pay(500000);story.ravenPresent=true;story.ravenHalfUsed=false;
 for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
  while(locate(bag,{w:1,h:1,turned:false},w,h))ensure(insert(loot('uGreedRing',4,1,2),bag,w,h),'fill grid')
 }
 panel('raven');const oldId=serial;buyRavenOffer(weapon.id);
 ensure(!story.ravenHalfUsed&&campGold()===500000&&!exCargoRavenSold(weapon)&&serial===oldId,'full bag blind box debit');

 // Actual crafting, price stability, failure and paid inputs.
 empty();pay(1000000);give('bp_sword');give('ingot',2,2);
 smithTab='craft';panel('smith');smithAction();
 ensure(campGold()===965000&&!p.bag.some(o=>['bp_sword','ingot'].includes(o.key)),'blueprint/metal/gold cost');
 const g=forgeResult,born=g.birthQuality,quote=price(g);
 ensure(g.key==='sword'&&Number.isFinite(born)&&born>=0&&born<=1,'missing birth quality');
 give('dust');smithTab='temper';chosenGear=g;forgeResult=null;smithAction();
 ensure(g.plus===1&&campGold()===945000&&price(g)===quote&&g.birthQuality===born,'temper increased market price');
 const plain=[0,1,2,3,4,5,6,7,8].map(plus=>{chosenGear={plus};return workCost().gold});
 ensure(plain.reduce((a,b)=>a+b,0)===1180000,'tempering ledger');
 empty();pay(300000);give('dust');give('ingot',1,2);give('nightCore',3);
 const low=economyRuneCraft(false);ensure(low&&campGold()===250000&&[25000,60000].includes(price(low.goods[0])),'rune fee');
 const high=economyRuneCraft(true);ensure(high&&campGold()===151000&&[60000,150000].includes(price(high.goods[0])),'core fee');
 ensure(!p.bag.some(o=>['dust','ingot','nightCore'].includes(o.key)),'unpaid rune materials');
 const expected=0.72*25000+0.28*60000,coreExpected=0.55*60000+0.45*150000;
 ensure(expected===34800&&expected<50000&&coreExpected===100500&&coreExpected<129000,'rune expected resale');

 empty();pay(1000000);unlockedWorldTier=2;
 const mythic=give('sword',4,1,1),initial=price(mythic),birth=mythic.birthQuality;
 give('nightCore',3,2);smithTab='ascend';modal='enchanter';chosenGear=mythic;smithAction();
 ensure(campGold()===714000&&mythic.tier===2&&mythic.birthQuality===birth&&price(mythic)-initial<286000,'ascension loop');
 const donor=give('sword',4,1,2);donor.runes=[runesOf(2)[0]];const before=price(mythic);
 ensure(joinGear(mythic,donor)&&!p.bag.includes(donor)&&!joinGear(mythic,donor),'donor repeat');
 ensure(price(mythic)===before&&campGold()===714000&&p.bag.filter(o=>o.kind==='rune').length===1,'inherit repriced or duplicated');
 return {curio,shopRows:checked,offerCases:cases,peakRatio:peak,guard:true,expected,coreExpected}
},m6),{m6});
console.log(m6?'G23':'T06',JSON.stringify(results));
}
