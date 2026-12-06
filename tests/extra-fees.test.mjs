import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extraExamples,extraSchedules,multiYear} from '../web/extra-fees.mjs';

const data=JSON.parse(readFileSync(new URL('../web/data/2026-12-01.json',import.meta.url)));
const member=(id,asn)=>data.find(x=>x.id===id).members.find(m=>m[0]===asn);
test('Calgary compares equivalent speeds without assuming a physical bundle',()=>{
 const offers=extraExamples(639,member(639,16509));
 assert.deepEqual(offers.map(x=>[x.label,x.install,x.annual]),[['1 × 200 Gbps',10000,0],['2 × 100 Gbps',5000,0]]);
 assert.equal(multiYear(offers[1],5,false).total,5000);
 assert.equal(multiYear(offers[1],5,true).total,11000);
 assert.equal(extraSchedules[639].subtotal,true);
 assert.equal(extraExamples(639,[1,'A',1,25000,0])[0].install,500);
});
test('Membership is a separate example even if interface rates are unknown',()=>{
 assert.equal(extraSchedules[703].subtotal,false);
 const plan=extraExamples(703,[1,'A',3,100000,1])[0];
 assert.equal(multiYear(plan,3,false).total,3600);
 assert.equal(plan.install,null);
 assert.deepEqual(extraExamples(703,null),[]);
});
test('Saskatoon only prices the published 10G total, separate from CAD',()=>{
 assert.equal(extraSchedules[1829].subtotal,false);
 const plan=extraExamples(1829,member(1829,13335))[0];
 assert.equal(multiYear(plan,2,false).total,3150);
 assert.deepEqual(extraExamples(1829,member(1829,63293)),[]);
 for(const id of [1829,639]){
  assert.deepEqual(extraExamples(id,[1,'A',2,10000,1]),[]);
  assert.deepEqual(extraExamples(id,[1,'A',1,0,0]),[]);
 }
});
