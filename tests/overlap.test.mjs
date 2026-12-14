import test from 'node:test';
import assert from 'node:assert/strict';
import {overlap} from '../web/overlap-model.mjs';
import {readFileSync} from 'node:fs';

test('comparison counts distinct network numbers with independent membership groups',()=>{
 const data=new Map([[1,{members:[[1,'First'],[2,'Old'],[2,'Old']]}],[2,{members:[[2,'New'],[3,'Third'],[3,'Third']]}]]);
 const result=overlap(data,1,2);
 assert.equal(result.total,3);
 assert.deepEqual(result.groups.shared,[{asn:2,name:'Old / New'}]);
 assert.equal(result.groups.first[0].asn,1);
 assert.equal(result.groups.second[0].asn,3);
 assert.equal(overlap(data,1,3),null);
 assert.equal(overlap(data,1,1),null);
 data.set(3,{members:[]});
 assert.equal(overlap(data,1,3).total,2);
});

test('the 2026-11-18 VANIX and TorIX sets reconcile',()=>{
 const snapshot=JSON.parse(readFileSync(new URL('../web/data/2026-11-18.json',import.meta.url)));
 const {groups,total}=overlap(new Map(snapshot.map(ix=>[ix.id,ix])),863,24);
 assert.deepEqual([groups.first.length,groups.shared.length,groups.second.length,total],[37,42,191,270]);
});
