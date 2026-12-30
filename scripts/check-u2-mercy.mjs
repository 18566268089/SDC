// U2-Q · Real v31 transaction paths. Only isolated local beta saves.
// SDC_BROWSER=msedge node scripts/check-u2-mercy.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {m5Test} from './m5-fixture.mjs';

const capture=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(capture)await mkdir(capture,{recursive:true});
for(const [device,width,height] of [['desktop',1280,720],['touch',844,390],['small',667,320]]){
 const touch=device!=='desktop';
 await m5Test(async(page,origin)=>{
  page.setDefaultTimeout(7500);
  await page.setViewportSize({width,height});
  const unexpected=[];
  page.on('request',r=>{
   const url=new URL(r.url());
   if(!['blob:','data:'].includes(url.protocol)&&(url.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(url.pathname)))
    unexpected.push(url.pathname)
  });
  const panel=page.locator('#panel');
  const button=k=>panel.locator('[data-do="'+k+'"]:visible');
  const click=k=>touch?button(k).tap():button(k).click();
  const focus=()=>page.evaluate(()=>document.activeElement.dataset.do);
  const selected=()=>panel.locator('.m5Weapons [aria-pressed=true]').getAttribute('data-do');
  const state=()=>page.evaluate(()=>JSON.stringify([p.gear,p.bag,safe.items,vault.items,exProfile.priest,campGold(),career,serial]));
  const held=()=>page.evaluate(()=>{
   const o=p.gear[0];return [o?.key,o?.id,o?.grade,o?.tier,Econ.mercy(o),o&&price(o),serial,campGold()]
  });
  const fit=async name=>{
   const issues=await panel.evaluate(root=>{
    const r=root.getBoundingClientRect(),bad=[];
    if(!root.matches('.m5Priest')||r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)bad.push('panel');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))bad.push('text');
    for(const n of [root,...root.querySelectorAll('header,footer,nav,section,.m5Columns,.m5Detail,.m5LoanPreview,.m5LoanTerms,button')]){
     if(n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+3)
      bad.push([n.dataset.do||n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]);
     if(!n.matches('button:enabled'))continue;
     const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,list=n.closest('.m5List')?.getBoundingClientRect();
     if(list&&(y<list.top||y>list.bottom))continue;
     if(!n.contains(document.elementFromPoint(x,y)))bad.push('covered '+n.dataset.do)
    }
    return bad
   });
   if(capture&&name)await page.screenshot({path:join(capture,device+'-mercy-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],device+' '+name+' '+JSON.stringify(issues))
  };
  const preview=async key=>{
   await click('m5-pick-'+key);assert.equal(await selected(),'m5-pick-'+key);
   const body=await panel.locator('.m5Detail').innerText();
   const [name,branch,hook]=await page.evaluate(k=>{
    const w=weaponFamilies[k];return [w.name,w['branch'+weaponBranch(k)+'Name'],w.hookDesc]
   },key);
   for(const text of [name,branch,hook,'普通品质','最高已解锁世界阶'])
    assert.ok(body.includes(text),key+' '+text+' '+body)
  };

  // No gift or coin is needed to open relief. Eligible choices follow the real unlock list.
  const base=await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;
   check(home&&readyToSave&&LOCAL_ONLY_SAVES&&!window.sdcCloud&&activeSaveKey()==='emberWatch.camp.v22.beta','local beta');
   check(!campGold()&&!exMercyHasWeapon(),'empty camp');panel('priest');return baseWeapons()
  });
  await click('m5-loan');
  const choices=()=>panel.locator('.m5Weapons button').evaluateAll(rows=>rows.map(n=>n.dataset.do.slice(8)));
  assert.deepEqual(await choices(),base);
  await preview('spear');await fit('choose');
  await click('back');assert.equal(await page.evaluate(()=>modal),'priest');
  const [keys,id]=await page.evaluate(()=>{
   career.unlockedWeapons=playableWeapons();unlockedWorldTier=2;worldTierChoice=0;story.rebuilt.vault=true;
   check(insert(loot('coin',0,151000))&&saveGame({forceDisk:true}),'grant fixture');
   return [career.unlockedWeapons,serial]
  });
  await click('m5-loan');assert.equal(keys.length,14);assert.deepEqual(await choices(),keys);
  const before=await state();
  for(const k of keys){await preview(k);await fit()}
  await fit('all');
  const last=keys.at(-1),top=await panel.locator('.m5Weapons').evaluate(n=>n.scrollTop);
  assert.ok(top>0);
  await click('m5-take');assert.equal(await focus(),'m5-cancel');
  assert.match(await panel.innerText(),/Ⅲ 永夜/);await fit('confirm');
  if(touch)await click('m5-cancel');else await page.keyboard.press('Escape');
  assert.equal(await selected(),'m5-pick-'+last);
  assert.ok(Math.abs(await panel.locator('.m5Weapons').evaluate(n=>n.scrollTop)-top)<2);
  assert.equal(await state(),before);
  if(!touch){
   await page.keyboard.press('ArrowUp');assert.equal(await selected(),'m5-pick-'+keys.at(-2));
   await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowRight');
   assert.equal(await focus(),'m5-take')
  }
  await click('m5-take');
  // A denied write has to stay uncommitted and the same family must be available to retry.
  await page.evaluate(()=>{
   const put=Storage.prototype.setItem,slot=activeSaveKey(),raw=localStorage.getItem(slot);
   Storage.prototype.setItem=function(k,v){if(k===slot)throw Error('quota');return put.call(this,k,v)};
   try{el('panel').querySelector('[data-do=m5-confirm]').click()}finally{Storage.prototype.setItem=put}
   check(localStorage.getItem(slot)===raw&&readyToSave,'failed write')
  });
  assert.match(await panel.locator('[role=status]').innerText(),/本机保存失败/);
  assert.equal(await state(),before);await fit('retry');
  await click('m5-take');await click('m5-confirm');
  const expected=[last,id,0,2,true,0,id+1,151000];
  assert.deepEqual(await held(),expected);
  assert.equal(await button('m5-take').count(),0);
  assert.match(await panel.locator('[role=status]').innerText(),/已免费装备/);await fit('equipped');
  await page.reload();assert.deepEqual(await held(),expected);

  // Report the actual location and retain the two original inventory exits.
  await page.evaluate(()=>{
   pendingStoryQueue=[];dialogueState=null;leavePanel();panel('priest')
  });
  await click('m5-loan');assert.match(await panel.innerText(),/已有可用武器.*穿戴/);
  for(const where of ['行囊','保险匣','仓库']){
   await page.evaluate(place=>{
    safe.level=2;
    const o=p.gear[0]||p.bag.find(Econ.mercy)||safe.items.find(Econ.mercy);
    p.gear[0]=null;p.bag=p.bag.filter(g=>g!==o);safe.items.length=0;
    const ok=place==='行囊'?insert(o):place==='保险匣'?insert(o,safe.items,exCargoSafeWidth(),safeRows()):insert(o,vault.items,VW,vaultRows());
    check(ok,'place '+place);exPriestRefresh()
   },where);
   assert.ok((await panel.innerText()).includes('已有可用武器 · '+where));
   assert.equal(await button('m5-take').count(),0);
   await fit(where==='保险匣'?'safe':undefined)
  }
  await click('m5-vault');assert.equal(await page.evaluate(()=>modal),'vault');

  // An original loan hidden by an old preset in an unopened vault retains its ID and tier.
  const prior=await page.evaluate(()=>{
   empty();story.stage='S8';story.ravenHalfUsed=true;unlockedWorldTier=1;
   check(!npcRebuilt('vault')&&exMercyCommit(exMercyQuote(),'knife').ok,'initial loan');
   const o=p.gear[0];p.gear[0]=null;unlockedWorldTier=2;
   check(insert(o,vault.items,VW,vaultRows())&&saveGame({forceDisk:true}),'old loan');
   panel('priest');return [o.id,serial]
  });
  await click('m5-loan');assert.deepEqual(await choices(),['knife']);
  assert.match(await panel.innerText(),/沿用原阶/);await fit('reclaim');
  await click('m5-take');assert.ok((await panel.innerText()).includes('原件编号 #'+prior[0]));await fit('reclaim-confirm');
  await click('m5-confirm');
  assert.deepEqual(await held(),['knife',prior[0],0,1,true,0,prior[1],0]);
  assert.equal(await page.evaluate(()=>vault.items.length),0);
  await click('m5-bag');assert.equal(await page.evaluate(()=>modal),'inventory');
  assert.deepEqual(unexpected,[]);
  console.log('U2-Q mercy',device,'14 families, preview, cancel, write retry, local reload, locations and original loan OK')
 },{touch})
}
