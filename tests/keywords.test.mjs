import current from '../dist/content.json' with {type:'json'};
import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createKeywords} from '../dist/keywords.js';
const content=structuredClone(legacyFixture),words=createKeywords(content);
test('Every occurrence of rules vocabulary links, including former glossary gaps',()=>{
 const text='Circuit and Spores support movement. Shields absorb damage; another shield protects the general. Cycle a personal card from your hand. Ready a basic Move beside an adjacent ally.';
 const parts=words.parts(text),keys=parts.filter(p=>p.key).map(p=>p.key);
 for(const key of ['circuit','spores','shield','damage','general','cycle','personal','hand','ready','move','adjacent'])assert.ok(keys.includes(key),key);
 assert.equal(keys.filter(k=>k==='shield').length,2);assert.equal(parts.map(p=>p.text).join(''),text);
});
test('Building, passive, general-command and evolved-form names use the current content',()=>{
 for(const b of content.buildings){const [part]=words.parts(b.name);assert.equal(part.key,'building_'+b.id);const definition=words.glossary[part.key][1];
  if(b.id==='acorn_cache'){assert.match(definition,/Bramblefolk crew starting a basic Move beside it may move one extra hex/);assert.doesNotMatch(definition,/maximum 3/);}
  else assert.ok(definition.includes(b.text));}
 for(const c of content.characters){if(c.evolution)assert.equal(words.parts(c.evolution.name)[0].key,'form_'+c.id);if(c.passive?.type!=='family'&&c.passive){const key=words.parts(c.passive.name)[0].key;assert.ok(key.startsWith('passive_'+c.passive.type));assert.equal(words.glossary[key][0],c.passive.name);assert.equal(words.glossary[key][1],c.passive.text);}}
 for(const g of content.generals)assert.equal(words.parts(g.ability.name)[0].key,'command_'+g.id);
 assert.equal(words.parts('Power Generator')[0].key,'building_charge_generator');assert.equal(words.parts('Powered armor')[0].key,'passive_poweredArmor');
 assert.equal(words.parts('Pylon')[0].key,'building_relay_pylon');assert.equal(words.parts('Generators')[0].key,'building_charge_generator');
});
test('Keyword matching preserves text, phrase boundaries and safe HTML',()=>{
 assert.equal(words.parts('chargeback rootstock bookmark').some(p=>p.key),false);
 assert.equal(words.parts('Share the invite link.').some(p=>p.key),false);
 const text='<img src=x onerror="alert(1)"> Shield & shield';
 const html=words.html(text);assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.equal((html.match(/data-kw="shield"/g)||[]).length,1,'a term is marked once per text');assert.ok(html.endsWith('&amp; shield'),'later mentions stay plain text');
 const excluded=words.parts('Shield absorbs damage.', 'shield');assert.equal(excluded.some(p=>p.key==='shield'),false);assert.equal(excluded.map(p=>p.text).join(''),'Shield absorbs damage.');
 for(const c of content.cards){for(const text of [c.text,c.assaultText,c.shortText].filter(Boolean))assert.equal(words.parts(text).map(p=>p.text).join(''),text);}
});

test('Bastion Root and freezing vocabulary explain the action restrictions and counters',()=>{
 const text='Root the target. Rooted targets can still Attack. Chill 3 makes a unit Frozen; Thaw grants Warm. Shatter consumes cold.';
 const keys=words.parts(text).filter(p=>p.key).map(p=>p.key);
 for(const key of ['root','jab','chill','frozen','thaw','warm','shatter'])assert.ok(keys.includes(key),key);
 assert.equal(keys.filter(k=>k==='root').length,2);
 assert.match(words.glossary.root[1],/Attack and nonmoving cards still work/);assert.match(words.glossary.root[1],/through next own turn/);
 assert.match(words.glossary.frozen[1],/Shield-only damage cannot thaw/);assert.match(words.glossary.thaw[1],/no card\/actor needed/);
});

test('Building orders and shared resources match both practice and current rules',()=>{
 for(const data of [content,current]){
  const {glossary:g}=createKeywords(data);
  for(const key of ['fire','resource','bramble','ordinary'])assert.doesNotMatch(JSON.stringify(g[key]),/Charge|Forage|cap 6|gather shared Acorns/);
  assert.match(g.fire[1],/1 energy.*clear sight within 3.*cannot target generals/);
  assert.match(g.repair[1],/up to 2 health once per building.*adjacent/);
  assert.match(g.dismantle[1],/No nearby crew.*last attached structure/);
  assert.match(g.cycle[1],/bottom.*immediately.*Drag.*Cycle.*Cancel/);
  assert.match(g.general[1],/cannot be healed or displaced.*64 combined turns.*Equal health draws/);
 }
 const active=createKeywords(current);
 assert.equal(active.parts('Acorns')[0].key,'acorns');
 assert.match(active.glossary.acorns[1],/up to 3/);
 assert.match(active.glossary.deck[1],/Four distinct crew.*ten shared/);
 assert.match(active.glossary.ultimate[1],/one ultimate per match.*full turn/);
 for(const [id,pattern] of [['zip',/first basic Move.*at least two hexes/],['sleet',/health damage to surviving enemy crew/]]){
  const {passive}=current.characters.find(c=>c.id===id);
  assert.match(active.glossary[active.parts(passive.name)[0].key][1],pattern);
 }
 assert.equal(words.glossary.ultimate,undefined);
 assert.equal(words.glossary.acorns,undefined);
});
