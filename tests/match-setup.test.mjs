// Practice and Custom match keep every control; extras wait in Match options.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../dist/'+p,import.meta.url),'utf8');
const app=read('app.js'),from=app.indexOf("function setup(selected='',keep={}){"),setup=app.slice(from,app.indexOf('// ---- Deck workshop',from));
const open=setup.indexOf('<details class="setup-fold"'),close=setup.indexOf('</details>'),fold=setup.slice(open,close);

test('decks, mode and Start stay outside Match options',()=>{
 assert.ok(open>0&&close>open);
 for(const id of ['objective-select','squad-select','rival-select','edit-crew','swap-decks','start-match','setup-friend']){
  assert.ok(setup.includes(`id="${id}"`),id);assert.ok(!fold.includes(`id="${id}"`),id);
 }
});
test('Match options keeps every optional control and route',()=>{
 for(const id of ['mode-select','first-select','difficulty-select','map-select','setup-campaign'])assert.ok(fold.includes(`id="${id}"`),id);
 assert.ok(fold.includes('botRosterEntryHTML()'));
 assert.ok(setup.includes("$('#setup-ai-opponents').onclick"));
});
test('Practice keeps its title when returning from another screen',()=>{
 assert.ok(setup.includes("entry=keep.entry||(keep.quick?'practice':'custom')"));
 assert.ok(setup.includes('({entry,quick:!fold.open,'));
});
test('setup.css is loaded and cached for offline play',()=>{
 assert.ok(read('index.html').includes('href="ferry/setup.css"'));
 assert.match(read('sw.js'),/const FERRY_FILES=\[[^\]]*['"]ferry\/setup\.css['"]/);
});
