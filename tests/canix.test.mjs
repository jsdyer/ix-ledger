import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {article,cities,cityFor,observations} from '../web/canix-history.mjs';

const data = file => JSON.parse(readFileSync(new URL('../web/data/'+file+'.json',import.meta.url)));
const editions = new Map(data('status').dates.map(day=>[day,new Map(data(day).map(row=>[row.id,row]))]));

test('each operator history links one dated article and its own PeeringDB record',()=>{
  assert.equal(new Set(cities.map(c=>c.id)).size,cities.length);
  for(const city of cities){
    assert.match(article(city),/^https:\/\/blog\.canix\.ca\/[a-z0-9-]+\/$/);
    assert.match(city.date||city.published,/^\d{4}-\d{2}-\d{2}$/);
    assert.ok(observations(city,editions).first);
  }
  assert.equal(cityFor(24),undefined);
  assert.equal(cityFor(2387),undefined);
});

test('early registry listings, operational dates and announcement dates remain separate',()=>{
  for(const [id,gap] of [[5137,9],[5135,22]]){
    const result=observations(cityFor(id),editions);
    assert.equal(result.first.date,'2026-11-18');
    assert.equal(result.first.count,4);
    assert.equal(result.gap,gap);
  }
  const halifax=cityFor(906);
  assert.equal(halifax.date,'2026-09-01');
  assert.equal(halifax.published,'2026-09-09');
  assert.equal(observations(halifax,editions).first.name,'HFXIX');
  assert.equal(observations(halifax,editions).gap,null);
  assert.equal(observations(cityFor(355),editions).gap,null);
});

test('single, missing, empty and repeated interfaces at a new site',()=>{
  const city={id:62000,kind:'Opened to peers',date:'2026-01-01'};
  const sample=new Map([['2026-01-04',new Map([[62000,{name:'Example',members:[[9],[9],[10]]}]])]]);
  assert.equal(observations(city,new Map()).first,undefined);
  const same=observations(city,sample);
  assert.equal(same.first,same.last);
  assert.equal(same.first.count,2);
  assert.equal(same.gap,null);
  sample.set('2026-01-01',new Map([[62000,{name:'Older',members:[]}]]));
  assert.equal(observations(city,sample).first.count,0);
  assert.equal(observations(city,sample).gap,null);
});
