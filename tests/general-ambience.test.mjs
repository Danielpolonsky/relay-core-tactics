import test from 'node:test';
import assert from 'node:assert/strict';
import {paintGeneralAmbience,resetGeneralAmbience,mechanarchDisplacement,generalAmbienceSnapshot} from '../dist/general-ambience.js';
const g=(characterId,x,y,id=characterId)=>({id,characterId,x,y,team:'S',opacity:1});
const pad=(x,y,add={})=>({key:x+':'+y,x,y,dx:0,dy:0,angle:0,tilt:0,s:1,sy:1,index:0,...add});
const mock=()=>{let depth=0,calls=0;const c={save(){depth++},restore(){depth--;assert.ok(depth>=0)},beginPath(){calls++},arc(){calls++},moveTo(){},lineTo(){},bezierCurveTo(){},stroke(){},fill(){},translate(){},rotate(){},scale(){},drawImage(){calls++},get calls(){return calls},get depth(){return depth}};return c};
function frame(c,t,generals,pads){paintGeneralAmbience(c,t,generals,'water',pads);paintGeneralAmbience(c,t,generals,'surface',pads);assert.equal(c.depth,0);}
test('Node/worker import has no document or Image dependency; empty pure decoration is a no-op',()=>{
 resetGeneralAmbience();const c=mock();frame(c,0,[],[]);assert.equal(c.calls,0);assert.equal(mechanarchDisplacement(40,10,0,[]),null);
});
test('physical ripple signals remain bounded and fixed to their emission location while General moves',()=>{
 resetGeneralAmbience();const a=[g('mechanarch',0,0)];const c=mock();frame(c,0,a,[]);
 const first=generalAmbienceSnapshot().pulses;assert.equal(first.length,2);assert.ok(first.every(p=>p.x===0&&p.y===0));
 let count=0;for(let i=0;i<41;i++){const t=i*.05;for(let x=30;x<180;x+=7){const v=mechanarchDisplacement(x,0,t,a);if(v){count++;assert.ok(Math.abs(v.dx)<=1.45&&Math.abs(v.dy)<=2.2&&Math.abs(v.tilt)<=.022);}}}
 assert.ok(count>100);assert.equal(mechanarchDisplacement(350,0,2,a),null);
 const moved=[g('mechanarch',160,40)];frame(c,2.01,moved,[]);
 const p=generalAmbienceSnapshot().pulses;
 assert.ok(p.some(v=>v.x===0),'already emitted water fronts stay behind');
 frame(c,3.8,moved,[]);assert.ok(generalAmbienceSnapshot().pulses.some(p=>p.x===160));
 frame(c,7,[],[]);assert.equal(generalAmbienceSnapshot().pulses.length,0);assert.equal(mechanarchDisplacement(0,0,7,[]),null);
});
test('decorations use local pad adjacency and never apply to occupied, reserved, rock or highlighted areas',()=>{
 resetGeneralAmbience();const c=mock(),gens=[g('wintermere',0,0),g('matriarch',0,0),g('kingbriar',0,0),g('mechanarch',0,0)];
 const p=[pad(66,0),pad(-66,0),pad(40,52),pad(-40,52),pad(50,0,{occupied:true}),pad(51,0,{busy:true}),pad(52,0,{base:true}),pad(53,0,{rock:true}),pad(54,0,{color:'amber'}),pad(55,0,{signal:'aqua'}),pad(379,0)];
 const before=structuredClone(p);frame(c,0,gens,p);assert.deepEqual(p,before);const states=new Map(generalAmbienceSnapshot().terrain);
 assert.ok(states.get('66:0').rime>.5&&states.get('66:0').circuit>.5);
 for(const x of p.slice(4)){const q=states.get(x.key);assert.ok(Object.values(q).every(v=>v===0),x.key);}
 assert.ok([...states.values()].some(v=>v.bloom>.5));assert.ok([...states.values()].some(v=>v.bramble>.5));assert.ok(c.calls>15);
});
test('local terrain naturally fades from an old position instead of snapping when General moves',()=>{
 resetGeneralAmbience();const c=mock(),p=[pad(70,0),pad(310,0)];
 let gs=[g('wintermere',0,0)];frame(c,0,gs,p);const at0=new Map(generalAmbienceSnapshot().terrain).get('70:0').rime;assert.ok(at0>.5);
 gs=[g('wintermere',280,0)];frame(c,.1,gs,p);const early=new Map(generalAmbienceSnapshot().terrain);assert.ok(early.get('70:0').rime>0&&early.get('70:0').rime<at0);assert.ok(early.get('310:0').rime>0);
 for(let i=2;i<=40;i++)frame(c,i*.1,gs,p);
 const late=new Map(generalAmbienceSnapshot().terrain);assert.ok(late.get('70:0').rime<.01);assert.ok(late.get('310:0').rime>.85);
 resetGeneralAmbience();assert.deepEqual(generalAmbienceSnapshot(),{pulses:[],terrain:[],trails:0});
});
test('same time and General samples generate deterministic scene, static reduced frame is reproducible',()=>{
 const gs=[g('mechanarch',0,0),g('kingbriar',180,0),g('wintermere',0,180),g('matriarch',180,180)],pads=Array.from({length:25},(_,i)=>pad((i%5)*74,Math.floor(i/5)*54));
 function trace(){resetGeneralAmbience();const c=mock();let snap=[];for(let i=0;i<=20;i++){frame(c,i*.1,gs,pads);snap.push(generalAmbienceSnapshot());}return snap;}
 assert.deepEqual(trace(),trace());
});

