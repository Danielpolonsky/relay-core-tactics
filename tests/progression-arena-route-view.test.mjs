import test from 'node:test';import assert from 'node:assert/strict';
import {readArenaView,arenaThemeFor,renderArenaRoute,renderArenaUnlock,GROTTO_THEME,POOL_THEME} from '../dist/progression/arena-route-view.js';
import {beaconMural} from '../dist/ferry/progression.js';
import {rankedArena} from '../server/release-economy.mjs';
const base={available:true,current:{id:'lily-pool',name:'Lily Pool'},next:{id:'mushroom-grotto',name:'Mushroom Grotto',threshold:500,cap:6},trophies:420,milestones:[{id:'m1',slot:0,name:'Chest',kind:'chest',status:'locked',threshold:450}]};
const unlocked={...base,pendingUnlock:{id:'receipt123',eligible:true,arena:{id:'mushroom-grotto',name:'Mushroom Grotto',cap:6},cards:['sig_wisp_rift','sig_patch_up']}};
test('authority unavailable does not synthesize trophy values, reward nodes, or unlocks',()=>{const v=readArenaView({available:false,trophies:500,pendingUnlock:unlocked.pendingUnlock});assert.equal(v.available,false);assert.equal(v.trophies,null);assert.equal(v.pendingUnlock,null);const html=renderArenaRoute({available:false,trophies:500,pendingUnlock:unlocked.pendingUnlock});assert.ok(!html.includes('500'));assert.ok(!html.includes('data-arena-enter'));assert.ok(!html.includes('data-arena-milestone'));assert.equal(arenaThemeFor({available:false,current:{id:GROTTO_THEME,name:'Mushroom Grotto'}}),POOL_THEME);});
test('trophy count never independently grants arena, themes follow verified current id only',()=>{assert.equal(readArenaView({...base,trophies:99999}).pendingUnlock,null);assert.equal(arenaThemeFor({...base,trophies:99999}),POOL_THEME);assert.equal(arenaThemeFor({...base,current:{id:GROTTO_THEME,name:'Mushroom Grotto'}}),GROTTO_THEME);assert.equal(arenaThemeFor({...base,current:{id:'future-realm',name:'Not yet authored'}}),POOL_THEME);});
test('only explicit enterable supported receipt yields real card ids and cap; source unchanged',()=>{const old=structuredClone(unlocked),v=readArenaView(unlocked);assert.deepEqual(unlocked,old);assert.equal(v.pendingUnlock.id,'receipt123');assert.deepEqual(v.pendingUnlock.cards,['sig_wisp_rift','sig_patch_up']);assert.equal(v.pendingUnlock.arena.cap,6);assert.equal(readArenaView({...unlocked,pendingUnlock:{...unlocked.pendingUnlock,eligible:false}}).pendingUnlock,null);assert.equal(readArenaView({...unlocked,pendingUnlock:{...unlocked.pendingUnlock,arena:{id:'unknown',name:'Future unknown'}}}).pendingUnlock,null);});
test('malformed numeric or duplicate milestone entries never become actionable or create fake values',()=>{const v=readArenaView({...base,trophies:-5,next:{...base.next,threshold:'500'},milestones:[...base.milestones,{...base.milestones[0],id:'m2'},{...base.milestones[0],id:'m3',slot:1,status:'bad'},{...base.milestones[0],id:'m4',slot:8}]});assert.equal(v.trophies,null);assert.equal(v.next.threshold,null);assert.equal(v.milestones.length,1);assert.equal(v.milestones[0].id,'m1');});
test('route shows actual authority values and exactly one configured milestone; static sample counts absent when actual differs',()=>{const html=renderArenaRoute({...base,trophies:17,next:{...base.next,threshold:900},current:{id:'another-pool',name:'Custom Pond'}});assert.match(html,/17 \/ 900/);assert.match(html,/aria-valuenow="17"/);assert.match(html,/Custom Pond/);assert.equal((html.match(/data-arena-milestone/g)||[]).length,1);assert.ok(!html.includes('420 / 500'));});
test('unlock view only resolves real named catalog items and does not create absent card or bogus cap',()=>{const html=renderArenaUnlock({...unlocked,pendingUnlock:{...unlocked.pendingUnlock,arena:{id:GROTTO_THEME,name:'Mushroom Grotto'},cards:['real-one','fake-two','real-one']}},{resolveCard:k=>k==='real-one'?{id:k,name:'Actual card'}:null});assert.match(html,/Actual card/);assert.ok(!html.includes('fake-two'));assert.match(html,/Level cap —/);assert.match(html,/data-arena-enter="receipt123"/);assert.equal((html.match(/aria-label="Actual card, available to earn"/g)||[]).length,1);});
test('dynamic labels and aria attributes escape untrusted catalog display strings',()=>{const html=renderArenaRoute({...base,current:{id:'try',name:'<img onerror="oops">'},milestones:[{id:'m2',slot:1,name:'"Bad <value>',kind:'pouch',status:'claimable'}]});assert.ok(!html.includes('<img onerror'));assert.match(html,/&lt;img onerror=&quot;oops&quot;&gt;/);assert.match(html,/&quot;Bad &lt;value&gt;/);});

