import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import * as G from '../dist/guides.js';
import {screens,factions,tips} from '../dist/guides-data.js';
import source from '../dist/content.json' with {type:'json'};
import scenes from '../dist/lessons.json' with {type:'json'};
import catalog from '../dist/campaign/catalog.private.json' with {type:'json'};
import {lessonCommand,lessonComplete,makeLesson} from '../dist/lessons.js';
import {LIVE_REWARD_POLICY,RANKED_ARENAS} from '../server/release-economy.mjs';

E.configureClient(source);
for(const [id,status] of Object.entries({robots:'+1 shield · +1 Power',aliens:'2 Spores',squirrels:'+1 shield · Move ready',frost:'Frozen'})){
 test('Onboarding uses a legal '+id+' command without mutating the sample',()=>{
  const demo=G.demoMatch(id);
  const before=structuredClone(demo.s);
  const result=G.commandDemo(demo);
  assert.equal(result.status,status);
  assert.deepEqual(demo.s,before);
  assert.equal(result.next.players.S.energy,before.players.S.energy-E.CH[demo.leader.characterId].ability.energy);
  assert.ok(factions[id]?.length);
 });
}
for(const [index,id] of [[0,'pickup_stops_movement'],[4,'relay_home'],[3,'break_extraction']]){
 test('Core Heist training position '+id+' is playable',()=>{
  const scene=scenes.scenes[index];
  assert.equal(scene.id,id);
  let s=makeLesson(scene);
  for(const a of scene.actions)s=E.apply(s,lessonCommand(a.command));
  assert.ok(lessonComplete(s,scene));
  if(index===0)assert.equal(E.coreTravelLeft(s),0);
  if(index===4)assert.equal(s.players.S.score,1);
  if(index===3)assert.equal(s.extraction,null);
 });
}
test('Every printed action has supported explanations in both modes',()=>{
 for(const card of E.C.cards)for(const assault of [true,false]){
  const keys=G.cardTipKeys(card,assault);
  assert.ok(keys.length,card.name);
  for(const k of keys)assert.ok(tips[k],k);
 }
 assert.deepEqual(G.cardTipKeys(E.CA.sig_snatch,true),['move']);
 assert.deepEqual(G.cardTipKeys(E.CA.sig_snatch,false),['pickup']);
 assert.ok(G.cardTipKeys(E.CA.sig_slipstream,false).includes('cross'));
});
test('Current rules agree with the explanations shown to new players',()=>{
 const gates=catalog.rows.flatMap(x=>x.milestones);
 assert.deepEqual([source.characters.length,source.generals.length,source.cards.length,source.cards.filter(c=>c.kind==='signature').length,source.cards.filter(c=>c.kind==='common').length,source.buildings.length,new Set(source.characters.map(c=>c.passive.type)).size,gates.length,gates.flatMap(m=>m.choices).length],[100,4,276,184,92,11,4,870,1740]);
 assert.deepEqual(Object.values(catalog.rules.wildcardUnit),[2,3,4,6,12]);
 assert.equal(catalog.rules.allowRespec,true);
 assert.equal(catalog.rows.find(r=>r.id==='zip').milestones[0].choices[0].name,'Slip guard');
 assert.deepEqual(RANKED_ARENAS.map(a=>[a.threshold,a.cap]),[[0,4],[500,6],[1200,10],[2400,15],[4200,15]]);
 assert.equal(LIVE_REWARD_POLICY.maxRewardedMatchesPerDay,40);
 assert.equal(LIVE_REWARD_POLICY.maxChestsPerDay,20);
 assert.equal(E.CH.volt.signatureCardIds[0],'family_volt');
 assert.deepEqual(E.CH.ram.signatureCardIds,['family_ram']);
 assert.equal(source.families.length,15);
 assert.equal(source.characters.filter(c=>c.active&&c.neutral).length,18);
 assert.equal(source.cards.filter(c=>!c.legacy&&c.kind==='signature').length,90);
 E.withLegacy(()=>{
  assert.equal(E.C.cards.length,186);
  assert.equal(E.C.cards.filter(c=>c.kind==='signature').length,94);
  assert.equal(new Set(E.C.characters.map(c=>c.passive.type)).size,22);
  assert.equal(E.CH.volt.signatureCardIds[0],'sig_volt_capacitor');
  assert.deepEqual(E.CH.ram.signatureCardIds,[]);
 });
});
test('Every settings replay maps to a real lesson with no purchase or mutation targets',()=>{
 assert.deepEqual(Object.keys(G.titles).sort(),[...Object.keys(screens),...Object.keys(factions),'heist1','heist2'].sort());
 for(const [selector,,action] of Object.values(screens).flat())if(action==='card')assert.match(selector,/dc-card/);
});
