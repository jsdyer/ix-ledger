import test from 'node:test';import assert from 'node:assert/strict';import {compare,usable} from '../web/model.mjs';
const a={members:[[1,'One',1,1000,0],[2,'Two',1,0,1]]},b={members:[[1,'One',2,3000,0],[3,'Three',1,100,0]]};
test('unique ASN changes and missing edition',()=>{assert.equal(compare(a,b).find(x=>x.asn===1).change,'changed');assert.equal(compare(a,b).find(x=>x.asn===2).change,'removed');assert.ok(compare(null,b).every(x=>x.change==='unknown'))});
test('other exchange intersection and AS-prefixed search',()=>{assert.deepEqual(usable(compare(a,b),'all','',a).map(x=>x.asn),[3]);assert.equal(usable(compare(a,b),'added','AS3',null).length,1)});
import {membershipFlow,listedRate} from '../web/model.mjs';
test('bands preserve network counts at each end and distinguish absent editions',()=>{
 const flow=membershipFlow(a,b);
 assert.deepEqual(flow.counts,{same:0,changed:1,removed:1,added:1});
 assert.equal(flow.net,0);
 assert.equal(flow.shared,1);
 assert.equal(membershipFlow(null,b),null);
 assert.equal(membershipFlow(a,{members:[]}).net,-2);
 for(const band of flow.bands){
  assert.ok(band.left>=0&&band.right>=0);
  assert.ok(band.left+band.size<=100.00001&&band.right+band.size<=100.00001);
 }
});
test('unreported rates stay unknown and partial totals carry missing counts',()=>{
 assert.deepEqual(listedRate([a.members[1]]),{gbps:null,missing:1,ports:1});
 assert.deepEqual(listedRate(a.members),{gbps:1,missing:1,ports:2});
 const rename={members:[[1,'Renamed',1,1000,0],[2,'Two',2,0,2]]};
 assert.deepEqual(membershipFlow(a,rename).counts,{same:1,changed:1,added:0,removed:0});
});
