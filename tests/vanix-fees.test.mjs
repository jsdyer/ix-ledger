import test from 'node:test';
import assert from 'node:assert/strict';
import {examples,services,checkText} from '../web/vanix-fees.mjs';
const member=(gbps,ports=1,missing=0)=>[20940,'Akamai Technologies',ports,gbps*1000,missing];
test('VANIX matches the aggregate speed without claiming a single 200G port',()=>{
 const rows=examples(member(200));
 assert.deepEqual(rows.map(r=>[r.ports,r.annual,r.install]),[[2,18000,4000],[2,24000,4000]]);
 assert.deepEqual(examples(member(200,2)),rows);
 assert.deepEqual(examples(member(400)).map(r=>r.annual),[30000,48000]);
});
test('VANIX compares the two physically different 20G options',()=>{
 assert.deepEqual(examples(member(20)).map(r=>[r.ports,r.annual,r.install]),[[2,3000,1000],[1,4000,2000]]);
 assert.deepEqual(examples(member(1)).map(r=>r.annual),[750,750]);
});
test('VANIX excludes partial, absent and unmatched rates',()=>{
 for(const m of [null,member(0),member(100,2,1),member(4),member(50),member(200.001)])assert.deepEqual(examples(m),[]);
});
test('VANIX keeps historical gaps distinct from free services',()=>{
 assert.deepEqual(services.find(s=>s[1]===100).slice(4),[12000,13000,15000,17000]);
 assert.deepEqual(services.find(s=>s[1]===200).slice(4),[18000,19500,22500,null]);
});
test('VANIX labels a failed check or changed schedule',()=>{
 assert.match(checkText({status:'matched',checked:'2026-12-06'}),/matched on 2026-12-06/);
 assert.match(checkText({status:'changed'}),/outdated/);
 for(const value of [undefined,{status:'unavailable'}])assert.match(checkText(value),/could not be verified/);
});
import {rates,change} from '../web/fee-history.mjs';
import {readFileSync} from 'node:fs';
test('download tracks the reviewed rates and gaps are excluded',()=>{
 const data=JSON.parse(readFileSync(new URL('../web/data/vanix-history.json',import.meta.url)));
 assert.deepEqual(data.rates,rates);
 assert.deepEqual(data.years,[2022,2024,2026,2027]);
 assert.match(change(rates[2].annual),/50%/);
 assert.match(change([null,4500,4000]),/11.1%/);
});

test('2027 adds 25G while older unlisted speeds never become free',()=>{
 assert.deepEqual(examples(member(25)),[{label:'25 Gbps port',ports:1,annual:3000,install:500}]);
 for(const year of [2022,2024,2026])assert.deepEqual(examples(member(25),year),[]);
 assert.deepEqual(examples(member(4),2024).map(r=>[r.annual,r.install]),[[1500,500]]);
 assert.deepEqual(examples(member(4),2026),[]);
 assert.deepEqual(examples(member(100),2030),[]);
 assert.deepEqual(services.find(s=>s[1]===400).slice(4),[30000,32500,37500,null]);
 assert.deepEqual(services.find(s=>s[1]===25).slice(4),[3000,null,null,null]);
});
test('reprice one listing without inferring its order from interface count',()=>{
 for(const [year,totals] of [[2027,[18000,24000]],[2026,[19500,26000]],[2024,[22500,30000]],[2022,[34000]]]){
  assert.deepEqual(examples(member(200,2),year).map(r=>r.annual), totals);
 }
 assert.equal(change([null,null,null,3000]),'One listed rate');
 assert.deepEqual(rates.filter(r=>Number.isFinite(r.annual.at(-1))).length,10);
});
