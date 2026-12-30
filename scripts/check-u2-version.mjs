// U2-L · Real beta HTML, menus, file picker and save codec, temporary browser
// storage. Native checks and downloads stop at the simulated platform bridge.
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,sep,join} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=resolve('docs'),base='https://sdc-version.invalid/SDC/beta/';
const {version,build,time}=JSON.parse(await readFile(join(root,'version.json'),'utf8'));
const out=process.argv.find(s=>s.startsWith('--capture='))?.slice(10);
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'msedge',headless:true});
try{
 for(const [env,width,height] of [['web',1280,720],['electron',1280,720],['android',844,390],['small',667,320]]){
  const touch=width<1000,native=env==='electron'||env==='android';
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,acceptDownloads:true,serviceWorkers:'block'});
  const blocked=[],errors=[];
  await ctx.route('**/*',r=>{
   const req=r.request(),url=new URL(req.url()),name=decodeURIComponent(url.pathname.slice('/SDC/beta/'.length))||'index.html';
   const path=resolve(root,name);
   if(!url.href.startsWith(base)||req.method()!=='GET'||!path.startsWith(root+sep)||name==='config.json'||/^supabase/i.test(name)){
    blocked.push(url.pathname);return r.abort()
   }
   return r.fulfill({path})
  });
  await ctx.routeWebSocket('**/*',ws=>{blocked.push('websocket');ws.close()});
  const page=await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({env,local})=>{
   if(!sessionStorage.getItem('seeded')){
    sessionStorage.setItem('seeded','yes');
    localStorage.setItem('emberWatch.camp.v22','stable sentinel');
    localStorage.setItem('sdc.github.sync.v1.beta','association sentinel')
   }
   if(!['android','electron'].includes(env))return;
   const m=window.updaterMock={phase:'current',checks:[],applies:[],reloads:0};
   const check=baseUrl=>{
    m.checks.push(baseUrl);
    if(m.phase==='failed')return new Promise(resolve=>{
     m.resume=()=>{m.resume=null;resolve({ok:false,error:'网络不可用，请稍后重试'})}
    });
    const newer=m.phase==='new';
    return {ok:true,hasUpdate:newer,downloadBytes:122880,remote:{
     channel:'beta',baseUrl,build:newer?9988:local.build,version:newer?'0.35.0-beta.88':local.version,
     time:'2026-12-30T02:30:00Z',notes:'调整存档管理与版本信息显示。',files:['index.html','platform.js','cloud.js'].map(path=>({path}))
    }}
   };
   const apply=url=>new Promise(resolve=>{
    m.applies.push(url);
    m.finish=ok=>{m.finish=null;resolve(ok?{ok:true,version:'0.35.0-beta.88'}:{ok:false,error:'下载校验失败，已保留当前版本'})}
   });
   const reloadApp=()=>m.reloads++;
   if(env==='electron')window.sdcDesktop={getVersionSync:()=>local,checkUpdate:check,applyUpdate:apply,reloadApp,onUpdateProgress:fn=>m.progress=fn};
   else{
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};
    window.sdcAndroidUpdater={getVersionSync:()=>JSON.stringify(local),reloadApp,
     checkUpdateAsync:(id,url)=>Promise.resolve(check(url)).then(result=>sdcPlatform._resolveAndroid(id,result)),
     applyUpdateAsync:(id,url)=>apply(url).then(result=>sdcPlatform._resolveAndroid(id,result))};
    m.progress=p=>sdcPlatform._onAndroidProgress(p)
   }
  },{env,local:{version,build,time,source:'hot',notes:'本地安装记录'}});
  const box=page.locator('#panel');
  const button=cmd=>box.locator('[data-do="'+cmd+'"]:visible');
  const press=async cmd=>{const btn=button(cmd);await (touch?btn.tap():btn.click())};
  const focus=()=>page.evaluate(()=>document.activeElement?.dataset.do||gpState.focusEl?.dataset.do);
  const slot=()=>page.evaluate(()=>[chronicle.runs,localStorage.getItem(SAVE_KEY),localStorage.getItem(BACKUP_KEY)]);
  const mode=async k=>assert.equal(await page.evaluate(()=>modal),k);
  const state=status=>page.waitForFunction(s=>updateState.status===s,status);
  const shot=async name=>{
   const issues=await box.evaluate(root=>{
    const bad=[],r=root.getBoundingClientRect();
    if(modal!=='pause'&&!root.classList.contains('ul'))bad.push('old panel');
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('viewport');
    if(/NaN|undefined|\[object Object\]/.test(root.innerText))bad.push('invalid text');
    if(root.scrollHeight>root.clientHeight+2)bad.push('whole panel scroll');
    if(document.querySelector('[data-do=cloud],[data-do=github],#cloudBody'))bad.push('cloud exposed');
    for(const n of [root,...root.querySelectorAll('nav,header,footer,section,button')]){
     if(!n.clientWidth)continue;
     if(n.scrollWidth>n.clientWidth+2)bad.push(['width',n.dataset.do||n.className]);
     if(!n.matches('button:enabled'))continue;
     const b=n.getBoundingClientRect(),x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;
     let clipped=false;
     for(let p=n.parentElement;p&&p!==root;p=p.parentElement){
      const a=p.getBoundingClientRect();
      if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&(y<a.top||y>a.bottom)){clipped=true;break}
     }
     if(!clipped&&!n.contains(document.elementFromPoint(x,y)))bad.push(['covered',n.dataset.do])
    }
    return bad
   });
   if(out)await page.screenshot({path:join(out,env+'-version-'+name+'.png'),animations:'disabled'});
   assert.deepEqual(issues,[],env+' '+name+' '+JSON.stringify(issues))
  };
  await page.goto(base);
  await page.waitForFunction(()=>typeof readyToSave==='boolean'&&readyToSave&&p);
  const settings=async()=>{
   await page.evaluate(()=>{pendingStoryQueue=[];dialogueState=null;pauseView='root';panel('pause')});
   await press('pview-settings')
  };
  await page.evaluate(()=>{chronicle.runs=17;if(!saveGame())throw Error(saveError)});
  await settings();await press('uk-storage');await shot('storage');
  assert.match(await box.locator('#ulLocal').innerText(),/骑士.*余烬营地/);
  assert.match(await box.innerText(),/测试版仅本地存档/);
  const file=async buffer=>{
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),press('import')]);
   await picker.setFiles({name:'camp.json',mimeType:'application/json',buffer})
  };
  if(env!=='electron'){
   const original=await slot();
   const [download]=await Promise.all([page.waitForEvent('download'),press('export')]);
   const raw=await readFile(await download.path()),data=JSON.parse(raw);
   assert.equal(data.game,'ember-watch-beta');assert.equal(data.channel,'beta');assert.equal(data.chronicle.runs,17);
   assert.deepEqual(await slot(),original);
   await file(Buffer.from('{"bad":true}'));
   await page.waitForFunction(()=>!readingFile&&el('archiveMessage')?.textContent.includes('未修改'));
   await mode('pause');assert.deepEqual(await slot(),original);
   await page.evaluate(()=>{chronicle.runs=26;if(!insert(loot('ring'))||!saveGame())throw Error('prepare replacement')});
   const current=await slot();
   const compare=async(backup=false)=>{
    const columns=await box.locator('.ul-compare article').allInnerTexts();
    assert.equal(columns.length,2);
    assert.match(columns[0],/本机进度/);
    assert.match(columns[1],backup?/本地备份/:/导入文件/);
    const n=data.hero.bag.length;
    assert.deepEqual(columns.map(t=>Number(t.match(/行囊物品\s*(\d+)\s*组/)?.[1])),backup?[n,n+1]:[n+1,n])
   };
   await file(raw);await button('applysave').waitFor();await mode('import');await shot('compare');
   await compare();
   assert.match(await box.innerText(),/备份/);assert.equal(await focus(),'pause');
   await page.keyboard.press('Escape');await mode('pause');assert.deepEqual(await slot(),current);
   await file(raw);await button('applysave').waitFor();await press('applysave');
   const [after,,backup]=await slot();assert.equal(after,17);assert.equal(JSON.parse(backup).chronicle.runs,26);
   await settings();await press('uk-storage');await press('undo');await mode('import');await shot('backup');
   await compare(true);
   assert.match(await box.innerText(),/备份/);assert.equal(await focus(),'pause');
   const beforeCancel=await slot();await press('pause');await mode('pause');assert.deepEqual(await slot(),beforeCancel);
   await press('confirm');await shot('reset');assert.equal(await focus(),'pause');
   await press('pause');await mode('pause');assert.deepEqual(await slot(),beforeCancel)
  }
  await press('checkupdate');await mode('update');
  if(native)await state('done');
  await shot('current');
  assert.equal(await focus(),'ul-current');
  assert.equal(await button('updCheck').count(),Number(native));
  assert.equal(await button('updReload').count(),Number(!native));
  assert.match(await box.innerText(),/测试版/);
  const unchanged=await slot();
  if(env==='web'){
   await page.keyboard.press('ArrowDown');assert.equal(await focus(),'ul-history');
   await page.keyboard.press('Enter')
  }else await press('ul-history');
  await shot('history');assert.equal(await focus(),'ul-history');
  if(native)assert.match(await box.innerText(),/本地安装记录/);
  else{
   const entry=await page.evaluate(()=>{
    const {version,build}=sdcPlatform.getVersionInfo();
    return sdcPlatform.getReleaseLog().find(r=>r.version===version&&r.build===build)
   });
   if(entry?.notes)assert.ok((await box.textContent()).includes(entry.notes))
  }
  await press('ul-current');
  await page.evaluate(()=>{home=false;panel('update')});
  await shot('blocked');assert.ok(await button('updSwitch').isDisabled());
  assert.match(await box.innerText(),/回到营地/);
  await page.evaluate(()=>{home=true;panel('update')});
  await press('updSwitch');await shot('switch');assert.equal(await focus(),'updCancel');
  assert.match(await box.innerText(),/正式版/);
  await page.keyboard.press('Escape');await mode('update');assert.equal(await button('updConfirm').count(),0);
  await press('updSwitch');await press('updCancel');assert.deepEqual(await slot(),unchanged);
  if(env==='web'){
   await page.evaluate(()=>{
    const g={connected:true,index:0,buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[g]});gpState.nextProbe=0;
    window.padPress=i=>{
     g.buttons[i].pressed=true;pollGamepad(performance.now());
     g.buttons[i].pressed=false;pollGamepad(performance.now())
    };
    pollGamepad(performance.now())
   });
   const pad=i=>page.evaluate(i=>padPress(i),i);
   await press('ul-current');
   for(let i=0;i<5&&await focus()!=='updSwitch';i++)await pad(13);
   assert.equal(await focus(),'updSwitch');await pad(0);assert.equal(await focus(),'updCancel');
   await pad(1);await mode('update');assert.equal(await button('updConfirm').count(),0);
   await pad(1);await mode('pause');assert.equal(await page.evaluate(()=>pauseView),'settings');
   assert.deepEqual(await slot(),unchanged)
  }
  if(native){
   await page.evaluate(()=>updaterMock.phase='failed');await press('updCheck');await state('checking');
   await page.waitForFunction(()=>!!updaterMock.resume);
   await shot('checking');
   for(const cmd of ['updCheck','updApply','updSwitch']){
    const c=button(cmd);if(await c.count())assert.ok(await c.isDisabled(),cmd+' must be blocked during the check')
   }
   await page.evaluate(()=>updaterMock.resume());await state('error');await shot('failed');
   assert.match(await box.innerText(),/网络不可用/);
   await page.evaluate(()=>updaterMock.phase='new');await press('updCheck');await state('done');await shot('available');
   assert.match(await box.innerText(),/0\.35\.0-beta\.88/);
   assert.equal(await page.evaluate(()=>updaterMock.applies.length),0);
   for(const ok of [false,true]){
    await press('updApply');await state('downloading');
    await page.waitForFunction(()=>!!updaterMock.finish);
    await page.evaluate(()=>updaterMock.progress({step:2,total:5,file:'assets/gate/abyss.webp'}));
    await shot(ok?'progress':'downloading');
    assert.deepEqual(await box.locator('progress').evaluate(n=>[n.value,n.max]),[2,5]);
    assert.match(await box.innerText(),/assets\/gate\/abyss\.webp/);
    await page.keyboard.press('Escape');await mode('update');
    for(const cmd of ['updApply','updSwitch','updCheck','pause']){
     const c=button(cmd);if(await c.count())assert.ok(await c.isDisabled(),cmd+' must be blocked')
    }
    await page.evaluate(ok=>updaterMock.finish(ok),ok);
    await state(ok?'applied':'error');await shot(ok?'applied':'rejected');
    if(!ok){assert.match(await box.innerText(),/校验失败/);await press('updCheck');await state('done')}
   }
   await press('updReload');
   const flow=await page.evaluate(()=>[updaterMock.applies.length,updaterMock.reloads,[...new Set([...updaterMock.checks,...updaterMock.applies])]]);
   assert.deepEqual(flow,[2,1,['https://18566268089.github.io/SDC/beta/']])
  }
  assert.deepEqual(await page.evaluate(()=>[LOCAL_ONLY_SAVES,typeof window.sdcCloud,localStorage.getItem('emberWatch.camp.v22'),localStorage.getItem('sdc.github.sync.v1.beta')]),[true,'undefined','stable sentinel','association sentinel']);
  assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);
  await ctx.close();
  console.log('U2-L',env,width+'x'+height,{localOnly:true,compare:env!=='electron',switchCancelled:true,controller:env==='web',mockDownloadRetry:native})
 }
}finally{await browser.close()}
