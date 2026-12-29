'use strict';
// U2-L. These views inspect existing state. Saving, installing and updating stay in the host.
window.U2System=(()=>{
 const esc=value=>U2UI.escape(value), pane=()=>el('panel'), by=k=>pane().querySelector('[data-do="'+k+'"]');
 const active=()=>['update','import','confirm','cloud','github'].includes(modal)&&pane().classList.contains('ul');
 const btn=(key,label,style='',disabled=false)=>'<button type="button" data-do="'+key+'" class="'+style+'"'+
  (disabled?' disabled':'')+(style==='selected'?' aria-current="true"':'')+'>'+label+'</button>';
 const pair=(name,value,diff=false)=>'<div class="ul-pair'+(diff?' ul-diff':'')+'"><span>'+name+'</span><strong>'+value+'</strong></div>';
 const risk=text=>'<p class="ul-risk">'+text+'</p>';
 const note=text=>'<p class="ul-note">'+text+'</p>';
 const cancel=()=>btn('pause','取消');
 const footer=(msg,buttons)=>'<footer><span>'+msg+'</span><div>'+buttons+'</div></footer>';
 const date=time=>time&&Number.isFinite(+new Date(time))?esc(new Date(time).toLocaleString('zh-CN',{hour12:false})):'暂无记录';
 const place=s=>s.home?'余烬营地':'第 '+esc(s.runNumber)+' 次远征';
 const local=()=>({home,runNumber,hero:p,career,vault,time:saveTime,version:exRiskSaveVersion(),channel:BETA_SAVES?'beta':'stable'});
 function head(title,tag,kind){
  pane().classList.add('ul','ul-'+kind);
  return '<header><h2>'+title+'</h2><span>'+tag+'</span></header>'
 }
 function split(nav,detail){
  return '<div class="ul-split"><nav>'+nav+'</nav><section class="ul-detail">'+detail+'</section></div>'
 }
 function storage(hasBackup){
  const info=readyToSave?'骑士 '+esc(career.level)+' 级　·　'+place(local()):'请先检查存档状态';
  const head='<div id="ulLocal"><h3>'+channelName+'　·　本机进度</h3><span>'+info+'</span></div>';
  if(hasBackup===undefined||gmMode)return head;
  return head+'<div class="ul-facts">'+
   (readyToSave?pair('随身金币',esc(Econ.format(coins(local()))))+pair('物品','行囊 '+p.bag.length+' 组　·　仓库 '+vault.items.length+' 组'):'')+
   pair('本地备份',hasBackup?'已保留一份，可先查看':'暂无')+'</div>'
 }
 const coins=s=>s.hero.bag.reduce((n,o)=>n+(o.kind==='currency'?o.count:0),0);
 function slot(title,s,base){
  const heading='<h3>'+title+'</h3>';
  if(!s)return '<article>'+heading+note('本机进度未就绪，无法核对。')+'</article>';
  const money=coins(s);
  const gear=s.hero.gear.map(o=>o?esc(catalog[o.key]?.[1]||o.key):'空').join(' · ');
  return '<article>'+heading+'<strong>骑士 '+esc(s.career.level)+' 级　·　'+place(s)+'</strong>'+
   note((s.channel==='beta'?'测试版':'正式版')+' · 存档格式 '+esc(s.version)+'　·　'+date(s.time))+
   pair('随身金币',esc(Econ.format(money)),base&&money!==coins(base))+
   pair('行囊物品',s.hero.bag.length+' 组',base&&s.hero.bag.length!==base.hero.bag.length)+
   pair('仓库物品',s.vault.items.length+' 组',base&&s.vault.items.length!==base.vault.items.length)+
   '<p class="ul-gear">穿戴　'+gear+'</p></article>'
 }
 function importView(s){
  const backup=saveSource==='backup',from=backup?'本地备份':'导入文件',canBackup=readyToSave||!ECONOMY_ENABLED;
  const base=readyToSave?local():null;
  return head(backup?'恢复备份':'导入存档',channelName+'　/　存档管理','import')+
   '<section><div class="ul-compare">'+slot('本机进度',base)+slot(from,s,base)+'</div>'+
   risk('确认后，'+from+'将替换本机的背包、仓库、穿戴和远征进度。')+
   note(canBackup?'替换前会备份当前进度。'+(backupExists()?'上一次备份将被覆盖。':''):'当前进度无法保存，已有备份不会被替换。')+'</section>'+
   footer('<span id="archiveMessage" role="status"></span>',cancel()+btn('export','导出当前进度','',!readyToSave)+btn('applysave','确认替换','danger'))
 }
 function reset(){
  return head('清空本地存档',channelName,'reset')+
   '<section>'+storage()+risk('清空后无法撤销。')+'<p>仓库、扩容、珍藏馆、背包、穿戴和角色进度都将清空。</p></section>'+
   footer('',cancel()+btn('reset','清空并重新开始','danger'))
 }
 let history=false;
 function before(k){
  if(k==='update'&&(modal!==k||updateState.confirm||['downloading','applied'].includes(updateState.status)))history=false
 }
 function releaseLog(vi){
  const past=window.sdcPlatform.getReleaseLog?.()||[];
  const match=past.find(r=>r.build===vi.build&&r.version===vi.version);
  const current={...vi,notes:vi.notes||match?.notes,time:vi.time||match?.time};
  return [current,...past.filter(r=>r.build<vi.build)]
 }
 const progress=s=>{
  const pr=s.progress;
  if(!pr)return '正在下载并校验'+s.targetName+'…';
  return '正在下载并校验'+s.targetName+'　'+esc(pr.step)+' / '+esc(pr.total)+
   '<progress max="'+esc(pr.total)+'" value="'+esc(pr.step)+'"></progress>'+note(esc(pr.file))
 };
 function releaseInfo(s,pf){
  if(s.status==='downloading')return progress(s);
  if(s.status==='applied')return s.targetName+' v'+esc(s.appliedVersion)+' 已就绪，重启后生效。';
  if(s.status==='error')return '<span class="ul-error">'+esc(s.msg)+'</span>';
  if(s.status==='checking')return '正在检查'+channelName+'更新…';
  if(s.hasUpdate&&s.remote){
   const r=s.remote;
   return '<b>发现新版本　v'+esc(r.version)+'</b>　'+Math.max(1,Math.round((s.downloadBytes||0)/1024))+' KB'+
    (r.time?note('发布时间　'+date(r.time)):'')+'<p>'+esc(r.notes)+'</p>'
  }
  if(!pf.isNative)return '网页版保存进度并刷新后，载入当前渠道的最新内容。';
  if(!pf.canUpdate)return '当前客户端不支持在线更新。';
  return s.status==='done'?'当前已是'+channelName+'最新版本。':'可在此检查当前渠道的更新。'
 }
 function version(){
  const pf=window.sdcPlatform,s=updateState,log=releaseLog(pf.getVersionInfo()),vi=log[0];
  const header=head('版本与渠道',pf.isDesktop?'Windows':pf.isAndroid?'Android':'网页','version');
  const downloading=s.status==='downloading',busy=downloading||s.status==='checking',ready=s.status==='applied';
  const reason=channelBlockReason(),warning=(LOCAL_ONLY_SAVES?'测试版仅本地存档。':'')+'测试进度无法导入正式版。';
  if(s.confirm){
   pane().classList.add('ul-switch');
   return header+'<section><h3>切换到'+otherChannelName+'？</h3>'+
    pair('当前渠道',channelName+'　v'+esc(vi.version))+pair('目标渠道',otherChannelName)+
    '<p>先保存本机进度，再'+(pf.isNative?'下载目标版本并重启游戏。':'打开'+otherChannelName+'网页。')+'</p>'+
    risk(warning)+note(BETA_SAVES?'两版存档各自保留，正式版只读取正式存档。':'两版存档各自保留。首次进入测试版会从新档开始，可手动导入正式版导出的副本。')+'</section>'+
    footer(esc(reason),btn('updCancel','取消')+btn('updConfirm','确认切换到'+otherChannelName,'danger',!!reason||busy))
  }
  const nav=btn('ul-current','当前版本',history?'':'selected',downloading)+
   (pf.canUpdate&&!ready?btn('updCheck','检查更新','',busy):'')+
   btn('ul-history','更新记录',history?'selected':'',downloading)+
   (!ready?btn('updSwitch','切换到'+otherChannelName,'switch',!!reason||busy):'');
  let detail,action='';
  if(history){
   detail='<h3>'+channelName+'　·　更新记录</h3>'+log.map((r,i)=>'<article>'+pair('v'+esc(r.version)+(i?'':'　·　当前版本'),date(r.time))+
    '<p>'+esc(r.notes||'此版本未附更新说明。')+'</p></article>').join('')
  }else{
   detail='<h3>当前渠道　·　'+channelName+'</h3>'+pair('当前版本','v'+esc(vi.version))+
    pair('构建号',esc(vi.build))+(vi.time?pair('发布时间',date(vi.time)):'')+
    '<div class="ul-status" role="status">'+releaseInfo(s,pf)+'</div>';
   if(ready)action=btn('updReload','立即重启生效','primary');
   else if(!pf.isNative)action=btn('updReload','保存并刷新','primary');
   else if(pf.canUpdate&&s.hasUpdate)action=btn('updApply','拉取更新','primary',busy)
  }
  detail+=risk(warning)+(reason?note(esc(reason)):'');
  return header+split(nav,detail)+footer(downloading?'请勿关闭游戏。':'',btn('pause',pauseView==='settings'?'返回设置':'返回暂停','',downloading)+action)
 }
 function cloud(k){
  const tab=(name,title)=>btn(name,title,k===name?'selected':'',k===name);
  return head('云存档',channelName+'　/　存档管理','cloud')+split(tab('cloud','邮箱云存档')+tab('github','GitHub 云存档'),'<div id="cloudBody"></div>')+
   footer('读取会替换本机进度，上传会写入云端。',btn('back',pauseView==='settings'?'返回设置':'返回暂停'))
 }
 const pending=()=>pane().querySelector('#cloudBody [data-ul=cancel]');
 function cloudReady(box){
  if(!box||!pane().contains(box))return;
  const confirm=box.classList.contains('confirm');
  for(const n of pane().querySelectorAll('nav button'))n.disabled=n.dataset.do===modal||confirm||box.dataset.busy==='1';
  if(by('back'))by('back').textContent=confirm?'返回对比':pauseView==='settings'?'返回设置':'返回暂停';
  if(pending())U2UI.focus(pending());
  else if(!pane().contains(document.activeElement))U2UI.focus(by('back'))
 }
 function after(){
  U2Failures.protect();
  if(modal==='cloud'||modal==='github'){cloudReady(el('cloudBody'));return}
  const focus=modal!=='update'?'pause':updateState.confirm?'updCancel':history?'ul-history':'ul-current';
  if(!by(focus)?.disabled)U2UI.focus(by(focus))
 }
 function command(key){
  if(!active())return false;
  if(U2Failures.stop(key))return true;
  if(modal==='update'){
   if(updateState.status==='downloading')return true;
   if(key==='ul-current'||key==='ul-history'){history=key==='ul-history';panel('update');return true}
   if(key==='updCheck')history=false
  }
  if(key==='back'&&pending()){pending().click();return true}
  return false
 }
 function back(){
  const b=pending()||by('updCancel')||by('back')||by('pause');
  if(b&&!b.disabled)b.click()
 }
 const current=()=>pane().contains(document.activeElement)?document.activeElement:gpState.focusEl;
 const enabled=()=>[...pane().querySelectorAll('button:enabled,input:enabled,a[href]')].filter(n=>n.clientWidth&&n.clientHeight);
 function step(delta){
  const a=enabled(),i=a.indexOf(current());
  U2UI.focus(a[(i+delta+a.length)%a.length])
 }
 function move(dx,dy){
  const c=current();
  if(c?.closest('nav')&&dx>0)return U2UI.focus(enabled().find(n=>!n.closest('nav')));
  const nav=pane().querySelector('nav button:enabled');
  if(dx<0&&c?.closest('section')&&nav)return U2UI.focus(nav);
  step(dx||dy)
 }
 function page(d){
  const box=pane().querySelector('section');
  if(box)box.scrollTop+=d*box.clientHeight*.8
 }
 function key(e){
  if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return false;
  const k=e.code;
  if(k==='Escape'){if(!e.repeat)back();return true}
  if(k==='Tab'){step(e.shiftKey?-1:1);return true}
  if(e.target.closest?.('input,textarea,select'))return false;
  if(k==='PageUp'||k==='PageDown'){page(k==='PageDown'?1:-1);return true}
  const dx=+(k==='ArrowRight')-+(k==='ArrowLeft'),dy=+(k==='ArrowDown')-+(k==='ArrowUp');
  if(dx||dy){move(dx,dy);return true}
  if(k==='Enter'||k==='Space'){if(!e.repeat)current()?.click();return true}
  return false
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))back();
  else if(just(0))current()?.click();
  else if(just(6)||just(7))page(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {active,before,after,storage,importView,reset,version,cloud,cloudReady,command,key,pad}
})();
