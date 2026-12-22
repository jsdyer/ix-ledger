import {test} from 'node:test';
import assert from 'node:assert/strict';
import {datePairs,observations} from '../web/snapshots.mjs';

const sample=members=>new Map([[24,{members}]]);
const editions=new Map([
 ['2024-01-01',sample([])],
 ['2024-12-02',sample([[1,'x',1,0,1]])],
 ['2025-11-20',new Map()],
 ['2025-11-26',sample([[1,'x',1,10000,0],[2,'y',2,1000,1]])]
]);
test('missing records, zero members and partial reported rates stay distinct',()=>{
  const rows=observations(editions,24);
  assert.deepEqual(rows.map(r=>r.networks),[0,1,undefined,2]);
  assert.deepEqual(rows.map(r=>r.speed),[0,null,undefined,11]);
  assert.equal(rows[3].ports,3);
  assert.equal(rows[3].missing,1);
});
test('presets require two listed dates, with a 45-day tolerance for a year',()=>{
  const rows=observations(editions,24);
  const pair=['2024-12-02','2025-11-26'];
  assert.deepEqual(datePairs(rows),{recent:pair,annual:pair});
  assert.deepEqual(datePairs([rows[0],rows[3]]).annual,null);
  assert.deepEqual(datePairs(rows.slice(2)),{});
});
