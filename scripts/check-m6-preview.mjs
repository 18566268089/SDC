// Local playable M6 trial. Uses ordinary game boot and a fresh offline browser
// profile. Closing the window discards it. No mock player, clock or RNG.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';

const play=process.argv.includes('--play');
if(process.platform==='win32')process.env.SDC_BROWSER||='msedge';
await economyTest(async page=>{
 const verify=()=>page.evaluate(()=>{
  if(!readyToSave||!home||!m6Active()||window.sdcCloud)throw Error('M6 offline boot failed '+saveError);
  if(SAVE_KEY!=='emberWatch.camp.v22.beta.m6'||GM_SAVE_KEY!=='emberWatch.gm.v22.beta.m6')throw Error('unexpected save slot');
  if(localStorage.getItem('emberWatch.camp.v22.beta')||localStorage.getItem('emberWatch.camp.v22'))throw Error('shared storage');
  return [snapshot().version,campGold(),sdcPlatform.m6Enabled]
 });
 const initial=await verify();
 assert.deepEqual(initial,[32,120000,true]);
 if(play){
  console.log('M6 本地试玩 · 临时离线档，刷新可继续，关闭窗口后清空。');
  await page.waitForEvent('close',{timeout:0})
 }else{
  assert.ok(await page.evaluate(()=>saveGame({forceDisk:true})));
  await page.reload();assert.deepEqual(await verify(),initial);
  console.log('Local M6 preview, normal boot, isolated save and reload',initial)
 }
},{m6:true,headed:play,seed:null});
