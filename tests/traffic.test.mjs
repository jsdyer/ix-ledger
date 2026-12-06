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
