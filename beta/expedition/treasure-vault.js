'use strict';
// One world object owns one lock and one or two independent 4×4 surfaces.
// The secondary surface is never registered as a second map entity.
function exVaultText(){return exCfg('treasure').treasureVault}
function exVaultCreate(m){
 if(!Econ.active||m.lootVersion!==1||!exCfg('treasure').treasureVaultEnabled)return;
 const state=m.lootState,site=m.mural;
 // A directed trial uses the old free-standing display's audited footprint.
 // Do not consume an ordinary chance, put a key behind a lock or add an item ID.
 if(!site||!exWorldPreflight(m))throw Error('宝库入口或凭据不可达');
 const proof=m.sites.find(q=>!q.secret&&!['locked','key','corpse','loose'].includes(q.kind)&&
  chests.some(b=>b.exPlace===q.tag&&b.items.length&&!b.exSearch.locked));
 if(!proof)throw Error('宝库缺少可达的凭据搜点');
 const tag='vault-'+site.tag,size=exVaultText().side;
 const ctx=exLootContext({...site,tag,kind:'vault',size},state,[]);
 const {primary,extra}=exTreasureRoll(ctx);
 if(!primary)throw Error('无合法宝库保底');
 const makeFace=entry=>{
  const item=exLootItem(entry,site.z);
  const page={size,items:[item],total:1,revealed:0,searched:false};
  exSearchPrepare(page,{fixed:true,purpose:'vault',zone:site.z,treasure:item});
  exLootTag(page,ctx,item);
  return page
 };
 const box={...makeFace(primary),id:chests.length,chest:true,prop:true,kind:'chest',
  x:site.x,y:site.y,z:site.z,exPlace:tag,exVault:{page:0,other:extra?makeFace(extra):null}};
 state.vaults.push({tag,proof:proof.tag,clue:false,ready:false,opened:false,counted:false});
 chests.push(box)
}
function exVaultLock(b){
 return b?.exVault&&route?.exMap?.lootState?.vaults.find(v=>v.tag===b.exPlace)
}
function exVaultTitle(b){
 const v=exVaultLock(b),t=exVaultText();
 if(!v?.opened)return v?.ready?t.title:t.title+' · '+t.locked;
 return t.title+(b.exVault.other?' '+(b.exVault.page+1)+'/2':'')
}
function exVaultHint(m){
 const clues=[];
 for(const v of m?.lootState?.vaults||[])if(!v.ready&&!v.opened&&!v.clue){
  const source=m.sites.find(q=>q.tag===v.proof);
  v.clue=true;radarTime=0;
  const t=exVaultText();
  clues.push(t.hint+exMapSector(source.z)+' · '+(source.title||exCfg('search').names[source.kind]))
 }
 if(clues.length)saveSoon();
 return clues.join(' · ')
}
function exVaultMarkers(m,markers){
 for(const v of m.lootState?.vaults||[]){
  const t=exVaultText(),box=chests.find(o=>o.exPlace===v.tag);
  const proof=m.sites.find(q=>q.tag===v.proof);
  if(v.clue&&!v.ready&&!v.opened&&proof)markers.push({...proof,vaultMarker:true,title:t.proof});
  if((box?.items.length||box?.exVault.other?.items.length)&&(v.ready||v.opened||box.exSeen))markers.push({x:box.x,y:box.y,z:box.z,vaultMarker:true,title:t.title})
 }
}
function exVaultProof(b){
 const t=route?.exMap?.lootState;
 if(!t||!b.exPlace)return;
 for(const v of t.vaults)if(!v.ready&&!v.opened&&v.proof===b.exPlace){
  v.ready=true;radarTime=0;toast(exVaultText().found,3);saveSoon()
 }
}
function exVaultOpen(b){
 const v=exVaultLock(b),t=exVaultText();
 if(!v)return false;
 if(v.opened)return true;
 if(!v.ready){
  toast(exVaultHint(route.exMap)||t.blocked,2.4);return false
 }
 v.ready=false;v.opened=true;radarTime=0;
 toast(t.opened,1.6);saveSoon();return true
}
function exVaultFlip(b){
 const v=b?.exVault,other=v?.other;
 if(!other?.items?.length||!exVaultLock(b)?.opened||drag||exSearchState!==b)return false;
 for(const k of ['items','total','revealed','searched','exSearch']){
  const old=b[k];b[k]=other[k];other[k]=old
 }
 delete b.recent;v.page=1-v.page;
 const o=exSearchNext(b);
 if(o)exSearchLock(b,o);
 exScanClearPick();exSearchPrompt(true);saveSoon();
 return true
}
function exVaultPages(boxes){
 return boxes.flatMap(b=>b.exVault?.other?[b,b.exVault.other]:[b])
}
function exVaultCount(b){
 const lock=exVaultLock(b);
 if(!lock)return false;
 if(lock.counted)return true;
 lock.counted=true;return false
}
