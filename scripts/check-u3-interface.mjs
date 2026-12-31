// U3. A common set of camp views at the same progression level in disposable profiles.
import {economyTest} from './economy-fixture.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const opt=k=>process.argv.find(v=>v.startsWith('--'+k+'='))?.split('=')[1];
const revision=opt('revision'),out=opt('capture'),rows=[];
if(out)await mkdir(out,{recursive:true});
const views='inventory vault merchant alchemy antiquary raven tree master smith enchanter archive gallery bestiary camp board achievements astrologer priest insure respec bless gate exOrders chronicle pause help controls update confirm'.split(' ');
function setup(){
 init();pendingStoryQueue=[];dialogueState=null;leavePanel();story.stage='S8';story.ravenPresent=true;
 for(const k of REBUILD_KEYS)story.rebuilt[k]=true;
 worldBubbles=[];readyToSave=false;notice=0;
 updateRadar();render();hud();
 check(sdcPlatform.isBeta&&LOCAL_ONLY_SAVES&&!window.sdcCloud,'beta');
 const style=document.createElement('style');style.textContent='#game .panel{animation:none!important}';document.head.append(style);
 window.requestAnimationFrame=()=>0
}
function view(k){
 if(modal)leavePanel();
 panel(k);
 return [modal,el('panel').className]
}
function audit(){
 const game=el('game'),panel=el('panel');
 const rect=e=>e.getBoundingClientRect();
 const outer=rect(game),bounds=rect(panel),before=getComputedStyle(game,'::before');
 const badge=document.createElement('span');
 for(const prop of before)badge.style.setProperty(prop,before.getPropertyValue(prop));
 badge.textContent=JSON.parse(before.content);game.append(badge);
 const mark=rect(badge);badge.remove();
 const issues=new Set(),texts=[];
 const walker=document.createTreeWalker(panel,NodeFilter.SHOW_TEXT);
 let node;
 while(node=walker.nextNode()){
  const e=node.parentElement,t=node.data.trim();
  if(!t||!e.checkVisibility({visibilityProperty:true,opacityProperty:true})||e.matches('style,script,option'))continue;
  const range=document.createRange();range.selectNodeContents(node);
  for(const r of range.getClientRects()){
   if(!r.width||!r.height||r.top>bounds.bottom||r.bottom<bounds.top)continue;
   const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
   // Off-screen children of a scrollable list may return a text range in
   // the footer. Only count a label if it is actually painted there.
   if(!hit||!e.contains(hit))continue;
   const f=Number.parseFloat(getComputedStyle(e).fontSize);
   if(r.top<mark.bottom&&r.bottom>mark.top&&r.left<mark.right&&r.right>mark.left)issues.add('badge '+t.slice(0,16));
   texts.push([f,t.slice(0,10)])
  }
 }
 const buttons=U2UI.actions(panel);
 const header=panel.querySelector('header')||panel;
 const close=header.querySelector('[data-do="back"],button.close');
 const nav=panel.querySelector('[data-u2-services]');
 for(const e of buttons){
  const r=rect(e);
  if(e.closest('.u2-vault .u2-row')&&e.scrollWidth>e.clientWidth+1)issues.add('vault command overflow '+e.dataset.cmd);
  if(r.left<outer.left-2||r.right>outer.right+2)issues.add('width '+e.innerText.slice(0,14))
 }
 const prim=panel.querySelector('button.primary:enabled,.uk-primary:enabled')||buttons[0];
 if(bounds.left<outer.left-1||bounds.top<outer.top-1||bounds.right>outer.right+1||bounds.bottom>outer.bottom+1)issues.add('panel outside game');
 const focus=prim&&(()=>{gpSetFocus(prim);const cs=getComputedStyle(prim),state=[cs.outlineColor,cs.outlineStyle,cs.outlineWidth,cs.outlineOffset,cs.clipPath!=='none'];gpClearModalFocus();return state})();
 if(!buttons.length||!texts.length)issues.add('empty page');
 if(focus&&focus[0]!=='rgb(129, 220, 223)')issues.add('focus '+focus[0]);
 if(focus&&(focus[1]!=='solid'||focus[2]!=='2px'||focus[4]))issues.add('incomplete focus');
 if(mark.left<outer.left-1||mark.right>outer.right+1||mark.top<outer.top-1||mark.bottom>outer.bottom+1)issues.add('badge outside game');
 return {panel:panel.className,issues:[...issues],at:[Math.round(mark.left),Math.round(mark.top)],nav:nav?.innerText,close:close?.innerText,buttons:buttons.length,
 small:texts.sort((a,b)=>a[0]-b[0]).slice(0,2),focus}
}
const continuity=async(page,touch)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(setup);await page.waitForTimeout(80);
 const result=await page.evaluate(()=>{
  const root=el('panel'),wallet=()=>JSON.stringify({bag:p.bag,worn:p.gear,vault,safe,gold:campGold(),career});
  const data=wallet();let count=0;
  for(const k of ['inventory','vault','merchant','raven','alchemy','antiquary','smith','enchanter','tree','master','archive','gallery','gate']){
   if(modal)leavePanel();
   panel(k);
   const close=root.querySelector('button[data-do="back"] [data-u-keys],button.u2-close [data-u-keys]');
   check(close,'missing return '+k);
   const source=close.parentNode;
   const buttons=[...root.querySelectorAll('[aria-pressed=true]')];
   const verify=(device,key)=>{
    gpState.connected=device!=='touch';U2UI.input(device);
    check(close.isConnected&&source===close.parentNode&&close.textContent===key&&!!close.hidden===!key,k+' '+device);
    check(buttons.every(b=>b.isConnected&&b.getAttribute('aria-pressed')==='true'),k+' selection changed');
    check(getComputedStyle(root).animationName==='none','reduced motion '+k)
   };
   verify('pad','B');verify('keys','Esc');verify('touch','');
   U2UI.input(mobile?'touch':'keys');
   check(wallet()===data,k+' changed bag, gold or career');
   count++
  }
  leavePanel();
  return count
 });
 const select=s=>page.locator(s).first().click();
 await select('[data-dock=services]');
 for(const name of ['smith','merchant','archive']){
  await select('#u2Services [data-service="'+name+'"]');
  const close=page.locator('#panel [data-do="back"]').first();
  assert.match(await close.innerText(),/返回目录/);
  await close.click();
  assert.deepEqual(await page.evaluate(()=>[modal,document.activeElement.dataset.service]),['u2Services',name])
 }
 await page.keyboard.press('Escape');
 console.log(touch?'Touch':'Desktop',result,'views, in-place device changes, return to originating directory row OK')
};
for(const touch of [false,true])await economyTest(async page=>{
 await page.evaluate(setup);await page.waitForTimeout(100);
 for(const [width,height] of (touch?[[568,320],[667,320],[844,390]]:[[1280,720],[1920,1080]])){
  await page.setViewportSize({width,height});
  for(const k of views){
   const state=await page.evaluate(view,k);
   if(out&&width<=1280)await page.screenshot({path:join(out,width+'-'+k+'.png'),animations:'disabled'});
   const row={width,height,k,state,...await page.evaluate(audit)};
   rows.push(row);
   if(row.issues.length||state[0]!==k)console.log(width,k,state[0],row.issues.join(', '))
  }
  console.log(width,'done')
 }
 if(!revision)await continuity(page,touch);
},{revision,touch});
if(out)await writeFile(join(out,'audit.json'),JSON.stringify(rows,null,1));
if(!revision){
 assert.deepEqual(rows.filter(r=>r.issues.length||r.k!==r.state[0]).map(r=>[r.width,r.k,r.issues]),[]);
 console.log(rows.length,'layouts, visible type / channel label and control focus OK')
}
