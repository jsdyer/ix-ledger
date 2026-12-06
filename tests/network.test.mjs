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
 assert.deepEqual([...presetSelection(matching(index,' fAcEbOoK '),'Facebook')],[2,3]);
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

import {featured,groups} from '../web/network-presets.mjs';
import {bidders} from '../web/spectrum.mjs';
test('every quick pick has an actual listing on at least one example date',()=>{
 const a=snapshot('2018-11-01'),b=snapshot('2026-12-01'),entries=directory(new Map([['a',a],['b',b]]));
 const names=[...featured,...groups.flatMap(([,items])=>items)];
 assert.equal(new Set(names).size,names.length);
 for(const name of names){
  const selection=presetSelection(matching(entries,name),name);
  assert.ok(footprint(a,b,selection).rows.length,name);
 }
 assert.deepEqual(matching(entries,'RBC').map(m=>m.asn),[16729,399409]);
 assert.ok(matching(entries,'TikTok').some(m=>m.asn===396986));
});
test('ISED winning counts exclude transitioned licences and use final assignment-inclusive prices',()=>{
 const totals=Object.fromEntries(bidders.map(([,name,n,price,code])=>[code,[n,price]]));
 assert.deepEqual(totals.SOG,[18,14538000]);
 assert.deepEqual(totals.VF,[6,4822000]);
 assert.deepEqual(totals.IR,[8,483000]);
});

import {cityPicks,spread} from '../web/network-model.mjs';

test('city examples count separate exchanges in a single snapshot, excluding Toronto-only names',()=>{
 const dates=JSON.parse(readFileSync(new URL('../web/data/status.json',import.meta.url))).dates.filter(d=>d<='2026-12-01');
 const editions=new Map(dates.map(d=>[d,snapshot(d)])),entries=directory(editions);
 const {recent,earlier}=cityPicks(editions,entries);
 assert.deepEqual(Object.fromEntries(recent.map(r=>[r.name,r.count])),{
  CIRA:7,OVHcloud:5,Nutrien:2,'RIPE K-root':4,CANARIE:6,Eastlink:5,Fastly:4,'Province of New Brunswick':3,RBC:3,
  Alibaba:2,ByteDance:2,'Cisco Umbrella':2,Fortinet:2,'Purple Cow':2,'Town of New Glasgow':2,Yahoo:2
 });
 assert.deepEqual(earlier.map(r=>[r.name,r.date,r.count]),[
  ['Shaw','2020-05-01',5],['Sun Life','2018-11-01',2],['Twitch','2024-11-01',2]
 ]);
 for(const [name,asn] of [['Shaw',6327],['Sun Life',46156],['sunlife',46156],['SLF',46156],
   ['LinkedIn',14413],['Province of NB',26523],['New Glasgow',400200],['U of T',239]]){
  assert.deepEqual([...presetSelection(matching(entries,name),name)],[asn],name);
 }
 const zoom=spread(editions,new Set([30103]));
 assert.equal(zoom.latest.count,2);
 assert.equal(zoom.widest.cities,1);
});

test('a second city must coexist with the first to qualify, and new editions can change the groups',()=>{
 const m=[[1,'Dropbox',1,1,0],[2,'Dropbox',1,1,0]];
 const toronto=ix(1,'A','Toronto',m),west=ix(2,'B','Vancouver',m);
 const editions=new Map([['a',byId([toronto])],['b',byId([west])]]);
 const entries=directory(editions);
 assert.deepEqual(cityPicks(editions,entries),{recent:[],earlier:[]});
 editions.set('c',byId([west,toronto]));
 assert.deepEqual(cityPicks(editions,entries).recent,[{name:'Dropbox',date:'c',count:2,cities:2}]);
 editions.set('d',byId([]));
 assert.equal(cityPicks(editions,entries).earlier[0].date,'c');
});