test('Wintermere water uses one cached painted sprite; movement fades the former eddy without hot-path strokes',async()=>{
 const prior=globalThis.Image,loaded=[];
 globalThis.Image=class {constructor(){this.complete=true;this.naturalWidth=384}set src(x){this.url=x;loaded.push(x)}};
 try{
  const {paintGeneralAmbience:paint,resetGeneralAmbience:reset}=await import('../dist/general-ambience.js?winter-cache-check');
  let calls=[],position=[];let paths=0,depth=0;const c={save(){depth++},restore(){--depth},translate(x,y){position=[x,y]},rotate(){},beginPath(){paths++},drawImage(im){calls.push({url:im.url,position:[...position],alpha:this.globalAlpha})}};
  reset();paint(c,0,[g('wintermere',140,170)],'water',[]);
  assert.equal(calls.length,1);assert.match(calls[0].url,/winter-eddy\.webp$/);assert.equal(paths,0);assert.equal(depth,0);assert.ok(calls[0].alpha>.8);assert.ok(!loaded.some(x=>/\/ice\.webp$/.test(x)));
  calls=[];paint(c,.25,[g('wintermere',220,170)],'water',[]);
  assert.equal(calls.length,2);assert.ok(Math.abs(calls[0].position[0]-220)<4);assert.ok(Math.abs(calls[1].position[0]-140)<4);assert.ok(calls[1].alpha<.45);assert.equal(paths,0);
  calls=[];paint(c,1.5,[g('wintermere',220,170)],'water',[]);assert.equal(calls.length,1);
 }finally{if(prior===undefined)delete globalThis.Image;else globalThis.Image=prior;}
});
test('Bloom and Briar use cached stronger water illustrations and visible art only on local eligible leaves',async()=>{
 const prior=globalThis.Image;
 globalThis.Image=class {constructor(){this.complete=true;this.naturalWidth=320}set src(x){this.url=x}};
 try{
  const {paintGeneralAmbience:paint,resetGeneralAmbience:reset,generalAmbienceSnapshot:snapshot}=await import('../dist/general-ambience.js?flora-cache-check');
  let draw=[],paths=0,depth=0;const c={save(){depth++},restore(){--depth},translate(){},rotate(){},scale(){},beginPath(){paths++},arc(){},fill(){},stroke(){throw Error('uncached water strokes')},drawImage(im,...args){draw.push({url:im.url,w:args.at(-2),h:args.at(-1),alpha:this.globalAlpha})}};
  const gg=[g('matriarch',60,90),g('kingbriar',450,90)],pp=[pad(128,90),pad(83,144),pad(37,144),pad(60,20),pad(382,90),pad(416,144),pad(484,144),pad(450,20),pad(130,95,{occupied:true}),pad(380,95,{busy:true}),pad(490,20,{signal:'amber'}),pad(470,22,{base:true}),pad(40,26,{color:'aqua'})];
  reset();paint(c,0,gg,'water',pp);assert.equal(paths,0);assert.equal(depth,0);
  assert.equal(draw.filter(p=>p.url.endsWith('bloom-wisp.webp')).length,1);assert.equal(draw.filter(p=>p.url.endsWith('briar-wisp.webp')).length,1);
  assert.equal(draw.filter(p=>p.url.endsWith('curling-vine.webp')).length,4);assert.equal(draw.length,6);
  draw=[];paint(c,0,gg,'surface',pp);assert.equal(depth,0);
  const mushrooms=draw.filter(p=>p.url.endsWith('mushrooms.webp')),flowers=draw.filter(p=>p.url.endsWith('violets.webp')),roots=draw.filter(p=>p.url.endsWith('root-daisy.webp'));
  assert.equal(mushrooms.length,2);assert.ok(mushrooms.every(p=>p.w>30&&p.alpha>.6));assert.equal(flowers.length,2);assert.ok(flowers.every(p=>p.w>21&&p.alpha>.6));assert.equal(roots.length,4);assert.ok(roots.every(p=>p.w>34&&p.alpha>.6));
  const v=new Map(snapshot().terrain);for(const p of pp.slice(8))assert.ok(Object.values(v.get(p.key)).every(x=>x===0),p.key);
 }finally{if(prior===undefined)delete globalThis.Image;else globalThis.Image=prior;}
});
