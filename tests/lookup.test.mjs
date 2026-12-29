import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookup} from '../web/lookup-model.mjs';

const networks = [
  {name:'Example Net', names:new Set(['Example Net','Old Brand']), asn:101, last:'2026-01-01'},
  {name:'Example', names:new Set(['Example']), asn:100, last:'2026-01-01'},
];
const exchanges = [
  {name:'Example IX', description:'Example IX · Montréal — Also listed as FormerIX', id:77, last:'2025-02-01'},
];
const find = q => lookup(networks,exchanges,q,'2026-01-01').map(hit => hit.href);

test('home search ranks exact network names and opens a public record by ID', () => {
  assert.equal(find(' EXAMPLE ')[0], '?network=AS100#network');
  assert.deepEqual(find('old brand'), ['?network=AS101#network']);
  assert.deepEqual(find('ASn 101'), ['?network=AS101#network']);
  assert.deepEqual(find('101'), ['?network=AS101#network']);
  assert.deepEqual(find('   '), []);
  assert.deepEqual(find('<em>Example</em>'), []);
});

test('exchange lookup accepts aliases and unaccented city names', () => {
  assert.deepEqual(find('Montreal'), ['?exchange=77&to=2025-02-01#main']);
  assert.deepEqual(find('Formerix'), ['?exchange=77&to=2025-02-01#main']);
  assert.equal(find('EXAMPLE').length,3);
});

test('an exchange and a similarly named network keep distinct destinations and labels',()=>{
 const x={name:'Example',id:82,title:'Example · Ottawa, ON',description:'Example · Ottawa, ON — Example Internet Exchange',last:'2026-01-01'};
 const hits=lookup(networks,[x],'example','2026-01-01');
 assert.equal(hits.find(hit=>hit.id===82).title,x.title);
 assert.equal(hits.find(hit=>hit.id===82).href,'?exchange=82#main');
 assert.equal(hits.find(hit=>hit.asn===100).href,'?network=AS100#network');
});
