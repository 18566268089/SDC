// T09. Independent expected totals from C3 §07 and the published item dimensions.
// All inventory mutations and read-backs use the same functions as the client.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {economyTest,legacySnapshot} from './economy-fixture.mjs';
const shots=process.argv.includes('--screens')?'../docs/reviews/C3-M3':'';
if(shots)mkdirSync(shots,{recursive:true});
const grid=await economyTest(page=>page.evaluate(()=>{
 empty();safe.level=2;
 const defs=DB.all('item_base').filter(o=>o.kind==='relic');
 const ids=new Set(DB.all('relic_rule').filter(r=>r.large).map(r=>r.itemId));
 const special=new Set(['voidEye','exFirstFallenStar','exLastKingsThrone','exUltimateCurio']);
 const state={keys:defs.length,large:ids.size,fit:0,largeFit:0,orientations:0,ship:0};
 for(const d of defs){
  const k=d.code,shouldFit=Math.max(d.w,d.h)<=3&&Math.min(d.w,d.h)<=2;
  for(const rotated of [false,true]){
   p.bag.length=0;safe.items.length=0;
   const o=loot(k);Object.assign(o,shape(o,rotated));
   check(insert(o),'bag '+k);
   const before=JSON.stringify(o);
   check(exCargoSafe(o)===shouldFit,'safe preview '+k);
   check(exchange(o,p.bag,safe.items,3,2)===shouldFit,'fit '+k);
   if(shouldFit){
    check(safe.items.length===1&&o.w<=3&&o.h<=2&&!p.bag.length,'orientation '+k);
    const s=replay();check(s.safe.items[0].id===o.id,'saved id '+k);
    if(!rotated){state.fit++;if(ids.has(d.id))state.largeFit++}
    if(k==='exKnightStatue')check(o.turned&&o.w===3&&o.h===2,'statue rotation');
    check(exchange(o,safe.items,p.bag,BW,BH),'recover '+k)
   }else check(!safe.items.length&&p.bag[0]===o&&before===JSON.stringify(o),'failed insert lost '+k);
   check(exCargoShip(o)===!ids.has(d.id),'shipment '+k);
   if(!rotated&&exCargoShip(o))state.ship++;
   check(exCargoPeddlerItems().includes(o)===(!ids.has(d.id)&&!special.has(k)),'peddler '+k);
   check(eligibleGoods().includes(o)===!special.has(k),'bulk '+k);
   const normal=!ids.has(d.id)&&!special.has(k);
   check(curioPoolAll().some(it=>it.o===o)===normal,'recipe '+k);
   const count=(zone,from)=>exCargoCount(exCargoMark(o,from,zone),{code:'relic',zone:2});
   check(count(2,'search')===Number(normal)&&!count(1,'search')&&!count(2,'drop')&&!count(2,'buy')&&!count(2,'start'),'orders '+k);
   delete o.exLots;o.known=false;
   check(!exCargoSafe(o)&&!exCargoShip(o)&&!tileHTML(o,true).includes(o.name)&&!curioPoolAll().some(v=>v.o===o),'hidden '+k);
   state.orientations++
  }
 }
 empty();safe.level=2;
 const block=loot('flint'),square=loot('exLionKnockers');
 check(insert(block,safe.items,3,2,{gx:1,gy:0})&&insert(square),'block');
 const before=JSON.stringify([safe.items,p.bag]);
 check(!exCargoSafe(square)&&!exchange(square,p.bag,safe.items,3,2)&&before===JSON.stringify([safe.items,p.bag]),'fragmented safe repacked');
 check(!exCargoSafe(loot('coin'))&&!exCargoSafe(loot('exLiner'))&&!exCargoShip(loot('exLiner')),'restricted cargo');
 check(!exCargoSafe(loot('exRoyalFalconStaff')),'staff accepted');
 const invalid=s=>{try{decodeProgress(JSON.stringify(s));return false}catch{return true}};
 const s=replay();s.safe.items=[loot('coin')];s.serial=serial;
 check(invalid(s),'currency in safe');
 const bad=replay();bad.exProfile.returned=['flint','flint'];
 check(invalid(bad),'duplicate return mark');
 bad.exProfile.returned=['sword'];check(invalid(bad),'non-collectible return mark');
 const noDisplay=replay();noDisplay.discoveredRelics=['exTapestry'];check(invalid(noDisplay),'non-exhibit');
 const recipe=replay();recipe.curios[0].needs=['voidEye'];recipe.curios[0].sold=false;
 check(invalid(recipe),'ordinary buyer ordered rare');
 empty();safe.level=2;
 const g=loot('exKnightStatue');check(insert(g),'statue');panel('inventory');focusItemInCursor(g);renderCargo();
 command('toSafe');check(safe.items[0]===g&&g.turned,'shortcut');
 return state
}));
assert.deepEqual(grid,{keys:114,large:38,fit:96,largeFit:20,orientations:228,ship:76});
console.log('T09 geometry, trade, orders, safe',grid);

