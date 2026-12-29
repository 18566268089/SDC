'use strict';
// U2-M. Describe only what the existing local writer has confirmed. No writes,
// reloads, automatic retry or duplicate settlement from this view.
const U2Failures=(()=>{
 const pane=()=>el('panel'),esc=value=>U2UI.escape(value);
 const btn=(cmd,label,cls='',disabled=false)=>'<button type="button" data-do="'+cmd+'" class="'+cls+'"'+
  (disabled?' disabled':'')+'>'+label+'</button>';
 function kind(){
  if(!saveError)return '';
  if(readyToSave)return 'write';
  if(/另一标签页|活动槽已由其他页面修改/.test(saveError))return 'conflict';
  if(/存档已变化|回读失败/.test(saveError))return 'uncertain';
  return 'read'
 }
 const blocked=()=>['conflict','uncertain'].includes(kind());
 const label=type=>({write:'本机保存失败',conflict:'本页已停止保存',uncertain:'写入结果待核对',read:'读档异常 · 暂停写入'}[type]||'');
 function banner(){
  const type=kind(),detail=type==='conflict'?'另一页更新了进度':type==='read'?'先核对原存档':type==='write'?'请保留本页':'请先核对存档';
  return '<div class="uk-sync" role="alert"><b>'+label(type)+'</b><span>'+detail+'</span>'+
   btn('uk-sync',type==='conflict'?'查看同步提示':type==='read'?'查看恢复方式':'查看保存提示')+'</div>'
 }
 function advice(){
  if(/quota|容量|空间不足|存档过大/i.test(saveError))return ['请先检查存储空间','腾出设备空间后再试。请勿清除游戏数据。'];
  if(/securityerror|权限|禁用本地存储|access.*denied/i.test(saveError))return ['请检查存储权限','允许本机保存游戏数据后再试。'];
  return ['本次写入未完成','请检查存储空间和写入权限，再重试保存。']
 }
 const line=(text,tone='')=>'<p class="'+tone+'">'+text+'</p>';
 const alert=text=>line(text,'um-risk');
 const last=()=>saveTime?line('本页上次保存　'+new Date(saveTime).toLocaleTimeString('zh-CN',{hour12:false}),'um-time'):'';
 function sheet(title,context,source,states,action,steps,left,right){
  pane().classList.add('um');
  return '<header><h2>'+title+'</h2><span>'+context+'</span></header>'+
   '<div class="um-body" role="alert"><aside><h3>'+source+'</h3>'+states+'</aside>'+
   '<section><h3>'+action+'</h3>'+steps+'<small id="archiveMessage" role="status"></small></section></div>'+
   '<footer><div>'+left+'</div><div>'+right+'</div></footer>'
 }
 function details(){
  pane().classList.add('uk-conflict');
  const type=kind(),back=btn('uk-dismiss','返回上一页'),copy=!gmMode&&!saveSuspended()?btn('export','导出本页进度'):'';
  if(type==='conflict')return sheet(label(type),'多标签页　/　'+channelName,'本机进度',
   line('另一页有更新','um-hint')+alert('本页写入已停')+last(),'先核对另一页的进度',
   line('切换到另一页，确认要保留的进度已保存。')+line('确认后再刷新本页，读取最新的本机存档。')+
   alert('刷新会丢失本页未保存的内容。'),copy,back);
  if(type==='uncertain')return sheet(label(type),channelName,'本机进度',line('无法确认保存结果','um-hint')+alert('本页写入已停'),
   '先核对本机存档',line('请保留本页，核对最近的存档和备份。')+alert('确认结果前，请勿重复交易或覆盖进度。'),copy,back);
  if(type==='read'){
   const denied=/禁用本地存储/.test(saveError);
   return sheet(label(type),channelName,'本机进度',line('原存档未能读取','um-hint')+alert('当前进度无法保存'),
    denied?'先检查存储权限':'先确认可用的备份',line(denied?'请检查浏览器是否允许此站点存储数据。':'在存档管理中选择本地备份或导入文件，核对后再决定是否恢复。')+
    alert('当前画面不能代表原有进度，请勿直接重置。'),back,gmMode?'':btn('uk-recover','前往存档管理'))
  }
  const [action,hint]=advice(),retry=readyToSave&&!saveSuspended();
  return sheet(label(type),channelName+'　/　请保留本页','本机进度',line('当前进度仍在本页','um-ok')+alert('尚未保存')+last(),action,
   line(hint)+alert('刷新或关闭可能丢失未保存的进度。')+(retry?'':line('当前活动暂停保存。')),
   back,copy+(retry?btn('save','重试保存','primary'):''))
 }
 function receipt(r){
  pane().classList.add('ur-retry');
  const retry=readyToSave&&!saveSuspended(),peer=kind()==='conflict';
  const [action,hint]=retry?advice():peer?['另一页更新了进度','本页已停止写入。请先导出本次结果，再核对另一页的进度。']:
   ['请先导出本次结果','当前无法继续写入，请核对本机存档和备份。'];
  return sheet(retry?'结算尚未写入':'结算写入已暂停','请保留本页','本次战报',
   line('第 '+esc(r.cycle)+' 夜　·　'+(r.result==='death'?'阵亡':'撤离成功'))+
   line('结算已生成','um-ok')+alert(retry?'尚未保存':peer?'另一页已更新':'写入结果待核对'),
   action,line(hint)+(retry?line('重试只保存本次结果，不会重复发放奖励。'):'')+
   alert('请勿刷新或关闭本页，以免丢失本次结果。'),
   btn('ex-download','导出当前进度',retry?'':'primary'),btn('ex-retry','重试保存',retry?'primary':'',!retry))
 }
 // The active slot may change while a destructive confirmation is already visible.
 const guarded=['applysave','reset','updConfirm','updReload','updSwitch','updApply'];
 function protect(){
  if(!blocked()||!pane().classList.contains('ul'))return;
  const buttons=[...pane().querySelectorAll('button')].filter(b=>guarded.includes(b.dataset.do));
  if(!buttons.length)return;
  const move=buttons.includes(document.activeElement)||buttons.includes(gpState.focusEl);
  for(const b of buttons)b.disabled=true;
  const msg=kind()==='conflict'?'另一页已更新进度，本页已停止保存。':'写入结果待核对，本页已停止保存。';
  if(!el('umBlocked')){
   const section=pane().querySelector('section');
   section.insertAdjacentHTML('afterbegin','<p id="umBlocked" role="alert">'+msg+'请返回暂停页查看。</p>');
   section.scrollTop=0
  }
  if(move)U2UI.focus(pane().querySelector('[data-do=updCancel],[data-do=pause]'))
 }
 function changed(){
  const warning=el('saveWarning'),type=kind();
  warning.hidden=!saveError;
  warning.textContent=saveError?label(type)+(type==='conflict'?' · 另一页更新了进度':'')+'　暂停查看':'';
  if(!saveError||!modal)return;
  if(modal==='summary'&&exRetry&&!readyToSave&&pane().classList.contains('ur-retry'))panel('summary');
  else if(modal==='pause'&&pane().classList.contains('uk-conflict'))panel('pause');
  else protect()
 }
 return {kind,blocked,banner,details,receipt,protect,changed,stop:key=>blocked()&&guarded.includes(key)}
})();
