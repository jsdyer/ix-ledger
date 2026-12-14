import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {continuity} from '../web/continuity-model.mjs';

const day=(...ids)=>new Map([[7,{members:ids.map(id=>[id,'Example',1])}]]);

test('one network number per list, five disjoint groups, no identities',()=>{
  const input=new Map([['d',day(1,2,4)],['c',day(1,1,5,4)],['a',day(1,2,3)],['b',new Map()],['e',day(6)]]);
  const result=continuity(input,7,'a','d');
  assert.deepEqual(result.counts,{every:1,gap:1,first:1,last:1,middle:1});
  assert.equal(result.distinct,5);
  assert.equal(result.missing,1);
  assert.equal(result.available,3);
  assert.deepEqual(result.rows[1],{date:'b',total:null});
  assert.deepEqual(result.rows[2],{date:'c',total:3,previous:'a',every:1,gap:0,first:0,last:1,middle:1});
  assert.equal(JSON.stringify(result).includes('Example'),false);
  for(const [from,to] of [['a','c'],['b','e'],['a','z'],['d','a']])
    assert.equal(continuity(input,7,from,to),null);
});

test('empty lists are valid observations',()=>{
  const input=new Map([['a',day()],['b',day(8)],['c',day()]]);
  const result=continuity(input,7,'a','c');
  assert.equal(result.counts.middle,1);
  assert.equal(result.available,3);
  assert.equal(result.rows[0].total,0);
});

test('every group reconciles with the actual dates across all Canadian exchange histories',()=>{
  const directory=new URL('../web/data/',import.meta.url);
  const editions=new Map();
  const keys=new Set();
  for(const file of readdirSync(directory).filter(name=>/^20\d\d-\d\d-\d\d\.json$/.test(name)).sort()) {
    const entries=JSON.parse(readFileSync(new URL(file,directory)));
    editions.set(file.slice(0,10),new Map(entries.map(x=>[x.id,x])));
    for(const x of entries)keys.add(x.id);
  }
  assert.ok(keys.size>1);
  for(const key of keys) {
    const dated=[...editions].filter(([,list])=>list.has(key));
    if(dated.length<3)continue;
    const result=continuity(editions,key,dated[0][0],dated.at(-1)[0]);
    const distinct=new Set(dated.flatMap(([,list])=>list.get(key).members.map(m=>m[0])));
    assert.equal(Object.values(result.counts).reduce((a,b)=>a+b),distinct.size);
    for(const row of result.rows) {
      const entry=editions.get(row.date).get(key);
      if(!entry){assert.equal(row.total,null);continue;}
      assert.equal(row.total,new Set(entry.members.map(m=>m[0])).size);
      assert.equal(Object.keys(result.counts).reduce((sum,kind)=>sum+row[kind],0),row.total);
    }
  }
});
