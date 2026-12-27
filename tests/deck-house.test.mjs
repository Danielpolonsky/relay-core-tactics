import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {renderDecksCatalog} from '../dist/deck-catalog.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));
E.configure(content);
const crew=content.characters,robots=crew.filter(c=>c.faction==='robots').slice(0,4);
const general=content.generals.find(g=>g.faction==='robots');
const orders=content.cards.filter(c=>c.faction==='robots').slice(0,2);
function render(extra={},house={}){
 globalThis.document={body:{classList:{contains:c=>c==='ferry-ui'}}};
 try{return renderDecksCatalog({cards:content.cards,counts:new Map([[orders[0].id,2],[orders[1].id,1]]),activeName:'A <b> deck',activeId:'one',activeFaction:'robots',factionOfDef:d=>d.faction,
  myDecksHTML:(cards,ledger)=>'<p id="mine" data-ledger="'+ledger+'"></p>',house:{crew,team:robots,general,ring:[{id:'one',name:'One'},{id:'two',name:'Two'},{id:'three',name:'Three'}],...house},...extra});}
 finally{delete globalThis.document;}
}
test('every live card and crew member has one real control',()=>{
 const html=render(),all=html.split('id="relay-dc-cards"')[1].split('id="relay-dc-my"')[0];
 assert.equal((all.match(/data-def-info=/g)||[]).length,content.cards.length);
 assert.equal((all.match(/data-lineup-info=/g)||[]).length,crew.length);
 assert.match(html,new RegExp('All '+content.cards.length+' cards'));
 for(const id of ['neutral','robots','aliens','squirrels','frost'])assert.match(all,new RegExp('data-shelf="'+id+'-orders"'));
});
test('the case shows live copies, cost, crew, general and neighbouring decks',()=>{
 const html=render();
 assert.match(html,/3 of 14/);assert.match(html,/>×2</);
 assert.match(html,/data-turn-deck="three" data-turn="prev"/);assert.match(html,/data-turn-deck="two" data-turn="next"/);
 assert.match(html,new RegExp('data-general="'+general.id+'"'));
 assert.match(html,/A &lt;b&gt; deck/);assert.doesNotMatch(html,/A <b> deck/);
 assert.equal((html.match(/data-sb-edit="one"/g)||[]).length,2);
 assert.match(html,/data-ledger="true"/);
});
test('one deck has no arrows, and a missing starter shows no invented ledger',()=>{
 assert.doesNotMatch(render({}, {ring:[{id:'one',name:'One'}]}),/data-turn-deck/);
 const html=render({counts:new Map(),activeId:'choose-starter'},{team:[],general:null,ring:[]});
 assert.doesNotMatch(html,/dl-ledger|data-general=|data-turn-deck/);assert.match(html,/data-sb-edit="choose-starter"/);
});
test('locked orders stay unnamed on the shelves',()=>{
 const html=render({collectionState:()=> 'locked'}),tile=html.split('id="relay-dc-cards"')[1].match(new RegExp('<button[^>]*data-def-info="'+orders[0].id+'"[\\s\\S]*?</button>'))[0];
 assert.match(tile,/aria-label="Locked card,/);assert.ok(!tile.includes(orders[0].name));
});
