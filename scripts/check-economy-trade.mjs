// C3-M2 / T05. Run from SDC-pages with playwright-core on NODE_PATH.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';

for(const touch of [false,true]){
 const report=await economyTest(page=>page.evaluate(()=>{
  ensure(Econ.enabled&&Econ.active,'C3 test guard');
  const items=()=>[...p.bag,...vault.items];
  const count=k=>items().filter(o=>o.key===k).reduce((s,x)=>s+x.count,0);
  const state=()=>JSON.stringify([p.bag,vault.items,serial,services.insuredIds,stock.map(x=>x.sold),story.ravenHalfUsed,exProfile.cargo.raven]);
  const sword=()=>{
   const o=loot('sword',3,1,2);o.birthQuality=0;
   ensure(insert(o),'sword');return o
  };
  const give=(key,g=0,n=1)=>{const o=loot(key,g,n);ensure(insert(o),'insert '+key);return o};
  function fill(){
   for(const [bag,w,h] of [[p.bag,BW,BH],[vault.items,VW,vaultRows()]]){
    const blank={w:1,h:1,turned:false};
    while(locate(bag,blank,w,h))ensure(insert(loot('uGreedRing',4,1,2),bag,w,h),'fill cells')
   }
  }
  empty();const sale=sword();panel('merchant');
  ensure(price(sale)===126000&&sellItem(sale)&&!sellItem(sale)&&campGold()===126000,'direct sale or double sale');
  empty();const g=sword();smithTab='salvage';chosenGear=g;panel('smith');
  const quote=el('panel').querySelector('.salvageQuote'),area=quote.getBoundingClientRect();
  ensure(['42,200','46,000','88,200','126,000'].every(s=>quote.textContent.includes(s))&&area.width&&area.top>=0&&area.bottom<=innerHeight,'visible sale and salvage amounts');
  const beforeConfirm=state();
  el('panel').querySelector('[data-work="apply"]').click();
  ensure(beforeConfirm===state(),'salvage preview mutated inventory');
  el('panel').querySelector('[data-work="uw-confirm"]').click();
  ensure(!items().includes(g)&&campGold()===42200&&count('ingot')===2&&count('dust')===2&&count('nightCore')===1,'real salvage');
  ensure(items().filter(x=>x.kind!=='currency').reduce((s,x)=>s+price(x),0)===46000,'material value');
  const after=state();
  ensure(!commitEconomySalvage([g])&&state()===after,'repeated salvage');
  panel('merchant');saleCommand('batch');saleCommand('mark-all');saleCommand('review');saleCommand('review');
  ensure(campGold()===88200&&items().length===1,'recovery not equal to expected liquidation proceeds');
  replay();

  empty();const tempered=sword(),rk=runesOf(2)[0];
  setTemper(tempered,4);tempered.runes=[rk];services.insuredIds=[tempered.id];
  const locked=sword();locked.locked=true;
  const before=state();ensure(!commitEconomySalvage([tempered,locked])&&state()===before,'locked part');
  ensure(!commitEconomySalvage([tempered,tempered])&&state()===before,'duplicate input');
  ensure(commitEconomySalvage([tempered])&&count(rk)===1&&count('dust')===4&&campGold()===42200&&
   !services.insuredIds.includes(tempered.id)&&items().includes(locked),'socket and enhancement returns');
  replay();

  empty();
  const a=give('knife',0),b=loot('knife',2,1,2);
  a.birthQuality=b.birthQuality=0;
  ensure(insert(b,vault.items,VW,vaultRows()),'vault source');
  const extra=give('sword',2);extra.locked=true;
  const expected=Math.round(9600*.70)+Math.round(56448*.70);
  const direct=price(a)+price(b);
  ensure(direct===66048,'dagger base');
  smithTab='salvage';panel('smith');bulkSalvageMode='purple';renderSmith();smithAction();
  ensure(!items().includes(a)&&!items().includes(b)&&items().includes(extra)&&
    items().filter(o=>o!==extra).reduce((s,o)=>s+price(o),0)===expected,'bulk equals sum of individual returns');

  empty();const blocked=sword();blocked.runes=[rk];fill();const full=state();
  ensure(!commitEconomySalvage([blocked])&&state()===full,'full single rollback');
  ensure(!commitEconomySalvage([blocked,p.bag[1]])&&state()===full,'full group rollback');
  empty();give('coin',0,200000);give('dust',0,3);give('ingot',1,5);fill();
  const fullRune=state();ensure(!economyRuneCraft(false)&&state()===fullRune,'rune failure charged materials');
  panel('merchant');shopIndex=0;shopCommand('purchase');ensure(state()===fullRune,'full purchase charged');

  empty();const x=give('dust'),y=give('ingot'),special=give('exUltimateCurio'),socketed=sword();
  socketed.runes=[rk];panel('merchant');saleCommand('batch');saleCommand('mark-all');saleCommand('review');
  ensure(batch.ids.size===2&&!batch.ids.has(special.id)&&!batch.ids.has(socketed.id),'bulk protected real items');
  y.locked=true;saleCommand('review');
  ensure(!batch.review&&items().includes(x)&&items().includes(y)&&!campGold(),'stale review accepted');
  saleCommand('batchBack');focusItemInCursor(special);renderCargo();command('sell');
  ensure(selected===special&&p.bag.includes(special)&&!campGold(),'special item sold without confirmation');
  command('sell');ensure(!p.bag.includes(special)&&campGold()===13140000,'ultimate sale');
  ensure(!sellItem(socketed)&&items().includes(socketed),'socket warning missing');
  const high=loot('uGreedRing',4,1,2);high.birthQuality=1;
  ensure(price(high)===453600,'unique price');
  return {sold:126000,salvage:88200,bulk:expected,ultimate:campGold(),fullRollback:true}
 }),{touch});
 assert.equal(report.ultimate,13140000);console.log('T05',touch?'touch':'desktop',report)
}
