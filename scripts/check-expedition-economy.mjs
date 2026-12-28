// Local-only browser. Every run gets a fresh context and no external traffic.
import {createRequire} from 'node:module';
import {resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
export async function testExpedition(test,touch=false) {
 const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
 try {
  const root=resolve('docs'), origin='https://sdc-cargo.invalid',errors=[];
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.stack));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=resolve(root,decodeURIComponent(url.pathname.slice(1)));
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   return route.fulfill({path});
  });
  await page.goto(origin+'/index.html');
  assert.deepEqual(errors,[]);
  await page.evaluate(()=>{
   let seed=41305;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.check=(v,msg)=>{if(!v)throw Error(msg)};
   window.empty=()=>{
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();
    p.bag.length=0;vault.items=[];safe.items=[];discoveredRelics=[];exLegacy=false;
   };
  });
  console.log({touch,seed:41305,results:await page.evaluate(test,touch)});
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await testExpedition(()=>{
 const unit=Econ.active?1000:1;
 empty();insert(loot('coin',0,100*unit));exLegacy=true;startExpedition();exLegacy=false;exBegin();
 bonus.goldGuard=4;
 const before=runStats().gold;
 const draw=Math.random;
 Math.random=()=>.01;
 for(const manual of [false,true]){
  panel('inventory');selected=p.bag.find(o=>o.kind==='currency');command('dropItem');
  check(drops.length===1,'drop from player bag');
  if(manual){selectedDrop=drops[0];command('pickGround')}
  else for(let i=0;i<165;i++)updateDrops(1/60);
  check(!drops.length&&p.gold===100*unit&&runStats().gold===before&&!trip.flags.shield,'recycled coin awarded extra gold/stats/shield');
 }
 const original={x:p.x,y:p.y,k:'coin',value:10*unit,wait:0,age:1};
 drops=[original];updateDrops(1/60);
 check(p.gold===120*unit&&trip.flags.shield>0&&runStats().gold===before+20*unit,'first world pickup missing');
 drops=[{...original,gone:false,value:5*unit}];selectedDrop=drops[0];command('pickGround');
 check(p.gold===130*unit&&runStats().gold===before+30*unit,'manual pickup must share world pickup rule');
 Math.random=draw;
 check(exCargoValue(p.bag)===30*unit,'principal counted as treasure');
 spend(12*unit,false);check(exCargoValue(p.bag)===18*unit,'new coins must be spent before principal');
 empty();story.ravenPresent=true;story.ravenHalfUsed=true;insert(loot('coin',0,10000*unit));
 const offer=DB.byCode('raven_offer','box_relic'),expected=[];
 for(const wt of [0,1,2]){
  unlockedWorldTier=wt;
  for(const row of DB.all('raven_offer').filter(r=>r.kind!==3)){
   const choices=exCargoRavenChoices(row);
   check(choices.length>0&&choices.every(c=>c.keys.length&&(!c.grade||wt||c.grade<4)),'empty pool or mythic at world I');
   check(choices.every(c=>c.keys.every(k=>!exCfg('cargo').raven.excluded.includes(k))),'exclusive leaked');
   if(row.code!=='box_relic')continue;
   const total=choices.reduce((s,c)=>s+c.weight,0);
   const avg=choices.reduce((n,c)=>n+c.weight*c.keys.reduce((s,k)=>s+round(basePrice(loot(k))*1.1),0)/c.keys.length,0)/total;
   check(avg<row.gold*unit,'collection premium makes blind boxes profitable: '+avg);
   expected.push(avg.toFixed(2));
  }
 }
 panel('raven');buyRavenOffer(offer.id);
 const balance=p.gold,opened=p.bag.find(o=>o.kind==='relic');
 check(opened&&balance===(10000-offer.gold)*unit,'purchase not charged exactly once');
 buyRavenOffer(offer.id);check(p.gold===balance,'repeat blind box');
 panel('merchant');check(sellItem(opened)&&!sellItem(opened),'repeat sale');
 const cash=p.gold;
 panel('raven');buyRavenOffer(offer.id);
 check(cash===p.gold,'reopening replenished stock');
 return {recycled:100*unit,newGold:30*unit,blindBoxEV:expected,price:offer.gold*unit};
});
