import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {crewCard,orderCard} from '../dist/ferry/cards.js';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {REGAL_DETAIL_ART} from '../dist/regal-detail-manifest.js';
const at=f=>new URL('../dist/'+f,import.meta.url), content=JSON.parse(readFileSync(at('content.json')));
const legacyCards=content.cards.filter(c=>c.effect.handler!=='mantle');
const cards=legacyCards.map(c=>'foliage-atmosphere/'+c.id+'.svg');
test('critical paint pack contains exact first card views and uses the same illustrated SVG aperture for offscreen cards',()=>{
 const bytes=readFileSync(at('garden/menu-first-paint.bin')),h=bytes.readUInt32BE(0),table=JSON.parse(bytes.subarray(4,4+h));
 for(const path of ['garden/factions.webp','garden/learn.webp','garden/dock.webp','garden/foundry.webp','garden/deck-kit.webp','lagoon/home-wide.webp','deck-catalog-assets/decks-approved.webp',...['cmd_dash','sig_patch_up','sig_willow_trail','sig_rimeguard_shell'].map(id=>'foliage-atmosphere/'+id+'.svg')]){
  const [start,size,exact]=table[path];assert.equal(exact,1,path);assert.deepEqual(bytes.subarray(4+h+start,4+h+start+size),readFileSync(at(path)),path);
 }
 for(const [path,[offset,length]] of Object.entries(table)){
  assert(offset>=0&&length>0);
  assert.equal(bytes.subarray(4+h+offset,8+h+offset).toString(),path.endsWith('.svg')?'<svg':'RIFF');
 }
 for(const path of cards){
  assert(table[path],path);
  const [offset,length]=table[path],first=bytes.subarray(4+h+offset,4+h+offset+length).toString('utf8'),full=readFileSync(at(path),'utf8');
  const visual=s=>s.replace(/data:image\/webp;base64,[A-Za-z0-9+/=]+/,'[source]');
  assert.equal(visual(first),visual(full),path);
 }
});
test('all 143 Distant Worlds card faces embed unchanged original WebP; no title, frame, cost or rarity is redrawn',()=>{
 const manifest=JSON.parse(readFileSync(at('foliage-atmosphere/manifest.json')));
 assert.equal(cards.length,143);assert.equal(Object.keys(manifest).length,143);const seenScenes=new Set(),repairIDs=[];const owner=Object.fromEntries(content.characters.map(c=>[c.id,c.faction]));
 for(const c of legacyCards){
  const src=readFileSync(at('foliage/'+c.id+'.webp')),s=readFileSync(at('foliage-atmosphere/'+c.id+'.svg'),'utf8');
  assert.deepEqual(Buffer.from(s.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/)[1],'base64'),src,c.id);
  assert.equal(createHash('sha256').update(src).digest('hex'),manifest[c.id].sourceSHA256);
  assert.match(s,/<radialGradient[^>]*>/);assert.match(s,/<path d="M/);
  assert(manifest[c.id].pixels>25000&&manifest[c.id].pixels<80000,c.id);
  const images=[...s.matchAll(/data:image\/(?:webp|jpeg|png);base64,([A-Za-z0-9+/=]+)/g)];assert.equal(images.length,2,c.id);const sceneHash=createHash('sha256').update(Buffer.from(images[1][1],'base64')).digest('hex');const m=manifest[c.id].distantWorlds;assert.equal(sceneHash,m.imageSHA256,c.id);assert.equal(m.faction,c.kind==='signature'?owner[c.actor]:(c.faction||'neutral'),c.id);assert.equal(createHash('sha256').update(s).digest('hex'),m.newSVG,c.id);const a=s.match(/<path d="([^"]+)" fill="url\(#candidate\)" fill-rule="evenodd" opacity="\.96"\/>/);assert(a,c.id);assert.equal(createHash('sha256').update(a[1]).digest('hex'),m.apertureSHA256,c.id);const correction=s.match(/<path data-cutout-repair="legacy-white-hole" d="([^"]+)" fill="url\(#candidate\)" opacity="1"\/>/);if(m.legacyWhiteCutoutRepair){assert(correction,c.id);assert.equal(createHash('sha256').update(correction[1]).digest('hex'),m.legacyWhiteCutoutRepair.addedSVGPathSHA256,c.id);assert(m.legacyWhiteCutoutRepair.originalMaskPreserved&&m.legacyWhiteCutoutRepair.originalForegroundPreserved);repairIDs.push(c.id);}else assert(!correction,c.id);seenScenes.add(sceneHash);
 }
 assert.equal(seenScenes.size,27,'approved coherent faction set, deliberate reuse rather than unrelated scenery');const exactRepairs={"sig_siphon":2862,"sig_intercept":659,"sig_reel_in":668,"sig_pulse":390,"sig_primer":1725,"sig_volt_arc":7379,"sig_bastion_siege":540,"sig_pip_pocket":147,"sig_bramble_stampede":112,"sig_tuck_ransom":276,"sig_willow_rally":450,"sig_scout_ambush":818,"sig_burrow_trap":64,"sig_oak_ram":495,"sig_nib_volley":315,"sig_kingnut_crown":2318,"fac_discharge":7801,"fac_grid":777,"fac_vent":1355,"fac_picnic":1972,"fac_pincer":3917,"build_acorn_cache":211};assert.deepEqual(repairIDs.sort(),Object.keys(exactRepairs).sort());for(const [id,pixels] of Object.entries(exactRepairs))assert.equal(manifest[id].distantWorlds.legacyWhiteCutoutRepair.pixels,pixels,id);assert.equal(Object.values(exactRepairs).reduce((a,b)=>a+b,0),35251);
 const exactExamples={"cmd_dash":"298cf9bc6a4654069c5900ea994017c6ea5533edd6648ac19af36e76f7a09900","sig_patch_up":"758e82f4797ed12d5009219c1949c4236dbf0950dacce8731d5aa3ba926bc3dd","sig_willow_trail":"46c67a173d3389a37ee99f3c1db1783974151b4158bb676eaefcaf4cd26399e5","sig_rimeguard_shell":"99373ce3dd168efc6752f9d153aa01da7cec118a166e96b504a4068b8c10c5a0","sig_wisp_rift":"383ed95ce16df7bdad3c402c9d7047c2967265d9fa8bc6f83b026e69f4f67f86"};for(const [id,hash] of Object.entries(exactExamples)){assert(manifest[id].distantWorlds.approvedExample,id);assert.equal(createHash('sha256').update(readFileSync(at('foliage-atmosphere/'+id+'.svg'))).digest('hex'),hash,id);}
});
test('all 290 face positions are distinct across the seven published sheets',()=>{
 const css=readFileSync(at('ferry/cards.css'),'utf8'),positions=new Set();
 for(let page=0;page<7;page++){
  const file='mantle-cards-'+page+'.webp',bytes=readFileSync(at('ferry/'+file));
  assert.equal(bytes.toString('ascii',0,4),'RIFF',file);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',file);
  assert(css.includes('.fc-sheet-'+page+' > .ferry-card-subject {background-image:url("./'+file+'")'),file);
 }
 for(const c of [...content.characters,...content.generals,...content.cards]){
  const html=c.energy==null?crewCard(c,c.deploymentCost):orderCard(c,c.energy);
  const art=html.match(/fc-oil fc-sheet-([0-6])[^>]*><div class="ferry-card-subject" style="background-position:([^"]+)"/);
  assert(art,c.id);
  const pos=art[1]+' '+art[2];
  assert(!positions.has(pos),c.id);
  positions.add(pos);
 }
 assert.equal(positions.size,290);
});
test('updated offline worker reuses only the exact public predecessor, retains all unchanged game runtime paths, and bounds installs',async()=>{
 const code=readFileSync(at('sw.js'),'utf8'),prior='relay-ferry-20261228-harbor-2';
 assert(code.includes("const PRIOR='"+prior+"'"));assert(code.includes("const VERSION='relay-ferry-20261228-mantle-complete-6'"));
 async function install(cacheKey){
  const handlers={},fetched=new Set(),copied=new Set();let total=0,max=0,activated=false;
  const old={match:async path=>({path})},next={put:async path=>copied.add(path),add:async req=>{
   total++;max=Math.max(max,total);await new Promise(r=>setImmediate(r));fetched.add(req.path);total--;
  }};
  vm.runInNewContext(code,{self:{addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>{activated=true}},caches:{
   keys:async()=>[cacheKey],open:async k=>k===cacheKey?old:next
  },Request:class{constructor(path){this.path=path}},URL,location:{origin:'https://example.test'}});
  let work;handlers.install({waitUntil:p=>{work=p;}});await work;
  assert(max<=4);assert(activated);return {fetched,copied};
 }
 const exact=await install(prior);
 // Check the actual public predecessor independently of the two hand-maintained
 // lists. Source archives and shallow clones still use the fixture below.
 const cwd=fileURLToPath(at('')),base='bb3ab316c17ca834b3a9db7925904d7b11daae0d';
 const git=(...args)=>spawnSync('git',args,{cwd,encoding:'utf8'});
 if(git('cat-file','-e',base+':dist/sw.js').status===0){
  const diff=git('diff','--relative','--no-renames','--name-only','-z','--diff-filter=M',base,'--','.');
  assert.equal(diff.status,0,diff.stderr);
  for(const path of diff.stdout.split('\0').filter(Boolean)){
   const directory=path.slice(0,-'index.html'.length)||'./';
   assert(!exact.copied.has(path)&&!(path.endsWith('index.html')&&exact.copied.has(directory)),'changed asset reused from '+prior+': '+path);
  }
 }
 const refreshed=['action-motion.js', 'app.js', 'bot.js', 'campaign/campaign.css', 'campaign/campaign.js', 'campaign/catalog.private.json', 'campaign/starter-codex.js', 'card-art.js', 'chest-ui.js', 'content.json', 'deck-catalog.js', 'engine.js', 'ferry/account.js', 'ferry/cards.css', 'ferry/cards.js', 'ferry/crew/cast.js', 'ferry/crew/live.js', 'ferry/crew/mantle/aliens.js', 'ferry/crew/mantle/extra-aliens.js', 'ferry/crew/mantle/extra-frost.js', 'ferry/crew/mantle/extra-robots.js', 'ferry/crew/mantle/extra-squirrels.js', 'ferry/crew/mantle/frost.js', 'ferry/crew/mantle/index.js', 'ferry/crew/mantle/robots.js', 'ferry/crew/mantle/special.js', 'ferry/crew/mantle/squirrels.js', 'ferry/crew/roster.js', 'ferry/crew/wardrobe.js', 'ferry/field.js', 'ferry/insignia.js', 'ferry/mantle-cards-0.webp', 'ferry/mantle-cards-1.webp', 'ferry/mantle-cards-2.webp', 'ferry/mantle-cards-3.webp', 'ferry/mantle-cards-4.webp', 'ferry/mantle-cards-5.webp', 'ferry/mantle-cards-6.webp', 'ferry/progression.js', 'ferry/rewards.css', 'ferry/spells/bloom-set.js', 'ferry/spells/bramble-set.js', 'ferry/spells/brief.js', 'ferry/spells/circuit-set.js', 'ferry/spells/index.js', 'ferry/spells/rime-set.js', 'ferry/spells/stage.js', 'guides-data.js', 'mantle/bloom.js', 'mantle/circuit.js', 'mantle/grove.js', 'mantle/movement.js', 'mantle/reactions.js', 'mantle/rime.js', 'mantle/rules.js', 'mantle/turns.js', 'match-history-ui.js', 'match-history.js', 'portable-replay.js', 'practice-tactics-ui.js', 'practice-tactics.js', 'progression/account-ui-session.js', 'progression/achievements.js', 'progression/battle-ui.js', 'progression/campaign.js', 'progression/catalog-view.js', 'progression/collection.js', 'progression/crew-view.js', 'progression/economy.js', 'progression/implemented.js', 'progression/release.js', 'progression/research-view.js', 'progression/reward-ui-session.js', 'progression/rewards-view.js', 'progression/storage.js', 'rarity.js'];
 assert.deepEqual([...exact.fetched].sort(),[...refreshed].sort(),'no unrelated art or pack is refreshed');
 assert.equal(Object.keys(REGAL_DETAIL_ART).length,215);assert.equal(new Set(Object.values(REGAL_DETAIL_ART).map(a=>a.paint)).size,207);
 for(const path of refreshed){assert(exact.fetched.has(path),path);assert(!exact.copied.has(path),path);if(!path.endsWith('/'))assert(readFileSync(at(path)).length>0,path);}
 for(const path of new Set(Object.values(REGAL_DETAIL_ART).map(a=>a.paint))){if(!refreshed.includes(path))assert(exact.copied.has(path),path);assert(readFileSync(at(path)).length>0,path);}
 for(const unchanged of ['first-chapter-assets/welcome-portals.webp','first-chapter-assets/welcome-portals-tall.webp','garden/menu-first-paint.bin','foliage-atmosphere/manifest.json','foliage-atmosphere/cmd_dash.svg','home-cohesive.css','progression-crew.css','progression-spell-cards.css','progression-online.css','chest-ui.js','campaign/campaign.js','menu-paints.js','pond-visual.js','crew-motion.js','lagoon/general-ambient/winter-eddy.webp','lagoon/pond-leaves-olive.webp','lagoon/pond-leaves.webp','battle-art.js','garden/garden.css','general-ambience.js','arena-ui.js','battle-entry.js','turn-announcement.js','garden/factions.webp'])if(!refreshed.includes(unchanged))assert(exact.copied.has(unchanged),unchanged);
 const lazyArt=['lagoon/crew-circuitN.webp','lagoon/general-ambient/frost-sheet.webp','lagoon/pond-leaves-olive.webp',
  'lagoon/royal-33.webp','lagoon/court-8-0.bin','first-chapter-assets/welcome-portals-tall.webp','pause-rope/title.webp'];
 for(const path of lazyArt)assert.ok(exact.copied.has(path),path);
 // An earlier private guest build already has crew files with the old motion.
 const pages=await install('relay-ferry-20261227-pages-1');
 assert.equal(pages.copied.size,0);
 assert(pages.fetched.has('pause-rope.js'));
 const friend=await install('relay-ferry-20261227-friend-1');
 assert.equal(friend.copied.size,0);
 assert(friend.fetched.has('guides.js'));
 const guest=await install('relay-ferry-20261227-integrated-29');
 assert.equal(guest.copied.size,0);
 const lantern=await install('relay-ferry-20261227-lantern-1');
 assert.equal(lantern.copied.size,0);
 assert(lantern.fetched.has('focus.js'));
 const crew=await install('relay-ferry-20261227-crew-29-9b18c86');
 assert.equal(crew.copied.size,0);
 assert(crew.fetched.has('ferry/lantern-home.js'));
 const training=await install('relay-ferry-20261226-training-3');
 assert.equal(training.copied.size,0);
 assert(training.fetched.has('ferry/crew/cast.js'));
 assert(training.fetched.has('ferry/crew/crew.webp'));
 for(const path of refreshed)assert(guest.fetched.has(path),path);
 const older=await install('relay-v12-23-pond-audit-round-three-1');assert.equal(older.copied.size,0);
 for(const required of [...refreshed,'living-garden.css','app.js','engine.js','garden/factions.webp'])assert(older.fetched.has(required),required);
 for(const required of ['garden/gallery-robots.webp','first-chapter-assets/welcome-portals.webp','pause-rope/rope.webp','ferry/e0.png','ferry/land0.png','ferry/land3.png','garden/folio.webp','lagoon/kit.webp','first-chapter-assets/crest.webp','arena-environments/tool-shed-board.webp'])assert(older.fetched.has(required),required);
 for(const retired of [...lazyArt,'garden/menu-first-paint.bin','foliage-atmosphere/cmd_dash.svg'])assert(!older.fetched.has(retired),retired);
});

test('Google OAuth callback bypass never serves cached game shell',()=>{const code=readFileSync(at('sw.js'),'utf8'),handlers={};vm.runInNewContext(code,{self:{addEventListener:(k,f)=>handlers[k]=f},URL,location:{origin:'https://example.test'}});for(const path of ['/google-auth/','/google-auth/?result=cancelled','/google-auth/index.html','/api/auth/google/status','/privacy','/privacy/','/privacy/index.html','/privacy/privacy.css','/about','/about/','/about/index.html','/about/about.css']){let responded=false;handlers.fetch({request:{method:'GET',url:'https://example.test'+path},respondWith(){responded=true}});assert.equal(responded,false,path);}});
