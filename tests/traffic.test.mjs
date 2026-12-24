import test from 'node:test';
import assert from 'node:assert/strict';
import {asOf,interval,milestones,around,biggest,day,iso} from '../web/traffic-model.mjs';
const records=[['2024-02-27',101],['2024-02-29',112],['2024-03-04',135]];
const snapshots=[['2024-02-28'],['2024-03-04']];
test('use the standing record by calendar date, including same-day milestones',()=>{
 assert.equal(asOf(records,'2024-02-26'),null);
 assert.equal(iso(day('2024-02-28')+1),'2024-02-29');
 assert.equal(interval(records,'2024-02-28','2024-03-01').delta,11);
 assert.equal(interval(records,'2024-02-29','2024-02-29').delta,0);
 assert.equal(interval(records,'2024-02-26','2024-03-04').delta,null);
 assert.equal(interval(records,'2024-03-05','2024-04-01').changes.length,0);
});
test('step between actual observations, with no future data in earlier comparisons',()=>{
 assert.deepEqual(milestones(records,snapshots,'2024-02-28','2024-03-01'),['2024-02-28','2024-02-29','2024-03-01']);
 assert.deepEqual(biggest(records,'2024-02-28','2024-03-01'),{date:'2024-02-29',rise:11});
 assert.equal(biggest(records,'2024-03-04','2024-03-06'),null);
 assert.deepEqual(around(snapshots,'2024-03-04'),['2024-02-28','2024-03-04']);
 assert.equal(around(snapshots,'2024-02-27'),null);
 assert.equal(around(snapshots,'2024-03-05'),null);
});

test('every stored snapshot pair uses only thresholds known by each endpoint',async()=>{
 const {readFile}=await import('node:fs/promises');
 const read=async name=>JSON.parse(await readFile(new URL('../web/data/'+name+'.json',import.meta.url)));
 const {dates}=await read('status'),{records}=await read('torix');
 for(const from of dates)for(const to of dates.filter(d=>d>=from)){
  const result=interval(records,from,to);
  for(const [date,row] of [[from,result.first],[to,result.last]]){
   const eligible=records.filter(([d])=>d<=date);
   assert.deepEqual(row,eligible.at(-1)??null);
  }
  assert.ok(result.changes.every(([d])=>d>from&&d<=to));
 }
});

import {lookupMilestone} from '../web/traffic-model.mjs';
import {readFile} from 'node:fs/promises';
test('every published milestone resolves to its actual table day, including the reversed pair',async()=>{
 const {records,bands,verification}=JSON.parse(await readFile(new URL('../web/data/torix.json',import.meta.url)));
 assert.ok(verification.through>=2654);
 const last=bands.at(-1)[0];
 for(const n of [0,-1,NaN,Infinity,1.5,last+1])assert.equal(lookupMilestone(bands,n),null);
 const observed=new Map();
 for(let i=1;i<=last;i++){
  const {stamp,ranges}=lookupMilestone(bands,i);
  assert.ok(ranges.some(([a,b])=>a<=i&&b>=i));
  observed.set(stamp,i);
 }
 assert.deepEqual([...observed].sort(),records);
 assert.equal(lookupMilestone(bands,1).stamp,'2004-03-07');
 assert.deepEqual(lookupMilestone(bands,1344),{stamp:'2021-03-31',label:'2021-2-31',ranges:[[1266,1344]],count:79});
 assert.equal(lookupMilestone(bands,1093).stamp,'2020-11-10');
 assert.deepEqual(lookupMilestone(bands,1094).ranges,[[1087,1092],[1094,1097]]);
 assert.equal(lookupMilestone(bands,2000).count,309);
 assert.equal(lookupMilestone(bands,2654).stamp,'2026-11-18');
});
