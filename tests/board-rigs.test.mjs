// The board rigs: complete, loaded only on demand, replaceable by the drawn piece, and view-only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dist=path.resolve(import.meta.dirname,'../dist');
const read=name=>fs.readFileSync(path.join(dist,name),'utf8');
const has=name=>fs.existsSync(path.join(dist,name));
const content=JSON.parse(read('content.json'));
const lists=await import('../dist/ferry/crew/rig-list.js');
const current=[...content.characters.filter(c=>!c.legacy),...content.generals].map(c=>c.id);

test('crew, generals and all 28 buildings have complete rigs, and a drawn shape until those arrive',async()=>{
 const {boardBuilding}=await import('../dist/ferry/field.js');
 const existing=content.buildings;
 assert.equal(existing.length,28);
 for(const b of existing)for(const side of ['S','N']){
  const drawn=boardBuilding(b.id,side,96);
  assert.ok(drawn.includes('data-structure="'+b.id+'"'),b.id);
  assert.doesNotMatch(drawn,/DRAFT|provisional/i,b.id);
 }
 // Crew who build without a card: their structure is fetched with the match.
 assert.deepEqual(lists.BUILDERS,Object.fromEntries(existing.filter(b=>b.builderId).map(b=>[b.builderId,b.id])));
 assert.deepEqual([...new Set([...Object.values(lists.PLANS),...Object.values(lists.BUILDERS)])].sort(),existing.map(b=>b.id).sort());
 assert.deepEqual(Object.keys(lists.CREW).sort(),current.slice().sort());
 assert.deepEqual(Object.keys(lists.BUILDINGS).sort(),existing.map(b=>b.id).sort());
 for(const id of current)for(const file of ['.js','.webp','-front.webp','-back.webp'])assert.ok(has('rigs/'+id+file),id+file);
 for(const b of existing)for(const file of ['.js','.webp','-front.webp'])assert.ok(has('rigs/'+b.id+file),b.id+file);
 for(const [card,id] of Object.entries(lists.PLANS))assert.equal(content.cards.find(c=>c.id===card).effect.buildingId,id);
});

test('every rig stands, walks, acts and falls without a lost point',async()=>{
 for(const id of [...current,...Object.keys(lists.BUILDINGS)]){
  const rig=(await import('../dist/rigs/'+id+'.js')).default;
  assert.equal(rig.id,id);
  if(lists.PAINTED.includes(id)){for(const view of ['front','back'])for(const clip of ['idle','walk','attack','ability','hit','defeat','spawn'])assert.ok(rig.views[view][clip],id+' '+view+' '+clip);continue}
  const body=rig.make({seed:1,home:'back'}),mesh=new Float32Array(rig.MAX*5);
  for(const act of lists.BUILDINGS[id]?['build','idle','act','hit','destroyed']:['spawn','idle','walk','attack','ability','hit','defeat']){
   for(const at of [0,.05,.4,.9])body.update(.05,{act,fresh:!at,at:act==='idle'?0:at,length:act==='idle'?0:1,beat:.4,land:.6,melt:.8,dist:at*200,total:act==='walk'?200:0,aim:[.8,-.6],view:'back',flip:1,home:'back',power:1});
   const points=body.mesh(mesh)*5;
   assert.ok(act==='destroyed'||points>0,id+' '+act);
   for(let i=0;i<points;i++)if(!Number.isFinite(mesh[i]))assert.fail(id+' '+act+' lost a point');
  }
 }
});

