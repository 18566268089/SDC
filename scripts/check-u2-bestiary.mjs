// U2-P. Read the previous beta's real local save in isolated, offline profiles.
// SDC_BROWSER=msedge node scripts/check-u2-bestiary.mjs [--capture=directory]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {economyTest} from './economy-fixture.mjs';

const out=process.argv.find(a=>a.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const sample={bone:4,hound:5,knight:14,archer:15,stitch:29,mimic:30,alpha:31};
const raw=await economyTest(page=>page.evaluate(counts=>{
 empty();story.stage='S8';story.ravenHalfUsed=true;
 for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
 bestiary=counts;
 check(saveGame({forceDisk:true}),'3519 save failure');
 return localStorage.getItem(activeSaveKey())
},sample),{revision:'b70884f19570d0836d939b5cc8bd2004a7238a82'});
assert.deepEqual(JSON.parse(raw).bestiary,sample);

for(const device of ['desktop','touch','small']){
 const touch=device!=='desktop';
 await economyTest(async(page,origin)=>{
  page.setDefaultTimeout(7000);
  const box=page.locator('#panel'),unexpected=[];
  page.on('request',r=>{
   const u=new URL(r.url());
   if(!['data:','blob:'].includes(u.protocol)&&(u.origin!==origin||r.method()!=='GET'||/supabase|config\.json/i.test(u.pathname)))unexpected.push(u.pathname)
  });
  if(device==='small')await page.setViewportSize({width:667,height:320});
  const reload=async()=>{
   await page.reload();await page.waitForSelector('#game.inCamp #campDock');
   assert.deepEqual(await page.evaluate(()=>[readyToSave,LOCAL_ONLY_SAVES,!!window.sdcCloud,activeSaveKey(),bestiary]),
    [true,true,false,'emberWatch.camp.v22.beta',sample])
  };
  await reload();
  const hit=b=>touch?b.tap():b.click(),btn=k=>box.locator('[data-do="'+k+'"]:visible');
  const press=k=>hit(btn(k)),back=()=>touch?press('back'):page.keyboard.press('Escape');
  const marked=async k=>assert.equal(await btn(k).getAttribute('aria-pressed'),'true',device+' '+k);
  const view=async k=>assert.equal(await page.evaluate(()=>modal),k,device+' '+k);
  const drawer=()=>hit(page.locator('[data-dock=services]'));
  const service=k=>hit(page.locator('#u2Services [data-service="'+k+'"]'));
  const returned=async k=>{
   await view('u2Services');assert.equal(await page.evaluate(()=>document.activeElement.dataset.service),k)
  };
  const state=()=>page.evaluate(()=>JSON.stringify([
   bestiary,achievements,chronicle,contracts,services,exProfile,p.bag,vault.items,safe.items,campGold(),serial,
   home,phase,kills,xp,trip?.id,trip?.clock,p.hp
  ]));
  const detail=box.locator('.up-detail');
  const fit=async label=>{
   const issues=await box.evaluate(root=>{
    const r=root.getBoundingClientRect(),bad=[];
    if(!r.width||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('bounds');
    if(modal==='bestiary'?!root.matches('.up-book'):!root.querySelector('.up-study'))bad.push('wrong panel');
    if(/undefined|NaN|\[object Object\]/.test(root.innerText))bad.push('text');
    if(/掉率|掉落率/.test(root.innerText))bad.push('unused drop bonus');
    const tip=root.querySelector('.up-tip p');
    if(tip&&parseFloat(getComputedStyle(tip).fontSize)<parseFloat(getComputedStyle(root.querySelector('.up-effect')).fontSize))
     bad.push('counter text smaller than auxiliary text');
    for(const n of [root,...root.querySelectorAll('header,footer,aside,nav,section,article,main,button,.up-study,.up-detail,.up-effect')]){
     if(!n.clientWidth||!n.clientHeight)continue;
     const id=n.dataset.do||n.className||n.tagName;
     if(n.scrollWidth>n.clientWidth+2)bad.push([id,'width',n.scrollWidth,n.clientWidth]);
     if(n.scrollHeight>n.clientHeight+3&&(n===root||!/auto|scroll/.test(getComputedStyle(n).overflowY)))
      bad.push([id,'height',n.scrollHeight,n.clientHeight]);
     if(!n.matches('button:enabled'))continue;
     const b=n.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
     let offscreen=false;
     for(let p=n.parentElement;p!==root;p=p.parentElement){
      if(!/auto|scroll/.test(getComputedStyle(p).overflowY))continue;
      const a=p.getBoundingClientRect();if(y<a.top||y>a.bottom){offscreen=true;break}
     }
     if(!offscreen&&!n.contains(document.elementFromPoint(x,y)))bad.push([id,'covered'])
    }
    return bad
   });
   if(out&&label)await page.screenshot({path:join(out,device+'-bestiary-'+label+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],device+' '+label+' '+JSON.stringify(issues))
  };

  // Inspect all entries, using the original encounter tables rather than the UI's model.
  const inspect=async complete=>{
   const report=await page.evaluate(complete=>{
    const root=el('panel'),all=Object.keys(F).filter(k=>!Object.hasOwn(constructs,k));
    const click=cmd=>{
     const b=root.querySelector('[data-do="'+cmd+'"]');check(b&&!b.disabled,'missing '+cmd);b.click()
    };
    const roster=(keys,label)=>{
     const ids=Array.from(root.querySelectorAll('[data-do^="up-foe-"]'),b=>b.dataset.do.slice(7));
     check(JSON.stringify(ids.sort())===JSON.stringify(keys.sort()),label+' '+ids)
    };
    for(const kind of ['common','elite','boss']){
     click('up-group-'+kind);
     const group=all.filter(k=>(bossType(k)?'boss':eliteType(k)?'elite':'common')===kind);
     roster(group,kind);
     for(const k of group){
      click('up-foe-'+k);
      const detail=root.querySelector('.up-detail'),text=detail.innerText.replace(/\s/g,'');
      check(text.includes(F[k][0])&&text.includes(foeRoles[k]),'identity '+k);
      check(text.includes(modes[frontier[k]?.[1]??0].name),'difficulty '+k);
      const canvas=detail.querySelector('canvas[data-enemy="'+k+'"]'),{width,height}=canvas;
      const rgba=canvas.getContext('2d').getImageData(0,0,width,height).data;
      check(rgba.some((v,i)=>i%4===3&&v>0),'empty portrait '+k);
      const zones=frontier[k]?.[0]??expedition.zones.flatMap((z,i)=>z.slice(4).includes(k)?[i]:[]);
      for(const i of zones)check(text.includes(expedition.zones[i][0]),'region '+k+' '+i);
      if(k==='mimic')check(text.includes('全境随机'),'mimic range');
      if(bossType(k))for(const id of zoneUniques(zones[0]))check(text.includes(catalog[id][1]),'unique '+k+' '+id);
      if(bestiary[k])check(text.includes(foeTips[k]),'counter '+k);
      else check(!root.textContent.includes(foeTips[k])&&text.includes('击败后解锁对策'),'locked '+k);
      for(const part of [root,detail,...detail.querySelectorAll('button,p')]){
       check(part.scrollWidth<=part.clientWidth+2,'text overflow '+k);
       check(part.scrollHeight<=part.clientHeight+3||/auto|scroll/.test(getComputedStyle(part).overflowY),'clipped '+k)
      }
     }
    }
    click('up-group-unseen');roster(all.filter(k=>!bestiary[k]),'unseen');
    check((all.every(k=>bestiary[k]>0))===complete,'test fixture');
    click('up-mode-zone');
    expedition.zones.forEach((zone,i)=>{
     click('up-zone-'+i);
     roster(all.filter(k=>k==='mimic'||zone.slice(4).includes(k)||frontier[k]?.[0].includes(i)),zone[0])
    });
    click('up-mode-kind');
    return [all.length,expedition.zones.length]
   },complete);
   assert.deepEqual(report,[41,9])
  };

  const baseline=await state();
  await drawer();await service('bestiary');await view('bestiary');await marked('up-group-common');
  await press('up-foe-hound');await fit('common');
  if(!touch){
   await page.keyboard.press('ArrowDown');await marked('up-foe-knight');
   await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowDown');await marked('up-group-elite');
   await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
   await marked('up-foe-mimic')
  }
  await press('up-group-unseen');await press('up-foe-lord');await fit('locked');
  await press('up-mode-zone');await press('up-zone-6');await press('up-foe-alpha');await fit('zone');
  await press('up-mode-kind');await inspect(false);
  await press('up-group-elite');await press('up-foe-mimic');await fit('mimic');
  await back();await returned('bestiary');
  await service('bestiary');await marked('up-group-elite');await marked('up-foe-mimic');
  await back();await returned('bestiary');

  await service('archive');await press('codexSelect-research');await fit('research');
  const studyKeys=()=>box.locator('.up-study [data-do^="up-study-"]').evaluateAll(rows=>rows.map(b=>b.dataset.do.slice(9)));
  assert.deepEqual(await studyKeys(),Object.keys(sample).sort((a,b)=>sample[b]-sample[a]));
  for(const [k,count] of Object.entries(sample)){
   await press('up-study-'+k);await marked('up-study-'+k);
   const effect=(await detail.locator('.up-effect').innerText()).replace(/\s/g,'');
   const amt=count>=30?18:count>=15?12:count>=5?6:0;
   if(amt)assert.ok(effect.includes('+'+amt+'%'),k+' '+effect);
   else assert.doesNotMatch(effect,/\+[1-9]\d*%/);
   const goal=[5,15,30].find(n=>n>count),text=(await detail.innerText()).replace(/\s/g,'');
   assert.ok(text.includes(goal?'再击败'+(goal-count)+'次':'已达最高阶'),k+' '+text)
  }
  await press('up-study-stitch');await press('up-inspect');await view('bestiary');
  await marked('up-foe-stitch');await fit('from-study');await back();await view('archive');
  await marked('codexSelect-research');await marked('up-study-stitch');
  await back();await returned('archive');await hit(page.locator('#u2Services [data-close]'));
  assert.equal(await state(),baseline);
  await reload();await drawer();await service('bestiary');await marked('up-group-common');
  if(!touch)await checkPad(page);
  else await back();
  await returned('bestiary');

  // The defeated list is no longer truncated at twelve. No undiscovered enemy remains.
  await page.evaluate(()=>{
   for(const k of Object.keys(F))if(!Object.hasOwn(constructs,k))bestiary[k]??=1
  });
  const full=await state();
  await service('archive');await press('codexSelect-research');
  const keys=await studyKeys();assert.equal(keys.length,41);assert.equal(new Set(keys).size,41);
  await press('up-study-'+keys.at(-1));await fit('all');
  const scroll=()=>box.locator('.up-list').evaluate(n=>n.scrollTop);
  const top=await scroll();assert.ok(top>0,'did not scroll to last record');
  await press('up-inspect');await marked('up-foe-'+keys.at(-1));await inspect(true);
  await press('up-group-unseen');await fit('complete');await back();await marked('up-study-'+keys.at(-1));
  assert.ok(Math.abs(await scroll()-top)<2,'research list lost position');
  await back();await returned('archive');assert.equal(await state(),full);
  await page.evaluate(()=>{bestiary={}});
  await service('archive');await press('codexSelect-research');await fit('empty');
  assert.deepEqual(await studyKeys(),[]);
  await press('up-inspect');await view('bestiary');await back();await marked('codexSelect-research');

  // Maximum valid counts and long names must stay legible in both lists.
  await page.evaluate(()=>{
   for(const k of Object.keys(F))if(!Object.hasOwn(constructs,k))bestiary[k]=1e9;
   panel('archive')
  });
  await press('up-study-bellKeeper');await fit();
  await press('up-inspect');await marked('up-foe-bellKeeper');await fit();

  // In the field, inspecting a known enemy cannot activate a locked historian.
  await page.evaluate(()=>{
   empty();story.rebuilt.archive=false;bestiary={mimic:30};
   exMapPrepare({form:'river',size:'medium',seed:340629});startExpedition();check(!home,'departure');
   pendingStoryQueue=[];dialogueState=null;pauseView='root';panel('pause')
  });
  const field=await state();
  await press('pview-codex');await press('codexSelect-bestiary');await press('bestiary');
  await press('up-group-elite');await press('up-foe-mimic');await fit('field');
  const effect=await detail.locator('.up-effect').innerText();
  assert.match(effect,/史官.*重建.*生效/);assert.doesNotMatch(effect,/\+18\s*%/);
  await back();await view('pause');assert.equal(await page.evaluate(()=>pauseView),'codex');
  await marked('codexSelect-bestiary');assert.equal(await state(),field);
  assert.deepEqual(unexpected,[]);
  console.log('U2-P',device,'3519 local save, 41 foes, 9 regions, ecology, archive, camp and field OK')
 },{touch,raw})
}

async function checkPad(page){
 const trace=await page.evaluate(()=>{
  const g={index:0,connected:true,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});
  let time=performance.now();gpState.nextProbe=0;pollGamepad(time);
  const result=[];
  for(const key of [3,3,2,4,1,1]){
   for(const down of [true,false]){g.buttons[key].pressed=down;pollGamepad(time+=80)}
   result.push([modal,modal==='bestiary'?el('panel').querySelector('[data-do^="up-group-"][aria-pressed=true]')?.dataset.do:''])
  }
  delete navigator.getGamepads;gpState.nextProbe=0;pollGamepad(time+100);return result
 });
 assert.deepEqual(trace,[
  ['bestiary','up-group-elite'],['bestiary','up-group-boss'],['bestiary','up-group-elite'],
  ['u2Services',''],['bestiary','up-group-elite'],['u2Services','']
 ])
}
