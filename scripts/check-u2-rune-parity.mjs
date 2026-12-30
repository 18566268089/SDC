// U2-V. Run the real forge twice in disposable beta profiles. Only use the
// pre-review build's immediate-purchase path when loading that historical tree.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

async function exercise(legacy){
 check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud&&Econ.active,'local beta');
 const choices=runesOf(4),cases={};
 check(choices.length===4,'mythic pool');
 Date.now=()=>1798588800000;
 let seed;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const picker=()=>el('panel').querySelector('dialog.runePicker[open]');
 const action=key=>(picker()||el('panel')).querySelector('[data-work="'+key+'"]');
 const click=key=>{
  const node=action(key);
  check(node&&!node.disabled,'missing action '+key);
  node.click()
 };
 const all=()=>[...p.bag,...vault.items];
 const count=k=>all().filter(o=>o.key===k).reduce((n,o)=>n+o.count,0);
 const purse=()=>JSON.stringify([p.bag,vault.items,p.gear,campGold(),serial,seed]);
 function setup({stack=3,split=false,forge=0,coins=200000,bank=0,bagFull=false,vaultFull=false}){
  readyToSave=false;seed=41305;t=0;empty();
  story.rebuilt.smith=story.rebuilt.enchanter=true;camp.forge=forge;
  const add=(key,n,store=false)=>{
   const o=loot(key,0,n);
   check(store?insert(o,vault.items,VW,vaultRows()):insert(o),'give '+key);return o
  };
  add('coin',coins);
  if(bank)add('coin',bank,true);
  const a=add(choices[0],stack),b=split?add(choices[1],1,true):a;
  const fill=(items,w,h)=>{
   for(let gy=0;gy<h;gy++)for(let gx=0;gx<w;gx++){
    if(items.some(o=>o.gx===gx&&o.gy===gy))continue;
    const item=loot('ring');
    check(item.w===1&&item.h===1&&insert(item,items,w,h,{gx,gy}),'empty cell')
   }
  };
  if(bagFull)fill(p.bag,BW,BH);
  if(vaultFull)fill(vault.items,VW,vaultRows());
  smithTab='fuse';panel('enchanter');
  click(a.id);click(b.id);
  readyToSave=true;
  return {a,b}
 }
 function capture(name,auto=false){
  if(!auto)check(saveGame({forceDisk:true}),name+' save '+saveError);
  const raw=localStorage.getItem(activeSaveKey()),saved=decodeProgress(raw);
  check(saved.version===31&&saved.home&&saved.economyVersion===1,name+' restored');
  check(JSON.stringify(saved.hero.bag)===JSON.stringify(p.bag)&&
   JSON.stringify(saved.vault.items)===JSON.stringify(vault.items),name+' inventory round trip');
  cases[name]={save:JSON.parse(raw),seed,recipe:runeInputs.slice(),result:forgeResult?.key||''}
 }
 function open(){
  const before=purse();
  click('apply');
  check(picker()&&purse()===before,'open without debit or RNG');
  const options=[...picker().querySelectorAll('[data-work^="selectRune-"]')].map(n=>n.dataset.work.slice(11));
  check(JSON.stringify(options)===JSON.stringify(choices),'picker options');
  return before
 }
 async function craft(name,key,options={},blocked=false){
  const {a,b}=setup(options),cost=runeRecipe().cost,gold=campGold();
  check(saveGame(),name+' initial save');
  const initial=localStorage.getItem(activeSaveKey());
  const before=open(),expected=choices.map(k=>count(k)-Number(a.key===k)-Number(b.key===k)+Number(k===key));
  const target=action('selectRune-'+key);
  check(target,'choice '+key);
  if(!blocked||!target.disabled)click('selectRune-'+key);
  if(!legacy){
   check(purse()===before&&picker(),'preview is free');
   const confirm=action('uw-confirm');
   check(confirm&&confirm.disabled===blocked,'confirm availability '+name);
   if(blocked){
    check(picker().querySelector('.uv-blocked')?.textContent.includes('空间不足'),'blocked message');
    click('cancelRune')
   }else{
    const dest=picker().querySelector('.uv-dest')?.textContent;
    check(['重铸后放入背包','重铸后放入仓库'].includes(dest),name+' destination');
    click('uw-confirm');
    check(el('feedback').textContent.includes('已放入'+dest.slice(-2).replace('背包','行囊')),name+' actual placement')
   }
  }
  if(blocked)check(purse()===before&&!forgeResult&&runeInputs.length===2,'full inventory');
  else{
   check(!picker()&&!runeInputs.length&&forgeResult?.key===key,name+' completed');
   check(campGold()===gold-cost&&choices.every((k,i)=>count(k)===expected[i]),name+' cost and output');
   if(options.bagFull&&!options.vaultFull)check(vault.items.some(o=>o.key===key),'vault fallback')
  }
  // Let smithDone's own saveSoon microtask publish the actual result.
  await Promise.resolve();
  check(!saveError&&(localStorage.getItem(activeSaveKey())===initial)===blocked,name+' automatic save');
  capture(name,true)
 }
 for(const key of choices)await craft(key,key);
 await craft('two sources + forge discount',choices[2],{split:true,coins:12000,bank:130000,forge:5});
 await craft('bag full',choices[3],{bagFull:true});
 const full={bagFull:true,vaultFull:true};
 await craft('no room',choices[2],full,true);
 await craft('merge on full grid',choices[0],full);
 await craft('last two free a cell',choices[1],{...full,stack:2});
 await craft('fee frees a cell',choices[2],{...full,coins:130000});
 for(const [name,options] of [['short stack',{stack:1}],['short gold',{coins:129999}]]){
  setup(options);check(action('apply')?.disabled&&!picker()&&!forgeResult,name);
  capture(name)
 }
 setup({split:true});check(saveGame(),'cancel initial save');
 const saved=localStorage.getItem(activeSaveKey()),original=open();
 if(!legacy)click('selectRune-'+choices[3]);
 click('cancelRune');await Promise.resolve();
 check(!picker()&&purse()===original&&runeInputs.length===2,'cancel');
 check(localStorage.getItem(activeSaveKey())===saved,'cancel kept saved state');
 capture('cancel',true);
 return {choices,cases}
}

let prior;
for(const revision of ['a1936ae653ad7a86a0b03265f212b29b55c6568b',null]){
 const report=await economyTest(page=>page.evaluate(exercise,!!revision),{revision});
 console.log(revision||'working tree',report.choices,Object.keys(report.cases));
 if(prior){
  assert.deepEqual(report.choices,prior.choices);
  assert.deepEqual(Object.keys(report.cases),Object.keys(prior.cases));
  for(const key of Object.keys(prior.cases)){
   const a=report.cases[key],b=prior.cases[key];
   assert.equal(a.seed,b.seed,key+' random stream');
   assert.deepEqual(a.recipe,b.recipe,key+' recipe');
   assert.equal(a.result,b.result,key+' output');
   assert.deepEqual(a.save,b.save,key+' persisted state')
  }
 }
 prior=report
}
console.log('U2-V parity passed · mythic choices, stack count, fee, space, cancel, RNG and v31 saves');
