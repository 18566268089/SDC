import {isolated} from './expedition-fixture.mjs';
import assert from 'node:assert/strict';
await isolated(async page=>{
 const samples=await page.evaluate(()=>{
  const cases=[];
  for(const win of [true,false]){
   init();p.bag=[];vault.items=[];
   const original=loot('sword');insert(original);equip(original);insert(loot('coin',0,100));
   exMapPrepare({size:'small',seed:10001});useGate();spend(20);
   const o=exCargoMark(loot('scale',0,10),'search',2);
   ensure(price(o)===80&&insert(o),'80 cargo');
   const newGear=exCargoMark(loot('knife',3),'search',2);
   ensure(price(newGear)===40&&insert(newGear)&&equip(newGear),'40 new weapon');
   ensure(p.bag.includes(original),'original returned to bag');
   defeat(enemies.find(e=>e.boss));dock();
   // Use the design example's 10 gold fee only inside this fixture.
   const cfg=exCfg('core'),old=cfg.shipRate;
   cfg.shipRate=.125;
   commandClick('ex-ship');commandClick('ex-pick-'+o.id);
   ensure(exQuote().fee===10,'quote');commandClick('ex-deep');
   cfg.shipRate=old;
   ensure(p.gold===70&&cycle===2&&vault.items.some(v=>v.id===o.id)&&trip.ex.gear.includes(original.id),'shipping');
   restoreProgress(replay());leavePanel();
   if(win){dock();commandClick('ex-home')}
   else{lastHit='狼王';p.hp=0;endRun(false)}
   const r=exProfile.last;
   ensure(!exRetry&&r.loss===(win?0:110)&&r.net===(win?90:-20),'incorrect balance '+JSON.stringify(r));
   ensure(win?p.gear[0].id===newGear.id:p.gear[0].id===original.id&&!exItems().some(i=>i.id===newGear.id),'wrong gear survived');
   const available=exValue(exItems());
   cases.push([r.net,r.loss,exTotal(r.shipped)]);
   commandClick('ex-again');
   ensure(!home&&trip.ex.start===available&&trip.ex.gear.includes(p.gear[0].id)&&!trip.ex.shipped.length,'quick restart');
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
 assert.deepEqual(samples,[[90,0,80],[-20,110,80]]);
 console.log('Settlement [net, loss, delivered]',samples,'full-vault, retry and replay OK')
})
