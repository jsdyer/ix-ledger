import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {exchangeHistory,historyRows,historyColumns} from '../web/network-history-model.mjs';
import {footprint} from '../web/network-model.mjs';

const records=(...exchanges)=>new Map(exchanges.map(ix=>[ix.id,ix]));
const ix=(id,name,...members)=>({id,name,city:'Toronto',members});
const known=[1,'A',1,10888,0],unknown=[2,'B',1,0,1],extra=[3,'C',2,50000,0];

test('each exchange gets one row through renames, absences, missing rates and missing snapshots',()=>{
 const editions=new Map([
  ['a',records(ix(4,'old',known,unknown),ix(5,'other',extra))],
  ['b',records(ix(4,'same',extra),ix(7,'once',unknown))],
  ['c',records(ix(4,'new',known),ix(5,'other',extra))],
 ]);
 const selection=new Set([1,2]);
 const matrix=exchangeHistory(editions,selection);
 assert.deepEqual(matrix.dates.map(d=>d.count),[1,1,1]);
 assert.deepEqual(matrix.rows.map(row=>[row.id,row.name,row.count]),[[4,'new',2],[7,'once',1]]);
 assert.deepEqual(matrix.rows.map(row=>row.cells.map(c=>c.state)),[
  ['incomplete','absent','listed'],['missing','incomplete','missing']
 ]);
 assert.equal(matrix.rows[0].cells[0].gbps,10.888);
 assert.equal(matrix.rows[1].cells[1].gbps,null);
 const csv=historyRows(matrix,selection,d=>'source/'+d);
 assert.equal(csv.length,6);
 assert.ok(csv.every(row=>row.length===historyColumns.length));
 assert.deepEqual(csv[0],['a',4,'old','Toronto','AS1 AS2','Listed','AS1 AS2',2,10888,1,'source/a']);
 assert.deepEqual(csv[1],['a',7,undefined,undefined,'AS1 AS2','Exchange missing',undefined,undefined,null,undefined,'source/a']);
 assert.deepEqual(csv[2],['b',4,'same','Toronto','AS1 AS2','No listing',undefined,undefined,null,undefined,'source/b']);
 assert.deepEqual(csv[3],['b',7,'once','Toronto','AS1 AS2','Listed','AS2',1,null,1,'source/b']);
 assert.deepEqual(exchangeHistory(editions,new Set()).rows,[]);
});

test('Akamai archive totals match the original network comparison on every observation',()=>{
 const load=file=>JSON.parse(readFileSync(new URL('../web/data/'+file+'.json',import.meta.url)));
 const editions=new Map(load('status').dates.filter(date=>date<='2026-12-01').map(d=>[d,records(...load(d))]));
 const selection=new Set([20940,32787]);
 const {rows,dates}=exchangeHistory(editions,selection);
 assert.equal(rows.length,6);
 assert.equal(dates[0].count,5);
 assert.equal(dates.at(-1).count,3);
 for(const [i,{exchanges,count}] of dates.entries()){
  const {b}=footprint(exchanges,exchanges,selection);
  assert.equal(count,b.count);
  assert.equal(rows.reduce((n,row)=>n+(row.cells[i].gbps||0),0),b.gbps);
  assert.equal(rows.reduce((n,row)=>n+(row.cells[i].missing||0),0),b.missing);
 }
});
