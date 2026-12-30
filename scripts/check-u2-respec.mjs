// U2-S · Local beta, disposable character. SDC_BROWSER=msedge node scripts/check-u2-respec.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const capture=process.argv.find(v=>v.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});

function prepare(){
 empty();story.stage='S8';story.ravenHalfUsed=true;
 for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
 worldBubbles=[];unlockedWorldTier=2;
 career.level=60;career.paragonLevels=13;experienceGoal=experienceFor(60,13);
 for(const k of [0,10,20,30])for(const j of [0,1,3,5])career.ranks[k+j]=rankLimit(k+j);
 career.cores=[5,15,25,35];career.paragon=[7,0,3,1];
 checkWeaponUnlocks(true);p.bag.length=0;vault.items=[];
 check(home&&readyToSave&&Econ.active&&LOCAL_ONLY_SAVES&&!window.sdcCloud&&
  activeSaveKey()==='emberWatch.camp.v22.beta','local beta');
 check(validTree(career.ranks,60)&&coreSlotCap()===4,'legal ranks and slots');
 check(insert(loot('coin',0,12000))&&insert(loot('coin',0,20999),vault.items,VW,vaultRows()),'split funds');
 check(resetFee()===33000&&campGold()===32999,'initial price');
 updateRadar();render();hud()
}

