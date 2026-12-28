// T02. The historical writers and the C3 reader run in different temporary
// browser profiles. A legacy writer must never share C3 globals or storage.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {economyTest,legacySnapshot} from './economy-fixture.mjs';

export async function history(page,ref,create){
 const browser=page.context().browser(),prior=await browser.newPage(),origin='https://c3-history.invalid';
 const paths=execFileSync('git',['ls-tree','-r','--name-only',ref,'docs'],{encoding:'utf8'}).trim().split(/\r?\n/);
 try{
  await prior.route('**/*',r=>{
   const url=new URL(r.request().url()),path='docs'+url.pathname;
   if(url.origin!==origin||!paths.includes(path)||!(/\.js$/.test(path)||path==='docs/index.html')||path==='docs/cloud.js')return r.abort();
   const body=execFileSync('git',['show',ref+':'+path],{maxBuffer:16e6});
   return r.fulfill({body,contentType:path.endsWith('.js')?'application/javascript':'text/html'})
  });
  await prior.addInitScript(()=>{
   let seed=340602;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  });
  await prior.goto(origin+'/index.html');
  return await prior.evaluate(create)
 }finally{await prior.close()}
}

export const migrationSample=()=>{
 empty();
 const coin=loot('coin',0,123);
 insert(coin);
 coin.exLots=[{n:23,id:coin.id,from:'coin',zone:2},{n:100,id:coin.id,from:'start',zone:-1}];
 const mural=loot('exMural',2);check(insert(mural),'mural');
 const tape=loot('exTapestry');Object.assign(tape,shape(tape,true));check(insert(tape,vault.items,VW,vaultRows()),'tapestry');
 const ring=loot('ring',3,1,1);ring.locked=true;exProfile.pending.push(ring);
 const eye=loot('voidEye');eye.legacyPrice=600;exProfile.pending.push(eye);
 vault.abyssPending=[loot('coin',0,88)];
 services.salvageMail=Array.from({length:15},()=>loot('ring',2));
 services.salvageMail.push(loot('sword',3,1,2));
 story.contributed.merchant={mats:2,dust:1,gold:13};
 story.ravenHalfUsed=true;
 contracts[0].rewardGold=77;
 stock[2].sold=true;
 const offer=curios[0];offer.needs=['voidEye',relicPools[4].find(k=>k!=='voidEye')];
 exProfile.cargo.pending={code:'ore',gold:31,key:'dust',n:2};
 exProfile.bestNet=63;
 exProfile.last={ex:true,id:5,result:'death',zone:2,wt:0,mode:0,areas:[2],unlocked:[],initialGold:5,gold:2,cycle:2,elapsed:10,earned:1,spent:1,redeemed:0,
  start:100,end:65,net:-35,value:35,reward:0,loss:65,lootVal:30,fees:8,sales:17,purchases:2,used:10,
  retained:[{key:'coin',name:'金币',count:2,grade:0,value:2,fresh:1},{key:'dust',name:'淬火石',count:3,grade:0,value:33,fresh:2}],
  shipped:[{key:'dust',name:'淬火石',count:3,grade:0,value:30,fresh:29}],rewards:[],lost:[{key:'coin',name:'金币',count:65,grade:0,value:65}]};
 chronicle.bestLoot=110;chronicle.logs=[{time:Date.now(),cycle:2,mode:0,wt:0,result:'death',kills:2,value:55}];trip.stats.gold=111;
 const raw=JSON.stringify(snapshot());decodeProgress(raw);return raw
};

