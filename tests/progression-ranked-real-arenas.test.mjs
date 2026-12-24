import test from 'node:test';import assert from 'node:assert/strict';
import * as engine from '../dist/engine.js';
import {stage} from '../tools/private-progression-checkpoint.mjs';
import {newCollection,grantMissing} from '../dist/progression/collection.js';
import {ARENA_CAPS} from '../dist/progression/release.js';
import {resolveRoomProgression} from '../server/collection-match-policy.mjs';
const {catalog,content}=stage();engine.configure(content);
const top=15,keys=Object.keys(ARENA_CAPS),factions=['robots','aliens'],seats=['S','N'];
function data(){
 const players={},profiles={};for(let i=0;i<2;i++){
  const f=factions[i],t=seats[i],g=content.generals.find(g=>g.faction===f).id,d=engine.completeDeck({...content.assaultPresets.find(d=>d.id==='assault_'+f+'_easy'),generalId:g});
  players[t]={deck:d,verifiedAccountId:t};const s=newCollection(catalog);grantMissing(catalog,s,[...d.characters,...d.commonCards]);
  for(const item of Object.values(s.items))item.level=top;
  Object.assign(s.generals[g],{level:top,xp:catalog.rules.generalXPThresholds.at(-1)});
  profiles[t]=s;
 }
 return {room:{players,objective:'assault'},profiles};
}
for(const a of keys)for(const b of keys)test('ranked policy alone: '+a+' vs '+b+' uses identical lower cap, ordinary play remains unmodified',async()=>{
 const {room,profiles}=data();room.players.S.rankedArenaId=a;room.players.N.rankedArenaId=b;
 const before=JSON.stringify(profiles),progression=await resolveRoomProgression({catalog,policy:{kind:'ranked',arenaId:keys.at(-1)},room,loadAccountCollection:id=>profiles[id]});
 const cap=Math.min(ARENA_CAPS[a],ARENA_CAPS[b]);assert.equal(progression.cap,cap);
 for(const t of seats)for(const item of Object.values(progression.teams[t]))assert.equal(item.level,cap);
 const args={objective:'assault',south:room.players.S.deck,north:room.players.N.deck,seed:349},game=engine.createMatch({...args,progression});
 const round=engine.apply(game,{type:'end'});engine.invariants(round);
 assert.deepEqual(round,engine.apply(JSON.parse(JSON.stringify(game)),{type:'end'}));
 assert.equal(JSON.stringify(profiles),before);assert.equal(await resolveRoomProgression({catalog,room,policy:{kind:'baseline'}}),null);
});
test('incomplete or unrecognized trusted cross-arena pair fails closed; friend rules are separate',async()=>{
 const {room,profiles}=data(),get=async kind=>resolveRoomProgression({catalog,policy:{kind,arenaId:keys[0]},room,loadAccountCollection:id=>profiles[id]});
 room.players.S.rankedArenaId=keys[0];await assert.rejects(()=>get('ranked'),/Both verified/);room.players.N.rankedArenaId='not-an-arena';await assert.rejects(()=>get('ranked'),/Both verified/);
 assert.equal((await get('friend-equalized')).cap,top);assert.equal((await get('friend-collection')).cap,top);
});
