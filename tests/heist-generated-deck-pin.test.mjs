// Synthetic regression: a selected generated Core Heist deck keeps its recipe after rewards.
// In-memory storage and hand-built collection profiles only. No network, account or real save.
// RELAY_APP_JS=<path> runs the same checks against another app.js (e.g. the unpatched base).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../dist/engine.js';
import {Account} from '../dist/account.js';
import {localSaveId} from '../dist/local-save-id.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {createOwnershipPolicy} from '../dist/progression/ownership.js';
import {prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
globalThis.fetch=()=>{throw Error('No transport permitted')};
const c=releaseProgressionCatalog(),C=c.content,d={engine:E,c,content:C};
E.configure(C);
class Memory extends Map{getItem(k){return this.get(k)??null}setItem(k,v){this.set(k,String(v))}removeItem(k){this.delete(k)}}
const app=readFileSync(process.env.RELAY_APP_JS||new URL('../dist/app.js',import.meta.url),'utf8').replaceAll('\r','');
function part(a,b){let i=app.indexOf(a),j=app.indexOf(b,i+1);assert(i>=0&&j>i,a);return app.slice(i,j)}
const line=a=>part(a,'\n');
const factory=new Function('E','account','localSaveId','policy','profile','verified',`
const {C,CH}=E, SETTINGS='relay.settings.v1', CUSTOM='relay.crew.v1',SAVE='relay.match.v7';
let settings=JSON.parse(localStorage.getItem(SETTINGS)||'{}'), custom=null, syncState='synced', lastDeletedDeck=null,deleteArmed=null;
let practiceKey,practiceBytes,protectedPractice,savedGame=null,restored=false;
${part('function bindPractice(key)','bindPractice(SAVE);')}
const messages=[],toast=x=>messages.push(x),syncAccount=()=>{},welcome=()=>{},builderFrom='home';
${part('let savedDecks=[]','const faction=id=>')}
${part("let setupObjective='assault';",'const standalonePractice=')}
const authAccount=account,standalonePractice=false;
${line('const fixedStatOnly=')}
let policyMemo=null;
${line('const collectionPolicy=')}
${line('const ownedCard=')}
${line('const collectionDecks=')}
${part('const scopedKey=k=>','let campaignCabinet=')}
${line('function saveSettings()')}
${line('const deckSize=')}
${part(app.includes('const DECK_PIN=')?'const DECK_PIN=':'function activeDeck(exclude)','function syncAccount()')}
collectionUI={scope:'acct:'+account.name.toLowerCase(),policy:()=>policy,snapshot:()=>profile};
scopeCollectionLocal(verified);
return {messages,mode:m=>setupObjective=m,select:setActiveDeck,
 get decks(){return savedDecks},get choices(){return selectedDecks},get active(){return activeDeck()},get list(){return collectionDecks()}};
`);
let serial=0;
// One "device": storage survives each open(), which models a reload with a fresh ownership policy.
function device(){
 const mem=new Memory();let server={username:'Fixture',decks:[],activeDeck:{assault:null,heist:null},revision:1,createdAt:1};
 return {mem,
  open(profile,mode='heist'){
   globalThis.localStorage=mem;const account=new Account();account.adopt('sim-'+(++serial),server);
   const policy=createOwnershipPolicy({catalog:c,engine:E,profile,owner:'acct:fixture'});
   const a=factory(E,account,localSaveId,policy,profile,server);a.mode(mode);a.policy=policy;
   // Stand-in for account push: the server keeps IDs only, exactly like cleanActive.
   a.sync=()=>{server={...server,decks:structuredClone(a.decks),activeDeck:{assault:a.choices?.assault??null,heist:a.choices?.heist??null},revision:server.revision+1};};
   return a;
  },
  seed(patch){server={...server,...patch};}
 };
}
const item=()=>({level:1,copies:0,unlockedEvolutions:[]});
const earn=(p,...ids)=>{const n=structuredClone(p);for(const id of ids)n.items[id]??=item();return n;};
const fresh=()=>chooseStarter(d,prepareAccountCollection(d),'frost');
const recipe=x=>x&&[x.id,x.characters,x.commonCards];
const GEN='owned_heist_frost';
function playable(a,x){
 E.validateDeck(x,{size:3});assert(a.policy.canPlay(x,{objective:'heist'}),x.id);
 const s=E.createMatch({south:x,objective:'heist',seed:1953});
 assert.deepEqual(s.players.S.characterIds,x.characters);
}
const withSwap=()=>earn(fresh(),'cmd_swap');
const withSnowcap=()=>earn(withSwap(),'snowcap','sig_snowcap_cocoa');

test('fixture: generated Frost Heist deck uses Hail until Snowcap makes frost_easy the default',()=>{
 const dev=device();
 // Two starter faction orders give a new Frost crew enough slots for Heist.
 const first=dev.open(fresh()).policy.defaultDeck('heist');
 assert.equal(first.id,GEN);assert.deepEqual(first.characters,['flurry','rimeguard','hail']);
 const a=dev.open(withSwap());
 assert.equal(a.active.id,GEN);assert.deepEqual(a.active.characters,['flurry','rimeguard','hail']);
 assert.equal(dev.open(withSnowcap()).policy.defaultDeck('heist').id,'frost_easy');
});

test('explicitly used generated deck keeps Hail after the Snowcap reward and a reload',()=>{
 const dev=device(),p1=withSwap(),p2=withSnowcap(),a=dev.open(p1),chosen=recipe(a.active);
 assert.equal(a.select(GEN),true);a.sync();
 assert.deepEqual(recipe(dev.open(p1).active),chosen);
 const frozen=JSON.stringify(p2),b=dev.open(p2);
 assert.equal(b.choices.heist,GEN);
 assert.deepEqual(recipe(b.active),chosen);
 assert(b.active.characters.includes('hail')&&!b.active.characters.includes('snowcap'));
 playable(b,b.active);
 assert(b.list.some(x=>x.id==='frost_easy'),'authored preset stays selectable');
 assert.equal(b.list.filter(x=>x.id===GEN).length,1);
 assert.deepEqual(b.messages,[]);assert.deepEqual(b.decks,[]);
 assert.equal(JSON.stringify(p2),frozen,'no grant or profile write');
 b.mode('assault');assert(!b.list.some(x=>x.id===GEN));b.mode('heist');
});

test('same generated ID does not drift when a later card changes the derived recipe',()=>{
 const dev=device(),p1=earn(fresh(),'cmd_mark'),p2=earn(p1,'cmd_swap'),a=dev.open(p1),chosen=recipe(a.active);
 assert.equal(chosen[0],GEN);assert(chosen[2].includes('cmd_mark'));
 assert.equal(a.select(GEN),true);a.sync();
 assert.notDeepEqual(recipe(device().open(p2).policy.defaultDeck('heist')),chosen,'fixture must drift');
 const b=dev.open(p2);assert.deepEqual(recipe(b.active),chosen);playable(b,b.active);
});

test('never-selected generated lineup still follows the policy default',()=>{
 const dev=device();assert.equal(dev.open(withSwap()).active.id,GEN);
 const b=dev.open(withSnowcap());
 assert.equal(b.active.id,'frost_easy');assert(!b.list.some(x=>x.id===GEN));
});

test('choosing another deck releases the pin; choosing generated again pins the current recipe',()=>{
 const dev=device(),p1=earn(fresh(),'cmd_mark'),p2=earn(p1,'cmd_swap'),p3=earn(p2,'snowcap','sig_snowcap_cocoa');
 const a=dev.open(p1),old=recipe(a.active);a.select(GEN);a.sync();
 const b=dev.open(p3);assert.deepEqual(recipe(b.active),old);
 assert.equal(b.select('frost_easy'),true);b.sync();
 assert.equal(b.active.id,'frost_easy');assert(!b.list.some(x=>x.id===GEN),'released option follows policy again');
 const e=dev.open(p3);assert.equal(e.active.id,'frost_easy');assert.deepEqual(e.active.characters,['flurry','rimeguard','snowcap']);
 const f=dev.open(p2),now=recipe(f.policy.defaultDeck('heist'));assert.notDeepEqual(now,old);
 assert.equal(f.select(GEN),true);f.sync();assert.deepEqual(recipe(f.active),now);
 assert.deepEqual(recipe(dev.open(p2).active),now);
});

test('named saved deck selection is untouched',()=>{
 const dev=device(),p1=withSwap(),gen=dev.open(p1).active;
 const named={...structuredClone(gen),id:'deck-hailkeepers',name:'Hail keepers',updatedAt:5};
 dev.seed({decks:[named],activeDeck:{assault:null,heist:named.id}});
 const b=dev.open(withSnowcap());
 assert.equal(b.active.id,named.id);assert.deepEqual(b.active.characters,gen.characters);assert.deepEqual(b.active.commonCards,gen.commonCards);
 assert.deepEqual(b.decks.map(x=>x.id),[named.id]);
 assert(![...dev.mem.keys()].some(k=>k.startsWith('relay.generatedDeck.v1')));
});

test('selection made before the fix is kept from the first load onward',()=>{
 const dev=device(),p1=withSwap();dev.seed({activeDeck:{assault:null,heist:GEN}});
 const a=dev.open(p1),chosen=recipe(a.active);assert.equal(chosen[0],GEN);
 assert.deepEqual(recipe(dev.open(withSnowcap()).active),chosen);
});

test('a stored recipe cannot grant or use an unowned card, and bad pins are ignored',()=>{
 const dev=device(),p1=withSwap(),a=dev.open(p1),chosen=recipe(a.active);a.select(GEN);a.sync();
 const key=[...dev.mem.keys()].find(k=>k.startsWith('relay.generatedDeck.v1'));assert(key);
 const pins=JSON.parse(dev.mem.get(key));
 dev.mem.set(key,JSON.stringify({heist:{...pins.heist,characters:['flurry','rimeguard','snowcap']}}));
 const frozen=JSON.stringify(p1),b=dev.open(p1);
 assert.deepEqual(recipe(b.active),chosen,'unowned Snowcap pin falls back to the owned default');
 assert(b.policy.canPlay(b.active,{objective:'heist'}));assert.equal(JSON.stringify(p1),frozen);
 for(const bad of ['{','null','[]','{"heist":7}','{"heist":{"id":"'+GEN+'","characters":"x"}}']){
  dev.mem.set(key,bad);assert.deepEqual(recipe(dev.open(p1).active),chosen,bad);
 }
 // A recipe that stops being legal (card removed) is not forced: fall back to the policy.
 dev.mem.set(key,JSON.stringify(pins));const lost=structuredClone(withSnowcap());delete lost.items.hail;
 assert.equal(dev.open(lost).active.id,'frost_easy');
});

test('a stale signed-in tab cannot recreate a recipe after another tab switched decks',()=>{
 const dev=device();dev.seed({activeDeck:{assault:null,heist:GEN}});
 const old=dev.open(withSwap());
 const freshTab=dev.open(withSnowcap());
 assert.equal(freshTab.select('frost_easy'),true);freshTab.sync();
 const snapshot=[...dev.mem];
 // Reading from a stale tab must not write a recipe into newer storage.
 assert.equal(old.active.id,GEN);
 assert.deepEqual([...dev.mem],snapshot);
});

test('a corrupt label cannot break a valid selection and a mismatched faction is ignored',()=>{
 const dev=device(),a=dev.open(withSwap());a.select(GEN);a.sync();
 const key=[...dev.mem.keys()].find(k=>k.startsWith('relay.generatedDeck.v1'));
 const {heist}=JSON.parse(dev.mem.get(key));
 dev.mem.set(key,JSON.stringify({heist:{...heist,name:{toString:0}}}));
 assert.equal(dev.open(withSnowcap()).active.id,GEN);
 dev.mem.set(key,JSON.stringify({heist:{...heist,faction:'robots'}}));
 assert.equal(dev.open(withSnowcap()).active.id,'frost_easy');
});
