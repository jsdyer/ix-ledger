import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {examples,quote,packageName} from '../web/pricing-model.mjs';

const load=name=>JSON.parse(readFileSync(new URL('../web/data/'+name+'.json',import.meta.url)));
const card=load('pricing');
const at=(date,asn)=>load(date).find(x=>x.id===24).members.find(m=>m[0]===asn);
const fake=(speed,missing=0)=>[123,'Sample',1,speed*1000,missing];

test('Akamai 400G maps to three equal-speed examples even with one directory interface',()=>{
 const m=at('2026-12-01',20940);
 assert.deepEqual(m.slice(2),[1,400000,0]);
 const plans=examples(card,m);
 assert.deepEqual(plans.map(packageName),['1 × 400G','4 × 100G LR1','4 × 100G LR4']);
 assert.deepEqual(plans.map(p=>quote(p).annual),[35000,36000,45000]);
 assert.deepEqual(plans.map(p=>quote(p).first),[35500,38000,47000]);
 assert.equal(quote(plans[0]).unit,87.5);
});
test('the earlier 50G listing illustrates repeated 2026 orders only',()=>{
 const [opt]=examples(card,at('2018-11-01',20940));
 assert.equal(packageName(opt),'2 orders of 1 × 25G');
 assert.equal(quote(opt).first,8000);
});
test('backup includes installation on each path and leaves primary denominator unchanged',()=>{
 const [one,four]=examples(card,fake(400));
 assert.deepEqual(quote(one,true),{base:35000,extra:11250,annual:46250,setup:1000,first:47250,unit:115.625});
 assert.equal(quote(four,true).first,51250);
});
test('large networks can compare repeated packages without treating the sum as a single port',()=>{
 const plans=examples(card,at('2026-12-01',16509));
 assert.equal(packageName(plans[0]),'2 orders of 1 × 400G');
 assert.deepEqual(plans.map(p=>quote(p).annual),[70000,72000,90000]);
 assert.equal(quote(plans[0],true).setup,2000);
});
test('no invented fee for absent, incomplete, zero, unsupported or sub-rate-only speeds',()=>{
 for(const m of [undefined,at('2026-12-01',32787),fake(100,1),fake(0),fake(1),fake(3.5)])assert.deepEqual(examples(card,m),[]);
 assert.equal(quote(examples(card,fake(10))[0]).annual,1750);
});
test('every published full-rate option is recoverable at its exact total',()=>{
 for(const p of card.plans){
  const plans=examples(card,fake(p.gbps*p.ports));
  assert.ok(plans.some(option=>option.plan===p&&option.orders===1));
 }
});

import {feeRow} from '../web/fee-table.mjs';
import {bounds,subtotal} from '../web/pricing-model.mjs';
import {examples as vanixExamples} from '../web/vanix-fees.mjs';
import {footprint} from '../web/network-model.mjs';
const later=new Map(load('2026-12-01').map(ix=>[ix.id,ix]));
const akamai=footprint(new Map(),later,new Set([20940,32787])).rows;
const matched={status:'matched',checked:'2026-12-06'};
test('partial annual subtotal sums each comparable later ASN and exchange once',()=>{
 const t=subtotal(akamai,card,{torix:matched,vanix:matched},vanixExamples);
 assert.deepEqual([t.low,t.high,t.priced.length,t.skipped.length],[54500,71000,2,3]);
 assert.equal(t.skipped.filter(x=>x.reason.includes('missing speed')).length,2);
 assert.equal(t.skipped.filter(x=>x.city==='Montreal').length,2);
});
test('changed, unverified and differently dated schedules cannot enter a combined subtotal',()=>{
 const t=subtotal(akamai,card,{torix:{status:'changed'},vanix:matched},vanixExamples);
 assert.deepEqual([t.low,t.high,t.priced.length],[19500,26000,1]);
 assert.ok(t.skipped.some(x=>x.reason==='schedule changed'));
 const unknown=subtotal(akamai,card,null,vanixExamples);
 assert.deepEqual([unknown.low,unknown.high,unknown.priced.length],[null,null,0]);
 const otherYear=subtotal(akamai,{...card,year:2027},{torix:matched,vanix:matched},vanixExamples);
 assert.equal(otherYear.priced.length,1);
});
test('earlier-only rows contribute neither cost nor a missing later listing',()=>{
 const earlier=footprint(later,new Map(),new Set([20940])).rows;
 assert.deepEqual(subtotal(earlier,card,{torix:matched,vanix:matched},vanixExamples),
  {priced:[],skipped:[],low:null,high:null,setupLow:null,setupHigh:null,firstLow:null,firstHigh:null});
});

test('Meta guide arithmetic matches the pinned directory and reviewed TorIX packages',()=>{
 const member=JSON.parse(readFileSync(new URL('../web/data/2026-12-01.json',import.meta.url))).find(x=>x.id===24).members.find(m=>m[0]===32934);
 assert.deepEqual(member.slice(2),[4,1200000,0]);
 assert.deepEqual(examples(card,member).map(o=>{const q=quote(o);return [q.annual,q.setup]}),[[105000,1500],[108000,6000],[135000,6000]]);
});

test('setup can reverse annual rankings and unknown setup never becomes free',()=>{
 assert.deepEqual(bounds([{annual:100,install:500,first:600},{annual:200,install:0,first:200}]),
  {low:100,high:200,setupLow:0,setupHigh:500,firstLow:200,firstHigh:600});
 assert.deepEqual(feeRow({label:'Member',annual:1200,install:null}),['Member',1200,'Unlisted','Unknown']);
 assert.deepEqual(feeRow({label:'Port',annual:0,install:500}),['Port',0,500,500]);
});
