// SDC v0.11 · Local-first saves. Only the game's snapshot goes over the wire.
(() => {
 'use strict';
 const LINK = 'sdc.pages.sync.v1', AUTH = 'sdc.pages.auth.v1';
 const base = new URL('.',location.href);
 let client, user, remote, linked, pending, lastState, timer, interval=60000;
 let checkAgain=false, blocked=false, busy=false, configReady=false, loaded=false, conflict=false, confirm='', opening=true;
 let message='正在检查云存档配置…', warn=false;
 const rawSave=()=>localStorage.getItem(SAVE_KEY);
 const stateOf = data => JSON.stringify({...data,time:0,t:0});
 const current=()=>user && linked?.user===user.id && readyToSave && !blocked;
 const onCloud=()=>modal==='cloud' && el('cloudBody');
 function persist(){
  if(linked)localStorage.setItem(LINK,JSON.stringify(linked));else localStorage.removeItem(LINK);
 }
 function detach(){
  linked=null;pending=null;confirm='';conflict=false;clearTimeout(timer);timer=null;
  try{persist()}catch{blocked=true}
  draw()
 }
 function stale(){
  blocked=true;clearTimeout(timer);say('另一标签页已修改游戏，请刷新后继续。',true)
 }
 function say(text,error=false){message=text;warn=error;draw()}
 function button(label,id,primary=false){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.className='btn'+(primary?' go':'');
  b.disabled=busy;b.addEventListener('click',()=>command(id));return b
 }
 function actions(box,...buttons){
  const row=document.createElement('div');row.className='choices';row.append(...buttons);box.append(row)
 }
 function text(box,label,cls=''){
  const line=document.createElement('p');line.className=cls;line.textContent=label;box.append(line);return line
 }
 const date=ms=>new Date(ms).toLocaleString('zh-CN',{hour12:false});
 function summary(box,title,data,at,rev){
  const row=document.createElement('div');row.className='cloudSlot';
  const strong=document.createElement('strong');strong.textContent=title;row.append(strong);box.append(row);
  if(!data){row.append('暂无存档');return}
  row.append((data.home?'余烬营地':'远征中')+'　·　第 '+data.cycle+' 夜　·　击杀 '+data.kills+'　·　仓库 '+data.vault.items.length+' 组　·　金币 '+data.hero.bag.filter(o=>o.kind==='currency').reduce((n,o)=>n+o.count,0));
  text(row,(at?date(at):'当前进度')+(rev?'　·　版本 '+rev:''),'quiet')
 }
 function draw(){
  const entry=document.querySelector('.saveLine [data-do=cloud]');
  if(entry){
   entry.textContent=conflict?'存档有冲突':current()&&linked.dirty?'云存档 · 待同步':'云存档';
   entry.classList.toggle('warn',conflict)
  }
  const box=onCloud();if(!box)return;
  box.replaceChildren();
  if(user)text(box,'已登录　'+user.email,'quiet');
  const status=text(box,busy?'正在处理，请稍候…':message,warn?'alert':'notice');
  status.setAttribute('role','status');
  if(!client){
   text(box,'游戏会继续保存在本机。跨设备游玩可先从暂停菜单导出 JSON 文件，再在另一台设备上导入。','quiet');
   actions(box,button('重新检查','retry'),button('返回暂停菜单','back'));return
  }
  if(!user){
   const form=document.createElement('form');
   form.innerHTML='<input type="email" name="email" autocomplete="email" placeholder="邮箱" aria-label="邮箱" maxlength="254" required><input type="password" name="password" autocomplete="current-password" placeholder="密码" aria-label="密码" maxlength="128" required>';
   const login=button('登录','login',true),signup=button('注册','signup');
   form.addEventListener('submit',e=>{e.preventDefault();command('login')});
   form.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
   actions(form,login,signup,button('返回','back'));box.append(form);
   text(box,'目前仅支持项目团队邮箱注册。请使用独立的游戏密码（至少 8 位）。其他玩家可使用暂停菜单里的导入和导出。','quiet');
   text(box,'首次登录请先核对进度。启用同步后，存档将保存到 Supabase，由维护者的私有仓库定期备份。存档不含账号密码。','quiet');
   return
  }
  const safe=!blocked&&readyToSave;
  if(safe)summary(box,'本机',snapshot(),saveTime);
  if(loaded)summary(box,'云端',remote?.data,remote?.updated_at,remote?.revision);
  if(confirm){
   const up=confirm==='up';
   text(box,up?(remote?'确认使用本机进度覆盖云端？旧云档将被替换。':'确认将本机进度上传至该账号？'):'确认使用云端进度替换本机？当前进度会在本机保留一份备份。','alert');
   actions(box,button('确认'+(up?'上传':'读取'),'accept',true),button('取消','cancel'));return
  }
  let choices=[];
  if(safe&&loaded){
   choices.push(button(current()&&!conflict?'立即同步':'使用本机进度','up',true));
   if(remote)choices.push(button('读取云端','down'));
  }
  choices.push(button('刷新','refresh'),button('退出账号','logout'),button('返回','back'));actions(box,...choices);
  text(box,'同步开启后，每 '+interval/1000+' 秒检查一次进度。离线时保留本地存档。换设备前建议点击「立即同步」。退出账号会保留本机进度。','quiet')
 }
 function queue(delay=interval){
  if(timer||!current()||conflict||!loaded)return;
  timer=setTimeout(()=>{timer=null;check(false)},delay)
 }
 function saved(data){
  try{
   if(blocked||!linked)return;
   const state=stateOf(data);
   if(state!==lastState)linked.dirty=true;
   lastState=state;linked.time=data.time;persist();
   if(linked.dirty)queue()
  }catch{stale()}
 }
 const requireSafe=()=>{if(!readyToSave||blocked)throw Error('storage')};
 function bind(revision,dirty=false){
  requireSafe();const data=JSON.parse(rawSave());lastState=stateOf(data);
  linked={user:user.id,revision,dirty,time:data.time};persist();pending=null;conflict=false;
  clearTimeout(timer);timer=null;draw()
 }
 async function read(){
  const {data,error}=await client.from('sdc_saves').select('revision,updated_at,request_id,payload').eq('user_id',user.id).maybeSingle();
  if(error)throw error;
  if(data){
   try{data.data=decodeProgress(data.payload)}catch{throw Error('invalid-cloud')}
  }
  return data
 }
 function apply(row,automatic=false){
  requireSafe();
  if(!row||(!automatic&&!onCloud()))return;
  const copy=decodeProgress(row.payload);
  incoming=copy;saveSource='cloud';modal='import';installSave();
  if(incoming||!readyToSave){if(modal==='import')panel('pause');throw Error('storage')}
  bind(row.revision);message='已载入云端进度，旧进度已在本机备份。';warn=false;
  if(home)toast('已读取云端进度 · 本机旧档已备份',3);
  else if(modal==='pause')archiveMessage(message)
 }
 async function upload(expected){
  requireSafe();
  const raw=rawSave();decodeProgress(raw);
  if(new Blob([raw]).size>MAX_SAVE_BYTES)throw Error('size');
  const state=stateOf(JSON.parse(raw)),request=crypto.randomUUID();
  pending={request,state,expected};
  const {data,error}=await client.rpc('sdc_commit',{p_expected:expected,p_request:request,p_payload:raw});
  if(error)throw error;
  requireSafe();
  if(!pending||pending.request!==request)return;
  if(!data?.length){
   pending=null;remote=await read();loaded=true;conflict=true;
   say('另一设备已经保存。请比较两份进度后选择保留哪份。',true);return
  }
  remote={...data[0],payload:raw,request_id:request,data:JSON.parse(raw)};loaded=true;
  bind(remote.revision,stateOf(JSON.parse(rawSave()))!==state);
  say(linked.dirty?'本机有更新，稍后自动同步。':'已同步　'+date(remote.updated_at))
 }
 async function reconcile(manual){
  if(!user||blocked||!readyToSave)return;
  if(!navigator.onLine){say('当前离线，进度保留在本机。联网后重试。',true);return}
  if(!manual&&loaded&&current()&&linked.dirty&&!conflict&&!pending){
   await upload(linked.revision);return
  }
  const row=await read();requireSafe();remote=row;loaded=true;
  if(pending&&row?.request_id===pending.request){
   bind(row.revision,pending.state!==stateOf(JSON.parse(rawSave())))
  }
  pending=null;
  if(!current()){
   conflict=!!row;
   say(row?'请比较本机与云端存档，选择要继续的进度。':'云端暂无存档，确认上传后将开启自动同步。');return
  }
  if(row?.revision!==linked.revision){
   if(row&&!linked.dirty&&(onCloud()||(!modal&&phase==='ready')||modal==='pause')){
    if(!onCloud()&&!manual&&!opening){conflict=true;say('云端有新进度。请在云存档中选择。',true);return}
    apply(row,true);return
   }
   conflict=true;say('云端版本已变化，自动上传已暂停。请选择要保留的进度。',true);return
  }
  conflict=false;
  if(linked.dirty)await upload(linked.revision);else say('已同步　'+date(row.updated_at))
 }
 function problem(e){
  const byCode={
   invalid_credentials:'邮箱或密码错误。',email_not_confirmed:'请先打开邮箱确认注册，再回来登录。',
   email_address_not_authorized:'目前仅支持项目团队邮箱注册，可继续使用本机存档。',weak_password:'密码强度不足，请使用更长的密码。',over_email_send_rate_limit:'邮件发送过于频繁，请稍后再试。',
   user_already_exists:'该邮箱已注册，请登录。',signup_disabled:'此项目暂未开放注册。',
   '42501':'当前账号没有存档访问权限。',PGRST202:'云存档数据库尚未初始化。',PGRST205:'云存档数据库尚未初始化。'
  };
  const byMessage={storage:'本机存储异常或已被另一标签页更新，请刷新。',size:'当前存档过大，已保留本机进度。','invalid-cloud':'云端文件损坏或版本过高，已暂停同步。'};
  if(e.message==='invalid-cloud'){conflict=true;loaded=false}
  say(byMessage[e.message]||byCode[e.code]||(/email address not authorized/i.test(e.message)?byCode.email_address_not_authorized:'')||(e.status===429?'请求较频繁，请稍后重试。':'云端暂时不可用，本机进度已保留。请检查网络或重新登录。'),true)
 }
 async function job(work){
  if(busy||blocked)return;
  busy=true;draw();
  try{await work()}catch(e){problem(e)}
  finally{
   busy=false;draw();if(current()&&linked.dirty)queue();
   if(checkAgain){checkAgain=false;queueMicrotask(()=>check(false))}
  }
 }
 function check(manual=true){
  if(!client||!user||confirm||conflict&&!manual||!manual&&!current())return;
  return job(()=>reconcile(manual))
 }
 async function command(id){
  if(id==='back'){confirm='';panel('pause');return}
  if(id==='retry'){location.reload();return}
  if(busy||blocked)return;
  if(id==='refresh'){await check();return}
  if(id==='cancel'){confirm='';draw();return}
  if(id==='logout'){
   await job(async()=>{
    const {error}=await client.auth.signOut({scope:'local'});
    if(error)throw error;user=null;remote=null;loaded=false;detach();say('已退出账号，进度仍保存在本机。')
   });return
  }
  if(id==='login'||id==='signup'){
   const form=onCloud().querySelector('form');
   if(!form?.reportValidity())return;
   const args={email:form.elements.email.value.trim(),password:form.elements.password.value};
   if(id==='signup'&&args.password.length<8){const notice=onCloud().querySelector('[role=status]');notice.textContent='请设置至少 8 位密码。';notice.className='alert';return}
   form.reset();
   await job(async()=>{
    const {data,error}=id==='login'?await client.auth.signInWithPassword(args):
      await client.auth.signUp({...args,options:{emailRedirectTo:base.href}});
    if(error)throw error;
    if(!data.session){say('请查看邮箱，确认注册后回到本页登录。');return}
    user=data.session.user;
    if(linked&&linked.user!==user.id)detach();
    await reconcile(true)
   });return
  }
  if(!readyToSave||!user||!loaded)return;
  if(id==='up'&&current()&&!conflict){
   saveGame();if(!saveError)await job(()=>reconcile(true));return
  }
  if(id==='up'||id==='down'){confirm=id;draw();return}
  if(id==='accept'&&confirm){
   const choice=confirm;confirm='';
   await job(async()=>{
    if(choice==='up'){
     saveGame();if(saveError)throw Error('storage');
     await upload(remote?.revision||0)
    }else{
     const row=await read();
     if(!row||row.revision!==remote?.revision){
      remote=row;conflict=true;say('云端记录刚刚发生变化，请重新确认。',true);return
     }
     apply(row)
    }
   })
  }
 }
 async function boot(){
  try{
   if(location.protocol==='file:'){say('本地文件模式。请在游戏网址上使用云存档。');return}
   const res=await fetch(new URL('config.json',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!res.ok)throw Error('config');
   const cfg=await res.json();
   if(!cfg.supabaseUrl||!cfg.publishableKey){say('云存档尚未启用。本机游玩、导入与导出可正常使用。');return}
   if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(cfg.supabaseUrl)||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(cfg.publishableKey))throw Error('config');
   interval=Math.max(30000,Math.min(300000,(Number(cfg.syncSeconds)||60)*1000));
   await new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.onload=resolve;s.onerror=reject;
    s.src=new URL('supabase-2.121.0.js',base);document.head.append(s)
   });
   client=window.supabase.createClient(cfg.supabaseUrl,cfg.publishableKey,{
    auth:{storageKey:AUTH,flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true},
    global:{fetch:(url,init={})=>fetch(url,{...init,signal:init.signal&&AbortSignal.any?
     AbortSignal.any([init.signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)})}
   });
   const {data,error}=await client.auth.getSession();
   if(error)throw error;
   user=data.session?.user;
   client.auth.onAuthStateChange((event,session)=>{
    if(!session&&event==='SIGNED_OUT'){
     user=null;remote=null;loaded=false;detach();say('已退出账号，进度仍保存在本机。')
    }else if(session&&user&&session.user.id!==user.id){stale()}
   });
   if(!user){say('登录后可以在电脑和手机间同步进度。');return}
   if(linked&&linked.user!==user.id)detach();
   await check(true)
  }catch(e){
   if(!client)say('云存档配置暂时不可用。请联网后重新检查。',true);
   else problem(e)
  }finally{opening=false;configReady=true}
 }
 // Uncertain state after an interrupted local write is treated as local changes.
 try{
  const data=JSON.parse(rawSave());lastState=stateOf(data);
  linked=JSON.parse(localStorage.getItem(LINK));
  if(linked&&(!data||linked.time!==data.time))linked.dirty=true
 }catch{linked=null}
 window.sdcCloud={saved,detach,draw,check,stale};
 window.addEventListener('online',()=>{if(!client&&configReady)boot();else if(busy)checkAgain=true;else check(false)});
 window.addEventListener('offline',()=>{if(user)say('当前离线，进度保留在本机。',true)});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(current()&&linked.dirty)check(false)}
  else if(current())check(true)
 });
 window.addEventListener('storage',e=>{if(e.key===LINK&&linked)stale()});
 document.addEventListener('click',e=>{
  if(modal==='cloud'&&e.target.closest('[data-do="back"]'))confirm='';
  if(e.target.closest('[data-do="save"]')&&current())queueMicrotask(()=>check(false))
 },true);
 document.addEventListener('keydown',e=>{if(modal==='cloud'&&e.code==='Escape')confirm=''},true);
 boot()
})();
