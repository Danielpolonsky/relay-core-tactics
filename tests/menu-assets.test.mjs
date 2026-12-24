import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {REGAL_DETAIL_ART} from '../dist/regal-detail-manifest.js';
const at=f=>new URL('../dist/'+f,import.meta.url), content=JSON.parse(readFileSync(at('content.json')));
const cards=content.cards.map(c=>'foliage-atmosphere/'+c.id+'.svg');
test('critical paint pack contains exact first card views and uses the same darker SVG aperture for offscreen cards',()=>{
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
test('all 143 darker card faces embed unchanged original WebP; no title, frame, cost or rarity is redrawn',()=>{
 const manifest=JSON.parse(readFileSync(at('foliage-atmosphere/manifest.json')));
 assert.equal(cards.length,143);assert.equal(Object.keys(manifest).length,143);
 for(const c of content.cards){
  const src=readFileSync(at('foliage/'+c.id+'.webp')),s=readFileSync(at('foliage-atmosphere/'+c.id+'.svg'),'utf8');
  assert.deepEqual(Buffer.from(s.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/)[1],'base64'),src,c.id);
  assert.equal(createHash('sha256').update(src).digest('hex'),manifest[c.id].sourceSHA256);
  assert.match(s,/<radialGradient[^>]*>/);assert.match(s,/<path d="M/);
  assert(manifest[c.id].pixels>25000&&manifest[c.id].pixels<80000,c.id);
 }
});
test('offline worker upgrades exact predecessor with refreshed atmospheric card faces and no unrelated downloads',async()=>{
 const code=readFileSync(at('sw.js'),'utf8'),prior='relay-v12-23-regal-detail-1';
 assert(code.includes("const PRIOR='"+prior+"'"));assert(code.includes("const VERSION='relay-v12-23-atmospheric-card-backdrops-1'"));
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
 const exact=await install(prior),refreshed=[...cards,'app.js','menu-paints.js','painted-wave.js','garden/menu-first-paint.bin'];
 assert.deepEqual(exact.fetched,new Set(refreshed));
 for(const path of refreshed){assert(!exact.copied.has(path),path);assert(readFileSync(at(path)).length>0,path);}
 for(const p of Object.values(REGAL_DETAIL_ART).map(a=>a.paint))assert(exact.copied.has(p),p);
 for(const unchanged of ['living-garden.css','pond-visual.js','crew-motion.js','lagoon/general-ambient/winter-eddy.webp','lagoon/pond-leaves-olive.webp','battle-art.js','garden/garden.css','general-ambience.js','lily-pond.js','engine.js','arena-ui.js','battle-entry.js','turn-announcement.js','garden/factions.webp'])assert(exact.copied.has(unchanged),unchanged);
 const older=await install('relay-v12-23-card-art-cohesion-1');assert.equal(older.copied.size,0);
 for(const required of [...refreshed,'living-garden.css','engine.js','garden/factions.webp'])assert(older.fetched.has(required),required);
});
