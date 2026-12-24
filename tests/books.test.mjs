import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bridge} from '../web/books.mjs';
test('CIRA comparative operations reconcile including the gain once',()=>{
 const prior=bridge(2025),current=bridge(2026);
 assert.equal(prior.first,-1914487);assert.equal(current.first,-2328200);
 assert.equal(current.other,3276059+607736-678988);
 assert.equal(prior.other,4005974+9940000-637397-650697);
 assert.equal(prior.surplus,10743393);assert.equal(current.surplus,876607);
 assert.equal(prior.sale,9940000);assert.equal(current.sale,0);
});
