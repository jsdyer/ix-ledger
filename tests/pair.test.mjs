import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pairRows,pairHistory} from '../web/pair-model.mjs';

function saved(date){
  return JSON.parse(readFileSync(new URL('../web/data/'+date+'.json',import.meta.url)));
}

test('membership compares exchange IDs, even within one city, ignoring port counts',()=>{
  const ix=[{id:1,city:'Toronto',name:'One',members:[[9,'A',2]]},
            {id:2,city:'Toronto',name:'Two',members:[[10,'B',1]]}];
  assert.ok(pairRows(ix,9,10).every(r=>!r.shared));
  ix[1].members.push([9,'A',7]);
  assert.equal(pairRows(ix,9,10).filter(r=>r.shared).length,1);
  assert.equal(pairRows(ix,11,12).length,0);
  assert.throws(()=>pairRows(ix,9,9),RangeError);
});

test('same network number survives a rename and missing editions stay empty',()=>{
  const ix=name=>[{id:1,city:'Montreal',name:'Q',members:[[1,name],[2,'B']]}];
  const result=pairHistory(new Map([['a',ix('A')],['b',[]],['c',ix('changed')]]),1,2);
  assert.deepEqual(result.map(r=>[r.left,r.right,r.shared.length]),[[1,1,1],[0,0,0],[1,1,1]]);
});

test('New Glasgow and Microsoft appear together at TorIX on December 21',()=>{
  const [r]=pairHistory(new Map([['2026-12-21',saved('2026-12-21')]]),400200,8075);
  assert.deepEqual(r.shared.map(row=>row.ix.id),[24]);
  assert.deepEqual([r.left,r.right,r.rows.length],[2,5,6]);
});
