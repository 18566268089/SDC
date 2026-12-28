import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';
for(const revision of ['ce793f7',null])await isolated(async page=>{
 const samples=await page.evaluate(()=>{
  const cases=[],modern=Econ.active,unit=modern?1000:1;
  for(const win of [true,false]){
   init();p.bag=[];vault.items=[];
   const original=loot('sword');insert(original);equip(original);insert(loot('coin',0,100*unit));
   exMapPrepare({size:'small',seed:10001});useGate();spend(20*unit);
   const o=exCargoMark(loot('scale',0,10),'search',2);
   ensure(price(o)===(modern?12000:80)&&insert(o),'cargo value');
   const newGear=exCargoMark(loot('knife',3),'search',2);
   if(modern)newGear.birthQuality=0;
   ensure(price(newGear)===(modern?48000:40)&&insert(newGear)&&equip(newGear),'new weapon');
   ensure(p.bag.includes(original),'original returned to bag');
   defeat(enemies.find(e=>e.boss));dock();
   // Old design example charges 10. In C3 the 8,000 minimum applies.
   const cfg=exCfg('core'),old=cfg.shipRate;
   cfg.shipRate=.125;
   commandClick('ex-ship');commandClick('ex-pick-'+o.id);
   ensure(exQuote().fee===(modern?8000:10),'quote');commandClick('ex-deep');
   cfg.shipRate=old;
   ensure(p.gold===(modern?72000:70)&&cycle===2&&vault.items.some(v=>v.id===o.id)&&(trip.ex.riskVersion?trip.ex.recoverable.some(q=>q.itemId===original.id):trip.ex.gear.includes(original.id)),'shipping');
   restoreProgress(replay());leavePanel();
   if(win){dock();commandClick('ex-home')}
   else{lastHit='狼王';p.hp=0;endRun(false)}
   const r=exProfile.last;
   if(r.riskVersion===1&&!win){
    ensure(!exRetry&&r.loss===48000&&r.gold===72000&&r.net===-16000-price(original),'M5 balance '+JSON.stringify(r));
    ensure(!p.gear[0]&&!exItems().some(o=>o.id===newGear.id)&&exProfile.priest.length===1&&exProfile.priest[0].item.id===original.id,'wrong custody')
   }else{
    ensure(!exRetry&&r.loss===(win?0:modern?120000:110)&&r.net===(modern?(win?32000:-88000):win?90:-20),'incorrect balance '+JSON.stringify(r));
    ensure(win?p.gear[0].id===newGear.id:p.gear[0].id===original.id&&!exItems().some(i=>i.id===newGear.id),'wrong gear survived');
   }
   const available=exValue(exItems());
   cases.push([r.net+(r.heldValue||0),r.loss,exTotal(r.shipped)]);
   commandClick('ex-again');
   for(let i=0;dialogueState&&i<5;i++)advanceDialogue(true);
   ensure(!home&&trip.ex.start===available&&!trip.ex.shipped.length,'quick restart');
   ensure(trip.ex.riskVersion?(win?trip.ex.recoverable.some(q=>q.itemId===newGear.id):!trip.ex.recoverable.length):trip.ex.gear.includes(p.gear[0].id),'registered gear');
   replay()
  }
  init();vault.items=[];
  for(let gy=0;gy<vaultRows();gy++)for(let gx=0;gx<VW;gx++)vault.items.push({...loot('ring'),gx,gy});
  exMapPrepare({size:'large',seed:11000});useGate();enemies.filter(e=>e.boss).slice(0,2).forEach(defeat);
  const id=p.bag.find(o=>o.key==='knife').id;
  dock();commandClick('ex-ship');commandClick('ex-pick-'+id);commandClick('ex-deep');
  ensure(cycle===2&&exProfile.pending.length===1,'full vault');
  dock();commandClick('ex-home');
  ensure(!exRetry&&exProfile.pending.length>=3,'pending seal rewards');
  restoreProgress(replay());exClaim();ensure(exProfile.pending.length>=3,'unchanged when full');
  vault.items.length=0;exClaim();exClaim();
  ensure(!exProfile.pending.length&&vault.items.filter(o=>o.id===id).length===1,'double claim');replay();
  init();startExpedition();
  const setter=Storage.prototype.setItem;
  Storage.prototype.setItem=()=>{throw Error('quota')};
  try{p.hp=0;endRun(false);ensure(exRetry&&modal==='summary','death retry')}
  finally{Storage.prototype.setItem=setter}
  commandClick('ex-retry');ensure(!exRetry&&chronicle.deaths===1,'death replay');replay();
  return cases
 });
 assert.deepEqual(samples,!revision?[[32000,0,12000],[-16000,48000,12000]]:await page.evaluate(()=>Econ.active)?[[32000,0,12000],[-88000,120000,12000]]:[[90,0,80],[-20,110,80]]);
 console.log('Settlement [net + held, loss, delivered]',samples,'full-vault, retry and replay OK')
},false,revision)
