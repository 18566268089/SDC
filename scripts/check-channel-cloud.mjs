// Run from the repository root. All requests, including both cloud providers, stay in this fixture.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:process.env.SDC_BROWSER||'chrome'});
try{
 const page=await browser.newPage(),origin='https://sdc-cloud.invalid',root=resolve('docs'),errors=[];
 const html=readFileSync(resolve(root,'index.html'),'utf8');
 const platform=readFileSync(resolve(root,'platform.js'),'utf8');
 let simulateCloudBeta=false;
 page.setDefaultTimeout(6000);
 page.on('pageerror',e=>errors.push(e.message));
 const requests=[],files=new Map(),repo='18566268089/SDC_backup';
 await page.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin==='https://api.github.com'){
   const prefix='/repos/'+repo;
   if(url.pathname===prefix)return route.fulfill({json:{id:1510582865,full_name:repo,private:true}});
   if(url.pathname===prefix+'/branches/main')return route.fulfill({json:{name:'main'}});
   if(!url.pathname.startsWith(prefix+'/contents/'))return route.abort();
   const path=url.pathname.slice(prefix.length+'/contents/'.length);
   requests.push([req.method(),path]);
   if(req.method()==='PUT'){
    const {content}=req.postDataJSON(),size=Buffer.byteLength(content,'base64');
    files.set(path,{type:'file',encoding:'base64',path,content,size,sha:'a'.repeat(40)});
    return route.fulfill({json:{content:files.get(path)}})
   }
   return files.has(path)?route.fulfill({json:files.get(path)}):route.fulfill({status:404})
  }
  const channel=url.pathname.startsWith('/beta/')?'beta':'stable';
  url.pathname=url.pathname.replace(/^\/beta\//,'/');
  const path=resolve(root,url.pathname.slice(1));
  if(url.origin!==origin||!path.startsWith(root+sep))return route.abort();
  if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html; charset=utf-8',
   body:html.replace(/data-channel="(stable|beta)"/,'data-channel="'+channel+'"')});
  if(url.pathname==='/guard.html')return route.fulfill({contentType:'text/html',body:
   '<html data-channel="beta"><script>if(location.search)window.sdcPlatform={channel:"stable"}</script><script src="cloud.js"></script></html>'});
  if(url.pathname==='/platform.js')return route.fulfill({contentType:'text/javascript',
   body:platform.replace(/const CHANNEL = '(stable|beta)'/,"const CHANNEL = '"+channel+"'")+
    (channel==='beta'&&simulateCloudBeta?'\nwindow.sdcPlatform.localOnly=false;':'')+
    (channel==='beta'?'\nwindow.sdcPlatform.prepareSaves=()=>new Promise(r=>window.diskReady=r);':'')});
  if(url.pathname==='/config.json')return route.fulfill({json:{
   supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',publishableKey:'sb_publishable_fixture'}});
  if(url.pathname==='/supabase-2.121.0.js')return route.fulfill({contentType:'text/javascript',body:`
   window.calls=[];window.sent=[];
   window.supabase={createClient(url,key,{auth}){
    calls.push(auth.storageKey);
    return {
     auth:{getSession:async()=>({data:{session:{user:{id:'fixture'}}}}),onAuthStateChange(){}},
     from(table){
      calls.push(table);
      return {select(){return this},eq(){return this},async maybeSingle(){return window.reply||{data:null}}}
     },
     async rpc(fn,args){
      calls.push([fn,JSON.parse(args.p_payload).channel||'stable']);
      sent.push(JSON.parse(args.p_payload));
      if(window.noGuard)return {error:{code:'PGRST202'}};
      return {data:[{revision:1,updated_at:new Date().toISOString()}]}
     }
    }
   }};
  `});
  return route.fulfill({path})
 });
 const button=name=>page.getByRole('button',{name,exact:true});
 const status=async text=>page.locator('#cloudBody [role=status]').filter({hasText:text}).waitFor();
 const bindings=()=>page.evaluate(()=>[localStorage.getItem('sdc.pages.sync.v1'),localStorage.getItem('sdc.github.sync.v1')]);
 for(const query of ['','?mismatch']){
  await page.goto(origin+'/guard.html'+query);
  assert.equal(await page.evaluate(()=>window.sdcCloud),undefined)
 }
 // Exercise the shipping beta before testing the dormant transports in isolation.
 await page.goto(origin+'/beta/index.html');
 await page.evaluate(()=>window.diskReady());
 await page.waitForFunction(()=>readyToSave);
 assert.deepEqual(await page.evaluate(()=>{
  panel('pause');panel('cloud');panel('github');
  return [sdcPlatform.localOnly,typeof window.sdcCloud,typeof window.calls,modal]
 }),[true,'undefined','undefined','pause']);
 console.log('Shipping beta: disk ready, cloud providers inactive, stale entry points rejected.');
 simulateCloudBeta=true;
 const v30path='saves/github-beta-v30.json';
 let stable,oldField;
 for(const beta of [false,true]){
  const suffix=beta?'.beta':'',table=beta?'sdc_beta_saves':'sdc_saves',fn=beta?'sdc_beta_commit_v31':'sdc_commit';
  const path=beta?'saves/github-beta-v31.json':'saves/github.json';
  requests.length=0;
  await page.goto(origin+(beta?'/beta/':'/')+'index.html');
  if(beta){
   stable=await bindings();
   assert.deepEqual(await page.evaluate(()=>[typeof window.sdcCloud,typeof window.calls]),['undefined','undefined']);
   await page.evaluate(()=>window.diskReady());
   await page.waitForFunction(()=>!!window.sdcCloud)
  }
  await page.evaluate(()=>panel('cloud'));
  await button('使用本机进度').waitFor();
  if(beta){
   await page.evaluate(async()=>{
    window.reply={error:{code:'PGRST205'}};
    await sdcCloud.check()
   });
   await status('测试版邮箱云存档尚未启用');
   await page.evaluate(async()=>{
    window.reply={data:{payload:localStorage.getItem('emberWatch.camp.v22')}};
    await sdcCloud.check()
   });
   await status('已暂停同步');
   assert.equal(await button('读取云端').count(),0);
   await page.evaluate(async()=>{window.reply=null;await sdcCloud.check()})
  }
  await button('使用本机进度').click();
  await button('确认上传').click();
  await status('已同步');
  assert.deepEqual(await page.evaluate(()=>calls),['sdc.pages.auth.v1'+suffix,table,
   ...(beta?[table,table,table]:[]),[fn,beta?'beta':'stable']]);
  assert.equal(await page.evaluate(s=>JSON.parse(localStorage.getItem('sdc.pages.sync.v1'+s)).revision,suffix),1);
  if(beta){
   // v30 has the same money units as v31. A newer revision must still require a choice.
   await page.evaluate(async()=>{
    const old=JSON.parse(localStorage.getItem(SAVE_KEY));
    old.version=30;delete old.exProfile.priest;old.chronicle.runs=22;
    window.reply={data:{revision:2,payload:JSON.stringify(old),updated_at:new Date().toISOString()}};
    await sdcCloud.check()
   });
   await status('存档版本不同');
   assert.equal(await page.evaluate(()=>chronicle.runs),0);
   // An older cloud record with a higher revision must not replace migrated balances.
   await page.evaluate(async raw=>{
    const old=JSON.parse(raw);
    old.channel='beta';old.chronicle.runs=23;
    window.reply={data:{revision:2,payload:JSON.stringify(old),updated_at:new Date().toISOString()}};
    await sdcCloud.check()
   },Buffer.from(files.get('saves/github.json').content,'base64').toString());
   await status('经济版本不同');
   assert.equal(await page.evaluate(()=>chronicle.runs),0);
   await button('读取云端').click();await button('确认读取').click();
   assert.deepEqual(await page.evaluate(()=>[chronicle.runs,p.gold,JSON.parse(localStorage.getItem('sdc.pages.sync.v1.beta')).dirty]),[23,120000,true]);
   await page.evaluate(async()=>{window.noGuard=true;panel('cloud');await sdcCloud.check()});
   await status('自动写入已暂停');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).chronicle.runs),23);
   assert.deepEqual(await page.evaluate(()=>calls.filter(Array.isArray)),[[fn,'beta'],[fn,'beta']]);
   assert.deepEqual(await page.evaluate(()=>sent.map(s=>[s.version,s.economyVersion,s.exProfile.priest])),[[31,1,[]],[31,1,[]]]);
  }
  await page.evaluate(()=>panel('github'));
  await page.locator('#githubCredential').fill('fixture-only');
  assert.deepEqual(requests,[]);
  await page.getByLabel('记住令牌并自动连接').check();
  await button('连接仓库').click();
  await button('上传本机进度').click();
  await button('确认上传').click();
  await status('已上传到 GitHub');
  const reads=beta?[['GET',path],['GET',v30path],['GET','saves/github-beta.json']]:[['GET',path]];
  assert.deepEqual(requests,[...reads,...reads,['PUT',path]]);
  assert.equal(JSON.parse(Buffer.from(files.get(path).content,'base64')).channel,beta?'beta':undefined);
  assert.ok(await page.evaluate(s=>localStorage.getItem('sdc.github.sync.v1'+s),suffix));
  if(!beta){
   oldField=await page.evaluate(()=>{
    leavePanel();pendingStoryQueue=[];dialogueState=null;
    exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
    return JSON.stringify({...snapshot(),channel:'beta'})
   });
   assert.equal(JSON.parse(oldField).home,false);
  }
  else{
   assert.deepEqual(await bindings(),stable);
   // The old GitHub location is read-only. Upgrading it must create a separate file.
   const legacy='saves/github-beta.json',source=files.get('saves/github.json');
   const older={...JSON.parse(Buffer.from(source.content,'base64')),channel:'beta'};
   older.chronicle.runs=35;
   const body=JSON.stringify(older),content=Buffer.from(body).toString('base64');
   files.set(legacy,{...source,path:legacy,size:Buffer.byteLength(body),content,sha:'b'.repeat(40)});
   files.delete(path);
   await button('刷新').click();await status('已连接');
   await button('读取 GitHub').click();await button('确认读取').click();
   await page.waitForFunction(()=>chronicle.runs===35&&modal!=='import');
   await page.evaluate(()=>panel('github'));
   await status('已连接');
   assert.deepEqual(await page.evaluate(()=>[chronicle.runs,p.gold,JSON.parse(localStorage.getItem(SAVE_KEY)).version]),[35,120000,31]);
   await button('上传本机进度').click();await button('确认上传').click();await status('已上传到 GitHub');
   assert.equal(files.get(legacy).content,content);
   assert(!requests.some(([op,p])=>op==='PUT'&&p===legacy));
   assert.equal(JSON.parse(Buffer.from(files.get(path).content,'base64')).economyVersion,1);
   // v30 takes precedence over v29. Neither historical file may be rewritten.
   const c3=JSON.parse(Buffer.from(files.get(path).content,'base64'));
   assert.equal(c3.version,31);
   c3.version=30;delete c3.exProfile.priest;c3.chronicle.runs=42;
   const raw=JSON.stringify(c3),encoded=Buffer.from(raw).toString('base64');
   files.set(v30path,{...source,path:v30path,size:Buffer.byteLength(raw),content:encoded,sha:'c'.repeat(40)});
   files.delete(path);
   await button('刷新').click();await status('已连接');
   assert.deepEqual(requests.slice(-2),[['GET',path],['GET',v30path]]);
   await button('读取 GitHub').click();await button('确认读取').click();
   await page.waitForFunction(()=>chronicle.runs===42&&modal!=='import');
   assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY+'.beforeEconomy.import')),raw);
   assert.deepEqual(await page.evaluate(()=>[p.gold,snapshot().version,exProfile.priest]),[120000,31,[]]);
   const held=await page.evaluate(()=>{
    leavePanel();pendingStoryQueue=[];dialogueState=null;
    exMapPrepare({size:'small',form:'river',seed:340629});startExpedition();
    p.hp=0;endRun(false);leavePanel();panel('github');
    return exProfile.priest
   });
   assert.ok(held.length>0);
   await status('已连接');
   await button('上传本机进度').click();await button('确认上传').click();await status('已上传到 GitHub');
   assert.equal(files.get(v30path).content,encoded);
   assert(!requests.some(([op,p])=>op==='PUT'&&p!==path));
   assert.deepEqual(JSON.parse(Buffer.from(files.get(path).content,'base64')).exProfile.priest,held);
   await button('读取 GitHub').click();await button('确认读取').click();
   await page.waitForFunction(()=>modal!=='github'&&modal!=='import');
   assert.deepEqual(await page.evaluate(()=>exProfile.priest),held);
   await page.evaluate(()=>panel('github'));await status('已连接');
   const savedCurrent={...files.get(path)};
   files.get(path).content=encoded;files.get(path).size=Buffer.byteLength(raw);
   await button('刷新').click();await status('已停止覆盖');
   assert.equal(requests.at(-1)[1],path);
   files.get(path).content=files.get('saves/github.json').content;
   files.get(path).size=files.get('saves/github.json').size;
   await button('刷新').click();
   await status('已停止覆盖');
   assert.equal(await button('读取 GitHub').count(),0);
   // Loading an old trip is allowed. Neither provider may write that trip
   // over a newer save, even if the user explicitly attempts an upload.
   files.set(path,savedCurrent);
   await page.evaluate(async payload=>{
    window.noGuard=false;
    window.reply={data:{revision:4,payload,updated_at:new Date().toISOString()}};
    panel('cloud');await sdcCloud.check()
   },oldField);
   await button('读取云端').click();await button('确认读取').click();
   await page.waitForFunction(()=>!home&&modal!=='import');
   assert.deepEqual(await page.evaluate(()=>[snapshot().version,snapshot().economyVersion]),[30,0]);
   await page.evaluate(async()=>{panel('cloud');await sdcCloud.check()});
   await status('本局沿用旧版存档');
   assert.equal(await page.evaluate(()=>sent.length),2);
   await page.evaluate(()=>panel('github'));await status('已连接');
   await button('上传本机进度').click();await button('确认上传').click();await status('本局沿用旧版存档');
   assert.equal(files.get(path).content,savedCurrent.content);
   assert.deepEqual(await bindings(),stable);
   console.log('Beta v31: delayed startup, v30/29 fallback, read-only historical files, missing v31 RPC, old-trip write blocking, held items round-tripped:',held.map(q=>[q.item.id,q.fee]))
  }
 }
 assert.deepEqual(errors,[]);
 console.log('OK: separate same-origin auth, credentials, sync settings, Supabase and GitHub saves. Missing beta table and mismatched saves rejected.')
}finally{await browser.close()}