for(const touch of [false,true]){
 const report=await economyTest(async page=>{
  page.setDefaultTimeout(4000);
  const summary=await page.evaluate(()=>{
   empty();safe.level=2;
   check(Object.keys(relicInfo).length===75&&relicSets.length===15,'sets');
   const keys=exCustodyKeys(),types=exCustodyTabs(false),sets=exCustodyTabs(true);
   for(const tabs of [sets,types]){
    const flat=tabs.flatMap(t=>t.keys);
    check(flat.length===114&&new Set(flat).size===114&&keys.every(k=>flat.includes(k)),'gallery membership')
   }
   const added=keys.filter(k=>!relicSetFor.has(k)&&exCustodyDisplay(k));
   discoveredRelics=added;
   check(!relicMilestones().discount&&!achievementDefs.find(a=>a.id==='museum12').check(),'old bonuses from new donations');
   discoveredRelics=added.concat(relicSets.flatMap(s=>s.keys).slice(1));
   check(!achievementDefs.find(a=>a.id==='museumAll').check(),'false completion');
   discoveredRelics=Object.keys(relicInfo);
   check(achievementDefs.find(a=>a.id==='museumAll').check()&&relicSets.every(relicSetComplete),'legacy completion');
   check(price(loot('voidEye'))===5000000&&price(loot('flint'))===3300&&salePrice(loot('flint')).includes('+300'),'set premium');
   discoveredRelics=[];exProfile.returned=['exKnightStatue'];
   const g=loot('exKnightStatue'),rare=loot('exUltimateCurio');
   check(insert(g,safe.items,3,2)&&insert(rare),'inventory');
   exProfile.pending.push(loot('exMural'));
   panel('gallery');
   const pick=a=>el('panel').querySelector('[data-do="'+a+'"]').click();
   pick('relicView-types');pick('relicGroup-4');
   check(el('panel').innerText.includes('待领 ×1')&&!findRelicCopies('exMural').length,'unclaimed not held');
   check(el('panel').querySelectorAll('.specimen').length===38,'large rows');
   pick('relicGroup-5');
   check(el('panel').innerText.includes('不可陈列')&&!el('panel').querySelector('[data-do^="donatePick"]'),'deferred ultimate display');
   pick('relicTrack-exUltimateCurio');check(replay().relicTrack==='exUltimateCurio','tracking new key');pick('relicClear');
   pick('relicFilter-ready');
   const status=el('panel').querySelector('.specimen').innerText;
   check(status.includes('已带回')&&status.includes('持有 ×1'),'history and possession');
   return {displayable:added.length+75,types:types.length,id:g.id}
  });
  const press=async action=>{
   const a=page.locator('[data-do="'+action+'"]');
   if(touch)await a.tap();else await a.click()
  };
  await press('donatePick-exKnightStatue');await press('donateConfirm-'+summary.id);
  await page.reload();
  await page.evaluate(id=>{
   check(discoveredRelics.join()==='exKnightStatue'&&exProfile.returned.join()==='exKnightStatue','donation recovery');
   check(!safe.items.length&&!campGold()&&!relicMilestones().n,'donation consumed / paid');
   panel('gallery');galleryPickKey='exKnightStatue';donateRelic(id);
   check(discoveredRelics.length===1,'double donation');
   const locked=loot('exMural');locked.locked=true;check(insert(locked),'locked mural');
   galleryPickKey='exMural';donateRelic(locked.id);check(p.bag.includes(locked),'locked donation');
   const relic=p.bag.find(o=>o.key==='exUltimateCurio');panel('merchant');
   check(!sellItem(relic)&&sellItem(relic)&&campGold()===13140000,'ultimate confirmation');
   check(!exProfile.returned.includes(relic.key),'stock alone invented a return')
  },summary.id);
  await page.evaluate(()=>{
   empty();safe.level=2;
   check(insert(loot('exKnightStatue'),safe.items,3,2),'statue');
   exProfile.returned=['exKnightStatue','exMural','exRoyalCoffer','exClockworkStage'];
   exProfile.pending.push(loot('exMural'));discoveredRelics=['exClockworkStage'];
   panel('gallery');el('panel').querySelector('[data-do="relicGroup-15"]').click();
   check([...el('panel').querySelectorAll('.specimen')].every(n=>n.scrollWidth<=n.clientWidth+1),'gallery overflow')
  });
  const suffix=touch?'-touch.png':'.png';
  if(shots)await page.screenshot({path:shots+'/gallery'+suffix,animations:'disabled'});
  // A contact sheet assembled directly from the live gallery canvases.
  const icons=await page.evaluate(({touch,shots})=>{
   const old=new Set(Object.keys(relicInfo).map(k=>treasureIcon(k).toDataURL()));
   const sprites=new Set(),sheet=document.createElement('div');
   sheet.style.cssText='position:fixed;inset:0;z-index:999999;background:#110e1b;display:grid;grid-template-columns:repeat(8,1fr);padding:1.3vw;gap:.45vw;color:#fff1ba';
   for(const i of [15,16]){
    el('panel').querySelector('[data-do="relicGroup-'+i+'"]').click();
    const rows=el('panel').querySelectorAll('.specimen');
    exCustodyTabs(true)[i].keys.forEach((key,j)=>{
     const node=rows[j].querySelector('canvas'),src=node.toDataURL();
     check(!sprites.has(src)&&!old.has(src)&&treasureIcon(key).toDataURL()===src,'aliased icon '+key);
     check(node.getContext('2d').getImageData(0,0,32,32).data.filter((v,k)=>k%4===3&&v>127).length>=60,'empty icon '+key);
     sprites.add(src);
     if(!shots)return;
     const cell=document.createElement('div');
     cell.style.cssText='display:flex;flex-direction:column;justify-content:center;align-items:center;gap:.4vw;background:#211c2c;font:'+(touch?11:15)+'px sans-serif;border-bottom:2px solid '+tiers[exCustodyInfo(key)[0]][1];
     node.style.cssText='width:'+(touch?36:64)+'px;height:auto;image-rendering:pixelated';
     cell.append(node,key==='exUltimateCurio'?'终极品（临时）':catalog[key][1]);sheet.append(cell)
    })
   }
   if(shots)document.body.append(sheet);
   return sprites.size
  },{touch,shots});
  assert.equal(icons,39);
  if(shots)await page.screenshot({path:shots+'/icons'+suffix,animations:'disabled'});
  summary.icons=icons;
  return summary
 },{touch});
 assert.equal(report.displayable,101);
 console.log('T09 gallery',touch?'touch':'desktop',report)
}