test('known entered arena id outranks the legacy Grotto art alias; future arenas default to pool',()=>{for(const id of ['tool-shed','old-oak'])assert.equal(arenaThemeFor({...base,current:{id,name:'A new arena',theme:'mushroom-grotto'}}),id);});
test('final arena never presents a placeholder or empty progress; ongoing actual milestones remain visible',()=>{const html=renderArenaRoute({...base,current:{id:'old-oak',name:'The Old Oak',threshold:2400,cap:15,theme:'mushroom-grotto'},next:null,trophies:2400,milestones:[{...base.milestones[0],threshold:2700}]});assert.match(html,/Highest arena reached/);assert.match(html,/width:100%/);assert.match(html,/2,700 trophies/);assert.ok(!html.includes('Not configured'));assert.match(html,/old-oak-crest\.webp/);});
test('distinct later unlock crest and empty card roster celebrate actual cap, not fake cards',()=>{const html=renderArenaUnlock({...unlocked,pendingUnlock:{id:'entry',eligible:true,arena:{id:'old-oak',name:'The Old Oak',cap:15,theme:'mushroom-grotto'},cards:[]}});assert.match(html,/old-oak-crest\.webp/);assert.match(html,/Level cap 15 unlocked/);assert.ok(!html.includes('No new cards listed'));assert.ok(!html.includes('ar-unlock-card'));});
test('locked prior earned milestones are explicitly called out before arena entry',()=>{let html=renderArenaRoute({...unlocked,milestones:[{...base.milestones[0],status:'claimable'}]});assert.match(html,/Arena earned/);assert.match(html,/450/);});

test('The Old Oak opens Beacon Sound only on a verified unlock and never promises more levels or cards',()=>{
 const current=rankedArena('old-oak'),next=rankedArena('beacon-sound');
 const old={available:true,current,next,trophies:4200,milestones:current.milestones.map(m=>({...m,status:'claimed'}))};
 const preview=renderArenaRoute(old);
 assert.match(preview,/Beacon Sound/);
 assert.match(preview,/4,200 trophies/);
 assert.doesNotMatch(preview,/data-arena-enter|beacon-sound-crest\.webp/);
 const earned={...old,pendingUnlock:{id:'rank-entry:beacon-sound',eligible:true,arena:next,cards:[]}};
 assert.equal(arenaThemeFor(earned),'old-oak');
 assert.equal(readArenaView({...earned,pendingUnlock:{...earned.pendingUnlock,eligible:false}}).pendingUnlock,null);
 const html=renderArenaUnlock(earned);
 assert.match(html,/data-arena-enter="rank-entry:beacon-sound"/);
 assert.match(html,/Three new milestones/);
 assert.doesNotMatch(html,/Level cap 15 unlocked|ar-unlock-card|beacon-sound-crest\.webp/);
 const final={available:true,current:next,next:null,trophies:4200,milestones:next.milestones.map(m=>({...m,status:'locked'}))};
 assert.equal(arenaThemeFor(final),'beacon-sound');
 const route=renderArenaRoute(final);
 assert.match(route,/Highest arena reached/);
 assert.match(route,/Level cap 15/);
 assert.match(route,/4,650 trophies.*5,200 trophies.*5,800 trophies/s);
 assert.equal((route.match(/data-arena-milestone=/g)||[]).length,3);
 assert.doesNotMatch(route,/beacon-sound[^"]*\.webp/);
});

test('Beacon Sound artwork uses the Causeway lighthouse with isolated, resolvable SVG gradients',()=>{
 const mural=beaconMural();
 assert.match(mural,/class="fp-beacon"/);
 assert.match(mural,/class="ff-beam" fill="url\(#fp-beacon-shaft\)"/);
 assert.doesNotMatch(mural,/trail-|land4\.png/);
 for(const [,id] of mural.matchAll(/url\(#([^)]+)\)/g)){
  assert.ok(id.startsWith('fp-beacon-'));
  assert.equal(mural.split('id="'+id+'"').length,2,id);
 }
});
