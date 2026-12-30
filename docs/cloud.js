// SDC v0.13 · Local-first saves. Only the game's snapshot goes over the wire.
(async() => {
 'use strict';
 if(document.documentElement.dataset.incomplete)return;
 // The test harness uses a disposable offline host. Neither sync backend
 // should read credentials, start a timer, upload samples or hydrate a slot.
 if(location.hostname==='sdc-economy.invalid')return;
 const channel=window.sdcPlatform?.channel;
 // A stale or missing platform script must never open the other channel's credentials.
 if(!['stable','beta'].includes(channel)||channel!==document.documentElement.dataset.channel)return;
 const beta=channel==='beta',v32=beta&&window.sdcPlatform.saveVersion===32;
 if(beta&&(![31,32].includes(window.sdcPlatform.saveVersion)||v32!==(window.sdcPlatform.m6Enabled===true)))return;
 const suffix=v32?'.beta.m6':beta?'.beta':'',writeVersion=v32?32:31;
 // Stop before touching either provider's credentials, handlers or timers.
 // Old beta platform bundles have no explicit opt-in and must stay offline.
 if(beta&&!v32&&window.sdcPlatform.localOnly!==false)return;
 // Android may still be restoring a disk-only save. Read the local link,
 // install event handlers and connect only after that slot has been chosen.
 if(beta&&window.sdcPlatform.startup){
  try{await window.sdcPlatform.startup}catch{return}
 }
 const LINK='sdc.pages.sync.v1'+suffix, AUTH='sdc.pages.auth.v1'+suffix;
 const table=beta?'sdc_beta_saves':'sdc_saves', commit=v32?'sdc_beta_commit_v32':beta?'sdc_beta_commit_v31':'sdc_commit';
 const oldTrip='本局沿用旧版存档，已保存在本机。请先回营结清，再同步新版进度。';
 const base = new URL('.',location.href);
 let client, user, remote, linked, pending, lastState, timer, interval=60000;
 let checkAgain=false, previewAgain=false, blocked=false, busy=false, configReady=false, loaded=false, conflict=false, confirm='', opening=true;
 let message='正在检查云存档配置…', warn=false;
 const rawSave=()=>localStorage.getItem(SAVE_KEY);
 // Only manual imports may bring an unmarked legacy save into beta.
 function decodeCloud(raw){
  const data=decodeProgress(raw);
  if((data.channel==='beta')!==beta)throw Error('invalid-cloud');
  if(beta)ecoImportText.set(data,raw);
  return data
 }
 const units=data=>data?.economyVersion??0;
 const differentUnits=(a,b)=>beta&&a&&b&&units(a)!==units(b);
 const differentFormat=(a,b)=>beta&&a&&b&&a.version!==b.version;
 const stateOf = data => JSON.stringify({...data,time:0,t:0});
 // A level-one v32 save can already own paid services and a non-default
 // wallet. It is never safe to infer "empty" from combat counters alone.
 const isFreshProgress = d => !d || (!v32 &&
  (d.career?.level||1)<=1 &&
  (d.runNumber||0)===0 &&
  (d.kills||0)===0 &&
  (d.chronicle?.runs||0)===0 &&
  (!beta||(!d.exProfile?.priest?.length&&!d.trip?.ex&&!d.exProfile?.emberHeart&&!d.exProfile?.returned?.length)) &&
  (d.vault?.items?.length||0)===0 &&
  (d.vault?.abyssPending?.length||0)===0 &&
  (d.discoveredRelics?.length||0)===0 &&
  !Object.values(d.camp||{}).some(v=>v>0) &&
  !Object.values(d.story?.rebuilt||{}).some(Boolean)
 );
 const current=()=>user && linked?.user===user.id && readyToSave && !blocked;
 const onCloud=()=>modal==='cloud' && el('cloudBody');
 const comparing=()=>modal==='cloud'||modal==='github';
 function persist(){
  if(linked)localStorage.setItem(LINK,JSON.stringify(linked));else localStorage.removeItem(LINK);
 }
 function detach(){
  linked=null;pending=null;confirm='';conflict=false;clearTimeout(timer);timer=null;
  try{persist()}catch{blocked=true}
  draw()
 }
 function stale(){
  blocked=true;confirm='';github.cancel();clearTimeout(timer);say('另一标签页已修改游戏，请刷新后继续。',true)
 }
 function say(text,error=false){message=text;warn=error;draw()}
 function button(label,id,primary=false){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.className='btn'+(primary?' go':'');
  if(id==='cancel')b.dataset.ul='cancel';
  b.disabled=busy;b.addEventListener('click',()=>command(id));return b
 }
 function actions(box,...buttons){
  const row=document.createElement('div');row.className='choices';row.append(...buttons);box.append(row)
 }
 function text(box,label,cls=''){
  const line=document.createElement('p');line.className=cls;line.textContent=label;box.append(line);return line
 }
 const date=ms=>new Date(ms).toLocaleString('zh-CN',{hour12:false});
 function summary(box,title,data,at,empty,rev){
  const row=document.createElement('div');row.className='cloudSlot';
  const strong=document.createElement('strong');strong.textContent=title+(data?' · '+(data.career?.level||1)+' 级':'');row.append(strong);box.append(row);
  if(!data){text(row,empty||'暂无存档','quiet');return}
  const wallet=v32&&data.home?data.hero.bag.concat(data.vault.items):data.hero.bag;
  const gold=wallet.filter(o=>o.kind==='currency').reduce((n,o)=>n+o.count,0);
  text(row,(data.home?'余烬营地':'远征中')+' · 第 '+data.cycle+' 夜 · 击杀 '+data.kills);
  text(row,'仓库 '+data.vault.items.length+' 组 · 金币 '+(units(data)?gold.toLocaleString('en-US'):gold));
  if(v32){
   const a=data.exProfile,marks=['存档 v'+data.version];
   if(a?.reforge)marks.push('洗练待选');
   if(a?.cargo?.ravenExtra)marks.push('已补购');
   if(a?.map?.paid?.length)marks.push('已购情报 '+a.map.paid.length);
   text(row,marks.join(' · '),'quiet')
  }
  text(row,(at?date(at):'当前进度')+(rev?' · 版本 '+rev:''),'quiet')
 }
 function compare(box,title,data,at,empty,rev){
  const slots=document.createElement('div');slots.className='ul-compare';box.append(slots);
  summary(slots,'本机',!blocked&&readyToSave?snapshot():null,saveTime,'本机存档不可用');
  summary(slots,title,data,at,empty,rev)
 }
 function render(box,working,confirming,paint){
  box.dataset.busy=working?'1':'0';
  box.classList.toggle('confirm',!!confirming);
  box.replaceChildren();
  paint(box);
  window.U2System?.cloudReady(box)
 }
 function draw(){
  github.updateBadge();
  const box=onCloud();if(box)render(box,busy,confirm,drawMail)
 }
 function drawMail(box){
  if(user)text(box,'已登录　'+(user.email||'邮箱账号'),'quiet');
  const status=text(box,busy?'正在处理，请稍候…':message,warn?'alert':'notice');
  status.setAttribute('role','status');
  compare(box,'云端',loaded&&remote?.data,remote?.updated_at,!client?'暂不可用':!user?'登录后查看':loaded?'暂无存档':busy?'读取中…':'尚未读取',remote?.revision);
  if(blocked){actions(box,button('重新检查','retry'));return}
  if(!client){
   text(box,'游戏会继续保存在本机。跨设备游玩可先从暂停菜单导出 JSON 文件，再在另一台设备上导入。','quiet');
   actions(box,button('重新检查','retry'));return
  }
  if(!user){
   const form=document.createElement('form');
   form.innerHTML='<input type="email" name="email" autocomplete="email" placeholder="邮箱" aria-label="邮箱" maxlength="254" required><input type="password" name="password" autocomplete="current-password" placeholder="密码" aria-label="密码" maxlength="128" required>';
   const login=button('登录','login',true),signup=button('注册','signup');
   form.addEventListener('submit',e=>{e.preventDefault();command('login')});
   form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
   actions(form,login,signup);box.append(form);
   text(box,'目前仅支持项目团队邮箱注册。请使用独立的游戏密码（至少 8 位）。其他玩家可使用暂停菜单里的导入和导出。','quiet');
   text(box,beta?'测试版使用独立云存档，不会同步正式版进度。首次登录请先核对进度。':'首次登录请先核对进度。启用同步后，存档将保存到 Supabase，由维护者的私有仓库定期备份。存档不含账号密码。','quiet');
   return
  }
  const safe=!blocked&&readyToSave;
  if(confirm){
   const up=confirm==='up';
   text(box,(up?(remote?'本机 → 云端　将覆盖该账号原有的云端存档。':'本机 → 云端　将为该账号创建首份存档。'):
    '云端 → 本机　将替换当前进度，旧进度会在本机备份。')+'启用邮箱同步后将暂停 GitHub 自动同步。','alert ul-risk');
   actions(box,button('确认'+(up?'上传':'读取'),'accept',true),button('取消','cancel'));return
  }
  let choices=[];
  if(safe&&loaded){
   choices.push(button(current()&&!conflict?'立即同步':'使用本机进度','up',true));
   if(remote)choices.push(button('读取云端','down'));
  }
  choices.push(button('刷新','refresh'),button('退出账号','logout'));actions(box,...choices);
  text(box,'同步开启后，每 '+interval/1000+' 秒检查一次进度。离线时保留本地存档。换设备前建议点击「立即同步」。退出账号会保留本机进度。','quiet')
 }
 function queue(delay=interval){
  if(timer||!current()||conflict||!loaded)return;
  timer=setTimeout(()=>{timer=null;check(false)},delay)
 }
 function saved(data){
  if(gmMode)return;
  try{
   github.onSaved(data);
   if(blocked||!linked)return;
   const state=stateOf(data);
   if(state!==lastState)linked.dirty=true;
   lastState=state;linked.time=data.time;persist();
   if(linked.dirty)queue()
  }catch{stale()}
 }
 const requireSafe=()=>{if(gmMode||!readyToSave||blocked)throw Error('storage')};
 function bind(revision,dirty=false){
  requireSafe();github.pause();const data=JSON.parse(rawSave());lastState=stateOf(data);
  linked={user:user.id,revision,dirty,time:data.time};persist();pending=null;conflict=false;
  clearTimeout(timer);timer=null;draw()
 }
 async function read(){
  const {data,error}=await client.from(table).select('revision,updated_at,request_id,payload').eq('user_id',user.id).maybeSingle();
  if(error)throw error;
  if(data){
   try{data.data=decodeCloud(data.payload)}catch{throw Error('invalid-cloud')}
  }
  return data
 }
 function apply(row,automatic=false){
  requireSafe();
  if(!row||(!automatic&&!onCloud()))return;
  const copy=decodeCloud(row.payload);
  incoming=copy;saveSource='cloud';modal='import';installSave();
  if(incoming||!readyToSave){if(modal==='import')panel('pause');throw Error('storage')}
  bind(row.revision,beta&&row.data.version<writeVersion);message='已载入云端进度，旧进度已在本机备份。';warn=false;
  if(v32&&!home&&row.data.version<writeVersion){conflict=true;message=oldTrip;warn=true}
  if(home)toast('已读取云端进度 · 本机旧档已备份',3);
  else if(modal==='pause')archiveMessage(message)
 }
 async function upload(expected){
  requireSafe();
  const raw=rawSave(),local=decodeCloud(raw);
  if(beta&&(v32?local.version!==writeVersion:!exRecoveryVersion(local))){
   conflict=true;pending=null;say(oldTrip,true);return
  }
  if(new Blob([raw]).size>MAX_SAVE_BYTES)throw Error('size');
  const state=stateOf(JSON.parse(raw)),request=crypto.randomUUID();
  pending={request,state,expected};
  const {data,error}=await client.rpc(beta&&local.version===33?'sdc_beta_commit_v33':commit,{p_expected:expected,p_request:request,p_payload:raw});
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
 async function reconcile(manual,mode='sync'){
  if(gmMode||saveSuspended()||!user||blocked||!readyToSave)return;
  if(!navigator.onLine){say('当前离线，进度保留在本机。联网后重试。',true);return}
  if(!manual&&loaded&&current()&&linked.dirty&&!conflict&&!pending){
   await upload(linked.revision);return
  }
  const account=user,screen=onCloud();
  const row=await read();
  if(gmMode||saveSuspended()||account!==user||screen&&screen!==onCloud())return;
  // A startup or background read may finish after the player opened a comparison.
  if(!screen&&comparing())mode='preview';
  requireSafe();remote=row;loaded=true;
  if(pending&&row?.request_id===pending.request){
   bind(row.revision,pending.state!==stateOf(JSON.parse(rawSave())))
  }
  pending=null;
  if(!current()){
   conflict=!!row;
   say(row?'请比较本机与云端存档，选择要继续的进度。':'云端暂无存档，确认上传后将开启自动同步。');return
  }
  const localData=(()=>{try{return JSON.parse(rawSave()||'null')}catch{return null}})();
  if(differentUnits(localData,row?.data)&&row.revision!==linked.revision){
   conflict=true;say('云端与本机的经济版本不同，已暂停自动覆盖。请核对后选择进度。',true);return
  }
  if(differentFormat(localData,row?.data)&&(row.revision!==linked.revision||!linked.dirty)){
   conflict=true;say('云端与本机的存档版本不同，已暂停自动覆盖。请核对后选择进度。',true);return
  }
  if(v32&&row?.revision!==linked.revision){
   conflict=true;say('云端进度已变化。请核对两份进度后选择保留哪份。',true);return
  }
  const localFresh=isFreshProgress(localData),remoteProgressed=!!row&&!isFreshProgress(row.data);
  if(mode!=='sync'&&(row?.revision!==linked.revision||localFresh&&remoteProgressed)){
   conflict=true;say('云端版本已变化，自动上传已暂停。请选择要保留的进度。',true);return
  }
  if(row?.revision!==linked.revision){
   if(row&&(!linked.dirty||localFresh)&&(onCloud()||(!modal&&phase==='ready')||modal==='pause')){
    if(!onCloud()&&!manual&&!opening&&!localFresh){conflict=true;say('云端有新进度。请在云存档中选择。',true);return}
    apply(row,true);return
   }
   conflict=true;say('云端版本已变化，自动上传已暂停。请选择要保留的进度。',true);return
  }
  if(localFresh&&remoteProgressed){
   if(onCloud()||(!modal&&phase==='ready')||modal==='pause'){apply(row,true);return}
   conflict=true;say('检测到本机为初始存档而云端已有进度，已暂停自动上传。请核对后选择读取云端。',true);return
  }
  conflict=false;
  if(mode==='preview'&&linked.dirty){say('本机有新进度，等待同步。');return}
  if(linked.dirty)await upload(linked.revision);else say('已同步　'+date(row.updated_at))
 }
 function problem(e){
  if(beta&&e.code==='PGRST202'){
   conflict=true;pending=null;
   say('测试版云端尚未启用新版保护，自动写入已暂停。进度已保存在本机，可导出备份。',true);return
  }
  if(beta&&e.message==='beta economy downgrade'){
   conflict=true;pending=null;say('云端已使用新经济，旧局请先回营结清，再核对两份进度。',true);return
  }
  if(beta&&e.message==='beta save downgrade'){
   conflict=true;pending=null;say('云端已有新版进度，已停止旧版覆盖。请升级后核对存档。',true);return
  }
  const missing=beta?'测试版邮箱云存档尚未启用，测试进度已保留在本机。':'云存档数据库尚未初始化。';
  const byCode={
   invalid_credentials:'邮箱或密码错误。',email_not_confirmed:'请先打开邮箱确认注册，再回来登录。',
   email_address_not_authorized:'目前仅支持项目团队邮箱注册，可继续使用本机存档。',weak_password:'密码强度不足，请使用更长的密码。',over_email_send_rate_limit:'邮件发送过于频繁，请稍后再试。',
   user_already_exists:'该邮箱已注册，请登录。',signup_disabled:'此项目暂未开放注册。',
   '42501':'当前账号没有存档访问权限。',PGRST202:missing,PGRST205:missing
  };
  const byMessage={storage:'本机存储异常或已被另一标签页更新，请刷新。',size:'当前存档过大，已保留本机进度。','invalid-cloud':'存档损坏、版本过高或渠道不匹配，已暂停同步。'};
  if(e.message==='invalid-cloud'||byCode[e.code]===missing){conflict=true;loaded=false}
  say(byMessage[e.message]||byCode[e.code]||(/email address not authorized/i.test(e.message)?byCode.email_address_not_authorized:'')||(e.status===429?'请求较频繁，请稍后重试。':'云端暂时不可用，本机进度已保留。请检查网络或重新登录。'),true)
 }
 async function job(work){
  if(busy||blocked)return;
  busy=true;draw();
  try{await work()}catch(e){problem(e)}
  finally{
   busy=false;draw();if(current()&&linked.dirty)queue();
   if(previewAgain){previewAgain=false;queueMicrotask(preview)}
   if(checkAgain){checkAgain=false;queueMicrotask(()=>check(false))}
  }
 }
 function check(manual=true,mode='sync'){
  if(gmMode||!manual&&comparing())return;
  if(!client||!user||confirm||conflict&&!manual||!manual&&!current())return;
  return job(()=>reconcile(manual,mode))
 }
 function preview(){
  if(!onCloud()||confirm)return;
  if(busy){previewAgain=true;return}
  return check(true,'preview')
 }
 function leaveMail(){
  confirm='';previewAgain=false;
  onCloud()?.querySelector?.('form')?.reset();
  if(current()&&linked.dirty)queue()
 }
 async function command(id){
  const screen=onCloud();if(!screen)return;
  if(id==='retry'){location.reload();return}
  if(busy||blocked)return;
  if(id==='refresh'){await preview();return}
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
    await reconcile(true,'preview')
   });return
  }
  if(!readyToSave||!user||!loaded)return;
  if(id==='up'&&current()&&!conflict){
   if(saveGame())await job(()=>reconcile(true,'upload'));return
  }
  if(id==='up'||id==='down'){confirm=id;draw();return}
  if(id==='accept'&&confirm){
   const choice=confirm;confirm='';
   await job(async()=>{
    if(choice==='up'){
     if(!saveGame())throw Error('storage');
     await upload(remote?.revision||0)
    }else{
     const account=user,row=await read();
     if(screen!==onCloud()||account!==user||saveSuspended())return;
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
   await check(true,comparing()?'preview':'sync')
  }catch(e){
   if(!client)say('云存档配置暂时不可用。请联网后重新检查。',true);
   else problem(e)
  }finally{opening=false;configReady=true}
 }
 // Uncertain state after an interrupted local write is treated as local changes.
 try{
  const data=JSON.parse(rawSave());lastState=stateOf(data);
  linked=JSON.parse(localStorage.getItem(LINK));
  if(linked&&data&&!isFreshProgress(data)&&linked.time!==data.time)linked.dirty=true
 }catch{linked=null}
 // Direct saves are opt-in. Only the fixed private repository may receive this session credential.
 function createGitHubPanel(){
  const repo='18566268089/SDC_backup', endpoint='https://api.github.com/repos/'+repo;
  const recoveryPath='saves/github-beta-v31.json';
  const path=v32?'saves/github-beta-v32.json':beta?recoveryPath:'saves/github.json', file='/contents/'+path, branch='main';
  const economyPath='saves/github-beta-v30.json',legacyPath='saves/github-beta.json';
  const shaOK=value=>typeof value==='string'&&/^[0-9a-f]{40}$/.test(value);
  let token='', record, operation, confirmGit='', notice='', failed=false;
  const active=()=>modal==='github'&&el('cloudBody');
  const safe=()=>readyToSave&&!blocked&&!saveError;
  const status=(msg,bad=false)=>{notice=msg;failed=bad};
  const fail=code=>{throw Error(code)};
  // Only the encrypted credential and a non-exportable browser key go into IndexedDB.
  const PREF='sdc.github.sync.v1'+suffix, storeName='credentials', slot='SDC_backup';
  let automatic=false, remembered=false, wantRemember=false, wantAuto=false, validated=false;
  let loading=false, locked=false, anchor=null, signature='', retryTimer, epoch=0;
  let retryNeeded=false, needsChoice=false, storageHint='', pendingSig='';
  const canConnect=()=>location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname);
  async function credential(mode,value){
   const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('sdc.ember.credentials'+suffix,1);
    r.onupgradeneeded=()=>r.result.createObjectStore(storeName);
    r.onsuccess=()=>resolve(r.result);r.onblocked=r.onerror=()=>reject(Error('storage'))
   });
   try{
    return await new Promise((resolve,reject)=>{
     const tx=db.transaction(storeName,mode==='read'?'readonly':'readwrite');
     const s=tx.objectStore(storeName);
     const req=mode==='read'?s.get(slot):mode==='save'?s.put(value,slot):s.delete(slot);
     tx.oncomplete=()=>resolve(req.result);
     tx.onabort=tx.onerror=()=>reject(Error('storage'))
    })
   }finally{db.close()}
  }
  async function seal(id){
   const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(token));
   if(id!==epoch||!token)fail('cancel');
   await credential('save',{key,iv,data})
  }
  function persistGit(){
   try{
    if(remembered)localStorage.setItem(PREF,JSON.stringify({automatic,anchor}));
    else localStorage.removeItem(PREF)
   }catch{storageHint='无法保存同步设置，请检查设备存储空间。'}
  }
  function label(){
   if(!token)return '';
   if(needsChoice)return 'GitHub · 请核对进度';
   if(automatic&&failed)return 'GitHub · 同步暂停';
   if(automatic&&operation)return 'GitHub · 同步中';
   if(automatic&&anchor?.dirty)return 'GitHub · 待同步';
   if(automatic&&anchor)return 'GitHub · 已同步';
   return ''
  }
  function updateBadge(){
   const entry=document.querySelector('.uk-tools [data-do=cloud],.saveLine [data-do=cloud]');if(!entry)return;
   entry.textContent=label()||(conflict?'邮箱存档有冲突':current()&&linked.dirty?'云存档 · 待同步':'云存档');
   entry.classList.toggle('warn',needsChoice||automatic&&failed||conflict)
  }
  function cancel(){
   epoch++;operation?.abort();operation=null;loading=locked=retryNeeded=false;
   clearTimeout(retryTimer);retryTimer=null;
   if(blocked){confirmGit='';renderGit()}
  }
  function pause(){
   cancel();automatic=wantAuto=needsChoice=false;anchor=null;signature=pendingSig='';
   if(remembered)persistGit();updateBadge()
  }
  function leave(){
   confirmGit='';const field=el('githubCredential');if(field)field.value='';
   if(current()&&linked.dirty)queue()
  }
  function clearSession(){
   cancel();token='';automatic=wantAuto=validated=remembered=wantRemember=loading=locked=needsChoice=false;
   anchor=null;record=undefined;signature=pendingSig=storageHint='';leave()
  }
  async function forget(reason){
   const erase=remembered||wantRemember||!!storageHint;
   clearSession();persistGit();
   const id=epoch;
   if(erase){
    locked=true;
    try{await credential('delete')}catch{storageHint='无法确认令牌已清除，请清除此网站的浏览数据。'}
    if(epoch!==id)return;locked=false
   }
   status(typeof reason==='string'?reason:'已断开 GitHub，令牌已从本机清除。',typeof reason==='string'||!!storageHint);
   renderGit();updateBadge()
  }
  async function start(){
   if(!canConnect()||token||loading)return;
   const id=++epoch;loading=true;
   try{
    const savedKey=await credential('read');
    if(!savedKey||id!==epoch)return;
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:savedKey.iv},savedKey.key,savedKey.data);
    if(id!==epoch)return;
    const value=new TextDecoder().decode(bytes);
    if(!value||value.length>512||/\s/.test(value))fail('invalid');
    let prefs;try{prefs=JSON.parse(localStorage.getItem(PREF))}catch{}
    token=value;remembered=wantRemember=true;
    const a=prefs?.anchor;
    if(a&&shaOK(a.sha)&&typeof a.dirty==='boolean'){
     const local=JSON.parse(rawSave()||'null');
     if(local){
      const fresh=isFreshProgress(local);
      anchor={sha:a.sha,dirty:fresh?false:(a.dirty||local.time!==a.time),time:local.time};
      signature=stateOf(local)
     }
    }
    automatic=wantAuto=prefs?.automatic===true&&!linked;
   }catch{
    if(id===epoch)storageHint='浏览器无法读取本机凭据，可手动连接。'
   }finally{
    if(id===epoch){
     loading=false;
     if(token)sync(comparing()?'read':'resume');
     else if(active())open()
    }
   }
  }
  function schedule(){
   if(retryTimer||!token||blocked||needsChoice||!navigator.onLine||!retryNeeded&&!(automatic&&anchor?.dirty))return;
   retryTimer=setTimeout(()=>{retryTimer=null;kick()},interval)
  }
  function kick(force=false){
   if(gmMode)return;
   if(!token||!navigator.onLine||blocked||needsChoice||confirmGit||operation||loading||locked)return;
   if(comparing()){schedule();return}
   if(!automatic&&!retryNeeded)return;
   if(force||retryNeeded||anchor?.dirty)sync('resume')
  }
  function onSaved(data){
   if(!anchor||!token||blocked)return;
   const now=stateOf(data);
   if(now!==signature)anchor.dirty=true;
   signature=now;anchor.time=data.time;
   if(remembered)persistGit();
   updateBadge();schedule()
  }
  function bindGit(sha,sent){
   const local=JSON.parse(rawSave());
   signature=stateOf(local);
   anchor={sha,dirty:!!sent&&sent!==signature,time:local.time};
   pendingSig='';needsChoice=false;
   if(remembered)persistGit()
  }
  function requireChoice(msg){
   needsChoice=true;status(msg,true);updateBadge();
   if(!active()&&!document.hidden)toast('GitHub 进度有变化，请在云存档设置中核对。',4)
  }
  function open(){
   confirm='';confirmGit='';
   if(blocked||loading||locked||operation){renderGit();return}
   if(token)sync('read');
   else{if(!failed)status('粘贴只授权给 SDC_backup 的令牌。无需邮箱账号。');renderGit()}
  }
  async function rememberDevice(enabled){
   const id=epoch;locked=true;storageHint='';
   try{
    if(enabled)await seal(id);else await credential('delete');
    if(id!==epoch)return;
    remembered=wantRemember=enabled;persistGit()
   }catch{
    if(id!==epoch)return;
    wantRemember=remembered;
    storageHint=enabled?'无法加密保存令牌，本次仅在当前页面连接。':'无法清除令牌，请检查浏览器存储权限。'
   }finally{if(id===epoch)locked=false}
  }
  function setAuto(value){
   if(value&&busy){status('请等邮箱同步结束后再开启。',true);return}
   if(value&&linked)detach();
   automatic=wantAuto=value;needsChoice=false;
   if(!value){clearTimeout(retryTimer);retryTimer=null;retryNeeded=false}
   if(remembered)persistGit()
  }
  function option(box,title,on,change){
   const item=document.createElement('label'),toggle=document.createElement('input');
   toggle.type='checkbox';toggle.checked=on;toggle.onchange=()=>change(toggle.checked);
   item.append(toggle,document.createTextNode(title));box.append(item)
  }
  function options(box){
   const opts=document.createElement('div');opts.className='githubOptions';
   option(opts,'记住令牌并自动连接',wantRemember,async enabled=>{
    if(!validated){wantRemember=enabled;return}
    const pending=rememberDevice(enabled);renderGit();await pending;renderGit()
   });
   option(opts,'自动同步',wantAuto,value=>{
    if(!validated){wantAuto=value;return}
    setAuto(value);
    if(automatic)sync('enable');
    else{if(!value)status('已关闭自动同步。');renderGit();updateBadge()}
   });
   box.append(opts);
   if(linked)text(box,'开启 GitHub 自动同步会暂停本机的邮箱自动同步。','alert')
  }
  function gitButton(title,work,primary=false){
   const b=document.createElement('button');b.type='button';b.className='btn'+(primary?' go':'');
   b.textContent=title;b.onclick=work;return b
  }
  function renderGit(){
   const box=active();if(box)render(box,loading||locked||operation,confirmGit&&safe(),drawGit)
  }
  function drawGit(box){
   const meta=document.createElement('div');meta.className='githubTarget';
   const target=document.createElement('b');target.textContent=repo;
   const slot=document.createElement('span');slot.textContent=branch+' / '+path;
   meta.append(target,slot);box.append(meta);
   const line=text(box,loading?'正在读取本机连接设置…':locked?'正在更新本机凭据…':notice,failed?'alert':'notice');line.setAttribute('role','status');
   compare(box,'GitHub',record?.data,record?.data.time,!token?'连接后查看':record===undefined?operation?'读取中…':'尚未读取':'暂无存档');
   if(blocked){
    line.className='alert';line.textContent='另一标签页已修改游戏，请刷新后继续。';
    actions(box,gitButton('重新检查',()=>location.reload()));return
   }
   const disconnect=gitButton('断开并清除令牌',()=>forget());
   if(storageHint)text(box,storageHint,'alert');
   if(loading||locked)return;
   if(operation){actions(box,disconnect);return}
   if(!token){
    if(!canConnect()){
     line.textContent='请从游戏的 HTTPS 网址打开 GitHub 云存档。';return
    }
    const input=document.createElement('input');input.id='githubCredential';
    input.type='password';input.placeholder='GitHub Token';
    input.setAttribute('aria-label','GitHub 个人访问令牌（Token）');input.autocomplete='off';input.spellcheck=false;
    input.autocapitalize='none';input.maxLength=512;input.enterKeyHint='go';
    const connect=()=>{
     const value=input.value.trim();input.value='';
     if(!value||/\s/.test(value)){line.className='alert';line.textContent='请粘贴完整的 GitHub 令牌。';input.focus();return}
     token=value;sync('connect')
    };
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();connect()}};
    const paste=gitButton('粘贴',async()=>{
     input.focus();
     try{
      const value=(await navigator.clipboard.readText()).trim();
      if(!input.isConnected)return;
      if(!value||value.length>512||/\s/.test(value))throw Error();
      input.value=value;line.className='notice';line.textContent='已粘贴。请确认连接设置后再点击「连接仓库」。'
     }catch{
      if(!input.isConnected)return;
      input.focus();line.className='alert';line.textContent='无法直接读取，请长按输入框选择「粘贴」，或使用键盘的剪贴板。'
     }
    });
    paste.classList.add('paste');
    const field=document.createElement('div');field.className='githubConnect';
    field.append(input,paste,gitButton('连接仓库',connect,true));box.append(field);
    options(box);
    const help=text(box,'','quiet');
    const link=document.createElement('a');link.href='https://github.com/settings/personal-access-tokens/new';
    link.target='_blank';link.rel='noopener noreferrer';link.textContent='创建细粒度令牌 ↗';
    help.append(link,'　仅选择 SDC_backup，授予 Contents 读写权限。');
    text(box,'仅在个人设备上记住令牌。本机加密保存，同一浏览器的使用者可连接仓库。自动同步会在空仓位建档，已有不同进度时由你选择。','quiet');
    if(storageHint)actions(box,disconnect);return
   }
   if(validated&&!confirmGit)options(box);
   if(!safe())text(box,'本机存储不可用或其他标签页已更新，请刷新后重新连接。','alert');
   if(confirmGit&&safe()){
    const up=confirmGit==='upload';
    text(box,up?'本机 → GitHub　'+(record?.legacy?'将写入新版位置，旧文件会保留。':record?'将覆盖仓库中的当前存档，历史版本保留在私有仓库。':'将在私有仓库创建首份存档。'):
     'GitHub → 本机　将替换当前进度，旧进度会在本机备份，并解除邮箱自动同步。','alert ul-risk');
    const cancelButton=gitButton('取消',()=>{confirmGit='';renderGit()});cancelButton.dataset.ul='cancel';
    actions(box,gitButton(up?'确认上传':'确认读取',()=>sync(confirmGit),true),cancelButton);return
   }
   const buttons=[];
   const choose=action=>{confirmGit=action;renderGit()};
   if(safe()&&record!==undefined){
    buttons.push(gitButton('上传本机进度',()=>choose('upload'),true));
    if(record)buttons.push(gitButton('读取 GitHub',()=>choose('download')))
   }
   buttons.push(gitButton('刷新',()=>sync('read')),disconnect);actions(box,...buttons);
   text(box,automatic?'每 '+interval/1000+' 秒同步有变化的进度。换设备前可点「立即保存」。':'手动同步 · 换设备前请先上传。','quiet');
   if(!remembered)text(box,'当前仅连接本次会话。刷新或关闭页面后需重填令牌。','quiet')
  }
  function encode(raw){
   const bytes=new TextEncoder().encode(raw);if(bytes.length>MAX_SAVE_BYTES)fail('size');
   let binary='';
   for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
   return btoa(binary)
  }
  async function getRecord(request,source=path){
   let info;
   try{info=await request('/contents/'+source+'?ref='+branch,undefined,'application/vnd.github.object+json')}
   catch(e){
    if(e.message!=='404')throw e;
    // A missing private repository or branch can also return 404. Verify
    // access before consulting any older file on the v32 route.
    if(v32&&source===path){
     const head=await request('/branches/'+branch);
     if(head.name!==branch)fail('repo');
     return getRecord(request,recoveryPath)
    }
    if(beta&&source===recoveryPath)return getRecord(request,economyPath);
    if(beta&&source===economyPath)return getRecord(request,legacyPath);
    if(v32)return null;
    // A private file and an inaccessible branch can both return 404. A create never supplies a SHA.
    const head=await request('/branches/'+branch);
    if(head.name!==branch)fail('repo');
    return null
   }
   if(info.type!=='file'||info.path!==source||!shaOK(info.sha)||!Number.isSafeInteger(info.size)||info.size<=0)fail('invalid');
   if(info.size>MAX_SAVE_BYTES)fail('size');
   // The Contents endpoint intentionally omits inline data for files larger than 1 MiB.
   const blob=info.encoding==='none'?await request('/git/blobs/'+info.sha):info;
   if(blob.sha!==info.sha||blob.encoding!=='base64'||typeof blob.content!=='string'||blob.content.length>MAX_SAVE_BYTES*2)fail('invalid');
   try{
    const binary=atob(blob.content);if(binary.length!==info.size)fail('invalid');
    const bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const data=decodeCloud(raw);
    if(beta&&(source===path?(v32?data.version!==writeVersion:!exRecoveryVersion(data)):source===recoveryPath?data.version!==31:
       source===economyPath?data.version!==30:data.version>=30))fail('invalid');
    return {sha:info.sha,raw,data,legacy:source!==path}
   }catch{fail('invalid')}
  }
  async function sync(action){
   if(gmMode||saveSuspended()||operation||!token||loading||locked||blocked)return;
   const background=action==='resume',screen=active();
   const job=new AbortController(),previous=record;
   const ensure=()=>{if(gmMode||job!==operation||job.signal.aborted||blocked)fail('cancel')};
   operation=job;confirmGit='';clearTimeout(retryTimer);retryTimer=null;retryNeeded=false;
   status(action==='upload'?'正在检查版本并上传…':action==='download'?'正在核对 GitHub 进度…':'正在连接私有仓库…');
   renderGit();updateBadge();
   const request=async (route,body,accept='application/vnd.github+json')=>{
    ensure();
    const headers={Accept:accept,Authorization:'Bearer '+token};
    if(body)headers['Content-Type']='application/json';
    const timeout=setTimeout(()=>job.abort(),25000);
    try{
     const res=await fetch(endpoint+route,{method:body?'PUT':'GET',headers,body:body&&JSON.stringify(body),
      redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:job.signal});
     if(!res.ok)fail(String(res.status));
     const data=await res.json();ensure();return data
    }finally{clearTimeout(timeout)}
   };
   try{
    const repoInfo=await request('');
    if(repoInfo.id!==1510582865||repoInfo.full_name!==repo||repoInfo.private!==true)fail('repo');
    const latest=await getRecord(request);ensure();
    if(saveSuspended())return;
    record=latest;
    if(screen&&screen!==active()){status('已离开存档页，请刷新后核对进度。');return}
    if(!validated){
     validated=true;
     if(wantRemember&&!remembered){await rememberDevice(true);ensure()}
     if(screen&&screen!==active()){status('已离开存档页，请刷新后核对进度。');return}
     if(wantAuto&&!automatic)setAuto(true)
    }
    const manual=action==='upload'||action==='download';
    if(manual&&(previous===undefined||previous?.sha!==latest?.sha||previous?.legacy!==latest?.legacy)){
     requireChoice('GitHub 进度刚刚发生变化。已刷新预览，请重新选择。');return
    }
    if(!manual&&!automatic){
     status(latest?'已连接 · 请核对两份进度。':'已连接 · 还没有 GitHub 直连存档。');return
    }
    if(!safe())fail('storage');
    // Refreshing a linked device only compares the last local and remote records.
    // This also covers a resume request that finished while opening the panel.
    const viewOnly=action==='read'||background&&comparing();
    // Rehydration can change transient fields. Keep the last disk snapshot on a clean cold start.
    if(!viewOnly&&(!background||modal==='pause'&&phase==='play')&&!saveGame())fail('storage');
    if(!safe())fail('storage');
    const raw=rawSave();let data;
    try{data=decodeCloud(raw)}catch{fail('storage')}
    const localState=stateOf(data),cloudState=latest&&stateOf(latest.data);
    if(!manual){
     if(latest?.legacy||differentFormat(data,latest?.data)||differentUnits(data,latest?.data)){
      requireChoice('云端和本机的存档版本不同。旧文件仅供读取，请核对进度后选择读取或上传。');return
     }
     const localFresh=isFreshProgress(data),remoteProgressed=!!latest&&!isFreshProgress(latest.data);
     if(latest&&localState===cloudState){
      bindGit(latest.sha);status('已同步 · '+date(latest.data.time));return
     }
     if(latest&&pendingSig&&pendingSig===cloudState)bindGit(latest.sha,pendingSig);
     if(localFresh&&remoteProgressed){
      if(!viewOnly&&anchor&&background&&(!modal&&phase==='ready'||modal==='pause')&&!busy&&!linked&&!document.hidden){
       action='download'
      }else{
       requireChoice('检测到本机为全新初始存档，而 GitHub 已有进度。已暂停自动上传，请点击「读取 GitHub」恢复。');return
      }
     }else if(!anchor){
      if(latest||action==='resume'||viewOnly){
       requireChoice('首次关联，请选择上传本机进度或读取 GitHub。');return
      }
      action='upload'
     }else if(anchor.sha===latest?.sha){
      if(!anchor.dirty){needsChoice=false;status('已同步 · '+date(latest.data.time));return}
      if(viewOnly){status('本机有新进度，等待自动上传。');return}
      action='upload'
     }else if(!v32&&!viewOnly&&latest&&!anchor.dirty&&background&&
       (!modal&&phase==='ready'||modal==='pause')&&!busy&&!linked&&!document.hidden){
      action='download'
     }else{
      requireChoice('云端进度已变化，自动同步已暂停。请核对后选择要保留的进度。');return
     }
    }
    if(action==='upload'){
     if(beta&&(v32?data.version!==writeVersion:!exRecoveryVersion(data))){
      requireChoice(oldTrip);return
     }
     if(beta&&latest?.data.version===33&&data.version!==33){requireChoice('云端已有烬月之心档案，已阻止旧版覆盖。请先核对云端进度。');return}
     if(latest&&!latest.legacy&&cloudState===localState){bindGit(latest.sha);status('已同步 · 进度相同，无需重复提交。');return}
     const payload={branch,message:'save: update Ember Watch progress',content:encode(raw)};
     if(latest&&!latest.legacy)payload.sha=latest.sha;
     pendingSig=localState;
     const result=await request(file,payload);
     if(!shaOK(result.content?.sha)||result.content.path!==path)fail('unknown');
     record={sha:result.content.sha,raw,data,legacy:false};
     bindGit(record.sha,localState);status('已上传到 GitHub · '+date(data.time))
    }else if(action==='download'&&latest){
     if(busy)fail('busy');
     if(manual&&!active())return;
     incoming=decodeCloud(latest.raw);saveSource='github';modal='import';
     if(!installSave())fail('storage');
     bindGit(latest.sha,latest.legacy?cloudState:undefined);
     if(v32&&latest.legacy&&!home)requireChoice(oldTrip);
     else if(latest.legacy)requireChoice('已读取旧版进度。核对后手动上传至新版位置，旧文件将保留。');
     else status('已读取 GitHub 存档。');
     if(home)toast('已读取 GitHub 存档 · 本机旧进度已备份',3);
     else if(modal==='pause')archiveMessage('已读取 GitHub 存档，旧进度已备份。')
    }
   }catch(e){
    if(job!==operation)return;
    const errors={
     '401':'令牌无效或已过期，请重新输入。','403':'访问受限，请检查 Contents 读写权限或稍后重试。',
     '404':'无法访问 SDC_backup 或 main 分支，请检查令牌授权范围。',
     '409':'另一设备可能已提交新进度，请刷新后重新选择。','422':'GitHub 未接受本次写入，请刷新后核对版本和权限。',
     '429':'GitHub 请求过于频繁，请稍后再试。',repo:'目标仓库不匹配或已公开，已停止连接。',
      storage:'本机进度尚未安全保存，已停止操作。',invalid:'云端文件损坏、格式不支持或渠道不匹配，已停止覆盖。',
     size:'存档超过游戏的大小限制，已停止操作。',busy:'邮箱同步尚未结束，请稍后再试。'
    };
    if(['401','repo'].includes(e.message)){await forget(errors[e.message]);return}
    record=undefined;
    if(['403','404','409','422','invalid','size','storage'].includes(e.message)){
     needsChoice=automatic
    }else retryNeeded=automatic||remembered||wantAuto;
    status(errors[e.message]||'无法确认操作结果。请检查网络并刷新云端进度。',true)
   }finally{
    if(job===operation){operation=null;renderGit();updateBadge();schedule()}
   }
  }
  window.addEventListener('pagehide',clearSession);
  window.addEventListener('pageshow',e=>{if(e.persisted)start()});
  window.addEventListener('online',()=>kick(true));
  window.addEventListener('storage',e=>{
   if(e.key===PREF&&e.newValue===null&&remembered){
    clearSession();status('其他标签页已清除本机连接。');renderGit();updateBadge()
   }
  });
  document.addEventListener('visibilitychange',()=>kick(!document.hidden));
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-do="save"]'))queueMicrotask(()=>kick(true))
  },true);
  // Keep device preferences and any in-progress local credential read when entering the GM profile.
  function suspend(){
   if(operation)cancel();
   clearTimeout(retryTimer);retryTimer=null
  }
  return {open,leave,start,onSaved,pause,updateBadge,cancel,suspend,resume:()=>kick(true),connected:()=>!!token}
 }
 const github=createGitHubPanel();
 window.sdcCloud={saved,detach,draw,check,preview,leave:leaveMail,stale,github};
 window.addEventListener('online',()=>{if(!client&&configReady)boot();else if(busy)checkAgain=true;else check(false)});
 window.addEventListener('offline',()=>{if(user)say('当前离线，进度保留在本机。',true)});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(current()&&linked.dirty)check(false)}
  else if(current()&&!comparing())check(true)
 });
 window.addEventListener('storage',e=>{if(e.key===LINK&&linked)stale()});
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-do="save"]')&&current())queueMicrotask(()=>check(false))
 },true);
 github.start();boot()
})();
