import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ratios,values} from '../web/ratio-model.mjs';
const dir=(...rates)=>({members:rates.map((speed,i)=>[i,'test',1,speed||0,speed?0:1])});
const records=[['2020-02-28',10],['2020-03-01',19]];
test('match by snapshot day, preserve fractional speeds, report missing rates and record age',()=>{
 const dates=[['2020-02-28',dir(10500,null)],['2020-02-29',dir(20000)],['2020-03-01',dir(20000)]];
 const [a,b,c]=ratios(dates,records,'2020-03-01','2020-02-28','2020-03-01');
 assert.deepEqual(values(a),['2020-02-28','2020-02-28',0,10,10.5,2,1,95.2381,190.47619]);
 assert.equal(b.age,1);
 assert.equal(b.percent,50);
 assert.equal(c.percent,95);
 assert.deepEqual(ratios(dates,records,'2020-03-01','2020-02-29','2020-02-29'),[b]);
});
test('leave unavailable dates and denominators unplotted',()=>{
 const dates=[['2020-02-01',dir(1)],['2020-02-28',dir(null)],['2020-02-29',dir()],['2020-03-02',dir(20000)]];
 const rows=ratios(dates,records,'2020-03-01','2020-01-01','2020-04-01');
 assert.equal(rows.length,4);
 for(const row of rows)assert.deepEqual(values(row).slice(-2),[null,null]);
 assert.equal(rows.at(-1).stamp,null);
});
test('the November record has different denominators on its own date and in December',async()=>{
 const load=async name=>JSON.parse(await readFile(new URL('../web/data/'+name+'.json',import.meta.url)));
 const file=await load('torix');
 const dates=['2026-11-18','2026-12-01'];
 const snapshots=await Promise.all(dates.map(async d=>[d,(await load(d)).find(x=>x.id===24)]));
 const [a,b]=ratios(snapshots,file.records,file.checked,...dates);
 assert.equal(a.age,0);assert.equal(b.age,13);
 assert.equal(a.percent.toFixed(1),'16.6');
 assert.equal(b.percent.toFixed(1),'16.5');
 assert.equal((2*b.percent).toFixed(1),'33.0');
 assert.equal(b.missing,3);
});
