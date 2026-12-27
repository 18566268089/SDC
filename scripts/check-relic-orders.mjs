// Run in SDC-pages with playwright-core on NODE_PATH. A fresh browser context
// serves the local build only. No server, external requests or player saves.
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({channel:process.env.SDC_BROWSER || 'chrome'});
const errors=[];
try {
 for(const touch of [false,true]){
  const root=resolve('docs'),origin='https://sdc-relic-orders.invalid';
  const page=await browser.newPage(touch?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.stack));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   return route.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  await page.evaluate(()=>{
   let seed=41305;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.checkOrder=(ok,msg)=>{if(!ok)throw Error(msg)};
   window.emptyCamp=()=>{
    init();pendingStoryQueue=[];dialogueState=null;leavePanel();p.bag.length=0;
    vault.items=[];safe.items=[];discoveredRelics=[];curios=[];curioIndex=0;curioPicks=[];curioRefreshes=0
   };
   window.orderButton=action=>el('panel').querySelector('[data-curio="'+action+'"]');
   window.deposit=(k,where='bag')=>{
    const o=loot(k);
    checkOrder(where==='vault'?insert(o,vault.items,VW,vaultRows()):insert(o),'fixture space '+k);
    return o
   }
  });
  if(!touch)console.log(await page.evaluate(()=>{
   const [w,b,v,g]=relicPools,all=Object.keys(relicInfo),check=checkOrder;
   const patterns=['00','000','001','0011','00112','00112','1123'];
   const recipe=row=>row.needs.map(k=>relicInfo[k][0]).join('');
   const rounds=300;
   let mythic=0,ready=0;
   emptyCamp();
   for(let i=0;i<rounds;i++){
    unlockedWorldTier=i%3;discoveredRelics=all.slice(0,i%2?18:17);
    const orders=curioRoll(),names=orders.flatMap(row=>row.needs);
    check(orders.length===(i%2?8:7),'7+1 supply');
    check(orders.slice(0,7).every((row,n)=>!row.sold&&recipe(row)===patterns[n]&&row.tier===[1,1,2,2,3,3,4][n]),'tier or grade changed');
    if(orders[7]){
     const special=recipe(orders[7])==='234';
     check(special?unlockedWorldTier===2&&orders[7].o.grade===4:recipe(orders[7])==='1223','extra bounty');
     if(special)mythic++
    }
    check(names.length===new Set(names).size,'repeated missing name with empty inventory')
   }
   check(mythic>0,'missing mythic order');
   emptyCamp();
   discoveredRelics=[w[0],b[0],v[0],g[0]];
   deposit(w[0]);deposit(w[1]);deposit(w[1],'vault');deposit(w[2]);
   deposit(w[3]).locked=true;deposit(w[4],'vault').known=false;safe.items.push(loot(w[5]));
   deposit(b[0]);deposit(v[0],'vault');deposit(g[0]);
   check([w[3],w[4],w[5]].every(k=>!curioSlotMatches(k).length),'locked, unknown or safe used');
   for(let i=0;i<rounds;i++){
    const orders=curioRoll();
    check(orders[0].needs.every(k=>k===w[0]||k===w[1])&&curioOfferStatus(orders[0]).ready,'first order not safe');
    ready++;
    const missing=orders.flatMap(row=>row.needs.filter(k=>!curioSlotMatches(k).length));
    check(new Set(missing).size===missing.length,'repeated missing name with sparse inventory');
    for(const row of orders){
     check(new Set(row.needs).size===row.needs.length,'duplicate in recipe');
     const safe=row.needs.filter(k=>k===w[1]||discoveredRelics.includes(k));
     check(safe.length>=(row.needs.length>=4?2:1),'safe match quota '+row.needs)
    }
   }
   emptyCamp();
   deposit(w[0]);deposit(b[0]);deposit(b[0],'vault');
   check(pickRecipe([0,0,1]).includes(b[0]),'unsafe singleton displaced a safe higher grade');
   emptyCamp();
   discoveredRelics=[w[0]];deposit(w[0]);deposit(w[1]);deposit(w[1],'vault');insert(loot('coin',0,500));
   const preRoll=JSON.parse(JSON.stringify(snapshot()));preRoll.curios=[];
   p.bag.length=0;vault.items=[];
   restoreProgress(decodeProgress(JSON.stringify(preRoll)));
   check(curioOfferStatus(curios[0]).ready,'empty old orders rolled against outgoing save');
   panel('antiquary');orderButton('autofill').click();
   check(!orderButton('trade').disabled&&!el('panel').querySelector('.warnBox'),'unexpected warning for spares');
   const id=curios[0].o.key;
   orderButton('trade').click();
   check(curios[0].sold&&p.bag.some(o=>o.key===id)&&findRelicCopies(w[1]).length===1,'trade lost remaining copy');
   const signature=row=>JSON.stringify([row.o.id,row.o.key,row.tier,row.needs,row.sold]);
   const sold=signature(curios[0]);
   for(const fee of [33,66,110]){
    const before=campGold();orderButton('refresh').click();
    check(campGold()===before-fee&&signature(curios[0])===sold,'refresh reopened sold order or mischarged')
   }
   const ledger=curios.map(signature).join();
   restoreProgress(decodeProgress(JSON.stringify(snapshot())));
   check(curios.map(signature).join()===ledger&&curioRefreshes===3,'orders changed on restore');
   panel('antiquary');orderButton('offer-0').click();
   check(orderButton('trade').disabled&&orderButton('autofill').disabled,'sold order enabled');
   curioRefreshes=999;orderButton('refresh').click();
   check(decodeProgress(JSON.stringify(snapshot())).curioRefreshes===999,'refresh counter exceeded save limit');
   for(const row of curios)row.sold=true;
   renderAntiquary();check(orderButton('refresh').disabled,'paid refresh allowed with nothing to reroll');
   emptyCamp();discoveredRelics=all.slice(0,65);curios=curioRoll();curios[7].sold=true;
   const bonusOrder=signature(curios[7]);
   panel('antiquary');orderButton('refresh').click();
   check(curioRefreshes===1&&campGold()===0&&signature(curios[7])===bonusOrder,'free refresh or sold bonus changed');
   emptyCamp();
   const first=deposit(w[0],'vault'),second=deposit(w[1],'vault');
   while(insert(loot('ring'))){}
   curios=curioRoll();curios[0].needs=[first.key,second.key];panel('antiquary');orderButton('autofill').click();orderButton('trade').click();
   check(!curios[0].sold&&vault.items.includes(first)&&vault.items.includes(second),'full bag consumed payment');
   return {emptyPages:rounds,safeOrders:ready,mythic}
  }));
  await page.evaluate(()=>{
   emptyCamp();
   const [owned,missing,shown]=relicPools[0];
   discoveredRelics=[shown];deposit(owned);curios=curioRoll();curios[1].needs=[owned,missing,shown];
   curioIndex=1;panel('antiquary');orderButton('autofill').click();
   checkOrder(el('panel').querySelector('.warnBox')&&curioPicks[0]&&orderButton('trade').disabled,'last copy warning');
   checkOrder(orderButton('track-1')&&!orderButton('track-2')&&!orderButton('track-0'),'ineligible tracking button');
   window.originalPick=curioPicks[0]
  });
  for(const active of [true,false]){
   const button=page.locator('[data-curio="track-1"]');
   if(touch)await button.tap({timeout:4000});else await button.click({timeout:4000});
   await page.evaluate(on=>{
    checkOrder(trackedRelicKey()===(on?curios[1].needs[1]:null),'tracker state');
    checkOrder(curioIndex===1&&curioPicks[0]===originalPick&&orderButton('track-1').getAttribute('aria-pressed')===String(on),'selection lost on track')
   },active)
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('古物商订单、旧单恢复、满包保护、售出状态、鼠标和触屏追踪通过。');
} finally { await browser.close() }
