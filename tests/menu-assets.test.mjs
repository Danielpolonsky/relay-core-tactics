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
test('updated offline worker reuses only the exact predecessor, refreshes every General environment asset, and bounds installs',async()=>{
 const code=readFileSync(at('sw.js'),'utf8'),prior='relay-v12-23-faction-seam-1';
 assert(code.includes("const PRIOR='"+prior+"'"));assert(code.includes("const VERSION='relay-v12-23-general-ambience-1'"));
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
 const refreshed=['lily-pond.js','crew-motion.js','pond-visual.js','general-ambience.js','lagoon/pond-leaves-olive.webp',
  ...['amber-leaf','bloom-wisp','briar-wisp','curling-vine','frost-sheet','green-leaf','ice','mushrooms','root-daisy','violets','winter-eddy'].map(name=>'lagoon/general-ambient/'+name+'.webp')];
 assert.deepEqual(exact.fetched,new Set(refreshed));
 for(const path of refreshed){assert(!exact.copied.has(path),path);assert(readFileSync(at(path)).length>0,path);}
 for(const unchanged of ['living-garden.css','lagoon/pond-leaves.webp','app.js','battle-art.js','garden/garden.css','foliage/cmd_dash.webp','foliage/sig_patch_up.webp','engine.js','arena-ui.js','battle-entry.js','turn-announcement.js','garden/factions.webp','garden/menu-first-paint.bin'])assert(exact.copied.has(unchanged),unchanged);
 const older=await install('relay-v12-23-pond-audit-round-three-1');assert.equal(older.copied.size,0);
 for(const required of [...refreshed,'living-garden.css','app.js','engine.js','garden/menu-first-paint.bin','garden/factions.webp','foliage/sig_patch_up.webp'])assert(older.fetched.has(required),required);
});
