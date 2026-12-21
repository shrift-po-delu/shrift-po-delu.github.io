import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {pairs,rankPairs,fontUrl} from '../data.js';
test('15 distinct pairs, 30 real font families, unique editorial samples',()=>{
 assert.equal(pairs.length,15);assert.equal(new Set(pairs.map(p=>p.id)).size,15);
 assert.equal(new Set(pairs.flatMap(p=>[p.head,p.body])).size,30);
 assert.equal(new Set(pairs.map(p=>p.title)).size,15);
 assert.equal(new Set(pairs.map(p=>p.text)).size,15);
});
test('all fonts have Cyrillic/Latin assets and preserved upstream licenses',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../assets/fonts/manifest.json',import.meta.url)));
 for(const name of pairs.flatMap(p=>[p.head,p.body])){
  const item=manifest.find(x=>x.family===name);assert.ok(item,name);assert.ok(item.subsets.includes('cyrillic'),name);assert.ok(item.subsets.includes('latin'),name);
  assert.ok(existsSync(new URL('../assets/fonts/LICENSE-'+name.toLowerCase().replaceAll(' ','')+'.txt',import.meta.url)),name);
  assert.ok(fontUrl(name).startsWith('https://fonts.google.com/specimen/'));
 }
});
test('each ranking parameter can put matching combinations first',()=>{
 for(const [key,value] of Object.entries({project:'Плакат',mood:'Игривое',shape:'Рукописный',contrast:'Мягкий',audience:'Молодёжная'})){
  const result=rankPairs({[key]:value});assert.ok(result[0].reasons.includes(value));assert.equal(result.length,15);assert.ok(result[0].score>result.at(-1).score);
 }
});
test('empty filter preserves catalogue order and ranking never mutates source',()=>{
 const before=JSON.stringify(pairs);rankPairs({mood:'Игривое'});assert.equal(JSON.stringify(pairs),before);
 assert.deepEqual(rankPairs({}).map(p=>p.id),pairs.map(p=>p.id));
});
test('demo authentication has no persistence or network submission APIs',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 for(const forbidden of ['localStorage','sessionStorage','indexedDB','document.cookie','fetch(','XMLHttpRequest','sendBeacon','console.log'])assert.ok(!source.includes(forbidden),forbidden);
 assert.ok(source.includes("$('#auth-phone').value=''"));
});
