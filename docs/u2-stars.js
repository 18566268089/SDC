'use strict';
// Star chart view. Selection belongs to the panel. Only invest, switchCore and
// respec in the game entry point may spend points or change the character.
const U2Stars=(()=>{
 const visits=new Map();
 const normal=[[7,48],[24,23],[24,71],[40,16],[40,76],[57,27],[57,65],[74,19],[74,76],[92,48]];
 const embers=[[14,45],[49,17],[84,45],[49,73]];
 const group=i=>floor(i/BRANCH_SIZE);
 const reset=()=>visits.clear();
 const badge=(text,cmd,cls,attr='')=>'<button type="button" class="'+cls+'" data-do="'+cmd+'" '+attr+'>'+text+'</button>';
 const selected=on=>'aria-pressed="'+on+'"';
 function command(cmd){
  if(!/^us-[0-4]$/.test(cmd))return false;
  const b=Number(cmd.slice(3));
  focusedTalent=visits.get(b)??b*BRANCH_SIZE;
  panel('tree');return true
 }
 // Left/right step along a route. At a fork up/down choose its other arm.
 // Moving past an end continues into the adjacent branch, including paragon.
 function move(dx,dy){
  if(!dx&&!dy)return false;
  const i=focusedTalent,b=group(i),j=i%BRANCH_SIZE,n=J.branches.length;
  let next;
  if(b===n){
   const d=dx<0?0:dx>0?1:dy<0?2:3;
   next=[[-1,1,1,3],[0,2,1,3],[1,4,1,3],[0,2,1,3]][j][d]
  }else if(dx){
   next=dx>0?[1,3,4,5,6,7,8,9,9,10][j]:[-1,0,0,1,2,3,4,5,6,7][j]
  }else{
   next=dy>0?[2,2,2,4,4,6,6,8,8,8][j]:[1,1,1,3,3,5,5,7,7,7][j]
  }
  focusedTalent=next<0?(b===0?J.talents.length+2:i-1):
   next===(b===n?4:BRANCH_SIZE)?(b===n?0:(b+1)*BRANCH_SIZE):b*BRANCH_SIZE+next;
  panel('tree');
  el('panel').querySelector('.us-star[aria-pressed=true]')?.focus({preventScroll:true});
  return true
 }
 function branches(b){
  const branchTabs=J.branches.map((name,k)=>{
   const rank=branchTotals(k),cap=totals(J.ranks);
   const track=trackBadge(['weapon','extra','arcane','dot,extra'][k],true);
   return badge('<span>'+name+track+'</span><small>'+rank+' / '+cap+'</small><i><em style="width:'+(100*rank/cap)+'%"></em></i>',
    'us-'+k,'us-branch',selected(k===b))
  }).join('');
  const pts=treePoints(),pg=paragonUnlocked();
  return '<div class="us-branches">'+branchTabs+
   '<div class="us-points"><small>天赋可用</small><b>'+pts+'</b></div>'+
   badge('巅峰余烬 <small>'+(pg?'可用 '+paragonPoints():'Lv.'+gearTiers.at(-1).levelCap)+'</small>',
    'us-'+J.branches.length,'us-ember',selected(b===J.branches.length))+'</div>'
 }
 // Paths use the same parent table as canReach. The tip accepts either path.
 function chart(b,pg){
  const coords=pg?embers:normal,base=b*BRANCH_SIZE;
  let paths='',nodes='';
  coords.forEach(([x,y],j)=>{
   const id=base+j,on=id===focusedTalent,open=canReach(id);
   const name=pg?paragonDefs[j].name:J.talents[id][0],rank=pg?career.paragon[j]:career.ranks[id];
   const core=!pg&&isCore(id),active=core&&career.cores.includes(id);
   const state=rank?'us-lit':open?'us-ready':'us-dim';
   const pc=pg?-1:parentNode(id);
   const links=pg?[(j+3)%coords.length]:pc===-2?[j-2,j-1]:pc===-1?[]:[pc-base];
   for(const p of links){
    const lit=pg?paragonUnlocked():career.ranks[p+base]===rankLimit(p+base);
    const [px,py]=coords[p];
    paths+='<line x1="'+px+'" y1="'+py+'" x2="'+x+'" y2="'+y+'" class="'+(lit?(rank?'us-gold':'us-open'):'')+'"/>'
   }
   const label=(active?'已激活 · ':'')+name+' '+rank+(pg?' 阶':' / '+rankLimit(id));
   const mark='<span class="us-mark"><b>'+rank+'</b></span>';
   const title='<span class="us-label">'+name+'</span>';
   nodes+=badge(mark+title,'node-'+id,'us-star '+state+(core?' us-core':'')+(active?' us-active':''),
    selected(on)+' style="left:'+x+'%;top:'+y+'%" aria-label="'+label+'"')
  });
  return '<div class="us-chart" aria-label="'+(pg?'巅峰余烬':J.branches[b]+'星图')+'">'+
   '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+paths+'</svg>'+nodes+'</div>'
 }
 // Field names and units only. Values come from the same rows as combat.
 const fields={
  force:['武器伤害'],tempo:['轻击攻速'],sunder:['破防','精英与首领伤害:amp'],chase:['回复耐力:value:n'],
  store:['闪避消耗:value:-n','蓄力提速:speed'],qRush:['武器攻速','重击消耗:cost:-'],pressure:['伤害与削韧'],
  lung:['耐力上限:value:n','最大生命:hp'],footwork:['格挡与闪避:value:-n'],breath:['耐力恢复'],
  retaliation:['反击与派生'],stone:['减伤','全伤害:amp'],durable:['护盾量与时长'],grit:['吸血效率','血瓶护盾:shield'],
  conduct:['奥术伤害'],fireRange:['范围与伤害'],frostRange:['范围与索敌','冷却缩减:cd'],
  contract:['召唤伤害','召唤攻速:speed'],resonance:['奥术伤害','冷却缩减:cd'],protection:['每个单位增伤','每个单位减伤:armor'],
  crystal:['技能伤害','回复耐力:st:n'],venom:['持续伤害','异常时长:duration'],echo:['追加伤害'],sharp:['暴击率','暴击伤害:crit'],
  raid:['移速','追加伤害:amp'],secret:['寻宝率','额外掉落:chance'],spread:['叠层上限:value:n','首领跳伤:boss'],
  echoCrit:['追加暴击率','回复耐力:st:n']
 };
 const paragonFields=[['攻击力:power'],['最大生命:hp','减伤:armor'],['全专伤精通:mastery','冷却:cd:-'],['寻宝率:luck','经验获取:xp']];
 function compare(i,r,pg,full){
  const row=pg?paragonDefs[i-J.talents.length]:TALENTS[i];
  const rules=pg?paragonFields[i-J.talents.length]:fields[row.code];
  if(!rules)return '';
  return '<div class="us-effects"><small>节点加成</small><small>当前</small><small>'+(full?'满阶':'下一阶')+'</small>'+
   rules.map(v=>{
    const [title,key='value',type='']=v.split(':'),flat=type.endsWith('n');
    const amount=n=>n===0?'0':(type.startsWith('-')?'−':'+')+
     Number(((pg?pEff(n):n)*row.paramsJson[key]*(flat?1:100)).toFixed(2))+(flat?'':'%');
    return '<span>'+title+'</span><b>'+amount(r)+'</b><em>'+(full?'—':amount(r+1))+'</em>'
   }).join('')+'</div>'
 }
 function condition(i,pg){
  if(pg)return paragonUnlocked()?'巅峰已解锁':'角色达到 Lv.'+gearTiers.at(-1).levelCap+' 解锁';
  const p=parentNode(i);
  if(p===-1)return '无前置要求';
  if(canReach(i))return '前置已满足';
  return '先点满'+(p===-2?'「'+J.talents[i-2][0]+'」或「'+J.talents[i-1][0]+'」':'「'+J.talents[p][0]+'」')
 }
 function details(i,b,pg){
  const t=pg?paragonDefs[i-J.talents.length]:TALENTS[i],rank=pg?career.paragon[t.idx]:career.ranks[i];
  const active=career.cores.includes(i),learned=t.isCore&&rank,full=!pg&&rank===rankLimit(i);
  const replace=learned&&!active&&career.cores.length>=coreSlotCap();
  const ready=canReach(i),points=pg?paragonPoints():treePoints();
  const hint=learned?(active?'核心已激活':replace?'在下方选择要替换的核心':'已学习，激活后生效'):condition(i,pg);
  let label=full?'已满阶':!ready?'尚未解锁':!points?(pg?'巅峰点数不足':'天赋点数不足'):pg?'投入 1 点巅峰余烬':'投入 1 点';
  let control=badge(label,'invest-'+i,'u2-btn primary',canInvest(i)?'':'disabled');
  if(learned)control=replace?'':badge(active?'卸下核心':'激活核心','toggle','u2-btn'+(active?'':' primary'));
  const tag=pg?'巅峰余烬':J.branches[b]+(t.isCore?' · 核心':' · 天赋');
  const desc=keyText(t.desc).replaceAll('；','，');
  const extra=pg?'第 11 点起收益递减。':t.isCore&&!rank?
   (career.cores.length<coreSlotCap()?'学习后自动激活。':'核心槽已满，学习后可替换。'):'';
  return '<aside class="us-detail" aria-live="polite"><div class="us-brow">'+tag+'<small>'+rank+(pg?' 阶':' / '+rankLimit(i)+' 阶')+'</small></div>'+
   '<h3>'+t.name+'</h3><div class="us-copy"><p>'+U2UI.escape(desc)+'</p>'+compare(i,rank,pg,full)+(extra?'<small>'+extra+'</small>':'')+
   '</div><div class="us-info '+(ready?'us-ok':'')+'">'+hint+'</div>'+control+'</aside>'
 }
 function footer(i,pg){
  const ids=career.cores,cap=coreSlotCap(),replace=!pg&&isCore(i)&&career.ranks[i]&&!ids.includes(i)&&ids.length>=cap;
  const slots=Array.from({length:cap},(_,s)=>{
   const id=ids[s];
   if(id===undefined)return '<span class="us-empty">空槽</span>';
   return badge((replace?'替换 ':'')+J.talents[id][0],replace?'slot-'+s:'node-'+id,'us-slot'+(replace?' us-replace':''),selected(id===i))
  }).join('');
  const used=totals(career.ranks)+totals(career.paragon);
  const help=cap<4?'Lv.'+(cap===2?20:40)+' 或世界 '+(cap===2?'Ⅱ':'Ⅲ')+' 阶扩槽':'核心槽已全部解锁';
  return '<div class="us-footer"><div>激活核心 '+ids.length+' / '+cap+'<small>'+help+'</small></div>'+slots+
   badge(home?'重置 · '+Econ.format(resetFee())+' 金':'回营后可重置','respec','us-reset',home&&used?'':'disabled')+'</div>'
 }
 function html(){
  const i=focusedTalent,b=group(i),pg=b===J.branches.length;
  visits.set(b,i);
  const info='<div class="us-status"><b>Lv.'+career.level+'</b> 经验 '+xp+' / '+experienceGoal+
   '<span>天赋已投 '+totals(career.ranks)+' / '+maxRanks+'</span>'+
   (!home||bonusIds.length?badge('当局祝福','bless','us-bless'):'')+'</div>';
  return '<section class="us-stars">'+branches(b)+'<div class="us-middle"><div class="us-sky">'+info+chart(b,pg)+
   '<div class="us-key"><span>已投入</span><span>可学习</span><span>未解锁</span><span>双菱为核心</span></div></div>'+
   details(i,b,pg)+'</div>'+footer(i,pg)+'</section>'
 }
 return {command,move,reset,html}
})();
