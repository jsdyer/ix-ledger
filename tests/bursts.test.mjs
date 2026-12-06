import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../web/95th-percentile-billing/model.mjs';
const plan={gbps:10,threshold:1,annual:750,full:1750};
test('nearest rank changes at the first retained high reading',()=>{
 for(const n of [0,1,431,432,433,864]){
  const result=simulate(plan,n);
  assert.equal(result.discard,432);
  assert.equal(result.percentile,n>432?6:0.6);
  assert.equal(result.price,n>432?1750:750);
 }
 assert.equal(simulate({...plan,threshold:6},433).over,false);
});
test('100G uses different traffic and excludes invalid counts',()=>{
 const large={gbps:100,threshold:30,annual:9000,full:15000};
 assert.equal(simulate(large,432).percentile,20);
 assert.equal(simulate(large,433).price,15000);
 for(const n of [-1,1.5,865,NaN])assert.throws(()=>simulate(plan,n));
});