async function gamepad(page,keys){
 return page.evaluate(keys=>{
  const pad={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  let now=performance.now();gpState.nextProbe=0;
  try{
   pollGamepad(now);
   return keys.map(key=>{
    for(const down of [true,false]){pad.buttons[key].pressed=down;pollGamepad(now+=80)}
    return [modal,document.activeElement?.dataset.do||'']
   })
  }finally{delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(now+100)}
 },keys)
}

for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  page.setDefaultTimeout(6500);
  if(device==='small')await page.setViewportSize({width:667,height:320});
  const unexpected=[];
  page.on('request',r=>{
   const u=new URL(r.url());
   if(!['data:','blob:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))
    unexpected.push(u.pathname)
  });
  const panel=page.locator('#panel');
  const hit=b=>touch?b.tap():b.click();
  const button=k=>panel.locator('[data-do="'+k+'"]:visible');
  const use=k=>hit(button(k));
  const view=async k=>assert.equal(await page.evaluate(()=>modal),k,device+' '+k);
  const state=()=>page.evaluate(()=>({
   ranks:career.ranks,cores:career.cores,paragon:career.paragon,level:career.level,levels:career.paragonLevels,
   tree:treePoints(),extra:paragonPoints(),resets:career.resets,fee:resetFee(),bag:p.gold,bank:vaultGold(),
   skills:career.skills,gear:p.gear.map(o=>o?.id??null),oath:career.oath
  }));
  const at=async i=>{
   await view('tree');
   assert.equal(await page.evaluate(()=>focusedTalent),i);
   assert.equal(await button('us-'+Math.floor(i/10)).getAttribute('aria-pressed'),'true');
   assert.equal(await button('node-'+i).getAttribute('aria-pressed'),'true')
  };
  const fit=async name=>{
   const errors=await panel.evaluate(root=>{
    const bad=[],box=root.getBoundingClientRect();
    if(modal!=='respec'||!root.matches('.uy'))bad.push('wrong panel');
    if(box.left< -1||box.top< -1||box.right>innerWidth+1||box.bottom>innerHeight+1)bad.push('bounds');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))bad.push('text');
    if(document.activeElement?.dataset.do!=='tree')bad.push('unsafe focus');
    for(const n of [root,...root.querySelectorAll('header,main,footer,.uy-branches,.uy-detail,.uy-pool,.uy-after,[data-do]')]){
     if(!n.clientWidth||!n.clientHeight)continue;
     const key=n.dataset.do||n.className||n.tagName;
     if(n.scrollWidth>n.clientWidth+3)bad.push([key,'width',n.scrollWidth-n.clientWidth]);
     if(n.scrollHeight>n.clientHeight+3)
      bad.push([key,'height',n.scrollHeight-n.clientHeight]);
     if(!n.dataset.do)continue;
     const r=n.getBoundingClientRect();
     if(r.top<box.top-1||r.left<box.left-1||r.right>box.right+1||r.bottom>box.bottom+1)bad.push([key,'outside']);
     if(n.matches(':enabled')&&!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push([key,'covered'])
    }
    return bad
   });
   if(capture)await page.screenshot({path:join(capture,device+'-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(errors,[],device+' '+name+' '+JSON.stringify(errors));
   const text=(await panel.innerText()).replace(/\s+/g,'');
   assert.ok(text.includes('已投天赋36点')&&text.includes('天赋点24→60返还36点')&&text.includes('巅峰点2→13返还11点'),text);
   const cores=await page.evaluate(()=>career.cores.map(i=>J.talents[i][0]).join('、'));
   assert.ok(text.includes('将解除星核'+cores),text);
   assert.ok(text.includes('本次费用33,000金')&&text.includes('下次重置61,000金'),text);
   if(name==='short')assert.ok(text.includes('还差1金'),text);
   else if(name==='review')assert.ok(text.includes('先扣行囊12,000金，再扣仓库21,000金')&&text.includes('扣款后剩余10,001金'),text);
   else assert.ok(text.includes('先扣行囊11,999金，再扣仓库21,001金')&&text.includes('扣款后剩余10,000金')&&text.includes('重新核对'),text)
  };

  // Early-game characters have no paragon allocation yet.
  await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;worldBubbles=[];
   career.ranks[0]=1;openGrowthPanel('tree')
  });
  await use('respec');await view('respec');
  const cap=await page.evaluate(()=>gearTiers.at(-1).levelCap);
  assert.ok((await panel.innerText()).includes('Lv.'+cap+' 解锁'));
  await use('tree');await use('back');
  // A single gold short. Cancelling returns to the previously selected star and then the camp.
  await page.evaluate(prepare);
  await hit(page.locator('#campDock [data-dock=tree]'));
  await use('us-3');await use('node-39');await at(39);
  const before=await state();
  await use('respec');await fit('short');
  assert.ok(await button('refund').isDisabled());
  await use('tree');await at(39);assert.deepEqual(await state(),before);
  await use('back');await view('');

  // Opening from pause must also retain the paragon selection and its parent.
  await page.evaluate(()=>check(insert(loot('coin',0,10002),vault.items,VW,vaultRows()),'fund vault'));
  await hit(page.locator('#pause'));await view('pause');await use('tree');
  await use('us-4');await use('node-43');await at(43);
  const paid=await state();
  assert.deepEqual(paid,{...before,bank:31001});
  await use('respec');await fit('review');
  assert.ok(await button('refund').isEnabled());
  if(touch)await use('tree');
  else{
   await page.keyboard.press('Enter');await at(43);
   await use('respec');await page.keyboard.press('Escape');await at(43);
   await use('respec');assert.equal((await gamepad(page,[1]))[0][0],'tree')
  }
  await at(43);assert.deepEqual(await state(),paid);await use('back');await view('pause');

  // The new wallet still covers the cost. A stale confirmation cannot charge it.
  await use('tree');await use('respec');
  await page.evaluate(()=>check(spend(1),'changed wallet'));
  await use('refund');await fit('changed');
  assert.deepEqual(await state(),{...paid,bag:11999});
  assert.ok(await button('refund').isEnabled());
  if(!touch){
   const [right,confirm]=await gamepad(page,[15,0]);
   assert.deepEqual(right,['respec','refund']);assert.equal(confirm[0],'tree')
  }else if(device==='small'){
   // Two confirmations from the same sheet in a single event loop turn.
   await button('refund').evaluate(b=>{b.click();b.click()})
  }else await use('refund');
  await at(0);
  assert.ok(await button('respec').isDisabled());
  const expected={...paid,ranks:Array(40).fill(0),cores:[],paragon:[0,0,0,0],tree:60,extra:13,
   resets:1,fee:61000,bag:0,bank:10000};
  assert.deepEqual(await state(),expected);
  await page.reload();await page.waitForFunction(()=>readyToSave&&home&&p);
  assert.deepEqual(await state(),expected,'persisted reset and price');
  // Points in paragon alone still permit a reset. Check the second price in the UI.
  await hit(page.locator('#campDock [data-dock=tree]'));
  await use('us-4');await use('node-41');await use('invest-41');
  await use('respec');await view('respec');
  const second=(await panel.innerText()).replace(/\s+/g,'');
  assert.ok(second.includes('本次费用61,000金')&&second.includes('还差51,000金')&&second.includes('没有激活的星核'),second);
  await use('tree');await at(41);
  assert.deepEqual(await state(),{...expected,extra:12,paragon:[0,1,0,0]});
  assert.deepEqual(unexpected,[]);
  console.log('U2-S',device,'camp, pause, cancel, short and changed wallet, split payment, paragon, cores, reload OK')
 },{touch})
}
