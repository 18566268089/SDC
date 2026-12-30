// Isolated 3502 reference and opt-in local M6. No network or existing profiles.
import assert from 'node:assert/strict';
import {economyTest} from './economy-fixture.mjs';
export const baselineM6='995da100855f1a9a9bd61e1bd3c7837781f5fea4';
export function beforeM6Test(fn,options={}){
 return economyTest(fn,{...options,revision:baselineM6,m6:false})
}
export function m6Test(fn,options={}){
 return economyTest(async(page,origin)=>{
  assert.deepEqual((await page.pageErrors()).map(e=>e.message),[]);
  assert.equal(await page.evaluate(()=>M6_ENABLED&&SAVE_VERSION===32),true,'isolated v32');
  const result=await fn(page,origin);
  assert.deepEqual((await page.pageErrors()).map(e=>e.message),[]);
  return result
 },{...options,m6:true})
}