const origin='https://relay.test/';
function worker({online=()=>true,old=null}={}){
 const listeners={},stores=new Map(old?[old]:[]),asked=[],address=r=>new URL(r.url||r,origin).pathname.slice(1);
 const open=async name=>{if(!stores.has(name))stores.set(name,new Map());const files=stores.get(name);return {files,
  async add(r){asked.push(address(r));files.set(address(r),new Response('x'))},async put(r,v){files.set(address(r),v)},async match(r){return files.get(address(r))?.clone()}}};
 class LocalRequest{constructor(url){this.url=new URL(url,origin).href;this.method='GET'}}
 const self={registration:{scope:origin},clients:{claim(){},matchAll:async()=>[]},addEventListener(name,fn){listeners[name]=fn},skipWaiting(){}};
 vm.runInNewContext(read('sw.js'),{self,URL,location:new URL(origin),Request:LocalRequest,Response,caches:{open,keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k)},fetch:async r=>{asked.push(address(r));if(!online())throw Error('Offline');return new Response('rig')}});
 return {asked,stores,install:()=>{let job;listeners.install({waitUntil:j=>job=j});return job},
  get:async name=>{const wait=[];let answer;listeners.fetch({request:new LocalRequest(name),waitUntil:j=>wait.push(j),respondWith:r=>answer=r});const r=await answer;await Promise.all(wait);return r}};
}
test('installing the game downloads no rig; one that was played with stays for offline and for the next version',async()=>{
 let online=true;const first=worker({online:()=>online});await first.install();
 assert.equal(first.asked.filter(f=>f.startsWith('rigs/')).length,0);
 assert.ok(first.asked.includes('ferry/crew/rigs.js'));
 assert.equal((await first.get('rigs/volt.js')).status,200);
 online=false;
 assert.equal(await(await first.get('rigs/volt.js')).text(),'rig');
 assert.equal(await(await first.get('rigs/volt.js?again=1')).text(),'rig','a second try finds the kept file');
 assert.equal((await first.get('rigs/ram.js')).status,503);
 const text=read('sw.js'),prior=text.match(/PRIOR\s*=\s*['"]([^'"]+)/)[1],updated=text.match(/UPDATED\s*=\s*new Set\((\[[\s\S]*?\])\)/)?.[1]||'';
 const kept=['rigs/volt.js','rigs/volt.webp'].filter(f=>!updated.includes(f)),next=worker({old:[prior,new Map([...kept,'rigs/gone.js'].map(f=>[f,new Response('rig')]))]});
 await next.install();
 const store=[...next.stores].find(([name])=>name!==prior)[1];
 assert.deepEqual([...store.keys()].filter(f=>f.startsWith('rigs/')),kept);
});
test('the worker knows every rig file, so a new version can carry it over',()=>{
 const listed=JSON.parse(read('sw.js').match(/^const RIG_FILES=(.*);/m)[1]);
 assert.deepEqual(listed.slice().sort(),fs.readdirSync(path.join(dist,'rigs')).map(f=>'rigs/'+f).sort());
});

test('without a rig the drawn piece stays, and a failed download is asked for again',async()=>{
 const inNode=await import('../dist/ferry/crew/rigs.js');
 assert.equal(inNode.isCrew('volt'),false);
 assert.equal(inNode.isBuilding('relay_pylon'),false);
 const Field=await import('../dist/ferry/field.js');
 assert.doesNotMatch(Field.figure('volt',true),/rig-still/);
 assert.equal(Field.boardBuilding('relay_pylon','S',75),Field.buildingArt('relay_pylon','S',75));
 globalThis.document={};
 try{
  const rigs=await import('../dist/ferry/crew/rigs.js?with-a-page');
  assert.equal(rigs.isCrew('volt'),true);
  assert.equal(rigs.isCrew('coil_legacy'),false);
  for(const c of content.characters.filter(c=>c.legacy))assert.equal(rigs.isCrew(c.id),false,c.id+' keeps its piece');
  assert.equal(rigs.crewStill('volt',true),'','nothing to show until the picture is here');
  assert.equal(rigs.bodies.volt,undefined);
  await assert.rejects(rigs.body('nobody'));
  await assert.rejects(rigs.body('nobody'),e=>e.url.endsWith('nobody.js?again=1'),'a new request, not the remembered failure');
  assert.equal((await rigs.body('volt')).id,'volt');
  assert.equal(rigs.bodies.volt.id,'volt');
  const E=await import('../dist/engine.js');E.configure(content);
  const deck=f=>E.C.assaultPresets.find(d=>d.recommended&&d.faction===f),s=E.createMatch({south:deck('robots'),north:deck('frost'),seed:5,mapId:'atrium',objective:'assault',deploymentMode:'paid',mode:'solo'});
  const all=rigs.company(s);
  assert.deepEqual(all.crew.slice().sort(),Object.values(s.units).map(u=>u.characterId).filter((id,i,l)=>l.indexOf(id)===i).sort(),'only who is in the match');
  assert.ok(all.buildings.length<Object.keys(lists.BUILDINGS).length);
 }finally{delete globalThis.document}
});
test('the single offline file has no rigs and the loader is off there',async()=>{
 globalThis.document={};globalThis.RELAY_STANDALONE=1;
 try{const rigs=await import('../dist/ferry/crew/rigs.js?single-file');assert.equal(rigs.isCrew('volt'),false);assert.equal(rigs.isBuilding('relay_pylon'),false)}
 finally{delete globalThis.document;delete globalThis.RELAY_STANDALONE}
});

test('the rules know nothing of the rigs: one faction a crew, and no retired building card in a deck',async()=>{
 for(const file of ['engine.js','rules/building.js','bot.js'].filter(has))assert.doesNotMatch(read(file),/rigs?\/|rig-list|crew\/live/,file);
 for(const file of ['rigs.js','actor.js','buildings.js','live.js'])assert.doesNotMatch(read('ferry/crew/'+file),/from '[^']*engine\.js'/,file);
 const E=await import('../dist/engine.js');E.configure(content);
 const base=E.C.assaultPresets.find(d=>d.recommended&&d.faction==='robots'),mixed={...base,characters:[...base.characters.slice(0,3),content.characters.find(c=>c.faction==='aliens'&&!c.legacy).id]};
 assert.throws(()=>E.validateDeck(mixed,{size:4}),/one faction/);
 for(const d of E.C.assaultPresets.filter(d=>d.recommended))for(const id of d.commonCards)assert.ok(!E.CA[id].legacy,d.name+' '+id);
});

test('generals have both current views before any external rig or still loads',async()=>{
 const {crewStill}=await import('../dist/ferry/crew/rigs.js');
 const images=new Set();
 for(const {id} of content.generals)for(const face of ['front','back']){
  const src=lists.GENERALS[id][face];
  assert.match(src,/^data:image\/webp;base64,UklGR/);
  assert.ok(crewStill(id,face==='front').includes('href="'+src+'"'),id+' '+face);
  images.add(src);
 }
 assert.equal(images.size,2*content.generals.length);
});