const field=await economyTest(async page=>{
 const result=await page.evaluate(()=>{
  empty();safe.level=2;insert(loot('coin',0,150000));insert(loot('flint'));
  exMapPrepare({form:'river',size:'medium',seed:340629});startExpedition();
  const sent=exCargoMark(loot('scroll'),'search',2),kept=exCargoMark(loot('exKnightStatue'),'search',2),lost=exCargoMark(loot('exMural'),'search',2);
  check(insert(sent)&&insert(lost)&&insert(kept,safe.items,3,2),'carry');
  defeat(enemies.find(o=>o.boss));dock();exDock.shipping=true;exDock.ids=[sent.id];
  check(exAdvance()&&cycle===2,'advance '+saveError);
  check(!exProfile.returned?.length,'mid-run record');
  check(safe.items[0]?.id===kept.id&&vault.items.some(o=>o.id===sent.id),'carried identity');
  check(exFinish(false,'阵亡')&&home&&exProfile.last.result==='death','death '+saveError);
  check(exProfile.returned.length===2&&exProfile.returned.includes('scroll')&&exProfile.returned.includes('exKnightStatue'),'kept vs lost');
  check(!exProfile.last.redeemed&&!exProfile.last.reward,'death reward');
  return exProfile.returned.slice().sort()
 });
 await page.reload();
 await page.evaluate(()=>{
  check(!findRelicCopies('exMural').length&&findRelicCopies('exKnightStatue').length===1,'restored inventory');
  const sent=findRelicCopies('scroll')[0].o;
  check(vaultTransfer(sent),'shipment withdrawal');panel('merchant');check(sellItem(sent),'resale');
  check(!findRelicCopies('scroll').length&&replay().exProfile.returned.includes('scroll'),'sale erased history');
  check(exCustodyRecord(exProfile.last.retained,exProfile.last.shipped).length===0,'first-return replay')
 });
 return result
});
assert.deepEqual(field,['exKnightStatue','scroll']);
console.log('T09 shipped and secured on death',field);
const raw=await legacySnapshot(()=>{
 empty();discoveredRelics=['flint'];insert(loot('seal'));pendingRelics=['heart'];
 const s=snapshot();s.exProfile.returned=['flint','seal','heart'];
 return s
});
const migrated=await economyTest(page=>page.evaluate(()=>[...exProfile.returned,discoveredRelics.length,findRelicCopies('seal').length]),{raw});
assert.deepEqual(migrated,[1,1]);
console.log('T09 pre-C3 gallery and stock retained without inventing return history');
const legacyReport=await legacySnapshot(()=>{
 empty();insert(loot('flint'));exMapPrepare({form:'river',size:'medium',seed:340629});startExpedition();
 insert(exCargoMark(loot('scroll'),'search',2));check(exFinish(true,'撤离'),'legacy extract');
 return snapshot()
});
const inherited=await economyTest(page=>page.evaluate(()=>exProfile.returned),{raw:legacyReport});
assert.deepEqual(inherited,['scroll']);
console.log('T09 v29 report proves a new return',inherited);
