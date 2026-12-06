import test from 'node:test';
import assert from 'node:assert/strict';
import {label,regionalCoverage} from '../web/exchange-names.mjs';

test('dated labels retain short names, place and supported expansions',()=>{
 assert.equal(label({name:'FVIXP',city:'Montreal'}),'FVIXP · Montreal, QC — Free Virtual Internet Exchange');
 assert.equal(label({name:'QIX',city:'Montreal'}),'QIX · Montreal, QC — Quebec Internet Exchange');
 assert.equal(label({name:'CANIX Montreal',city:'Montreal'}),'CANIX Montreal, QC — Canada’s Internet Exchanges');
 assert.match(label({name:'OGIX',city:'Ottawa Gatineau'}),/Ottawa, ON \/ Gatineau, QC/);
 assert.equal(label({name:'New IX',city:'Another city'}),'New IX · Another city');
 assert.equal(label({name:'New IX'}),'New IX · City unlisted');
});

test('region coverage spans all dates, deduplicates IDs and flags unmapped cities',()=>{
 const first=new Map([[1,{id:1,city:'Saint John, NB'}],[2,{id:2,city:'Ottawa / Gatineau'}]]);
 const second=new Map([[1,{id:1,city:'Saint John'}],[3,{id:3,city:'Future city'}]]);
 const summary=regionalCoverage(new Map([['earlier',first],['later',second]]));
 assert.equal(summary.count,3);
 assert.equal(summary.covered,3);
 assert.ok(summary.missing.includes('Newfoundland and Labrador'));
 assert.ok(!summary.missing.includes('New Brunswick'));
 assert.deepEqual(summary.unknown,['Future city']);
 const added=new Map([[4,{id:4,city:'Whitehorse'}],[5,{id:5,city:'St. John’s'}]]);
 const next=regionalCoverage(new Map([['newer',added]]));
 assert.ok(!next.missing.includes('Yukon')&&!next.missing.includes('Newfoundland and Labrador'));
 assert.ok(next.missing.includes('New Brunswick'));
});
