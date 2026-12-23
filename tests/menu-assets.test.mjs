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
test('updated offline worker reuses only matching predecessor assets, fetches changed runtime fresh, and bounds the queue',async()=>{
 const code=readFileSync(at('sw.js'),'utf8'),handlers={},fetched=new Set(),copied=new Set();let total=0,max=0,activated=false;
 const old={match:async path=>({path})},next={put:async path=>copied.add(path),add:async req=>{
  total++;max=Math.max(max,total);await new Promise(r=>setImmediate(r));fetched.add(req.path);total--;
 }};
 vm.runInNewContext(code,{self:{addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>{activated=true}},caches:{
  keys:async()=>['relay-v12-23-pond-audit-round-three-1'],open:async k=>k==='relay-v12-23-pond-audit-round-three-1'?old:next
 },Request:class{constructor(path){this.path=path}},URL,location:{origin:'https://example.test'}});
 let work;handlers.install({waitUntil:p=>{work=p;}});await work;
 for(const file of ["foliage/sig_architect_siege.webp", "foliage/sig_bramble_wall.webp", "foliage/sig_brood_pool.webp", "foliage/sig_eclipse_nova.webp", "foliage/sig_flint_slingshot.webp", "foliage/sig_glaze_polish.webp", "foliage/sig_grafter_husk.webp", "foliage/sig_hail_storm.webp", "foliage/sig_hazel_harvest.webp", "foliage/sig_hoarfang_fang.webp", "foliage/sig_icicle_pierce.webp", "foliage/sig_kingnut_decree.webp", "foliage/sig_leech_drain.webp", "foliage/sig_link_line.webp", "foliage/sig_lunge.webp", "foliage/sig_maw_bite.webp", "foliage/sig_meltwick_trail.webp", "foliage/sig_molt_shed.webp", "foliage/sig_mycel_web.webp", "foliage/sig_nexus_fold.webp", "foliage/sig_nib_cache.webp", "foliage/sig_oak_shelter.webp", "foliage/sig_permafrost_fist.webp", "foliage/sig_prism_ray.webp", "foliage/sig_relay_orders.webp", "foliage/sig_ricochet.webp", "foliage/sig_rimeguard_shell.webp", "foliage/sig_scatterburst.webp", "foliage/sig_scout_signal.webp", "foliage/sig_sleet_feather.webp", "foliage/sig_tag.webp", "foliage/sig_vesper_seed.webp", "foliage/sig_volt_capacitor.webp", "foliage/sig_waykeeper_decoy.webp", "foliage/sig_whiteout_deepfreeze.webp", "foliage/sig_willow_trail.webp", "garden/menu-first-paint.bin"]){assert(fetched.has(file),file);assert(!copied.has(file),file);}
 for(const unchanged of ['app.js','battle-art.js','living-garden.css','garden/garden.css','foliage/cmd_dash.webp'])assert(copied.has(unchanged),unchanged);assert(copied.has('engine.js'));assert(copied.has('arena-ui.js'));assert(copied.has('battle-entry.js'));assert(copied.has('turn-announcement.js'));assert(copied.has('garden/factions.webp'));assert(max<=4);assert(activated);
});
