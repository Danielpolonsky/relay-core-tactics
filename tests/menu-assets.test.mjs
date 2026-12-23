import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const at=f=>new URL('../dist/'+f,import.meta.url);
test('critical paint pack contains original uncropped full-resolution bytes for all primary paintings and the first catalog cards',()=>{
 const bytes=readFileSync(at('garden/menu-first-paint.bin')),h=bytes.readUInt32BE(0),table=JSON.parse(bytes.subarray(4,4+h));
 for(const path of ['garden/factions.webp','garden/learn.webp','garden/dock.webp','garden/foundry.webp','garden/deck-kit.webp','lagoon/home-wide.webp','deck-catalog-assets/decks-approved.webp','foliage/cmd_dash.webp','foliage/sig_patch_up.webp']){
  const [start,size,exact]=table[path];assert.equal(exact,1,path);assert.deepEqual(bytes.subarray(4+h+start,4+h+start+size),readFileSync(at(path)),path);
 }
 for(const [offset,length] of Object.values(table)){assert(offset>=0&&length>0);assert.equal(bytes.subarray(4+h+offset,8+h+offset).toString(),'RIFF');}
});
test('updated offline worker reuses only the exact predecessor, refreshes only the forty-two card faces and first-paint pack, and bounds installs',async()=>{
 const code=readFileSync(at('sw.js'),'utf8'),prior='relay-v12-23-mechanarch-wildlife-1';
 assert(code.includes("const PRIOR='"+prior+"'"));assert(code.includes("const VERSION='relay-v12-23-card-art-cohesion-1'"));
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
 const refreshed=["foliage/cmd_bolt.webp", "foliage/cmd_cleanse.webp", "foliage/cmd_dash.webp", "foliage/cmd_guard.webp", "foliage/cmd_jam.webp", "foliage/cmd_mark.webp", "foliage/cmd_repair.webp", "foliage/cmd_shove.webp", "foliage/cmd_strike.webp", "foliage/cmd_swap.webp", "foliage/sig_bramble_wall.webp", "foliage/sig_brood_pool.webp", "foliage/sig_drift_skate.webp", "foliage/sig_eclipse_nova.webp", "foliage/sig_flint_slingshot.webp", "foliage/sig_flurry_pounce.webp", "foliage/sig_glaze_polish.webp", "foliage/sig_grafter_husk.webp", "foliage/sig_hail_storm.webp", "foliage/sig_hazel_harvest.webp", "foliage/sig_hoarfang_fang.webp", "foliage/sig_icicle_pierce.webp", "foliage/sig_kingnut_decree.webp", "foliage/sig_leech_drain.webp", "foliage/sig_maw_bite.webp", "foliage/sig_meltwick_trail.webp", "foliage/sig_molt_shed.webp", "foliage/sig_mycel_web.webp", "foliage/sig_nexus_fold.webp", "foliage/sig_nib_cache.webp", "foliage/sig_oak_shelter.webp", "foliage/sig_permafrost_fist.webp", "foliage/sig_prism_ray.webp", "foliage/sig_rimeguard_shell.webp", "foliage/sig_scout_signal.webp", "foliage/sig_sleet_feather.webp", "foliage/sig_snowcap_cocoa.webp", "foliage/sig_vesper_seed.webp", "foliage/sig_waykeeper_decoy.webp", "foliage/sig_whiteout_deepfreeze.webp", "foliage/sig_willow_trail.webp", "foliage/sig_wisp_rift.webp", "garden/menu-first-paint.bin"];
 assert.equal(refreshed.length,43);
 assert.deepEqual(exact.fetched,new Set(refreshed));
 for(const path of refreshed){assert(!exact.copied.has(path),path);assert(readFileSync(at(path)).length>0,path);}
 for(const unchanged of ['living-garden.css','pond-visual.js','crew-motion.js','lagoon/general-ambient/winter-eddy.webp','lagoon/pond-leaves-olive.webp','lagoon/pond-leaves.webp','app.js','battle-art.js','garden/garden.css','general-ambience.js','lily-pond.js','foliage/sig_patch_up.webp','engine.js','arena-ui.js','battle-entry.js','turn-announcement.js','garden/factions.webp'])assert(exact.copied.has(unchanged),unchanged);
 const older=await install('relay-v12-23-pond-audit-round-three-1');assert.equal(older.copied.size,0);
 for(const required of [...refreshed,'living-garden.css','app.js','engine.js','garden/menu-first-paint.bin','garden/factions.webp','foliage/sig_patch_up.webp'])assert(older.fetched.has(required),required);
});
