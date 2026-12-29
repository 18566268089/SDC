// Offline inventory flow. Use a fresh browser context and fixture data for every input type.
import {economyTest} from './economy-fixture.mjs';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
for(const touch of [false,true]){
 const profile=touch?'touch':'desktop';
 await economyTest(async page=>{
  page.setDefaultTimeout(4500);
  const act=async selector=>{const node=page.locator('#panel '+selector).first();await (touch?node.tap():node.click())};
  const cmd=code=>act('[data-cmd="'+code+'"]');
  const shot=async label=>{
   if(out){await page.waitForTimeout(145);await page.screenshot({path:join(out,profile+'-'+label+'.png'),animations:'disabled'})}
  };
  const fit=async label=>{
   const issues=await page.evaluate(()=>{
    const root=el('panel'),bad=[],box=root.getBoundingClientRect();
    const sel='.u2-top,.u2-person,.u2-aside,.u2-field,.u2-safe,.ug-left,.ug-right,.u2-row,#bagGrid,#safeGrid,#vaultGrid,.ug-tools,.ug-tabs,.u2-foot';
    for(const node of root.querySelectorAll(sel)){
     const r=node.getBoundingClientRect(),tag=node.id||node.className;
     if(r.width<=0||r.left<box.left-2||r.right>box.right+2||r.top<box.top-2||r.bottom>box.bottom+2)bad.push([tag,'outside']);
     if(node.scrollWidth>node.clientWidth+3||node.scrollHeight>node.clientHeight+3)bad.push([tag,'overflow',node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight]);
    }
    if(el('safeGrid')&&el('safeGrid').getBoundingClientRect().bottom>root.querySelector('.u2-foot').getBoundingClientRect().top+1)bad.push('safe under footer');
    return bad
   });
   assert.deepEqual(issues,[],profile+' '+label+' '+JSON.stringify(issues))
  };
  const state=()=>page.evaluate(()=>JSON.stringify([p.gear,p.bag,vault.items,safe.items,p.hp,p.gold]));
  const fixture=await page.evaluate(()=>{
   empty();story.rebuilt.vault=false;safe.level=2;
   BH=BAG_MAX_ROWS;vault.level=VAULT_MAX_LEVEL;
   const blade=p.gear[0]=loot('sword',2),candidate=loot('sword',3),other=loot('spear',2);
   const place=(o,gx,gy,list=p.bag)=>{list.push(Object.assign(o,{gx,gy}));return o};
   place(candidate,0,0);place(other,1,0);place(loot('bottle',0,2),2,0);
   const ember=place(loot('runeEmber',2),2,1),late=place(loot('ore',1),0,6);
   const stored=place(loot('runeThunder',4),0,0,vault.items);
   place(loot('ore',1),2,8,vault.items);
   place(loot('coin',0,120000),3,0);panel('inventory');focusItemInCursor(candidate);renderCargo();
   return {candidate:candidate.id,old:blade.id,ember:ember.id,late:late.id,stored:stored.id}
  });
  const before=await state();
  await shot('bag');await fit('bag');
  await act('[data-ug="details"]');await shot('details');await fit('details');
  await cmd('u2-vault');
  assert.equal(await page.evaluate(()=>modal),'inventory');
  assert.equal(await page.locator('.u2-locknote').count(),1);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.u2-locknote').count(),0);
  await page.evaluate(()=>{story.rebuilt.vault=true});
  await cmd('u2-vault');
  assert.equal(await page.evaluate(()=>selected?.id),fixture.candidate);
  await cmd('u2-bag');
  assert.equal(await page.locator('[data-ug="details"][aria-pressed=true]').count(),1);
  assert.equal(await state(),before,'preview or view-switch mutated inventory');
  await act('[data-ug="preview"]');
  await cmd('equip');
  assert.ok(await page.evaluate(({old,candidate})=>p.gear[0].id===candidate&&p.bag.some(o=>o.id===old),fixture),'explicit equip');
  await cmd('bagNext');assert.equal(await page.evaluate(()=>bagPage),1);
  await cmd('u2-vault');await cmd('vaultNext');await cmd('u2-bag');
  assert.equal(await page.evaluate(()=>selected?.id),fixture.late);
  await cmd('u2-vault');assert.deepEqual(await page.evaluate(()=>[bagPage,vaultPage]),[1,1]);
  await cmd('transfer');
  await cmd('u2-locate');
  assert.ok(await page.evaluate(()=>selected?.key==='ore'&&vault.items.includes(selected)&&selected.count===2&&vaultPage===1),'locate merged stack');
  await cmd('vaultPrev');await cmd('bagPrev');await cmd('u2-safe');await fit('vault with safe');await shot('safe');
  await act('#bagGrid [data-item="'+fixture.ember+'"]');await cmd('toSafe');
  assert.ok(await page.evaluate(()=>safe.items.some(o=>o.key==='runeEmber')));
  await act('#safeGrid [data-item]');await shot('safe-item');
  const held=await state();
  await page.evaluate(()=>{
   const s=safe.items[0],v=vault.items[0];
   check(!moveTo(s,{items:vault.items,w:VW,h:vaultRows()})&&!moveTo(v,{items:safe.items,w:exCargoSafeWidth(),h:safeRows()}),'safe shortcut bypass');
  });
  assert.equal(await state(),held);
  await cmd('fromSafe');
  assert.equal(await page.evaluate(()=>safe.items.length),0);
  await page.evaluate(()=>{
   const sword=p.bag.find(o=>o.key==='sword');
   focusItemInCursor(sword);renderCargo()
  });
  if(!touch){
   await page.keyboard.press('F2');assert.ok(await page.locator('#panel .gpFocus').count());
   await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>modal),'vault');
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>bagCursor.area),'safe');
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>bagCursor.area),'vault');
   await page.evaluate(()=>{
    let gp={connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
    let t=performance.now()+3000;const tick=()=>pollGamepad(t+=310);
    function tap(i){gp.buttons[i].pressed=true;tick();gp.buttons[i].pressed=false;tick()}
    tick();gp.axes[2]=1;tick();gp.axes[2]=0;tick();
    check(gpState.focusEl&&el('panel').contains(gpState.focusEl),'stick action focus');
    tap(1);check(!gpState.focusEl&&modal==='vault','cancel action focus');
    tap(5);check(bagCursor.area==='bag','RB to bag');
    tap(0);check(bagCursor.carry,'grab');tap(1);check(!bagCursor.carry,'cancel grab');
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]});tick()
   });
  }
  await cmd('u2-bag');await fit('returned bag');
  await page.evaluate(()=>{
   const blade=Object.assign(loot('sword',1),{gx:7,gy:5});
   p.bag.push(blade);bagPage=0;bagCursor.area='bag';bagCursor.y=1;renderCargo();
   check(document.querySelector('#bagGrid .u2-split')?.textContent==='续下页','page end hint')
  });
  await cmd('bagNext');
  assert.equal(await page.locator('#bagGrid .u2-split').textContent(),'接上页');
  await page.evaluate(()=>{leavePanel();panel('pause');pausedFromMenu=true;panel('inventory')});
  await cmd('u2-vault');await act('.u2-close');
  assert.equal(await page.evaluate(()=>modal),'pause');
  await page.evaluate(()=>{
   leavePanel();home=false;panel('inventory');
   check(!el('panel').querySelector('[data-cmd="u2-vault"],[data-u2-services]'),'camp UI in field');
   command('u2-vault');check(modal==='inventory','field vault reached')
  });
  await fit('field');await shot('field');
  console.log(profile,'inventory, preview, equip, vault, safe, pages, input and field boundary verified')
 },{touch})
}
