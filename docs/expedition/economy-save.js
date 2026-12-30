// C3. Only the beta writer migrates saves. Old runs stay in their original unit.
const ECO_GOLD_LIMIT=1e15-1; // matches the global scanner's strict < 1e15 bound
const ecoExpected=new Map();
const ecoImportText=new WeakMap();
function ecoModeFor(s){
 return s.economyVersion===1&&(s.version===30||s.version===31&&M5_ENABLED||s.version===32&&M6_ENABLED||s.version===33&&M5_ENABLED&&!M6_ENABLED)
}
function ecoAmount(n,signed=false){
 if(!Number.isSafeInteger(n)||(!signed&&n<0)||Math.abs(n)>ECO_GOLD_LIMIT)
  throw Error('金币金额超出安全范围，已保留原始存档');
 return n
}
function ecoScale(n,signed=false){
 const v=ecoAmount(n,signed),scale=Econ.gold(1);
 if(Math.abs(v)>Math.floor(ECO_GOLD_LIMIT/scale))throw Error('旧金额换算后超出安全范围，已保留原始存档');
 return ecoAmount(v*scale,signed)
}
function ecoFields(obj,keys){
 if(!obj)return;
 for(const k of keys)if(obj[k]!==undefined)obj[k]=ecoScale(obj[k],k==='net')
}
// Legacy insurance is already a priced promise. Revaluing the equipment must
// not make a previously affordable recovery more expensive.
function ecoRecoveryPrice(g){
 return ecoScale(Math.max(16,Math.round(Econ.legacyPrice(g)*.2)))
}
function ecoReport(r){
 if(!r)return;
 ecoFields(r,['initialGold','gold','start','end','net','value','reward','loss','fees','lootVal','used','sales','purchases']);
 for(const category of ['lost','retained','shipped','rewards'])for(const line of r[category]){
  ecoFields(line,['value']);
  if(line.key==='coin')ecoFields(line,['count']);
  // shipped.fresh is money, retained.fresh is a quantity.
  if(category==='shipped'||category==='retained'&&line.key==='coin')ecoFields(line,['fresh'])
 }
 if(r.order)r.order='旧金记录 · '+r.order
}
function ecoRelocate(list,w,h,pending){
 for(const o of [...list]){
  if(fits(list,o,o.gx,o.gy,w,h))continue;
  const dest=locate(list,o,w,h);
  if(dest)Object.assign(o,dest);
  else{list.splice(list.indexOf(o),1);pending.push(o)}
 }
}
function ecoRepairOrder(keys){
 if(!keys)return;
 const i=keys.indexOf('voidEye');
 if(i<0)return;
 const match=relicPools[4].find(key=>key!=='voidEye'&&!keys.includes(key));
 if(!match)throw Error('旧订单没有合规的同品质藏品');
 keys[i]=match
}
// Input has passed the original item/grid checks and all pre-v29 grants. Work
// on a detached copy, retaining instance IDs, claims and original market stock.
function ecoUpgradeCamp(input){
 if(!Econ.enabled||!input.home||input.trip?.ex||(input.version!==30&&!ecoModeFor(input))||![0,1].includes(input.economyVersion))
  throw Error('经济迁移须先按原规则结清在途远征');
 const s=structuredClone(input);
 if(M5_ENABLED&&input.version===30){s.version=31;s.exProfile.priest=[]}
 if(M6_ENABLED&&s.version<32){
  s.version=32;
  // Preserve the exact quote shown by the legacy board, even mid-contract.
  // Conversion only labels the source. Never multiply v30/1 or v31 money.
  for(const c of s.contracts)c.goldRules=c.rewardGold?0:1;
  const claim=s.exProfile.cargo?.pending;
  if(claim)claim.goldRules=0
 }
 if(ecoModeFor(input))return decodeProgress(JSON.stringify(s));
 const was=Econ.active;
 try{
  Econ.switchMode(true);
  const profile=s.exProfile;
  function convert(o){
   if(!o)return;
   if(o.kind==='currency'){
    ecoFields(o,['count']);
    for(const lot of o.exLots||[])ecoFields(lot,['n']);
    if(!exCargoValidate(o))throw Error('货币来源与余额不符')
   }
   if(o.kind==='gear'){
    // Legacy rolls could have been reforged or inherited. Do not infer
    // birth quality from mutable stats or from a fabricated save field.
    o.birthQuality=Econ.rule('neutral');o.birthLegacy=true;delete o.legacyRecoveryFee
   }
   ecoFields(o,['legacyPrice']);
   if(o.key==='exTapestry'||o.key==='exMural'){
    const row=Econ.meta(o.key);
    o.w=o.turned?row.h:row.w;o.h=o.turned?row.w:row.h;
    o.kind=catalog[o.key][4];o.grade=row.grade
   }
  }
  for(const list of [s.hero.bag,s.hero.gear,s.safe.items,s.vault.items,s.vault.abyssPending,
                     s.services.salvageMail,profile.pending])for(const o of list||[])convert(o);
  for(const g of s.services.salvageMail)g.legacyRecoveryFee=ecoRecoveryPrice(g);
  for(const [i,line] of s.stock.entries()){
   convert(line.o);
   line.cost=ecoAmount(i<2?ecoScale(line.cost):Econ.shopPrice(line.cost,price(line.o)))
  }
  for(const line of s.curios){convert(line.o);if(!line.sold)ecoRepairOrder(line.needs)}
  ecoRepairOrder(s.vault.req?.keys);ecoRepairOrder(s.bagReq?.keys);
  ecoRelocate(s.hero.bag,BW,s.BH,profile.pending);
  ecoRelocate(s.safe.items,s.safe.level===2?3:SAFE_W,s.safe.level?2:1,profile.pending);
  ecoRelocate(s.vault.items,VW,vaultRules.rows+vaultRules.addRows*s.vault.level,profile.pending);
  for(const c of s.contracts)ecoFields(c,['rewardGold']);
  for(const part of Object.values(s.story.contributed||{}))ecoFields(part,['gold']);
  ecoFields(profile.cargo?.pending,['gold']);
  ecoFields(s.trip.stats,['gold']);
  ecoFields(s.chronicle,['bestLoot']);
  for(const log of s.chronicle.logs)ecoFields(log,['value']);
  ecoFields(profile,['bestNet']);ecoReport(profile.last);
  s.economyVersion=1;
  return decodeProgress(JSON.stringify(s))
 }finally{Econ.switchMode(was)}
}
function ecoWrite(key,raw){
 try{localStorage.setItem(key,raw)}
 catch(error){
  if(M5_ENABLED&&error?.name==='QuotaExceededError')throw Error(exRiskText('capacity'));
  throw error
 }
}
function ecoBackup(key,raw){
 if(!raw)return;
 const prev=localStorage.getItem(key);
 if(prev===raw)return;
 ecoWrite(key,raw);
 if(localStorage.getItem(key)!==raw)throw Error('存档备份回读失败')
}
function ecoPreserveRaw(slot,raw,version){
 if(M6_ENABLED&&version<32){
  // One byte-exact original covers every skipped format. Repeating the
  // same multi-megabyte camp for each version can exhaust browser storage.
  const key=slot+'.beforeM6';
  if(!localStorage.getItem(key))ecoBackup(key,raw);
  return localStorage.getItem(key)===raw
 }
 if(M5_ENABLED&&version===30&&!localStorage.getItem(slot+'.beforeM5'))ecoBackup(slot+'.beforeM5',raw);
 if(version<29&&!localStorage.getItem(slot+'.before29'))ecoBackup(slot+'.before29',raw);
 if(version<30&&!localStorage.getItem(slot+'.beforeEconomy'))ecoBackup(slot+'.beforeEconomy',raw)
}
// All C3 writers (including normal autosaves and the GM slot) compare against
// the last string actually read. A storage event may still be queued.
function ecoCommit(raw,forceDisk=true){
 const slot=activeSaveKey();
 if(!ecoExpected.has(slot)||localStorage.getItem(slot)!==ecoExpected.get(slot)){
  readyToSave=false;throw Error('活动槽已由其他页面修改，请重新读取')
 }
 ecoWrite(slot,raw);
 if(localStorage.getItem(slot)!==raw){
  readyToSave=false;throw Error('本机存档回读失败，请重新核对活动槽和备份')
 }
 ecoExpected.set(slot,raw);
 if(!gmMode)loadedSnapshot=raw;
 // Storage is the commit point. A disk failure must never repeat a conversion.
 try{window.sdcPlatform?.saveFile?.(slot,raw,forceDisk)}
 catch(e){console.warn('本机已保存，平台同步待重试',e)}
}
function ecoAfterSettlement(raw,originalArchived=false){
 if(!Econ.enabled||!home||Econ.active&&!m6LegacyVersion)return false;
 const slot=activeSaveKey(),old=decodeProgress(raw);
 if(!M6_ENABLED||!originalArchived)ecoBackup(slot+(M6_ENABLED?'.beforeM6.settled':'.beforeEconomy.settled'),raw);
 const next=ecoUpgradeCamp(old);
 const nextRaw=JSON.stringify(next);
 const storyQueue=pendingStoryQueue,summary=lastRunSummary,wasReady=readyToSave;
 readyToSave=false;
 try{
  restoreProgress(next);
  ecoCommit(nextRaw);
  pendingStoryQueue=storyQueue;
  if(summary&&!summary.ex)lastRunSummary=summary;
  readyToSave=wasReady;saveTime=next.time;saveNotice();return true
 }catch(e){
  restoreProgress(old);pendingStoryQueue=storyQueue;lastRunSummary=summary;
  readyToSave=wasReady&&localStorage.getItem(slot)===ecoExpected.get(slot);
  throw e
 }
}
// Called only on startup or a deliberate GM slot switch. The original bytes
// are backed up before old gifts or grid migration are allowed to run.
function ecoOpen(raw,data){
 const slot=activeSaveKey();
 const previousReady=readyToSave;
 readyToSave=false;
 try{
  const archived=ecoPreserveRaw(slot,raw,data.version);
  if(data.version===31&&data.exProfile?.emberHeart&&!localStorage.getItem(slot+'.beforeM7'))
   ecoBackup(slot+'.beforeM7',raw);
  const granted=restoreProgress(data);
  if((!Econ.active||m6LegacyVersion)&&home)ecoAfterSettlement(JSON.stringify(snapshot()),archived);
  else if(data.version<SAVE_VERSION||data.version<exRiskSaveVersion()||granted||ecoExpected.get(slot)!==raw){
   const serialized=JSON.stringify(snapshot());
   decodeProgress(serialized);ecoCommit(serialized)
  }
  readyToSave=true;saveNotice()
 }catch(e){readyToSave=previousReady;throw e}
}
function ecoInstall(target){
 const previous=JSON.stringify(snapshot()),previousReady=readyToSave;
 let priorBackup=null;
 readyToSave=false;
 try{
  const original=ecoImportText.get(target);
  if(original)ecoBackup(activeSaveKey()+'.beforeEconomy.import',original);
  // A rejected boot leaves only the initial placeholder in memory. Never
  // rotate that placeholder over the recovery copy, even if restore fails.
  if(previousReady){
   priorBackup=localStorage.getItem(BACKUP_KEY);
   ecoBackup(BACKUP_KEY,previous)
  }
  init();restoreProgress(target);
  const normalized=JSON.stringify(snapshot());
  decodeProgress(normalized);
  if((!Econ.active||m6LegacyVersion)&&home)ecoAfterSettlement(normalized,!!original);
  else ecoCommit(normalized);
 }catch(error){
  // Undo may itself be rejected. Keep its source available for retry,
  // unless another tab has already replaced our provisional backup.
  if(priorBackup!==null&&priorBackup!==previous){
   try{
    if(localStorage.getItem(BACKUP_KEY)===previous)ecoBackup(BACKUP_KEY,priorBackup)
   }catch(e){console.warn('未能恢复导入前备份',e)}
  }
  readyToSave=false;init();restoreProgress(JSON.parse(previous));
  readyToSave=previousReady&&localStorage.getItem(activeSaveKey())===ecoExpected.get(activeSaveKey());
  panel('pause');archiveMessage('导入失败，已保留原进度 · '+error.message,true);return false
 }
 incoming=null;readyToSave=true;saveTime=Date.now();saveNotice();
 if(saveSource!=='github')window.sdcCloud?.github?.pause();
 if(saveSource!=='cloud')window.sdcCloud?.detach();
 if(modal==='pause')archiveMessage('已载入存档，继续游戏即可返回远征。');
 if(home)toast(previousReady?'已导入存档 · 旧进度已备份':'已导入存档',2.3);
 sound('pack');
 return true
}
