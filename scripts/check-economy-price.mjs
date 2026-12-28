// T04. The expected result is evaluated independently from the catalogue using
// rational tenths for area and hundredths for tier and quality. No prices are
// looked up in the client to build reference figures.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

const result=await economyTest(page=>page.evaluate(()=>{
 ensure(Econ.active,'C3 did not start');
 empty();
 const samples=[{n:0,min:Infinity},{n:0,min:Infinity}],gear=DB.all('item_base').filter(x=>x.kind==='gear');
 const base=[8000,12800,22400,40000,72000],a10={1:10,2:12,3:15,4:17,6:20},tier100=[100,145,210];
 const mat=[[800,1400,2600,5000,10000],[1000,1800,3000,6000,12000],[1200,2100,3600,6800,14000]];
 const count=[1,1,2,2,3],dust=[0,1,1,2,3],all=DB.all('item_base');
 const map=new Map(all.map(x=>[x.code,x])),relics=new Map(DB.all('relic_rule').map(x=>[x.itemId,x]));
 ensure(gear.length===59&&all.length===272&&relics.size===114,'catalog');
 let fixed=0;
 for(const d of all){
  if(d.kind==='gear')continue;
  for(const grade of d.grade==null?[0,1,2,3,4]:[d.grade]){
   const o=loot(d.code,grade,1);
   const expected=d.kind==='relic'?d.w*d.h*relics.get(d.id).unitGold:
    d.kind==='plan'?[6000,10000,18000,30000,50000][grade]:
    d.kind==='material'?mat[d.band][grade]:d.fixedGold;
   ensure(price(o)===expected&&o.grade===grade&&o.w===d.w&&o.h===d.h,'item '+d.code+' '+grade);
   ensure(Econ.quoteItem(o).sellable===!['currency','escort'].includes(o.kind),'policy '+d.code);
   fixed++
  }
 }
 for(const d of gear){
  const u=d.category==='暗金';
  for(let t=0;t<3;t++)for(let g=u?4:0;g<5;g++){
   const item=loot(d.code,g,1,t),sample=samples[Number(g===4&&t===0)];
   ensure(item.birthQuality>=0&&item.birthQuality<=1,'quality '+d.code);
   const matKey=heritage.has(d.code)?heritage.get(d.code)[1][0]:['ingot','scale','gem','scale','sinew','ingot'][item.type];
   ensure(d.matCode===matKey,'material mapping '+d.code);
   const cost=mat[map.get(matKey).band][g]*count[g]+dust[g]*2000+(g>=3?[0,14000,30000][t]:0);
   const seed=serial;
   for(let q=0;q<=100;q++){
    item.birthQuality=q/100;
    const p=Math.floor((base[g]*tier100[t]*a10[d.w*d.h]*(u?2:1)*(200+q)+100000)/200000);
    const expect=Math.floor((p*7+5)/10),y=salvageYield(item);
    if(price(item)!==p||y.matCount!==count[g]||y.matKey!==matKey||y.matGrade!==g||y.dustCount!==dust[g]||
      y.coreKey!==(g>=3?[null,'erodeCore','nightCore'][t]:null)||y.coinCount!==expect-cost||
      y.coinCount<0||expect*10<p*6||expect*10>p*8)
     throw Error(JSON.stringify({code:d.code,t,g,q,p,actual:price(item),expect,cost,y}));
    sample.n++;sample.min=Math.min(sample.min,y.coinCount);
   }
   ensure(serial===seed,'quotation mutated item serial')
  }
 }
 const item=loot('sword',3,1,2);
 item.origRollRatio=.25; item.mods=[{roll:.85},{roll:1.15}]; Econ.freeze(item,true);
 ensure(item.birthQuality===.375,'average of innate percentile + affixes');
 const before=price(item);
 item.origRollRatio=1;item.mods=[{roll:1.15}];item.plus=9;item.runes=['runeAegis'];
 Econ.freeze(item);
 ensure(before===price(item)&&salvageYield(item).dustCount===6&&salvageYield(item).runes[0]==='runeAegis','extra inputs');
 const plain=loot('sword',0);plain.origRollRatio=.3;plain.mods=[];Econ.freeze(plain,true);
 ensure(plain.birthQuality===.3,'no affixes');
 discoveredRelics=relicSets.flatMap(s=>s.keys);
 ensure(price(loot('voidEye'))===5000000&&price(loot('flint'))===3300,'set exception');
 ensure(price(loot('exUltimateCurio'))===13140000,'ultimate');
 ensure(Econ.ratio(999999999999999,16,100,true)===160000000000000,'wide intermediate');
 return {samples,fixed,gear:gear.length}
}));
assert.deepEqual(result.samples,[{n:73730,min:4400},{n:5959,min:2400}]);
console.log('T04',result);
