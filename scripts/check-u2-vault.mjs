// Run from the game repository with NODE_PATH pointing to playwright-core.
// All scenarios use seeded, disposable offline contexts, never a live save.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const pics=process.env.SDC_U2_CAPTURE;
if(pics)mkdirSync(pics,{recursive:true});
const base=await economyTest(page=>page.evaluate(()=>{
 const go=()=>{
  empty();story.rebuilt.vault=true;vault.level=0;p.gear.fill(null)
 };
 const put=(k,x,y)=>{const o=Object.assign(loot(k),{gx:x,gy:y});vault.items.push(o);return o};
 const fill=(list,w,h)=>{
  for(let gy=0;gy<h;gy++)for(let gx=0;gx<w;gx++)if(!itemAtCell(list,gx,gy))
   list.push(Object.assign(loot('ring'),{gx,gy}));
 };
 const choose=o=>{panel('vault');focusItemInCursor(o);renderCargo();check(o===selected,'wrong object')};
 const gearSnapshot=()=>JSON.stringify([p.gear,p.bag,vault.items,safe.items]);
 const identity=()=>[...p.gear,...p.bag,...vault.items,...safe.items].filter(Boolean).map(o=>o.id).sort().join(',');
 const equipFrom=o=>command('uv-equip-'+o.id);
 go();
 const old=p.gear[0]=loot('sword',2),fresh=put('sword',2,2);
 old.locked=true;
 // The only legal spot for the old vertical sword is the sideways footprint.
 Object.assign(fresh,shape(fresh,true));
 fill(p.bag,BW,BH);fill(vault.items,VW,vaultRows());
 const before=identity(),pack=JSON.stringify(p.bag);
 choose(fresh);
 check(!document.querySelector('[data-cmd^="uv-equip-"]').disabled,'full bag should not disable direct equip');
 equipFrom(fresh);
 check(p.gear[0]===fresh&&vault.items.includes(old)&&old.gx===2&&old.gy===2&&old.w===3&&old.h===1&&old.locked,'vacated slot, rotation or lock');
 check(JSON.stringify(p.bag)===pack&&identity()===before,'items duplicated, lost or moved');
 equipFrom(fresh);
 check(p.gear[0]===fresh&&identity()===before,'stale repeated command must not act twice');
 const saved=replay();
 check(saved.hero.gear[0].id===fresh.id&&saved.vault.items.some(q=>q.id===old.id),'save round trip');
 go();p.gear[0]=loot('axe');
 const small=put('knife',0,0);
 fill(vault.items,VW,vaultRows());choose(small);
 const failed=gearSnapshot();equipFrom(small);
 check(failed===gearSnapshot()&&selected===small&&errorMsg,'full vault mutated old gear or bag');
 // A different free rectangle is used only when the vacated slot fails.
 const freeX=VW-2,freeY=vaultRows()-3;
 vault.items=vault.items.filter(o=>o.gx<freeX||o.gy<freeY);
 const previous=p.gear[0],ids=identity();equipFrom(small);
 check(p.gear[0]===small&&previous.gx===freeX&&previous.gy===freeY&&identity()===ids,'fallback placement');
 go();const rejected=put('katana',1,0);career.unlockedWeapons=career.unlockedWeapons.filter(k=>k!=='katana');
 choose(rejected);const snapshot=gearSnapshot();equipFrom(rejected);
 check(errorMsg&&snapshot===gearSnapshot()&&selected===rejected,'weapon unlock bypass');
 go();const helm=put('helm',1,0);choose(helm);equipFrom(helm);
 check(p.gear[3]===helm&&p.hp===stat('hp')&&!vault.items.length,'empty slot and health refresh');
 go();
 const gold=loot('coin',0,1000),locked=loot('ore',1),spare=loot('sword'),flask=loot('bottle'),portal=loot('home'),core=loot('erodeCore');
 locked.locked=true;
 for(const q of [gold,locked,spare,flask,portal,core,loot('ore',3),loot('dust'),loot('exEmber')])check(insert(q),'test item '+q.key);
 const safeDust=loot('dust');safe.items.push(safeDust);
 panel('vault');command('uv-materials');
 check(vault.items.length===3&&['material','temper','forgemat'].every(k=>vault.items.some(o=>o.kind===k)),'wrong material scope');
 check([gold,locked,spare,flask,portal,core].every(o=>p.bag.includes(o))&&safe.items[0]===safeDust&&message.includes('1 组已锁定'),'lock or safe box');
 const stored=gearSnapshot();command('uv-more');command('uv-mark-supply');
 check(stored===gearSnapshot(),'checking a category moved an item');
 U2Vault.input('back');check(stored===gearSnapshot()&&!document.querySelector('.uv-sheet'),'cancel failed');
 command('uv-more');command('uv-mark-supply');command('uv-submit');
 check(vault.items.includes(flask)&&p.bag.includes(locked)&&p.bag.includes(portal),'selective storage');
 command('uv-more');command('depositAll');
 check(p.bag.length===1&&p.bag[0]===gold&&vault.items.includes(locked)&&locked.locked,'legacy bulk storage');
 go();fill(vault.items,VW,vaultRows());
 const ore=loot('ore',3);check(insert(ore),'ore insert');panel('vault');command('uv-materials');
 check(p.bag[0]===ore&&message.includes('1 组空间不足')&&!exProfile.pending.length,'overflow safety');
 return {fullSwap:true,rotation:true,roundTrip:true,fallback:true,unavailable:true,emptySlot:true,materialKinds:3,partial:true,all:true}
}));
console.log('U2 vault operations',base);
for(const touch of [false,true]){
 const report=await economyTest(async page=>{
  const click=async cmd=>{
   const el=page.locator('[data-cmd="'+cmd+'"]');
   await el.waitFor({state:'visible',timeout:3000});
   if(touch)await el.tap({timeout:3000});else await el.click({timeout:3000})
  };
  const shot=async key=>{if(pics)await page.screenshot({path:join(pics,key+(touch?'-touch':'')+'.png'),animations:'disabled'})};
  const seed=await page.evaluate(()=>{
   empty();story.rebuilt.vault=true;vault.level=VAULT_MAX_LEVEL;safe.level=2;
   p.gear[0]=loot('sword',3);
   const add=(k,x,y,g=0,q=1)=>{
    const o=Object.assign(loot(k,g,q),{gx:x,gy:y});
    check(fits(vault.items,o,x,y,VW,vaultRows()),'bad cell '+k);
    vault.items.push(o);return o
   };
   const a=add('sword',0,0,1),b=add('uEmberBlade',3,2*PAGE_ROWS),c=add('sword',5,PAGE_ROWS-1,2);
   const y=2*PAGE_ROWS;
   add('knife',1,0);add('spear',2,PAGE_ROWS);
   add('bottle',4,y,0,3);add('mail',0,y,2);add('ring',2,y,1);add('uAegisCrown',5,y);
   add('ore',4,y+1,2,6);add('runeEmber',7,y);add('dust',7,y+1,1,5);add('nightCore',0,y+2);
   add('ingot',1,y+2,3,8);add('gem',6,y+2,2,12);add('scale',7,y+2,2,4);
   add('plate',1,y+3,3);add('home',3,y+3);add('flash',4,y+3);
   for(const k of ['ore','home','gem','scale','dust','exEmber','bottle','knife','ring','runeThunder','flash','erodeCore','scroll','ingot','leaf']){
    check(insert(loot(k)),'bag '+k)
   }
   check(insert(loot('coin',0,425000)),'purse');
   panel('vault');focusItemInCursor(a);renderCargo();
   return {a:a.id,b:b.id,c:c.id,start:vaultPage,items:JSON.stringify(vault.items)}
  });
  await click('uv-find');await click('uv-filter-weapons');await shot('weapon-filter');await click('uv-filter-w-sword');
  assert.equal(await page.locator('.uv-result').count(),3);
  await click('uv-row-'+seed.b);
  await shot('find-swords');
  const picked=await page.evaluate(()=>({selected:selected?.id,page:vaultPage,items:JSON.stringify(vault.items)}));
  assert.deepEqual(picked,{selected:seed.b,page:seed.start,items:seed.items});
  if(!touch){
   await page.keyboard.press('ArrowUp');assert.equal(await page.evaluate(()=>selected?.id),seed.c);
   await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>selected?.id),seed.b)
  }
  await click('uv-locate-'+seed.b);
  assert.deepEqual(await page.evaluate(()=>[selected?.id,vaultPage,U2Vault.searching()]),[seed.b,2,false]);
  await shot('vault-after-locate');
  await click('uv-find');await click('uv-filter-weapons');await click('uv-filter-w-knife');
  await click('uv-find');
  assert.deepEqual(await page.evaluate(()=>[selected?.id,vaultPage]),[seed.b,2]);
  await click('uv-more');await shot('store-options');
  await click('uv-mark-return');await click('uv-submit');
  assert.equal(await page.evaluate(()=>p.bag.some(o=>['material','temper','forgemat','return'].includes(o.kind))),false);
  await click('uv-find');await click('uv-filter-weapons');await click('uv-filter-w-sword');
  await click('uv-row-'+seed.a);
  if(touch)await click('transfer');else await page.keyboard.press('f');
  const live=await page.evaluate(id=>({bag:p.bag.some(o=>o.id===id),count:document.querySelectorAll('.uv-result').length,selected:selected?.id??null}),seed.a);
  assert.deepEqual(live,{bag:true,count:2,selected:null});
  await click('uv-row-'+seed.b);await click('uv-equip-'+seed.b);
  assert.equal(await page.evaluate(()=>p.gear[0].id),seed.b);
  await shot('vault-equipped');
  return {touch,crossPage:true,uniqueByFamily:true,locate:true,cancel:true,store:true,transfer:true}
 },{touch});
 console.log('U2 vault interactions',report)
}
