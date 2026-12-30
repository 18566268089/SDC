// M6.4 cross-service tests, UI and failure injection. Local M6 slots only.
import {m6Test} from './m6-fixture.mjs';
import {validateEconomyTables} from './validate-economy-tables.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const out=resolve((process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part2')+'/ui');
mkdirSync(out,{recursive:true});
const books=Object.fromEntries(['camp','item','world','npc','growth','expedition','story','locale'].map(b=>[b,JSON.parse(readFileSync('docs/data/'+b+'.json'))]));
const service=books.expedition.expedition_rules.find(r=>r.code==='service').settings;
const intel=books.expedition.expedition_rules.find(r=>r.code==='discoveries').settings;
const units=books.item.economy_rule.find(r=>r.code==='columns').settings;
const invalid=[
 [service,'advancedReforgeBp',2],[service,'ravenExtraGold',40],[service,'ravenExtraLimit',2],
 [service,'ravenIds',[32301,32301,32305]],[service,'ravenIds',[32301,32302,32304]],
 [service,'raven','yes'],[service,'reforge',1],[intel,'paid',0],[intel,'price',12000],
 [units,'oldGold',units.oldGold.filter(k=>k!=='map.discoveries.price')],
 [units,'newGold',units.newGold.filter(k=>k!=='gold.service.ravenExtraGold')]
];
for(const [o,k,bad] of invalid){
 const prev=o[k];o[k]=bad;
 assert.ok(validateEconomyTables(books).length,'illegal '+k);
 o[k]=prev
}
assert.deepEqual(validateEconomyTables(books),[]);
const results={tableChecks:invalid.length};
for(const touch of [false,true])await m6Test(async page=>{
 page.setDefaultTimeout(8000);
 const name=touch?'touch':'desktop';
 const shot=tag=>page.screenshot({path:resolve(out,'forge-'+name+'-'+tag+'.png'),animations:'disabled'});
 const action=(type,id)=>page.locator('#panel [data-'+type+'="'+id+'"]');
 const click=t=>touch?t.tap():t.click();
 const press=id=>click(action('do',id)),work=id=>click(action('work',id));
 const checkVisible=async b=>assert.equal(await b.evaluate(v=>{
  const a=v.getBoundingClientRect(),p=el('panel').getBoundingClientRect();
  return a.top>=p.top&&a.bottom<=p.bottom&&a.left>=p.left&&a.right<=p.right&&v.offsetWidth>=20
 }),true,'button not visible '+name);
 const start=await page.evaluate(()=>{
  empty();camp.forge=0;
  const item=loot('sword',4,1,1);
  check(insert(item)&&insert(loot('dust',0,4))&&insert(loot('coin',0,260000)),'seed');
  check(saveGame({forceDisk:true}),'install '+saveError);
  smithTab='reforge';chosenGear=item;panel('enchanter');
  return {id:item.id,price:price(item)}
 });
 await work('lock-1');
 await checkVisible(action('work','advanced'));
 for(const i of [1,2])assert.ok(await action('work','lock-'+i).evaluate(b=>{
  const p=b.closest('.anvilBody').getBoundingClientRect(),r=b.getBoundingClientRect();
  return r.top>=p.top&&r.bottom<=p.bottom+1
 }),'lock below fold '+name+' '+i);
 await shot('station');
 await work('advanced');
 await checkVisible(action('do','m6pay'));
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'back');
 assert.match(await page.locator('#panel').innerText(),/114,000.*2 颗淬火石/);
 await shot('review');
 if(touch)await press('back');else await page.keyboard.press('Escape');
 assert.deepEqual(await page.evaluate(()=>[modal,campGold(),countCampItem('dust')]),['enchanter',260000,4]);
 await work('advanced');
 await press('m6pay');
 const paid=await page.evaluate(()=>{
  check(modal==='m6Forge'&&!!exProfile.reforge,'payment '+el('panel').innerText);
  const r=exProfile.reforge,gear=p.bag.find(o=>o.id===r.id);
  check(campGold()===146000&&countCampItem('dust')===2,'wrong purchase');
  check(!equip(gear)&&!sellItem(gear)&&!vaultTransfer(gear)&&!commitEconomySalvage([gear]),'unlocked original');
  check(!startExpedition()&&!startBossRush()&&!startAbyss()&&home,'pending departure');
  check(p.bag.includes(gear)&&!vault.items.includes(gear),'gear moved');
  check(!m6ServiceCommit(()=>{throw Error('entered')}).ok,'other transaction suspended');
  return r
 });
 await shot('compare');
 await press('back');
 assert.equal(await page.evaluate(()=>!modal&&!!exProfile.reforge),true);
 await page.evaluate(()=>panel('inventory'));
 assert.equal(await page.evaluate(()=>modal),'m6Forge');
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>exProfile.reforge),paid,'restart rerolled');
 await checkVisible(action('do','m6pick-1'));
 if(touch)await press('m6pick-1');
 else{
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'m6pick-0');
  await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
 }
 const apply=action('do','m6apply-'+paid.op);
 assert.ok((await apply.innerText()).includes('乙组'));
 await checkVisible(apply);await shot('choose');
 if(touch)await click(apply);else await page.keyboard.press('Enter');
 const result=await page.evaluate(({start,paid})=>{
  const item=p.bag.find(o=>o.id===start.id);
  check(!exProfile.reforge&&modal==='enchanter'&&price(item)===start.price&&m6ReforgeEqual(item.mods,paid.choices[1]),'application');
  check(!m6ReforgeChoose(0,paid.op).ok&&campGold()===146000,'repeat');
  check(!JSON.parse(localStorage.getItem(SAVE_KEY)).exProfile.reforge,'receipt retained');
  return {price:start.price,paid:paid.gold,dust:paid.dust,left:campGold(),selected:'B'}
 },{start,paid});
 await page.reload();
 assert.ok(await page.evaluate(()=>!exProfile.reforge&&campGold()===146000&&countCampItem('dust')===2));
 await page.evaluate(id=>{
  smithTab='reforge';chosenGear=p.bag.find(o=>o.id===id);panel('enchanter')
 },start.id);
 await work('apply');
 assert.deepEqual(await page.evaluate(()=>[campGold(),countCampItem('dust'),m6AwaitingChoice()]),[120000,1,false]);
 await page.evaluate(()=>{m6Config().service.reforge=false;panel('enchanter')});
 assert.equal(await action('work','advanced').count(),0);
 await work('apply');
 assert.deepEqual(await page.evaluate(()=>[campGold(),countCampItem('dust'),m6AwaitingChoice()]),[94000,0,false]);
 console.log(name,JSON.stringify(result));results[name]=result
},{touch});
writeFileSync(resolve(out,'services.json'),JSON.stringify(results,null,2)+'\n');
