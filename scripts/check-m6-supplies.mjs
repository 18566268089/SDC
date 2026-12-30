// Paired, no-kill, no-bonus exploration. Test seeds are frozen before travel.
import {m6Test} from './m6-fixture.mjs';
import {installJourney} from './m6-journey.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=(process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part3')+'/supply';
const rows=[];
await m6Test(async page=>{
 await page.evaluate(installJourney);
 for(const size of ['small','medium','large']){
  for(const form of ['river','lake','canyon','wild']){
   for(let i=0;i<10;i++){
    const seed=650000+rows.length/4;
    const result=await page.evaluate(opts=>['rush','normal','deep','visible'].map(style=>{
     seedRun(opts.seed);empty();resetInput();
     modeChoice=unlockedWorldTier=worldTierChoice=0;
     exMapPrepare(opts);startExpeditionNow();
     const r=journey(opts.seed,style);
     check(!r.bonus&&campGold()===r.base,'cash '+opts.seed);
     return r
    }),{size,form,seed,entryIndex:i%3,prefer:i%9,bonus:false});
    rows.push(...result)
   }
   console.log(size,form,rows.length)
  }
 }
});
mkdirSync(out,{recursive:true});
writeFileSync(out+'/trips.json',JSON.stringify(rows)+'\n');
for(const size of ['small','medium','large'])for(const style of ['rush','normal','deep','visible']){
 const r=rows.filter(x=>x.style===style&&x.size===size);
 const q=r.map(x=>x.base).sort((a,b)=>a-b);
 console.log(size,style,q.length,...[.1,.5,.9].map(p=>q[Math.ceil(p*q.length)-1]),
  ...[1,18000,26000,28000].map(v=>q.filter(x=>x>=v).length),'valid',
  r.filter(x=>style==='deep'?x.rich&&x.regions>x.districts/2:style==='rush'||x.regions>=2).length)
}
