// 从 SDC-pages 运行。默认测桌面和横屏触控，可用 --touch 或 --desktop 单跑，--shots=目录 留图。
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const shots=process.argv.find(s=>s.startsWith('--shots='))?.slice(8);
if(shots)await mkdir(shots,{recursive:true});
const root=resolve('docs'),origin='https://sdc-attributes.invalid';
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 for(const touch of process.argv.includes('--touch')?[true]:process.argv.includes('--desktop')?[false]:[false,true]){
  const profile=touch?'touch':'desktop',errors=[];
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1));
   if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
   if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
   return route.fulfill({path})
  });
  await page.goto(origin+'/index.html');
  const button=cmd=>page.locator('#panel button[data-do="'+cmd+'"]');
  const activate=node=>touch?node.tap():node.click();
  const mode=()=>page.evaluate(()=>modal);
  const bag=()=>page.evaluate(()=>({modal,pausedFromMenu,selected:selected?.id,cursor:{...bagCursor},
   items:p.bag.map(o=>[o.id,o.gx,o.gy]),gear:p.gear.map(o=>o?.id)}));
  const crit=page.locator('#panel .attrRow[data-stat="crit"]'),detail=page.locator('#panel .attrDetail');
  const shot=async name=>{if(shots)await page.screenshot({animations:'disabled',path:resolve(shots,'attributes-'+profile+'-'+name+'.png')})};
  const checkSheet=async()=>{
   assert.equal(await mode(),'attributes');
   if(touch)await crit.tap();else{await page.mouse.move(1,1);await crit.hover()}
   assert.equal(await crit.getAttribute('aria-pressed'),'true');
   const text=await detail.innerText();
   assert.match(text,/暴击/);
   assert.doesNotMatch(text,/NaN|undefined|Infinity/);
   const shown=await crit.locator('.attrValue').innerText(),expected=await page.evaluate(()=>stat('crit')*100);
   const number=Number(shown.match(/([+-]?\d+(?:\.\d+)?)\s*%/)?.[1]);
   assert.ok(Math.abs(number-expected)<=0.50001,'暴击率显示 '+shown+'，战斗值 '+expected+'%');
   const problems=await page.evaluate(()=>{
    const panel=el('panel'),r=panel.getBoundingClientRect(),issues=[];
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push('面板超出屏幕');
    if(panel.scrollWidth>panel.clientWidth+1)issues.push('面板横向溢出');
    for(const node of panel.querySelectorAll('.attrRow,.attrDetail,[data-do=back]')){
     const b=node.getBoundingClientRect();
     if(!b.width||!b.height||b.left<r.left-1||b.right>r.right+1||node.scrollWidth>node.clientWidth+1)
      issues.push(node.dataset.stat||node.className||node.dataset.do)
    }
    return issues
   });
   assert.deepEqual(problems,[],profile+' 属性页布局异常 '+problems.join('、'));
   return {number,text}
  };

  // 选中非默认物品。往返属性页不得重置光标、移动物品或断开原来的暂停菜单返回路径。
  await page.evaluate(()=>{init();el('pause').click()});
  await activate(button('inventory'));
  await page.evaluate(()=>{focusItemInCursor(p.bag.find(o=>o.key==='knife'));renderCargo()});
  const before=await bag();
  assert.ok(before.selected&&before.pausedFromMenu&&before.modal==='inventory');
  const saved=()=>page.evaluate(()=>localStorage.getItem(SAVE_KEY));
  const priorSave=await saved();
  await shot('inventory');
  await activate(button('attributes'));
  const initial=await checkSheet();
  assert.match(await page.locator('.attrWeaponName').innerText(),/备用剑/);
  await activate(button('back'));
  assert.deepEqual(await bag(),before);
  assert.equal(await saved(),priorSave,'查看属性不应改写存档');
  if(!touch){
   // Simulate the standard Gamepad API and run the game's real edge detection.
   const path=await page.evaluate(()=>{
    const pad={index:0,connected:true,buttons:[],axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    const tap=i=>{
     pad.buttons[i]={pressed:true};pollGamepad(performance.now()+3000);
     pad.buttons[i]={pressed:false};pollGamepad(performance.now()+3000);
     return [modal,document.querySelector('[data-stat][aria-pressed=true]')?.dataset.stat||null]
    };
    try{return [tap(4),tap(13),tap(1)]}finally{delete navigator.getGamepads;pollGamepad(performance.now()+4000)}
   });
   assert.deepEqual(path,[['attributes','power'],['attributes','speed'],['inventory',null]]);
   assert.deepEqual(await bag(),before)
  }

  // 真正穿戴指环，再次打开必须从现有装备刷新数值与来源。
  assert.ok(await page.evaluate(()=>{
   const ring=loot('ring');
   if(!insert(ring)||!equip(ring))return false;
   focusItemInCursor(ring);renderCargo();return true
  }));
  const equipped=await bag();
  if(touch)await activate(button('attributes'));else await page.keyboard.press('i');
  const withRing=await checkSheet();
  assert.ok(withRing.number>initial.number,'换装后暴击率未提高');
  assert.notEqual(withRing.text,initial.text);
  if(!touch){
   const other=page.locator('#panel .attrRow:not([data-stat="crit"])').first();
   await other.evaluate(b=>gpSetFocus(b));
   assert.equal(await other.getAttribute('aria-pressed'),'true');
   assert.equal(await crit.getAttribute('aria-pressed'),'false');
   assert.notEqual(await detail.innerText(),withRing.text);
   await page.keyboard.press('Escape')
  }else await activate(button('back'));
  assert.deepEqual(await bag(),equipped);
  if(touch)await activate(button('back'));else await page.keyboard.press('Escape');
  assert.equal(await mode(),'pause');

  // 远征途中从暂停直达，显示当局祝福，查看前后仍在同一局的暂停菜单。
  assert.ok(await page.evaluate(()=>{
   leavePanel();startExpedition();
   if(!grantPerk(perkIndex.crit))return false;
   el('pause').click();return true
  }));
  const paused=()=>page.evaluate(()=>({modal,pauseView,phase,elapsed,home,hp:p.hp,st:p.st,boons:[...bonusIds],id:trip.id}));
  const run=await paused();
  assert.ok(run.modal==='pause'&&run.pauseView==='root'&&!run.home);
  await shot('pause');
  if(!touch){
   assert.deepEqual(await page.evaluate(()=>{
    gpClearModalFocus();
    const move=()=>{gpMoveModalFocus(0,1);return gpState.focusEl?.dataset.do};
    return [move(),move()]
   }),['inventory','attributes']);
   await page.keyboard.press('i');
   assert.equal(await mode(),'attributes');
   const trail=[];
   for(const k of ['ArrowDown','Tab','ArrowDown']){
    await page.keyboard.press(k);
    trail.push(await page.evaluate(()=>[document.activeElement.dataset.stat,el('panel').querySelector('.attrRow[aria-pressed=true]')?.dataset.stat]))
   }
   assert.deepEqual(trail,[['speed','speed'],['crit','crit'],['critDmg','critDmg']]);
   await page.keyboard.press('i');
   assert.deepEqual(await paused(),run)
  }
  await activate(button('attributes'));
  const blessed=await checkSheet();
  assert.ok(blessed.number>withRing.number,'当局祝福未计入暴击率');
  assert.match(blessed.text,/祝福/);
  await shot('sheet');
  if(touch)await activate(button('back'));else await page.keyboard.press('Escape');
  assert.deepEqual(await paused(),run);
  if(!touch){
   const all=await page.evaluate(()=>{
    leavePanel();init();startAbyss();panel('pause');
    const check=(ok,why)=>{if(!ok)throw Error(why)};
    p.gear.fill(null);career.level=45;career.oath='tempest';
    Object.assign(abyss.boons,{crit:.1,cd:.1,power:.1,hp:30});
    Object.assign(trip.flags,{shield:34,wardTime:3,ironTonic:4,flameTonic:4});
    const pick=key=>{
     el('panel').querySelector('[data-stat="'+key+'"]').click();
     return el('panel').querySelector('.attrDetail').innerText
    };
    const state=()=>JSON.stringify([p,career,trip,abyss,bonus]);
    for(const weapon of Object.keys(weaponFamilies)){
     const g=loot(weapon);p.gear[0]=g;
     g.mods=[{key:'crit',value:.96},{key:'speed',value:.3},{key:'armor',value:.99},{key:'haste',value:.98}];
     const before=state();
     openAttributes();
     const rows=[...el('panel').querySelectorAll('.attrRow')];
     check(rows.length===27&&new Set(rows.map(b=>b.dataset.stat)).size===27,'属性缺失');
     for(const b of rows){
      const k=b.dataset.stat,info=pick(k);
      check(info.includes(b.firstElementChild.textContent)&&!/NaN|undefined|Infinity/.test(info),weapon+' '+k+' '+info)
     }
     const v=attributePage.stages.at(-1).values,s=stat();
     check(v.crit===affixDefs.crit.cap&&v.armor===.75&&Math.abs(v.cd-affixDefs.haste.cap)<1e-7,'属性上限');
     check(v.critDmg===s.critDmg&&v.speed===s.speed-1&&v.hp===s.hp,'武器折算 '+weapon);
     check(v.shield===34&&Math.abs(v.weaponDmg-(s.weaponDmg-1+.15))<1e-7,'临时增益');
     check(pick('hp').includes('深渊')&&pick('weaponDmg').includes('药剂'),'临时来源');
     if(weapon==='knife')check(pick('critDmg').includes('双匕'),'双匕暴伤');
     if(weapon==='axe')check(pick('speed').includes('折算'),'巨斧攻速');
     closeAttributes();check(state()===before&&modal==='pause','属性页意外改变局内状态')
    }
    return Object.keys(weaponFamilies).length
   });
   console.log('深渊 · '+all+' 种武器，27 项属性、上限、转化、增益与只读检查通过')
  }
  assert.deepEqual(errors,[]);
  console.log(profile,JSON.stringify({critPercent:[initial.number,withRing.number,blessed.number],errors}));
  await page.close()
 }
}finally{await browser.close()}
