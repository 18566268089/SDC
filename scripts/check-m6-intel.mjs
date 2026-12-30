// G15. Exercise the same selection, review, purchase and replan commands as players.
import {m6Test} from './m6-fixture.mjs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';

const out=resolve((process.env.SDC_M6_REPORT||'../docs/reviews/C3-M6/part2')+'/ui');
for(const touch of [false,true])await m6Test(async page=>{
 const name=touch?'touch':'desktop';
 page.setDefaultTimeout(8000);
 const shot=tag=>page.screenshot({path:resolve(out,'intel-'+name+'-'+tag+'.png'),animations:'disabled'});
 const action=id=>page.locator('#panel [data-do="'+id+'"]');
 const click=target=>touch?target.tap():target.click();
 const confirm=page.locator('#panel [data-do^="exmap-confirm-"]');
 const wallet=()=>page.evaluate(()=>campGold());
 const {zone,label,layout}=await page.evaluate(()=>{
  empty();
  check(insert(loot('coin',0,5000))&&insert(loot('coin',0,115000),vault.items,VW,vaultRows()),'funds');
  const d=exCfg('map').discoveries;
  check(m6ServiceEnabled('intel')&&d.price===12&&m6ServiceConfig().intelGold===12000,'configuration');
  modeChoice=2;
  const m=exMapPrepare({form:'lake',size:'large',bonus:true,seed:340727});
  const zone=m.order.at(-1);
  check(!exMapIntelligence(m,zone).known&&m.bonus&&!m.discoveries.length,'unknown zone');
  check(!exIntelBuy(m,zone)&&campGold()===120000,'one-click bypass');
  check(saveGame({forceDisk:true}),'initial save '+saveError);
  panel('gate');
  return {zone,label:exMapSector(zone),layout:JSON.stringify([m.seed,m.sites,m.areas,m.entries,m.special,m.bonus,m.plots,m.scouts])}
 });
 await click(action('exmap-open'));
 await shot('plan');
 const [bottom,edge]=await action('depart').evaluate(b=>[b.getBoundingClientRect().bottom,el('panel').getBoundingClientRect().bottom]);
 assert.ok(bottom<=edge,name+' departure clipped');
 await click(action('exmap-peek-'+zone));
 assert.equal(await wallet(),120000);
 const dialog=await page.locator('#panel').innerText();
 for(const s of [label,'物资与守备','12,000','108,000','换图'])assert.ok(dialog.includes(s),s);
 assert.ok(!/宝箱|彩蛋|金币堆|珍宝|富集|重兵/.test(dialog));
 await shot('confirm');
 const cancelled=await confirm.getAttribute('data-do');
 if(touch)await click(action('exmap-cancel'));else await page.keyboard.press('Escape');
 assert.equal(await action('depart').count(),1,'cancel should return to prior map');
 await click(action('exmap-intel-'+zone));
 await page.evaluate(key=>exMapCommand(key),cancelled);
 assert.equal(await wallet(),120000,'old offer reused');
 const key=await confirm.getAttribute('data-do');
 if(touch)await click(confirm);else await confirm.press('Enter');
 await page.evaluate(key=>exMapCommand(key),key);
 assert.equal(await wallet(),108000,'paid twice');
 assert.equal(await action('exmap-intel-'+zone).count(),0);
 await shot('reveal');
 await click(action('exmap-entry-2'));
 await click(action('exmap-close'));
 await click(action('mode-0'));
 await click(action('exmap-open'));
 await click(action('exmap-theater-ridge'));
 assert.ok((await page.locator('#panel').innerText()).includes('已购情报失效'));
 await click(action('exmap-cancel'));
 await page.evaluate(({zone,layout})=>{
  const m=exMapPreview();
  check(m.entryIndex===2&&modeChoice===0&&m.paid.length===1&&m.paid[0]===zone,'same map');
  check(!m.discoveries.length&&JSON.stringify([m.seed,m.sites,m.areas,m.entries,m.special,m.bonus,m.plots,m.scouts])===layout,'purchase changed map');
  check(exMapIntelligence(m,zone).known&&exMapSketch(m).includes(exMapIntelligence(m,zone).loot+' · '+exMapIntelligence(m,zone).risk),'missing reveal');
  check(p.gold===0&&vaultGold()===108000&&saveGame({forceDisk:true}),'split payment');
 },{zone,layout});
 await page.reload();
 const result=await page.evaluate(({zone,touch})=>{
  const m=exMapPreview();
  check(campGold()===108000&&exMapIntelligence(m,zone).known&&m.entryIndex===2,'restore');
  m6Config().service.intel=false;
  check(!exIntelControls(m).includes('exmap-intel')&&exMapIntelligence(m,zone).known,'disabled service erased purchase');
  panel('gate');exMapCommand('exmap-open');
  exMapCommand('exmap-intel-'+m.order.at(-2));
  check(!el('panel').querySelector('[data-do^="exmap-confirm-"]'),'disabled service offered');
  if(touch){
   exMapCommand('exmap-theater-ridge');
   const change=el('panel').querySelector('[data-do^="exmap-confirm-"]');
   check(change,'replan with service off');change.click();
   check(exMapPreview().mapId==='ridge'&&exMapPreview().size==='medium'&&!exMapPreview().paid.length&&campGold()===108000,'new map');
   check(!JSON.parse(localStorage.getItem(SAVE_KEY)).exProfile.map.paid.length,'replan not saved');
   return {replanned:true}
  }
  // Ensure that a refused departure cannot consume the purchased plan.
  const write=Storage.prototype.setItem,raw=localStorage.getItem(SAVE_KEY);
  try{
   Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('refuse departure');return write.call(this,k,v)};
   check(!startExpedition(),'refused departure')
  }finally{Storage.prototype.setItem=write}
  check(home&&campGold()===108000&&exMapPreview().paid.includes(zone)&&localStorage.getItem(SAVE_KEY)===raw,'lost plan on refusal');
  leavePanel();check(startExpedition()&&exActive(),'departure '+saveError);
  const field=route.exMap,scout=field.scouts[0];
  check(field.paid.includes(zone)&&exMapIntelligence(field,zone,true).known&&p.gold===0,'missing intel on field');
  visit(scout);exWorldScout(field);exWorldScout(field);
  check(field.scanned.length===1&&field.intel.length===1&&exMapIntelligence(field,field.intel[0],true).known&&p.gold===0,'free scouting');
  check(replay().level.route.exMap.paid.includes(zone),'in-field save');
  defeat(enemies.find(o=>o.boss));leavePanel();dock();exAction('ex-deep');
  check(cycle===2&&!route.exMap.paid.length&&!route.exMap.intel.length,'intel carried across nights '+saveError);
  return {carried:field.paid,scouted:field.intel,next:route.exMap.paid}
 },{zone,touch});
 console.log(name,'intel',zone,label,120000,'->',108000,'depart bottom / panel bottom',bottom,edge,result)
},{touch});