async function run(){
 const raw=await legacySnapshot(migrationSample),old=JSON.parse(raw);
 assert.equal(old.version,29);
 await economyTest(async page=>{
  const inspect=()=>page.evaluate(before=>{
   check(readyToSave&&home&&!saveError&&Econ.active,'startup failed: '+saveError);
   const s=decodeProgress(localStorage.getItem(SAVE_KEY)),r=s.exProfile.last;
   check(s.version===31&&s.economyVersion===1&&s.game==='ember-watch','wrong version');
   check(localStorage.getItem(SAVE_KEY+'.beforeEconomy')===before,'original v29 bytes lost');
   check(s.hero.bag[0].count===123000&&s.hero.bag[0].exLots.map(l=>l.n).join()==='23000,100000','cash lots');
   check(s.vault.abyssPending[0].count===88000,'pending coin');
   check(s.hero.bag[1].w===3&&s.hero.bag[1].h===2&&s.vault.items[0].w===2&&s.vault.items[0].h===3,'size/rotation');
   const [ring,eye]=s.exProfile.pending;
   check(ring.locked&&ring.birthQuality===.5&&ring.birthLegacy&&eye.legacyPrice===600000,'pending and protected value');
   check(s.services.salvageMail.length===16&&s.services.salvageMail.every(o=>o.birthQuality===.5&&o.birthLegacy),'mail or rolls');
   check(s.services.salvageMail[0].legacyRecoveryFee===16000&&s.services.salvageMail[15].legacyRecoveryFee===17000,'old insurance price');
   check(s.story.ravenHalfUsed&&s.story.contributed.merchant.gold===13000&&s.story.contributed.merchant.mats===2,'story');
   check(s.contracts[0].rewardGold===77000&&s.exProfile.cargo.pending.gold===31000&&s.exProfile.cargo.pending.n===2,'promises');
   check(s.stock[0].cost===18000&&s.stock[1].cost===26000&&s.stock[2].sold,'shelf');
   for(const [i,row] of s.stock.entries())if(i>1)check(row.cost>=Math.ceil(price(row.o)*171/100),'sell/buy guard');
   check(!s.curios[0].needs.includes('voidEye')&&new Set(s.curios[0].needs).size===2,'old request not repaired');
   check(s.chronicle.bestLoot===110000&&s.chronicle.logs[0].value===55000&&s.trip.stats.gold===111000,'history');
   check(r.start===100000&&r.end===65000&&r.net===-35000&&r.sales===17000&&r.fees===8000,'net history');
   check(r.shipped[0].fresh===29000&&r.shipped[0].count===3&&r.retained[0].fresh===1000&&r.retained[1].fresh===2,'fresh semantics');
   check(r.earned===1&&r.spent===1&&r.lost[0].count===65000,'seal and currency quantity');
   check(typeof window.sdcCloud==='undefined','isolated cloud must not run');
   const again=ecoUpgradeCamp(s);
   check(JSON.stringify(again)===JSON.stringify(s),'converted twice');
   return {ids:[s.hero.bag[1].id,s.vault.items[0].id,ring.id,eye.id],serial:s.serial,needs:s.curios[0].needs,gold:p.gold,net:r.net}
  },raw);
  const first=await inspect();
  assert.deepEqual(first.ids,[old.hero.bag[1].id,old.vault.items[0].id,...old.exProfile.pending.map(o=>o.id)]);
  await page.reload();assert.deepEqual(await inspect(),first);
  const rejection=await page.evaluate(before=>{
   const invalid=s=>{try{decodeProgress(JSON.stringify(s));return false}catch{return true}};
   const source=JSON.parse(before),modern=replay();
   const badWidth=structuredClone(source);badWidth.hero.bag[1].w=3;
   check(invalid(badWidth)&&Econ.active,'pre-migration grid check or mode restoration');
   check(invalid({...modern,economyVersion:0}),'downgrade to old unit');
   check(invalid({...modern,economyVersion:2})&&invalid({...modern,economyVersion:undefined})&&invalid({...source,economyVersion:1}),'unit markers');
   const invalidGear=structuredClone(modern);invalidGear.exProfile.pending[0].birthQuality=1.1;
   check(invalid(invalidGear),'invalid birth quality');
   const fakeMail=structuredClone(modern);fakeMail.services.salvageMail[0].legacyRecoveryFee=1;
   check(invalid(fakeMail),'underpriced old mail');
   const lot=structuredClone(modern);lot.hero.bag[0].exLots[1].n++;
   check(invalid(lot),'mismatched lots');
   const material=structuredClone(modern);material.hero.bag[1].count=1e13;
   check(invalid(material),'money limit leaked into item count');
   const maxWallet=structuredClone(source);maxWallet.hero.bag[0].count=1e10;delete maxWallet.hero.bag[0].exLots;
   showImport(JSON.stringify(maxWallet),'file');
   check(installSave()&&p.gold===1e13&&replay().hero.bag[0].count===1e13,'old wallet limit');
   const current=localStorage.getItem(SAVE_KEY),huge=structuredClone(source);huge.exProfile.bestNet=1e14;
   showImport(JSON.stringify(huge),'file');
   check(!installSave()&&localStorage.getItem(SAVE_KEY)===current&&p.gold===1e13&&Econ.active,'unsafe migration overwritten');
   leavePanel();
   showImport(before,'file');check(installSave()&&p.gold===123000,'import was added to existing funds');
   const previous=p.gold;check(exCargoClaim()&&!exCargoClaim()&&p.gold===previous+31000,'pending payment duplicated');
   const paid=campGold(),mail=services.salvageMail[15];
   check(salvageFee(mail)===17000,'old recovery promise not honored');
   redeemSalvage(15);
   check(campGold()===paid-17000&&services.salvageMail.length===15&&!mail.legacyRecoveryFee,'legacy recovery fee not settled');
   check(replay().hero.bag.concat(replay().vault.items).some(o=>o.id===mail.id&&o.legacyRecoveryFee===undefined),'refund fee retained after claim');
   return {largest:1e13,overflow:'rejected',pending:31000,recovery:paid-campGold()}
  },raw);
  console.log('T02 v29 camp',first,rejection);
  const actual=[];
  for(const ref of ['f60b3a7','bc9038c','3ba56e9','f97e0f9','ce6181d','aa36fef','b2b6930','9245c21','582d6e7','20485dd','8e1ef11','5b8737e','f29ff84','ed49da7','0b80777','a2f7a26']){
   const sample=await history(page,ref,()=>snapshot());
   await page.evaluate(old=>{
    showImport(JSON.stringify(old),'file');
    check(installSave()&&readyToSave&&p.gold===120000&&replay().economyVersion===1,'historical camp '+old.version)
   },sample);
   actual.push(sample.version);
   if(sample.version===10)for(const version of [6,7,8,9]){
    // The repository starts at v10. Adapt its common item model to the
    // older input schema (v6/v7 did not yet have the flash-scroll slot).
    const before=structuredClone(sample);before.version=version;
    if(version<8)before.stock.splice(1,1);
    await page.evaluate(old=>{
     showImport(JSON.stringify(old),'file');
     check(installSave()&&p.gold===120000&&replay().stock.length===7,'legacy schema '+old.version)
    },before)
   }
  }
  assert.deepEqual(actual,[10,...Array.from({length:15},(_,i)=>14+i)]);
  console.log('T02 original writers',actual,'synthetic inputs 6–9')
 },{raw});
 await economyTest(async page=>{
  const result=await page.evaluate(()=>{
   const s=replay();
   check(s.version===29&&s.economyVersion===undefined&&p.gold===120,'non-lab default');
   try{decodeProgress(JSON.stringify({...s,version:30,economyVersion:1}))}catch{return true}
   return false
  });
  assert(result,'old client accepted C3')
 },{legacy:true})
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await run();
