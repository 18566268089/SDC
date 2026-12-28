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
   body:platform.replace(/const CHANNEL = '(stable|beta)'/,"const CHANNEL = '"+channel+"'")});
  if(url.pathname==='/config.json')return route.fulfill({json:{
   supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',publishableKey:'sb_publishable_fixture'}});
  if(url.pathname==='/supabase-2.121.0.js')return route.fulfill({contentType:'text/javascript',body:`
   window.calls=[];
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
 let stable;
 for(const beta of [false,true]){
  const suffix=beta?'.beta':'',table=beta?'sdc_beta_saves':'sdc_saves',fn=beta?'sdc_beta_commit_v30':'sdc_commit';
  const path=beta?'saves/github-beta-v30.json':'saves/github.json';
  requests.length=0;
  await page.goto(origin+(beta?'/beta/':'/')+'index.html');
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
   // An older cloud record with a higher revision must not replace migrated balances.
   await page.evaluate(async()=>{
    const old=JSON.parse(localStorage.getItem('emberWatch.camp.v22'));
    old.channel='beta';old.chronicle.runs=23;
    window.reply={data:{revision:2,payload:JSON.stringify(old),updated_at:new Date().toISOString()}};
    await sdcCloud.check()
   });
   await status('经济版本不同');
   assert.equal(await page.evaluate(()=>chronicle.runs),0);
   await button('读取云端').click();await button('确认读取').click();
   assert.deepEqual(await page.evaluate(()=>[chronicle.runs,p.gold,JSON.parse(localStorage.getItem('sdc.pages.sync.v1.beta')).dirty]),[23,120000,true]);
   await page.evaluate(async()=>{window.noGuard=true;panel('cloud');await sdcCloud.check()});
   await status('自动写入已暂停');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY)).chronicle.runs),23)
  }
  await page.evaluate(()=>panel('github'));
  await page.locator('#githubCredential').fill('fixture-only');
  assert.deepEqual(requests,[]);
  await page.getByLabel('记住令牌并自动连接').check();
  await button('连接仓库').click();
  await button('上传本机进度').click();
  await button('确认上传').click();
  await status('已上传到 GitHub');
  const reads=beta?[['GET',path],['GET','saves/github-beta.json']]:[['GET',path]];
  assert.deepEqual(requests,[...reads,...reads,['PUT',path]]);
  assert.equal(JSON.parse(Buffer.from(files.get(path).content,'base64')).channel,beta?'beta':undefined);
  assert.ok(await page.evaluate(s=>localStorage.getItem('sdc.github.sync.v1'+s),suffix));
  if(!beta)stable=await bindings();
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
   assert.deepEqual(await page.evaluate(()=>[chronicle.runs,p.gold,JSON.parse(localStorage.getItem(SAVE_KEY)).version]),[35,120000,30]);
   await button('上传本机进度').click();await button('确认上传').click();await status('已上传到 GitHub');
   assert.equal(files.get(legacy).content,content);
   assert(!requests.some(([op,p])=>op==='PUT'&&p===legacy));
   assert.equal(JSON.parse(Buffer.from(files.get(path).content,'base64')).economyVersion,1);
   files.get(path).content=files.get('saves/github.json').content;
   files.get(path).size=files.get('saves/github.json').size;
   await button('刷新').click();
   await status('已停止覆盖');
   assert.equal(await button('读取 GitHub').count(),0)
  }
 }
 assert.deepEqual(errors,[]);
 console.log('OK: separate same-origin auth, credentials, sync settings, Supabase and GitHub saves. Missing beta table and mismatched saves rejected.')
}finally{await browser.close()}