await m6Test(async page=>{
 const checks=await page.evaluate(()=>{
  empty();modeChoice=0;
  const start=()=>exMapPrepare({form:'lake',size:'large',bonus:true,seed:340727});
  const m=start(),z=m.order.at(-1),d=exCfg('map').discoveries;
  panel('gate');exMapCommand('exmap-open');
  const ask=zone=>exMapCommand('exmap-intel-'+zone);
  const review=()=>el('panel').querySelector('[data-do^="exmap-confirm-"]');
  ask(z);check(!review()&&!campGold(),'purchase without funds');
  check(insert(loot('coin',0,4567)),'short wallet');
  check(exIntelControls(m).includes('还差 7,433 金')&&exIntelCheck(m,z,12000).includes('还差 7,433 金'),'exact shortfall');
  check(insert(loot('coin',0,115433)),'funds');
  ask(-1);ask(m.order[0]);check(!review(),'known or invalid');
  const credit=m.order[3];camp.watchtower=3;
  check(exMapIntelligence(m,credit).known,'tower');ask(credit);check(!review(),'charged tower region');
  camp.watchtower=0;
  ask(z);const quote=review();d.price=8;quote.click();
  check(campGold()===120000&&!m.paid.length,'stale price');
  ask(z);const stale=review();d.paid=false;stale.click();
  check(!m.paid.length&&campGold()===120000,'disabled between clicks');
  d.paid=true;
  ask(z);const outdated=review();const fresh=start();outdated.click();
  check(!fresh.paid.length&&campGold()===120000,'stale map object');
  check(saveGame({forceDisk:true}),'save camp '+saveError);
  const refuse=act=>{
   const storage=Storage.prototype.setItem,raw=localStorage.getItem(SAVE_KEY),before=JSON.stringify([p.bag,vault.items,exProfile.map,serial]);
   try{
    Storage.prototype.setItem=function(k,v){if(k===SAVE_KEY)throw Error('injected quota');return storage.call(this,k,v)};
    act();review().click()
   }finally{Storage.prototype.setItem=storage}
   check(localStorage.getItem(SAVE_KEY)===raw&&JSON.stringify([p.bag,vault.items,exProfile.map,serial])===before,'non-atomic intel');
   check(exMapPreview()===fresh,'cache changed on refusal')
  };
  refuse(()=>ask(z));check(!fresh.paid.length,'unpaid reveal');
  ask(z);review().click();
  check(campGold()===112000&&fresh.paid.includes(z),'low tier or retry '+saveError);
  exCargoCommand('exCargo-open');exCargoCommand('exCargo-order-survey');exCargoCommand('exCargo-back');
  check(exProfile.cargo.pick==='survey'&&exMapPreview()===fresh&&fresh.paid.includes(z),'order changed paid plan');
  const key=relicPools[0][0];
  check(setTrackedRelic(key)===key&&exMapPreview()===fresh&&exProfile.map.paid.includes(z),'tracking reset paid plan');
  setTrackedRelic(null);
  refuse(()=>exMapCommand('exmap-theater-crossing'));
  check(fresh.paid.includes(z),'lost old paid info');
  d.price=12;
  for(const i of fresh.zones)if(!exMapIntelligence(fresh,i).known){ask(i);review().click()}
  check(!el('panel').querySelector('[data-do^="exmap-intel-"],[data-do^="exmap-peek-"]'),'all known controls');
  const expected=112000-(fresh.paid.length-1)*12000;
  check(campGold()===expected,'ledger');
  return {paid:fresh.paid.length,balance:expected,refused:2}
 });
 console.log('G15 validation, tower, stale offers, refused writes, low tier and all known',checks)
});
