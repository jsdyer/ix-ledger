import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {directory,matching,presetSelection,footprint,totals,cityName,exportRows} from '../web/network-model.mjs';
import {cities} from '../web/network-map.mjs';

const ix=(id,name,city,members)=>({id,name,city,members});
const byId=rows=>new Map(rows.map(r=>[r.id,r]));
const earlier=byId([ix(1,'Old name','Montreal',[[2,'Facebook',1,50000,0]]),
 ix(2,'Gone','Ottawa Gatineau',[[2,'Facebook',1,0,1]])]);
const later=byId([ix(1,'New name','Montreal',[[2,'Meta',1,400000,0],[3,'Meta west',2,20000,1],[4,'Equinix Metal',1,5000,0]]),
 ix(3,'New exchange','Ottawa / Gatineau',[[3,'Meta west',1,0,1]])]);
const index=directory(new Map([['2018',earlier],['2026',later]]));

test('historical names follow the same ASN and numeric lookup is exact',()=>{
 assert.deepEqual(matching(index,' fAcEbOoK ').map(m=>m.name),['Meta']);
 assert.deepEqual(matching(index,'AS 2').map(m=>m.asn),[2]);
 assert.deepEqual(matching(index,'3').map(m=>m.asn),[3]);
 assert.deepEqual(matching(index,'  '),[]);
 const matches=matching(index,'meta');
 assert.equal(matches.length,3);
 assert.deepEqual([...presetSelection(matches,'Meta')],[2,3]);
});

test('separate exchange, ASN, interface and missing-speed counts',()=>{
 const result=footprint(earlier,later,new Set([2,3]));
 assert.deepEqual(result.a,{count:2,asns:1,gbps:50,missing:1,ports:2});
 assert.deepEqual(result.b,{count:2,asns:2,gbps:420,missing:2,ports:4});
 assert.equal(result.rows.length,3);
 assert.equal(result.rows[0].name,'New name');
 const ottawa=result.rows.filter(r=>r.city==='Ottawa');
 assert.equal(ottawa.length,2);
 assert.equal(totals(ottawa,'b').gbps,null);
 assert.equal(footprint(earlier,later,new Set([2])).b.gbps,400);
 assert.deepEqual(footprint(earlier,later,new Set()).rows,[]);
});

test('CSV distinguishes unknown rates, absent listings and missing exchanges',()=>{
 const {rows}=footprint(earlier,later,new Set([2,3]));
 const output=exportRows(rows,'2018','2026');
 assert.equal(output.length,8);
 assert.ok(output.some(r=>r[6]==='No listing'));
 assert.ok(output.some(r=>r[6]==='Exchange missing'));
 assert.ok(output.some(r=>r[6]==='Listed'&&r[8]===null&&r[9]===1));
 assert.ok(output.some(r=>r[8]===20000&&r[9]===1));
 assert.equal(exportRows(footprint(later,later,new Set([2])).rows,'2026','2026').length,1);
});

const snapshot=day=>byId(JSON.parse(readFileSync(new URL('../web/data/'+day+'.json',import.meta.url))));
test('reviewed Akamai comparison preserves Prolexic unknowns and maps both dates',()=>{
 const a=snapshot('2018-11-01'),b=snapshot('2026-12-01');
 for(const ix of [...a.values(),...b.values()])assert.ok(cities.has(cityName(ix.city)),ix.city);
 const matches=matching(directory(new Map([['2018',a],['2026',b]])),'akamai');
 assert.deepEqual(matches.map(m=>m.asn),[20940,32787]);
 const result=footprint(a,b,presetSelection(matches,'Akamai'));
 assert.equal(result.a.gbps,90);
 assert.equal(result.b.gbps,800);
 assert.equal(result.b.missing,2);
 const torix=result.rows.find(r=>r.id===24);
 assert.equal(torix.a.gbps,50);
 assert.equal(torix.b.gbps,400);
 assert.equal(torix.b.missing,1);
});
