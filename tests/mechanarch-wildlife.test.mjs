import test from 'node:test';
import assert from 'node:assert/strict';
import {mechanarchWildlifeReaction,mechanarchWildlifeSnapshot,generalAmbienceSnapshot,resetGeneralAmbience,paintWildlifeSpark} from '../dist/general-ambience.js';
const general=(x=0,y=0)=>[{id:'S:mechanarch',characterId:'mechanarch',x,y,opacity:1}];
const step=.016,near=(p,d)=>{
 const age=(d-17)/59,an=p.seed*2*Math.PI+.18*Math.sin(age*2+p.seed)+.55;
 return [p.x+d*Math.cos(an),p.y+5+.77*d*Math.sin(an)];
};
function initial(gs=general()){
 resetGeneralAmbience();mechanarchWildlifeReaction('fish:0',800,800,0,gs);
 return generalAmbienceSnapshot().pulses[0];
}
test('real front reaches actual near swimmer before harmless spark; distant fish stays unchanged',()=>{
 const gs=general(),p=initial(gs),d=106,[x,y]=near(p,d);let started,finished;
 for(let f=1;f<200;f++){
  const t=f*step,n=mechanarchWildlifeReaction('fish:0',x,y,t,gs),far=mechanarchWildlifeReaction('fish:1',400,400,t,gs);
  assert.equal(far,null,'far lane is never randomly shocked');
  if(n&&!started){started={t,n};assert.ok(Math.abs(n.contact.radius-n.contact.distance)<=7.11,'same travelling paint radius');
   assert.ok(Math.abs(n.contact.x-p.x)<1e-7&&Math.abs(n.contact.y-(p.y+5))<1e-7);}
  if(started&&!n&&!finished)finished=t;
  if(n){assert.ok(Math.hypot(n.dx,n.dy)<=16);assert.ok(Math.abs(n.yaw)<=.32);assert.ok(n.spark<=1&&n.spark>=0);}
 }
 assert.ok(started,'static actual point intersects a painted travelling arc');
 assert.ok(started.t>=p.start+(d-17-7)/59-2*step&&started.t<=p.start+(d-17)/59+2*step);
 assert.ok(finished-started.t>.60&&finished-started.t<.78);
});
test('each actual creature has cooldown and maximum two concurrent contacts; unrelated factions never spark',()=>{
 const gs=general(),p=initial(gs),[x,y]=near(p,110),names=['fish:0','fish:1','fish:2','butterfly'];
 let peaks=0,triggers=new Map(),last=new Map();
 for(let f=1;f<500;f++){
  const t=f*step;let simultaneous=0;
  for(const id of names){const n=mechanarchWildlifeReaction(id,x,y,t,gs);
   if(n){simultaneous++;if(!last.get(id)){const list=triggers.get(id)||[];list.push(t);triggers.set(id,list);}}last.set(id,!!n);
  }
  peaks=Math.max(peaks,simultaneous);assert.ok(simultaneous<=2);
 }
 assert.equal(peaks,2);
 for(const list of triggers.values())for(let i=1;i<list.length;i++)assert.ok(list[i]-list[i-1]>=2.59);
 assert.equal(mechanarchWildlifeReaction('not-actual-fish',x,y,8,gs),null);
 resetGeneralAmbience();
 const frost=[{id:'S:wintermere',characterId:'wintermere',x:0,y:0,opacity:1}];
 for(let f=0;f<300;f++)assert.equal(mechanarchWildlifeReaction('fish:0',x,y,f*step,frost),null);
 assert.equal(generalAmbienceSnapshot().pulses.length,0);
});
test('only an actual perched butterfly can be startled; no late catch-up or initial phantom pulse',()=>{
 const gs=general(),p=initial(gs),[x,y]=near(p,112);
 for(let f=1;f<117;f++)assert.equal(mechanarchWildlifeReaction('butterfly',x,y,f*step,gs,false),null);
 resetGeneralAmbience();
 assert.equal(mechanarchWildlifeReaction('fish:0',x,y,0,gs),null);
 assert.equal(mechanarchWildlifeReaction('fish:0',x,y,3,gs),null,'hidden/resumed gap cannot trigger');
 assert.equal(mechanarchWildlifeReaction('fish:0',x,y,.1,gs),null,'new animation clock resets');
 resetGeneralAmbience();assert.deepEqual(mechanarchWildlifeSnapshot(),[]);
});
test('already-emitted pulse stays at its old centre when a General moves',()=>{
 const gs=general(),p=initial(gs),[x,y]=near(p,117);let hit=null;
 for(let f=1;f<110;f++){
  const t=f*step,active=mechanarchWildlifeReaction('fish:0',x,y,t,t<.2?gs:general(600,500));
  if(active){hit=active.contact;break;}
 }
 assert.ok(hit,'old visible wave still reaches the swimmer');
 assert.equal(hit.x,p.x);assert.equal(hit.y,p.y+5);
});
test('spark painting is cached, composited once around same real pose and balances canvas saves',async()=>{
 const original=globalThis.document,draw=[],stamps=[];
 const make=()=>{let depth=0;return{save(){depth++},restore(){depth--;assert.ok(depth>=0)},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},translate(){},rotate(){},scale(){},drawImage(...x){draw.push(x)},get depth(){return depth}};};
 globalThis.document={createElement(tag){assert.equal(tag,'canvas');const c={getContext(){return make()}};stamps.push(c);return c;}};
 try{
  const {paintWildlifeSpark:paint}=await import('../dist/general-ambience.js?wildlife-spark-stamp');
  const c=make(),r={yaw:0,age:.1,spark:.9};
  paint(c,45,70,.9,r);paint(c,47,72,.9,r);paint(c,47,72,.9,{...r,spark:0});paint(c,47,72,.9,null);
  assert.equal(stamps.length,1);assert.equal(draw.length,2);assert.equal(draw[0][0],draw[1][0]);assert.equal(c.depth,0);
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});
