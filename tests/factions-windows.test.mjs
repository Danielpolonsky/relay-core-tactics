import {GENERALS} from '../dist/ferry/crew/rig-list.js';
// Factions landing, "four windows": structure, accessible names and shipped assets.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../dist/'+p,import.meta.url),'utf8');
const world=read('ferry/world.js'),sheet=read('ferry/world.css'),css=sheet.slice(sheet.indexOf('/* Factions landing, "four windows"')),sw=read('sw.js');
// world.js pulls browser-only modules, so evaluate just the landing section with its small data table.
const start=world.indexOf('const factions={'),tableEnd=world.indexOf('const ticket='),from=world.indexOf('const houseTone='),to=world.indexOf('// A continuous strip of painted coast');
assert.ok(start>=0&&tableEnd>start&&from>tableEnd&&to>from,'landing section located');
const factionLanding=new Function('GENERALS',world.slice(start,tableEnd)+world.slice(from,to).replace('export function factionLanding','function factionLanding')+';return factionLanding')(GENERALS);
const html=factionLanding(),houses=html.split('<section class="port-house"').slice(1);
const rows=[['robots','The Circuit','Circuit','Power the line','mechanarch','Mechanarch'],['aliens','The Bloom','Bloom','Sow the spores','matriarch','Matriarch'],['squirrels','The Bramblefolk','Bramblefolk','Strike together','kingbriar','King Briar'],['frost','The Rimebound','Rimebound','Freeze &amp; shatter','wintermere','Wintermere']];
test('landing keeps the page hooks, one heading and four houses in faction order',()=>{
 assert.match(html,/class="home-art-plane port-factions fac-windows" data-approved-secondary="factions"/);
 assert.equal(html.match(/<h1>Factions<\/h1>/g)?.length,1);assert.equal(houses.length,4);
 rows.forEach(([id],i)=>assert.ok(houses[i].startsWith(` data-clan="${id}"`),id+' order'));
});
test('each house keeps both real controls with their accessible names and live lettering',()=>{
 rows.forEach(([id,label,word,tag,leader,general],i)=>{const h=houses[i];
  assert.doesNotMatch(h,/fac-crest|\p{Extended_Pictographic}/u);
  assert.equal(h.match(/<button /g).length,2,id+' has two buttons');
  assert.ok(h.includes(`<button type="button" class="fac-sign" data-open-faction="${id}" aria-label="${label}">`),id+' faction button');
  assert.ok(h.includes(`<button type="button" class="fac-window" data-unit-info="${leader}" aria-label="${general}, general. Open details"><svg `),id+' general button with a direct svg child');
  assert.ok(h.includes(`<small><i>The</i></small><strong>${word}</strong><span>${tag}</span>`),id+' sign words are text');
  assert.ok(h.includes(`<b>${general}</b>`),id+' general name stays in the document');
  assert.ok(h.indexOf('data-open-faction')<h.indexOf('data-unit-info'),id+' faction stays first in focus order');
 });
});
test('art is composed from game assets, decorative, and never a screenshot',()=>{
 assert.ok(!/<img\b/.test(html)&&!/factions-a/.test(html+css));
 // one mast, then per house: sign board and window; each window crops the original landscape and uses the current general
 const svgs=html.match(/<svg [^>]*>/g),top=svgs.filter(s=>s.includes('aria-hidden="true"')&&s.includes('focusable="false"'));
 assert.equal(top.length,1+4*2);assert.equal(svgs.length-top.length,4);
 for(const [i,row] of rows.entries())assert.ok(houses[i].includes('class="fac-figure" href="'+GENERALS[row[4]].back+'"'),row[4]);
 assert.ok(!html.includes('ferry/e0.png'));
 const refs=[...html.matchAll(/<image href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual([...new Set(refs)].sort(),['ferry/land0.png','ferry/land1.png','ferry/land2.png','ferry/land3.png']);
 for(const r of refs){assert.ok(fs.statSync(new URL('../dist/'+r,import.meta.url)).isFile(),r);assert.ok(sw.includes('"'+r+'"'),r+' is already in the offline list');}
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'svg ids are unique');
 for(const m of html.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(m[1]),m[1]);
});
test('scoped rules live in the Ferry sheet, size from their containers and keep a focus ring',()=>{
 assert.ok(css.length>3000&&css.includes('@layer lanternHome{'));
 for(const rule of css.split(/}\r?\n/).filter(r=>r.includes('{')&&!r.trimStart().startsWith('@')&&!r.trimStart().startsWith('/*')))assert.ok(/\.fac-windows/.test(rule.split('{')[0]),'unscoped rule: '+rule.slice(0,80));
 assert.match(css,/width:min\(44\.6cqw,27\.2cqh\)/);assert.match(css,/button:focus-visible\{outline:3px solid/);
 assert.ok(!/\b\d+px\)?\/1 /.test(css),'lettering scales with the house, not fixed pixels');
 assert.ok(!sheet.slice(0,sheet.length-css.length).includes('.port-house')&&!read('ferry/home-motion.css').includes('.port-house'),'retired strip rules are gone');
 assert.ok(!fs.existsSync(new URL('../dist/ferry/factions-windows.css',import.meta.url)),'no file outside the offline list');
});
