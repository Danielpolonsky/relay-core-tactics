import {ECONOMY} from '../dist/progression/economy.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {newCollection,applyCommand,validateCollection,viewItem} from '../dist/progression/collection.js';
import {composeMatch} from '../dist/progression/match.js';
import {RANKED_ARENA_CAPS} from '../server/release-economy.mjs';
import * as E from '../dist/engine.js';

const active=releaseProgressionCatalog();
for(const [edition,catalog,count] of [['legacy',active.legacyCatalog,290],['family',active,288]]){
const content=catalog.content;
const all=Object.values(catalog.byId).filter(r=>r.collectible&&!r.legacy);
const builds=content.cards.filter(c=>c.effect?.handler==='build');

test(edition+' all released upgrades and branch choices are reachable, replaceable and attached to their playable card',()=>{
 E.configure(content);
 // Mechanical reachability only. This fixture supplies the exact spending
 // budget. The account test separately earns upgrades by playing matches.
 const rows=all.filter(r=>r.kind!=='general');
 let p=newCollection(catalog,{starters:rows.map(r=>r.id)});p.gold=ECONOMY.gold.upgrade.reduce((a,b)=>a+b)*rows.length;
 for(const r of rows){
  const copies=catalog.rules.costs[r.rarity].reduce((a,b)=>a+b,0);
  p.wildcards[r.faction]=(p.wildcards[r.faction]||0)+copies*catalog.rules.wildcardUnit[r.rarity];
 }
 for(const g of Object.values(p.generals)){
  g.level=catalog.rules.maxLevel;
  g.xp=catalog.rules.generalXPThresholds.at(-1);
 }
 assert.equal(rows.length,count-4);
 assert.equal(all.length,count);
 assert.equal(builds.length,edition==='family'?23:11);
 assert.equal(new Set(builds.map(c=>c.effect.buildingId)).size,builds.length);
 for(const card of builds){
  assert.ok(catalog.byId[card.id].collectible);
  assert.equal(catalog.byId[card.effect.buildingId].collectible,false);
 }
 let upgrades=0,choices=0;
 for(let level=2;level<=catalog.rules.maxLevel;level++)for(const row of rows){
  const wildcards=catalog.rules.costs[row.rarity][level-2];
  p=applyCommand(catalog,p,{type:'upgrade',id:row.id,wildcards});
  assert.equal(p.items[row.id].level,level,row.id);
  upgrades++;
 }
 assert.equal(upgrades,(count-4)*14);
 assert.ok(Object.values(p.wildcards).every(n=>n===0));
 for(const row of all){
  const info=viewItem(catalog,p,row.id);
  assert.equal(info.status,'max',row.id);
  assert.deepEqual(info.milestones.map(m=>m.level),row.milestones.map(m=>m.level),row.id);
  assert.equal(info.milestones.at(-1).level,catalog.rules.masteryLevel,row.id);
  for(const [index,group] of info.milestones.entries()){
   for(const option of group.choices){
    assert.ok(option.ready,option.id);
    p=applyCommand(catalog,p,{type:'evolve',id:row.id,evolutionId:option.id});
    const selected=(p.generals[row.id]||p.items[row.id]).unlockedEvolutions;
    assert.equal(selected.length,index+1);
    assert.ok(selected.includes(option.id));
    choices++;
   }
  }
 }
 assert.equal(choices,count*6);
 validateCollection(JSON.parse(JSON.stringify(p)),catalog);
 // Exercise real legal decks at all four ranked caps. A higher level must
 // never leak its stats or an unequipped branch into a capped match.
 const seen=new Set();
 for(const def of content.assaultPresets){
  const south=E.completeDeck(def),north=E.completeDeck(content.assaultPresets[0]);
  south.generalId=content.generals.find(g=>g.faction===E.factionOf(south)).id;
  for(const [arenaId,cap] of Object.entries(RANKED_ARENA_CAPS)){
   const progression=composeMatch(catalog,{kind:'ranked',arenaId,arenaCaps:RANKED_ARENA_CAPS,south,north,profiles:{S:p,N:p}});
   const state=E.createMatch({objective:'assault',south,north,progression,deploymentMode:'paid'});
   E.invariants(state);
   for(const [id,training] of Object.entries(progression.teams.S)){
    const row=catalog.byId[id];
    seen.add(row.kind==='spell'?(row.ownerId?'signature':'shared'):row.kind);
    if(builds.some(c=>c.id===id))seen.add('structure');
    assert.equal(training.level,cap,id);
    const equipped=row.milestones.filter(m=>m.level<=cap&&m.choices.at(-1).requires.every(r=>r.level<=cap)).map(m=>m.choices.at(-1).id);
    assert.deepEqual(training.evolutions,equipped,id);
    for(const stat of row.grows)assert.equal(training.stats[stat.path]??stat.values[0],stat.values[cap-1],id);
   }
  }
 }
 assert.deepEqual([...seen].sort(),['crew','general','shared','signature','structure']);
});
}
