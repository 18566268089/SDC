'use strict';
// U2-K. Keep menu focus local. All commands still go through the game panel.
const U2Pause=(()=>{
 const esc=U2UI.escape,pane=()=>el('panel');
 const by=key=>pane().querySelector('[data-do="'+key+'"]');
 const active=()=>!!modal&&pane().matches('.uk,.uk-sheet')&&modal!=='pads';
 const btn=(key,label,style='',disabled=false,attr='')=>
  '<button type="button" data-do="'+key+'" class="'+style+'" '+(disabled?'disabled ':'')+attr+'>'+label+'</button>';
 const tab=(key,label,on)=>btn(key,label,'',false,'aria-pressed="'+on+'"');
 const head=(title,info)=>'<header><h2>'+title+'</h2><span>'+info+'</span></header>';
 const pair=(key,value)=>'<div class="uk-mapping"><span>'+key+'</span><strong>'+value+'</strong></div>';
 const archive='<span id="archiveMessage" role="status"></span>';
 const desktop=()=>window.sdcPlatform.isDesktop;
 const version=()=>{const v=window.sdcPlatform.getVersionInfo();return channelName+' v'+esc(v.version)+(v.source==='hot'?' · 已热更':'')};
 const cloud=()=>gmMode||LOCAL_ONLY_SAVES?'':btn('cloud','云存档','',saveSuspended());
 const update=()=>btn('checkupdate','版本与渠道'+(updateState.hasUpdate?' <i>新</i>':''));
 const collision=()=>!readyToSave&&/另一标签页|活动槽已由其他页面修改/.test(saveError);
 let section='audio',guide='keyboard',rootFocus='back',prefFocus='uk-audio',binding='KeyJ',sync=false,fromPause=false;
 function before(next){
  if(next==='pause'&&!modal&&pauseView==='root'){section='audio';rootFocus='back';prefFocus='uk-audio';sync=false}
  if(next==='help'&&modal!=='help')guide=gpState.connected?'gamepad':mobile?'touch':'keyboard';
  if(next==='retreat')fromPause=modal==='pause';
  if(next!=='pause'||!collision())sync=false
 }
 function conflict(){
  return '<div class="uk-sync" role="alert"><b>本页已停止保存</b><span>另一页更新了进度</span>'+btn('uk-sync','查看同步提示')+'</div>'
 }
 function notice(){
  const warning=el('ukWarning');
  if(warning)warning.textContent=saveError?'保存异常 · 请查看暂停页':'';
  const n=el('ukNotice');
  if(!n)return;
  n.classList.toggle('bad',!!saveError);
  const save=by('save');
  if(save)save.disabled=saveSuspended()||collision();
  const alert=n.querySelector('.uk-sync');
  if(collision()&&!alert)n.insertAdjacentHTML('beforeend',conflict());
  if(!collision())alert?.remove();
  if(n.querySelector('#saveText'))el('saveText').hidden=collision();
  if(saveError)archiveMessage('')
 }
 function status(){
  return '<div id="ukNotice"><span id="saveText">'+esc(saveStatus())+'</span>'+archive+'</div>'
 }
 function conflictPage(){
  pane().classList.add('uk-conflict');
  return head('本页已停止保存','多标签页　/　进度冲突')+
   '<div class="uk-split"><section><h3>本机进度</h3><p>另一页更新了进度。</p><p class="uk-warn">本页的写入已停止。</p></section>'+
   '<section><h3>先核对另一页</h3><p>切换到另一页，确认那里保存的是要保留的进度。</p><p>确认后再刷新本页，读取最新的本机存档。</p>'+
   '<p class="uk-warn">刷新会丢弃本页尚未保存的内容。</p></section></div><footer>'+btn('uk-dismiss','返回上一页','uk-primary')+'</footer>'
 }
 function overview(){
  const ab=abyss,br=bossRush,pts=available(),run=ab||br;
  const label=ab?'无尽深渊':br?'首领连战':home?'余烬营地':exActive()?'九境远征':'守夜远征';
  const last=home?btn('camp','营地建设'):run?U2Challenge.quit():finished?btn('nextnight','迎战下一夜'):
   btn('retreat',exActive()?'查看撤离方式':'撤离返回营地','',!!recall||winDelay>0);
  const primary=run?'继续挑战':'继续守夜';
  const nav=btn('back',primary)+btn('inventory','背包与装备')+btn('attributes','角色属性')+
   btn('tree','星盘与技能'+(pts?' <i>+'+pts+'</i>':''))+btn('pview-codex','守夜典籍')+btn('pview-settings','设置');
  const title=home?campRankTitle():ab?'第 '+ab.floor+' 层':br?'首领连战':'第 '+cycle+' 夜';
  const detail=ab?'第 '+ab.floor+' 层 · 连胜 '+ab.cleared+' 层':br?'已击败 '+br.stage+' / 4':
   home?'骑士等级 '+career.level+' · 营地等级 '+campTotalLevel():'击败首领 '+slain+' / '+(route?.exMap?.bosses.length||4)+' · 斩敌 '+kills;
  const context=home?'余烬营地':ab?'贪婪 ×'+abyssRiskMul().toFixed(2):
   br?worldTiers[br.wt].short:exActive()?exMapStageName()+' · 王印 '+trip.ex.seals:modes[mode].name;
  const extra=GM_ENABLED?btn('gmconsole',gmMode?'GM 指令台':'GM 测试'):'';
  return head('暂停',label+'　/　'+version())+
   '<div class="uk-split"><nav>'+nav+'</nav><section class="uk-overview">'+
   '<div class="uk-land '+(ab?'abyss':br?'rush':home?'camp':'field')+'"><h3>'+title+'</h3><span>'+esc(context)+'</span></div>'+
   '<div class="pauseWhisper">'+detail+(home?'':' · 用时 '+duration(run?run.elapsed:elapsed))+'</div>'+
   '<div class="uk-save">'+status()+(saveSuspended()?'<small>'+challengeSaveNote+'</small>':'')+'</div>'+
   '<div class="uk-links">'+last+'</div></section></div>'+
   '<footer><div class="uk-tools">'+btn('save','立即保存','',saveSuspended())+cloud()+extra+
    (window.sdcPlatform.canUpdate&&updateState.hasUpdate?update():'')+(desktop()?btn('quitapp','退出游戏'):'')+
    '</div>'+btn('uk-resume',primary,'uk-primary')+'</footer>'
 }
 function storage(){
  const lock=saveSuspended();
  const details=gmMode?'GM 独立存档 · 普通档管理已暂停':LOCAL_ONLY_SAVES?
   '测试版仅本地存档。更换设备或清理数据前，请先导出存档。':'可导入 v0.6 至 v0.'+SAVE_VERSION+' 存档。';
  return '<h3>存档管理</h3><p>'+details+'</p>'+
   '<div class="uk-tools">'+(gmMode?btn('gmconsole','GM 指令台'):
   btn('export','导出存档','',lock)+btn('import','导入存档','',lock)+cloud()+
   (backupExists()?btn('undo','恢复备份','',lock):''))+(desktop()?btn('savesdir','存档目录'):'')+'</div>'+
   (gmMode?'':'<div class="uk-reset">'+btn('confirm','重置存档','uk-warn')+'</div>')
 }
 function settings(){
  const audio=section==='audio';
  const nav=tab('uk-audio','音画',audio)+btn('controls','键位设置')+btn('pad','触控布局')+
   tab('uk-storage','存档管理',!audio)+update()+btn('help','操作指南');
  const sound='<h3>音画</h3>'+soundMenu()+'<div class="uk-tools">'+btn('full',fullActive()?'退出全屏':'进入全屏')+
   (gmMode?btn('gmconsole','GM 指令台'):'')+'</div>';
  return head('设置','已暂停　/　'+version())+
   '<div class="uk-split"><nav>'+nav+'</nav><section class="uk-detail">'+(audio?sound:storage())+'</section></div>'+
   '<footer><div class="uk-footnote">'+status()+(saveSuspended()?'<small>'+challengeSaveNote+'</small>':'')+
    (desktop()?btn('quitapp','退出游戏'):'')+'</div>'+btn('pview-root','返回暂停','uk-primary')+'</footer>'
 }
 function show(){
  pane().classList.add('uk',pauseView==='settings'?'uk-settings':'uk-root');
  if(sync&&collision())return conflictPage();
  return pauseView==='settings'?settings():overview()
 }
 const slotLabel=k=>({KeyQ:'Q 槽技能',KeyE:'E 槽技能',KeyR:'R 槽技能 / 转向'})[k]||keySlots[k];
 function controls(){
  pane().classList.add('uk','uk-bind');
  const keys=Object.keys(keySlots).map(k=>btn('bind-'+k,slotLabel(k)+'<kbd>'+esc(waitingKey===k?'按键…':keyName(k))+'</kbd>',
   'bindRow'+(waitingKey===k?' listen':''))).join('');
  return head('键位设置','已暂停　/　键盘与鼠标')+
   '<div class="uk-split"><div class="uk-bindings">'+keys+'</div><section class="uk-detail">'+
   '<h3>'+(waitingKey?'正在录入 · '+slotLabel(waitingKey):'键盘改键')+'</h3>'+
   '<p class="uk-message" role="status">'+esc(bindMessage||'选择操作，再按下新键。')+'</p><p>按键冲突时自动交换。Esc 取消录入。</p>'+
   '<h3>固定操作</h3><p>远征中左键轻击，右键重击，中键交互。</p><p>手柄 X 轻击，Y 重击，A 闪避，B 防御。</p>'+
   (!gmMode&&!LOCAL_ONLY_SAVES?btn('github','GitHub 云存档','',saveSuspended()):'')+'</section></div>'+
   '<footer>'+btn('defaults','恢复默认')+btn('pause','完成','uk-primary')+'</footer>'
 }
 function guideRows(){
  const keys=(...list)=>list.map(k=>keyName(k)).join(' / ');
  if(guide==='gamepad')return [
   ['移动 / 疾跑','左摇杆 / LB 或 L3'],['轻击 / 重击','X / Y'],['闪避 / 防御','A / B'],['三槽技能','RB / LT / RT'],
   ['交互 / 血瓶','十字下 / 上'],['回城 / 地面物品或闪光','十字左 / 右'],['背包 / 地图 / 暂停','R3 / Back / Start'],
   ['实时开箱','右摇杆选物，R3 确认。十字下收展背包，右取已发现。'],['独立背包','A 拿放，X 快捷，Y 转向，RB 切栏，LB 属性，RT 整理，B 返回。']
  ];
  if(guide==='touch')return [
   ['移动和疾跑','拖动左侧摇杆，向外推到底疾跑。'],['轻击与重击','按住右下角攻击键可连续出招。'],['闪避与防御','移动中点闪避翻滚，按住防御格挡。'],
   ['技能与血瓶','点击已装配的技能自动瞄准，点血瓶回复生命。'],['交互与搜刮','靠近点交互。点选放入背包或保险匣，也能拖放。点容量旁的箭头收展背包。'],
   ['布局调整','设置中打开触控布局，拖动按键后选择保存布局。']
  ];
  return [
   ['移动 / 疾跑',keys('KeyW','KeyA','KeyS','KeyD')+' 或方向键　·　'+keys('ShiftLeft')],
   ['轻击 / 重击','左键 / 右键　·　'+keys('KeyJ','KeyK')+' 自动瞄准'],
   ['闪避 / 防御',keys('Space','KeyC')+'　·　受击前 0.22 秒内格挡可完美招架'],
   ['三槽技能',keys('KeyQ','KeyE','KeyR')+'　·　营地可切换与升阶'],
   ['交互 / 血瓶 / 背包','中键或 '+keys('KeyG')+'　·　'+keys('KeyF','KeyB')],
   ['回城 / 闪光 / 地图',keys('KeyV','KeyX','Tab')],['指南 / 静音 / 暂停',keys('KeyH','KeyM','KeyP')+' 或 Esc 暂停'],
   ['实时开箱',keys('KeyT')+' 拿取已发现，'+keys('KeyB','KeyG')+' 收展背包，拖动时按 '+keys('KeyR')+' 转向。Esc 关闭。']
  ]
 }
 function help(){
  pane().classList.add('uk','uk-guide');
  const nav=[['keyboard','键盘与鼠标'],['gamepad','手柄'],['touch','触控']].map(([id,name])=>tab('uk-'+id,name,guide===id)).join('');
  return head('操作指南',guide==='gamepad'?'手柄固定映射':guide==='touch'?'横屏操作':'当前键位')+
   '<div class="uk-split"><nav>'+nav+'</nav><section class="uk-detail">'+guideRows().map(([k,v])=>pair(k,esc(v))).join('')+'</section></div>'+
   '<footer><small>开箱时战斗继续，移动、攻防或受击会中断搜索。<br>直接跨夜保留祝福，回营清空。</small>'+
   btn('back',pausedFromMenu?'返回设置':home?'返回营地':'返回战场','uk-primary')+'</footer>'
 }
 function command(raw){
  if(!active())return false;
  if(raw==='uk-resume'){leavePanel();return true}
  if(modal==='pause'){
   if(['uk-audio','uk-storage'].includes(raw)){
    section=raw.slice(3);prefFocus=raw;panel('pause');return true
   }
   if(raw==='uk-sync'||raw==='uk-dismiss'){sync=raw==='uk-sync';panel('pause');return true}
   if(pauseView==='root'){
    if(raw==='pview-settings'){section='audio';prefFocus='uk-audio'}
    if(['pview-settings','pview-codex','attributes','inventory','tree','camp','retreat'].includes(raw))rootFocus=raw
   }else if(/^(gfxq-|gfxfps-)/.test(raw)||['checkupdate','controls','pad','help','confirm','cloud','undo','import'].includes(raw))prefFocus=raw
  }
  if(modal==='help'&&['uk-keyboard','uk-gamepad','uk-touch'].includes(raw)){guide=raw.slice(3);panel('help');return true}
  if(modal==='controls'&&raw.startsWith('bind-'))binding=raw.slice(5);
  if(raw==='back'&&['confirm','import'].includes(modal)){panel('pause');return true}
  return false
 }
 function after(){
  if(modal==='controls'||modal==='help'){
   const warning=document.createElement('span');
   warning.id='ukWarning';warning.className='uk-warn';warning.setAttribute('role','status');
   pane().querySelector('header h2').after(warning)
  }
  notice();
  let focus;
  if(modal==='pause'){
   const root=pauseView==='root';
   focus=sync?'uk-dismiss':root?rootFocus:prefFocus;
   if(root)by(rootFocus)?.setAttribute('aria-current','true')
  }else if(modal==='controls')focus='bind-'+(waitingKey||binding);
  else if(modal==='help')focus='uk-'+guide;
  else focus=modal==='update'&&updateState.confirm?'updCancel':'pause';
  const first=by(focus);
  if(first&&!first.disabled)U2UI.focus(first)
 }
 function back(){
  if(modal==='pause'){
   if(sync)by('uk-dismiss').click();
   else if(pauseView==='settings')by('pview-root').click();
   else leavePanel()
  }else if(modal==='controls'&&waitingKey){waitingKey=bindMessage='';panel('controls')}
  else if(modal==='help')by('back').click();
  else if(modal==='update'&&updateState.confirm)by('updCancel').click();
  else by('pause')?.click()
 }
 const enabled=()=>[...pane().querySelectorAll('button:enabled,input:enabled')].filter(n=>n.clientHeight&&n.clientWidth);
 const current=()=>pane().contains(document.activeElement)?document.activeElement:gpState.focusEl;
 function move(dx,dy){
  const c=current(),all=enabled(),i=all.indexOf(c);
  if(i===-1)return U2UI.focus(all[0]);
  if(c.type==='range'&&dx){
   c.value=Number(c.value)+dx*(gpState.connected?5:1);
   c.dispatchEvent(new Event('input',{bubbles:true}));return
  }
  const r=c.getBoundingClientRect(),inNav=c.closest('nav'),inDetail=c.closest('.uk-detail');
  if(inNav&&dx>0)return U2UI.focus(all.find(n=>n.closest('.uk-split > section'))||all.find(n=>n.closest('footer')));
  if(inDetail&&dx<0&&pane().querySelector('nav')&&!c.previousElementSibling?.matches('button:enabled')){
   return U2UI.focus(pane().querySelector('nav [aria-pressed=true]'))
  }
  if(inNav&&dy){
   const sibling=dy>0?c.nextElementSibling:c.previousElementSibling;
   return U2UI.focus(sibling||(dy>0?all.find(n=>n.closest('footer')):null))
  }
  if(inDetail&&dy<0&&c===inDetail.querySelector('input,button'))return U2UI.focus(pane().querySelector('nav [aria-pressed=true]'));
  let best,score=Infinity;
  for(const node of all){
   const b=node.getBoundingClientRect();
   const x=(b.left+b.right-r.left-r.right)/2,y=(b.top+b.bottom-r.top-r.bottom)/2;
   const d=x*dx+y*dy,w=d+Math.abs(dx?y:x)*2;
   if(d>3&&w<score){best=node;score=w}
  }
  if(best)U2UI.focus(best)
 }
 function page(dir){
  const box=pane().querySelector('.uk-bindings,.uk-detail')||pane();
  box.scrollTop+=dir*box.clientHeight*.8
 }
 function key(e){
  if(!active()||e.altKey||e.ctrlKey||e.metaKey||modal==='controls'&&waitingKey)return false;
  const k=e.code;
  if(k==='Escape'||modal==='pause'&&logicalKey(k)==='KeyP'||modal==='help'&&logicalKey(k)==='KeyH'){
   if(!e.repeat)back();return true
  }
  if(k==='Tab'){
   const list=enabled(),i=list.indexOf(current());
   U2UI.focus(list[(i+(e.shiftKey?-1:1)+list.length)%list.length]);return true
  }
  if(k==='PageDown'||k==='PageUp'){page(k==='PageDown'?1:-1);return true}
  const dx=Number(k==='ArrowRight')-Number(k==='ArrowLeft'),dy=Number(k==='ArrowDown')-Number(k==='ArrowUp');
  if(dx||dy){move(dx,dy);return true}
  if(k==='Enter'||k==='Space'){if(!e.repeat)current()?.click();return true}
  return false
 }
 function pad(just,fire,dx,dy){
  if(!active())return false;
  if(just(1)||just(9))back();
  else if(modal==='controls'&&waitingKey)return true;
  else if(just(0))current()?.click();
  else if(just(6)||just(7))page(just(6)?-1:1);
  else if(fire)move(dx,dy);
  return true
 }
 return {before,show,controls,help,after,command,key,pad,notice,fromPause:()=>fromPause}
})();
