// Exercise the real beta assets. Old behavior comes from the published build.
import {economyTest} from './economy-fixture.mjs';
import assert from 'node:assert/strict';
export function beforeM5Test(fn,options={}){
 return economyTest(fn,{...options,revision:options.legacy?null:'ce793f74d5f86997c0269fa62bf9feb6c2f04813'})
}
export function m5Test(fn,options={}){
 return economyTest(async(page,origin)=>{
  assert.equal(await page.evaluate(()=>M5_ENABLED&&SAVE_VERSION===31),true,'v31 not enabled');
  assert.deepEqual((await page.pageErrors()).map(e=>e.message),[]);
  const result=await fn(page,origin);
  assert.deepEqual((await page.pageErrors()).map(e=>e.message),[]);
  return result
 },options)
}
