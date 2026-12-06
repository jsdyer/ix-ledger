import test from 'node:test';
import assert from 'node:assert/strict';
import {observations} from '../web/member-history.mjs';
test('shares use known exchange speeds and keep missing observations distinct',()=>{
 const map=new Map([['a',new Map()],['b',new Map([[24,{members:[]}]])],
  ['c',new Map([[24,{members:[[1,'A',1,0,1]]}]])],
  ['d',new Map([[24,{members:[[1,'A',2,50000,1],[2,'B',1,150000,0]]}]])]]);
 const rows=observations(map,24,1,'a','d');
 assert.deepEqual(rows.map(r=>r.label),['Exchange missing','No listing','Speed unknown','50 Gbps + unknown']);
 assert.deepEqual(rows.map(r=>r.share),[null,null,null,25]);
});
