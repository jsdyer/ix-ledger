import test from 'node:test';
import assert from 'node:assert/strict';
import {label} from '../web/exchange-names.mjs';

test('dated labels retain short names, place and supported expansions',()=>{
 assert.equal(label({name:'FVIXP',city:'Montreal'}),'FVIXP · Montreal, QC — Free Virtual Internet Exchange');
 assert.equal(label({name:'QIX',city:'Montreal'}),'QIX · Montreal, QC — Quebec Internet Exchange');
 assert.equal(label({name:'CANIX Montreal',city:'Montreal'}),'CANIX Montreal, QC — Canada’s Internet Exchanges');
 assert.match(label({name:'OGIX',city:'Ottawa Gatineau'}),/Ottawa, ON \/ Gatineau, QC/);
 assert.equal(label({name:'New IX',city:'Another city'}),'New IX · Another city');
 assert.equal(label({name:'New IX'}),'New IX · City unlisted');
});
