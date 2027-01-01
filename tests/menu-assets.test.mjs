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
const legacyCards=content.cards.filter(c=>!c.fort&&c.effect.handler!=='mantle');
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
 assert.equal(cards.length,143);assert.equal(Object.keys(manifest).length,143);const seenScenes=new Set(),repairIDs=[];const owner=Object.fromEntries(content.legacy.characters.map(c=>[c.id,c.faction]));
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
for(const [version,orders,count] of [['legacy',content.cards.filter(c=>!c.fort&&(c.kind==='common'||c.legacy)),186],['active',content.cards.filter(c=>!c.fort&&!c.legacy),182]])test(version+' face positions are distinct across ten sheets',()=>{
 assert.equal(orders.length,count);
 const css=readFileSync(at('ferry/cards.css'),'utf8'),positions=new Set();
 for(let page=0;page<10;page++){
  const file='mantle-cards-'+page+'.webp',bytes=readFileSync(at('ferry/'+file));
  assert.equal(bytes.toString('ascii',0,4),'RIFF',file);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',file);
  assert(css.includes('.fc-sheet-'+page+' > .ferry-card-subject {background-image:url("./'+file+'")'),file);
 }
 for(const c of [...content.characters,...content.generals,...orders]){
  const html=c.energy==null?crewCard(c,c.deploymentCost):orderCard(c,c.energy);
  const art=html.match(/fc-oil fc-sheet-([0-9])\b[^>]*><div class="ferry-card-subject" style="background-position:([^"]+)"/);
  assert(art,c.id);
  const pos=art[1]+' '+art[2];
  assert(!positions.has(pos),c.id);
  positions.add(pos);
 }
 assert.equal(positions.size,104+count);
});
test('updated offline worker reuses only the exact public predecessor, retains all unchanged game runtime paths, and bounds installs',async()=>{
 const code=readFileSync(at('sw.js'),'utf8'),prior='relay-ferry-v0.15.8-c8f87edca8c220e8';
 assert(code.includes("const PRIOR='"+prior+"'"));assert(code.includes("const VERSION='relay-ferry-v0.15.9-e8cf733d99a1bd85'"));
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
 const cwd=fileURLToPath(at('')),base='29d0a0befe18cd763fece3ed832b58a0ce3e418c';
 const git=(...args)=>spawnSync('git',args,{cwd,encoding:'utf8'});
 if(git('cat-file','-e',base+':dist/sw.js').status===0){
  const diff=git('diff','--relative','--no-renames','--name-only','-z','--diff-filter=M',base,'--','.');
  assert.equal(diff.status,0,diff.stderr);
  for(const path of diff.stdout.split('\0').filter(Boolean)){
   const directory=path.slice(0,-'index.html'.length)||'./';
   assert(!exact.copied.has(path)&&!(path.endsWith('index.html')&&exact.copied.has(directory)),'changed asset reused from '+prior+': '+path);
  }
 }
 const refreshed=["./","app.js","arena-ui.js","battle-entry.js","bot.js","campaign/campaign.css","campaign/campaign.js","campaign/session.js","content.json","engine.js","extras.js","family/bot-evaluation.js","family/catalog.js","family/hud.js","family/online-rules.js","ferry/audio.js","ferry/bug-report.css","ferry/bug-report.js","ferry/card-detail.css","ferry/cards.js","ferry/collection.js","ferry/combat.js","ferry/crew/lesson-stills.js","ferry/crew/live.js","ferry/crew/rig-list.js","ferry/crew/rigs.js","ferry/deck-house.css","ferry/deck-house.js","ferry/e0.png","ferry/field.css","ferry/field.js","ferry/hud.css","ferry/hud.js","ferry/mantle-cards-9.webp","ferry/orders.js","ferry/orientation.css","ferry/print.js","ferry/world.js","focus.js","guides-data.js","guides.css","guides.js","index.html","keywords.js","local-save-id.js","mantle/rules.js","mantle/turns.js","match-history.js","online.js","pause-rope.js","portable-replay.js","practice-tactics.js","progression/account-ui-session.js","progression/achievements.js","progression/battle-ui.js","progression/campaign-tracks.js","progression/campaign.js","progression/catalog-view.js","progression/crew-view.js","progression/family-economy.js","progression/family-proof-pin.js","progression/family-proof.js","progression/fortifications.js","progression/rewards-view.js","progression/signature-growth.js","ranked-online.js","rarity.js","rigs/acorn_cache-back.webp","rigs/acorn_cache-front.webp","rigs/acorn_cache.js","rigs/acorn_cache.webp","rigs/arc_turret-back.webp","rigs/arc_turret-front.webp","rigs/arc_turret.js","rigs/arc_turret.webp","rigs/architect-back.webp","rigs/architect-front.webp","rigs/architect.js","rigs/architect.webp","rigs/auger-back.webp","rigs/auger-front.webp","rigs/auger.js","rigs/auger.webp","rigs/aurora-back.webp","rigs/aurora-front.webp","rigs/aurora.js","rigs/aurora.webp","rigs/barnacle-back.webp","rigs/barnacle-front.webp","rigs/barnacle.js","rigs/barnacle.webp","rigs/bastion-back.webp","rigs/bastion-front.webp","rigs/bastion.js","rigs/bastion.webp","rigs/bracken-back.webp","rigs/bracken-front.webp","rigs/bracken.js","rigs/bracken.webp","rigs/bramble-back.webp","rigs/bramble-front.webp","rigs/bramble.js","rigs/bramble.webp","rigs/breakwater-back.webp","rigs/breakwater-front.webp","rigs/breakwater.js","rigs/breakwater.webp","rigs/briar_fence-front.webp","rigs/briar_fence.js","rigs/briar_fence.webp","rigs/brood-back.webp","rigs/brood-front.webp","rigs/brood.js","rigs/brood.webp","rigs/brood_lantern-front.webp","rigs/brood_lantern.js","rigs/brood_lantern.webp","rigs/brume-back.webp","rigs/brume-front.webp","rigs/brume.js","rigs/brume.webp","rigs/burrow-back.webp","rigs/burrow-front.webp","rigs/burrow.js","rigs/burrow.webp","rigs/cairn-back.webp","rigs/cairn-front.webp","rigs/cairn.js","rigs/cairn.webp","rigs/carapace-back.webp","rigs/carapace-front.webp","rigs/carapace.js","rigs/carapace.webp","rigs/charge_generator-back.webp","rigs/charge_generator-front.webp","rigs/charge_generator.js","rigs/charge_generator.webp","rigs/cleaver-back.webp","rigs/cleaver-front.webp","rigs/cleaver.js","rigs/cleaver.webp","rigs/coil-back.webp","rigs/coil-front.webp","rigs/coil.js","rigs/coil.webp","rigs/cordyx-back.webp","rigs/cordyx-front.webp","rigs/cordyx.js","rigs/cordyx.webp","rigs/crossbar-back.webp","rigs/crossbar-front.webp","rigs/crossbar.js","rigs/crossbar.webp","rigs/cuckoo-back.webp","rigs/cuckoo-front.webp","rigs/cuckoo.js","rigs/cuckoo.webp","rigs/dart-back.webp","rigs/dart-front.webp","rigs/dart.js","rigs/dart.webp","rigs/decoy_drey-back.webp","rigs/decoy_drey-front.webp","rigs/decoy_drey.js","rigs/decoy_drey.webp","rigs/drift-back.webp","rigs/drift-front.webp","rigs/drift.js","rigs/drift.webp","rigs/eclipse-back.webp","rigs/eclipse-front.webp","rigs/eclipse.js","rigs/eclipse.webp","rigs/engine-05f7fe30.js","rigs/fang_bloom-front.webp","rigs/fang_bloom.js","rigs/fang_bloom.webp","rigs/field_kitchen-front.webp","rigs/field_kitchen.js","rigs/field_kitchen.webp","rigs/filbert-back.webp","rigs/filbert-front.webp","rigs/filbert.js","rigs/filbert.webp","rigs/flint-back.webp","rigs/flint-front.webp","rigs/flint.js","rigs/flint.webp","rigs/flurry-back.webp","rigs/flurry-front.webp","rigs/flurry.js","rigs/flurry.webp","rigs/fresnel-back.webp","rigs/fresnel-front.webp","rigs/fresnel.js","rigs/fresnel.webp","rigs/gantry-back.webp","rigs/gantry-front.webp","rigs/gantry.js","rigs/gantry.webp","rigs/glaze-back.webp","rigs/glaze-front.webp","rigs/glaze.js","rigs/glaze.webp","rigs/glint-back.webp","rigs/glint-front.webp","rigs/glint.js","rigs/glint.webp","rigs/grafter-back.webp","rigs/grafter-front.webp","rigs/grafter.js","rigs/grafter.webp","rigs/gulper-back.webp","rigs/gulper-front.webp","rigs/gulper.js","rigs/gulper.webp","rigs/gyre-back.webp","rigs/gyre-front.webp","rigs/gyre.js","rigs/gyre.webp","rigs/hail-back.webp","rigs/hail-front.webp","rigs/hail.js","rigs/hail.webp","rigs/hail_bell-front.webp","rigs/hail_bell.js","rigs/hail_bell.webp","rigs/hazel-back.webp","rigs/hazel-front.webp","rigs/hazel.js","rigs/hazel.webp","rigs/hearth_lodge-front.webp","rigs/hearth_lodge.js","rigs/hearth_lodge.webp","rigs/hickory-back.webp","rigs/hickory-front.webp","rigs/hickory.js","rigs/hickory.webp","rigs/hoarfang-back.webp","rigs/hoarfang-front.webp","rigs/hoarfang.js","rigs/hoarfang.webp","rigs/hook-back.webp","rigs/hook-front.webp","rigs/hook.js","rigs/hook.webp","rigs/hush-back.webp","rigs/hush-front.webp","rigs/hush.js","rigs/hush.webp","rigs/ice_cairn-front.webp","rigs/ice_cairn.js","rigs/ice_cairn.webp","rigs/icicle-back.webp","rigs/icicle-front.webp","rigs/icicle.js","rigs/icicle.webp","rigs/juniper-back.webp","rigs/juniper-front.webp","rigs/juniper.js","rigs/juniper.webp","rigs/kingbriar-back.webp","rigs/kingbriar-front.webp","rigs/kingbriar.js","rigs/kingbriar.webp","rigs/kingnut-back.webp","rigs/kingnut-front.webp","rigs/kingnut.js","rigs/kingnut.webp","rigs/lancet-back.webp","rigs/lancet-front.webp","rigs/lancet.js","rigs/lancet.webp","rigs/leech-back.webp","rigs/leech-front.webp","rigs/leech.js","rigs/leech.webp","rigs/lichen-back.webp","rigs/lichen-front.webp","rigs/lichen.js","rigs/lichen.webp","rigs/living_husk-back.webp","rigs/living_husk-front.webp","rigs/living_husk.js","rigs/living_husk.webp","rigs/longcoil-back.webp","rigs/longcoil-front.webp","rigs/longcoil.js","rigs/longcoil.webp","rigs/loom-back.webp","rigs/loom-front.webp","rigs/loom.js","rigs/loom.webp","rigs/maple-back.webp","rigs/maple-front.webp","rigs/maple.js","rigs/maple.webp","rigs/matriarch-back.webp","rigs/matriarch-front.webp","rigs/matriarch.js","rigs/matriarch.webp","rigs/maw-back.webp","rigs/maw-front.webp","rigs/maw.js","rigs/maw.webp","rigs/mechanarch-back.webp","rigs/mechanarch-front.webp","rigs/mechanarch.js","rigs/mechanarch.webp","rigs/molt-back.webp","rigs/molt-front.webp","rigs/molt.js","rigs/molt.webp","rigs/mycel-back.webp","rigs/mycel-front.webp","rigs/mycel.js","rigs/mycel.webp","rigs/mycel_root-back.webp","rigs/mycel_root-front.webp","rigs/mycel_root.js","rigs/mycel_root.webp","rigs/nexus-back.webp","rigs/nexus-front.webp","rigs/nexus.js","rigs/nexus.webp","rigs/nib-back.webp","rigs/nib-front.webp","rigs/nib.js","rigs/nib.webp","rigs/nightcap-back.webp","rigs/nightcap-front.webp","rigs/nightcap.js","rigs/nightcap.webp","rigs/nut_granary-front.webp","rigs/nut_granary.js","rigs/nut_granary.webp","rigs/oak-back.webp","rigs/oak-front.webp","rigs/oak.js","rigs/oak.webp","rigs/ohm-back.webp","rigs/ohm-front.webp","rigs/ohm.js","rigs/ohm.webp","rigs/oracle-back.webp","rigs/oracle-front.webp","rigs/oracle.js","rigs/oracle.webp","rigs/outrider-back.webp","rigs/outrider-front.webp","rigs/outrider.js","rigs/outrider.webp","rigs/parallax-back.webp","rigs/parallax-front.webp","rigs/parallax.js","rigs/parallax.webp","rigs/patch-back.webp","rigs/patch-front.webp","rigs/patch.js","rigs/patch.webp","rigs/permafrost-back.webp","rigs/permafrost-front.webp","rigs/permafrost.js","rigs/permafrost.webp","rigs/phase_gate-back.webp","rigs/phase_gate-front.webp","rigs/phase_gate.js","rigs/phase_gate.webp","rigs/pip-back.webp","rigs/pip-front.webp","rigs/pip.js","rigs/pip.webp","rigs/prism-back.webp","rigs/prism-front.webp","rigs/prism.js","rigs/prism.webp","rigs/puffball-back.webp","rigs/puffball-front.webp","rigs/puffball.js","rigs/puffball.webp","rigs/quill_ballista-front.webp","rigs/quill_ballista.js","rigs/quill_ballista.webp","rigs/ram-back.webp","rigs/ram-front.webp","rigs/ram.js","rigs/ram.webp","rigs/relay-back.webp","rigs/relay-front.webp","rigs/relay.js","rigs/relay.webp","rigs/relay_pylon-back.webp","rigs/relay_pylon-front.webp","rigs/relay_pylon.js","rigs/relay_pylon.webp","rigs/rime_spire-front.webp","rigs/rime_spire.js","rigs/rime_spire.webp","rigs/rimeguard-back.webp","rigs/rimeguard-front.webp","rigs/rimeguard.js","rigs/rimeguard.webp","rigs/rook-back.webp","rigs/rook-front.webp","rigs/rook.js","rigs/rook.webp","rigs/scout-back.webp","rigs/scout-front.webp","rigs/scout.js","rigs/scout.webp","rigs/scrapper-back.webp","rigs/scrapper-front.webp","rigs/scrapper.js","rigs/scrapper.webp","rigs/sentinel-back.webp","rigs/sentinel-front.webp","rigs/sentinel.js","rigs/sentinel.webp","rigs/sextant-back.webp","rigs/sextant-front.webp","rigs/sextant.js","rigs/sextant.webp","rigs/shard_mortar-front.webp","rigs/shard_mortar.js","rigs/shard_mortar.webp","rigs/shell_nursery-front.webp","rigs/shell_nursery.js","rigs/shell_nursery.webp","rigs/siege_cannon-back.webp","rigs/siege_cannon-front.webp","rigs/siege_cannon.js","rigs/siege_cannon.webp","rigs/signal_press-front.webp","rigs/signal_press.js","rigs/signal_press.webp","rigs/skiff-back.webp","rigs/skiff-front.webp","rigs/skiff.js","rigs/skiff.webp","rigs/sleet-back.webp","rigs/sleet-front.webp","rigs/sleet.js","rigs/sleet.webp","rigs/snow_bastion-front.webp","rigs/snow_bastion.js","rigs/snow_bastion.webp","rigs/snowcap-back.webp","rigs/snowcap-front.webp","rigs/snowcap.js","rigs/snowcap.webp","rigs/solder-back.webp","rigs/solder-front.webp","rigs/solder.js","rigs/solder.webp","rigs/spark-back.webp","rigs/spark-front.webp","rigs/spark.js","rigs/spark.webp","rigs/spore_organ-back.webp","rigs/spore_organ-front.webp","rigs/spore_organ.js","rigs/spore_organ.webp","rigs/sumac-back.webp","rigs/sumac-front.webp","rigs/sumac.js","rigs/sumac.webp","rigs/tallow-back.webp","rigs/tallow-front.webp","rigs/tallow.js","rigs/tallow.webp","rigs/teasel-back.webp","rigs/teasel-front.webp","rigs/teasel.js","rigs/teasel.webp","rigs/tendril_pit-front.webp","rigs/tendril_pit.js","rigs/tendril_pit.webp","rigs/thorn-back.webp","rigs/thorn-front.webp","rigs/thorn.js","rigs/thorn.webp","rigs/tick-back.webp","rigs/tick-front.webp","rigs/tick.js","rigs/tick.webp","rigs/toll-back.webp","rigs/toll-front.webp","rigs/toll.js","rigs/toll.webp","rigs/tuck-back.webp","rigs/tuck-front.webp","rigs/tuck.js","rigs/tuck.webp","rigs/tunnel_entrance-back.webp","rigs/tunnel_entrance-front.webp","rigs/tunnel_entrance.js","rigs/tunnel_entrance.webp","rigs/tusk-back.webp","rigs/tusk-front.webp","rigs/tusk.js","rigs/tusk.webp","rigs/vesper-back.webp","rigs/vesper-front.webp","rigs/vesper.js","rigs/vesper.webp","rigs/volt-back.webp","rigs/volt-front.webp","rigs/volt.js","rigs/volt.webp","rigs/waykeeper-back.webp","rigs/waykeeper-front.webp","rigs/waykeeper.js","rigs/waykeeper.webp","rigs/weather_station-front.webp","rigs/weather_station.js","rigs/weather_station.webp","rigs/weld_station-front.webp","rigs/weld_station.js","rigs/weld_station.webp","rigs/whiteout-back.webp","rigs/whiteout-front.webp","rigs/whiteout.js","rigs/whiteout.webp","rigs/willow-back.webp","rigs/willow-front.webp","rigs/willow.js","rigs/willow.webp","rigs/wintermere-back.webp","rigs/wintermere-front.webp","rigs/wintermere.js","rigs/wintermere.webp","rigs/wisp-back.webp","rigs/wisp-front.webp","rigs/wisp.js","rigs/wisp.webp","rigs/zip-back.webp","rigs/zip-front.webp","rigs/zip.js","rigs/zip.webp","rules/building.js","training-view.js","training.css","training.js","ultimate-ui.js","ultimates.js"];
 // A changed board rig is neither installed nor carried over: the next match fetches it.
 const rigs=refreshed.filter(p=>p.startsWith('rigs/'));for(const p of rigs)assert(!exact.fetched.has(p)&&!exact.copied.has(p),p);
 assert.deepEqual([...exact.fetched].sort(),refreshed.filter(p=>!rigs.includes(p)).sort(),'no unrelated art or pack is refreshed');
 assert.equal(Object.keys(REGAL_DETAIL_ART).length,215);assert.equal(new Set(Object.values(REGAL_DETAIL_ART).map(a=>a.paint)).size,207);
 for(const path of refreshed.filter(p=>!rigs.includes(p))){assert(exact.fetched.has(path),path);assert(!exact.copied.has(path),path);if(!path.endsWith('/'))assert(readFileSync(at(path)).length>0,path);}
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
 for(const path of refreshed.filter(p=>!rigs.includes(p)))assert(guest.fetched.has(path),path);
 const older=await install('relay-v12-23-pond-audit-round-three-1');assert.equal(older.copied.size,0);
 for(const required of [...refreshed.filter(p=>!rigs.includes(p)),'living-garden.css','app.js','engine.js','garden/factions.webp'])assert(older.fetched.has(required),required);
 for(const required of ['garden/gallery-robots.webp','first-chapter-assets/welcome-portals.webp','pause-rope/rope.webp','ferry/e0.png','ferry/land0.png','ferry/land3.png','garden/folio.webp','lagoon/kit.webp','first-chapter-assets/crest.webp','arena-environments/tool-shed-board.webp'])assert(older.fetched.has(required),required);
 for(const retired of [...lazyArt,'garden/menu-first-paint.bin','foliage-atmosphere/cmd_dash.svg'])assert(!older.fetched.has(retired),retired);
});

test('Google OAuth callback bypass never serves cached game shell',()=>{const code=readFileSync(at('sw.js'),'utf8'),handlers={};vm.runInNewContext(code,{self:{addEventListener:(k,f)=>handlers[k]=f},URL,location:{origin:'https://example.test'}});for(const path of ['/google-auth/','/google-auth/?result=cancelled','/google-auth/index.html','/api/auth/google/status','/privacy','/privacy/','/privacy/index.html','/privacy/privacy.css','/about','/about/','/about/index.html','/about/about.css']){let responded=false;handlers.fetch({request:{method:'GET',url:'https://example.test'+path},respondWith(){responded=true}});assert.equal(responded,false,path);}});
