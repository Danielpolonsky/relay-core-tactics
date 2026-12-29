// The living crew: everyone on the roster can perform everything the battle may
// ask of them, with real numbers and a contact beat, from both sides.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {cast,kindOf,missile,roster} from '../dist/ferry/crew/roster.js'
import {plan,dressed} from '../dist/ferry/crew/cast.js'
import {views} from '../dist/ferry/crew/painted.js'
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)))
const APPROVED={patch:'3c751b60830189b8',vesper:'13d60fe0afe8f314',pip:'bdb4d1dd3c0b2665',rimeguard:'a65bb76ccc146b39',flint:'e071413eef2b9182'}
const everyone=[...content.characters,...content.generals].map(c=>c.id)
const book=fs.readFileSync(new URL('../dist/action-motion.js',import.meta.url),'utf8')
const always=['near','far','strike','shot','lob','raise','sweep','slam','guard','whirl','pull','dash','finish','hit','die','spawn','fidget','ready','plunge','emerge']

test('100 crew and four generals each have every performance, with finite motion',()=>{
 assert.equal(everyone.length,104)
 const poses=new Map()
 for(const id of everyone){
  const lib=cast(id);assert.ok(lib,id+' has no performances')
  assert.ok(lib.pace>100&&lib.pace<400,id+' pace')
  for(const name of always){
   const c=lib.clips[name];assert.ok(c?.tracks,`${id} cannot ${name}`)
   assert.ok(c.length>.2&&c.length<3.2,`${id} ${name} lasts ${c.length}`)
   assert.ok(c.beat>0&&c.beat<c.length,`${id} ${name} never lands`)
   for(const [joint,f] of c.tracks)for(let t=0;t<=c.length+.05;t+=.05){
    let v=poses.get(f)?.get(t);if(v===undefined){v=f(t);if(!poses.has(f))poses.set(f,new Map());poses.get(f).set(t,v)}
    assert.ok(Number.isFinite(v),`${id} ${name} ${joint} at ${t}`)
   }
  }
 }
 for(const g of content.generals)assert.ok(cast(g.id).clips.royal||cast(g.id).clips.raise,g.id+' cannot give an order')
})
test('blows are felt promptly: contact comes within the approved window',()=>{
 for(const id of everyone)for(const name of ['near','far']){
  const at=cast(id).clips[name].beat/1.15*1000
  assert.ok(at>=180&&at<=700,`${id} ${name} lands after ${Math.round(at)}ms`)
 }
})
test('both views of everyone can be built, and every order has a body for its gesture',()=>{
 for(const id of everyone)for(const front of [true,false]){
  const rig=views(id)?.[front?'front':'back']||plan(id,front)
  assert.ok(rig?.bones&&rig.layers.length,`${id} has no ${front?'front':'back'}`)
 }
 const gestures=new Set([...book.matchAll(/^(\w+) (\w+) (\w+) (\w+) (\w+) (\d)$/gm)].map(m=>m[5]));assert.ok(gestures.size>10,'the order book was not read')
 for(const gesture of gestures)for(const id of everyone)assert.ok(cast(id).clips[kindOf(gesture)],`${id} has nothing for ${gesture}`)
 for(const id of everyone)assert.equal(typeof missile(id),'string')
 for(const id of roster.keys())assert.ok(everyone.includes(id),id+' is not in the game')
})
test('the crew ship with the installed game and keep the drawn figures as the way back',()=>{
 const cache=fs.readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8')
 for(const f of fs.readdirSync(new URL('../dist/ferry/crew/',import.meta.url),{recursive:true}))if(f.endsWith(".js"))assert.ok(cache.includes(`"ferry/crew/${f}"`),f+' is missing offline')
 const live=fs.readFileSync(new URL('../dist/ferry/crew/live.js',import.meta.url),'utf8')
 assert.match(live,/prefers-reduced-motion/);assert.match(live,/webglcontextlost/)
})
test('the five approved performances stay exactly as they were approved',()=>{
 const print=id=>{const l=cast(id),h=createHash('sha256');for(const n of Object.keys(l.clips).sort()){const c=l.clips[n];h.update(JSON.stringify([n,c.length,c.idle,c.events,c.beat,c.tracks.map(([k,f])=>[k,...Array.from({length:40},(_,i)=>Math.round(f(c.length*i/39)*100)/100+0)]).sort((a,b)=>a[0]<b[0]?-1:1)]))}return h.digest('hex').slice(0,16)}
 assert.deepEqual(Object.fromEntries(['patch','vesper','pip','rimeguard','flint'].map(id=>[id,print(id)])),APPROVED)
})
test('walking feet hold the ground, and a spinning blow faces its target when it lands',()=>{
 for(const [id,r] of roster){
  const lib=cast(id)
  if(['stride','brisk','lope','stomp','waddle','prowl','tread','strut'].includes(r.walk)){
   let slid=0,held=0,last=null
   for(let d=0;d<1200;d+=.5){
    const o={};lib.gait((k,v)=>o[k]=(o[k]||0)+v,d,1,[1,0],{view:'front'})
    const feet=['fn','ff'].map(k=>[d+o[k+'.x'],o[k+'.y']+(o.y||0)]);if(last)feet.forEach((f,i)=>{if(f[1]<1.5&&last[i][1]<1.5){slid+=Math.abs(f[0]-last[i][0]);held+=.5}});last=feet
   }
   // King Briar's two legs are one drawn shape, so that stride is kept short of a full plant.
   assert.ok(held>400&&slid/held<(r.walk==='strut'?.22:.17),`${id} skates: ${(slid/held).toFixed(2)} of the ground`)
  }
  for(const name of ['near','strike']){const c=lib.clips[name],spin=c.tracks.find(t=>t[0]==='spin')?.[1](c.beat)||0;assert.ok(Math.cos(spin*2*Math.PI)>.8,`${id} ${name} lands turned away`)}
 }
})
test('from the front, raised props clear the face and Grove tails trail the run',()=>{
 const peak=(c,k,t)=>c.front[k](t*c.length)
 for(const id of ['rook','bastion','bramble','oak','glaze','coil','loom','fuse','spark','scout','hazel','kingnut','scrapper','maple','icicle','hoarfang'])for(const name of ['raise','slam']){
  const c=cast(id).clips[name];assert.ok(c.front,`${id} ${name} has no front view of its own`)
  // Beside the head, not over it: the back view still goes right overhead.
  const back=c.tracks.find(([k])=>k==='arm.r')[1](.35*c.length);assert.ok(peak(c,'arm.r',.35)>back+30,`${id} ${name} covers the face`)
  for(const k in c.front)for(let t=0;t<=c.length;t+=.02)assert.ok(Number.isFinite(c.front[k](t)))
 }
 // His sword is drawn point down, so its turn runs against the arm's until it stands upright.
 for(const name of ['raise','slam','royal']){const c=cast('kingbriar').clips[name],turn=peak(c,'arm.r',.35)-peak(c,'gear.r',.35);assert.ok(turn<-105&&turn>-190,`King Briar's ${name} blade points ${turn}`)}
 for(const id of [...roster.keys()].filter(id=>roster.get(id).walk==='bound')){const o={};cast(id).gait((k,v)=>o[k]=(o[k]||0)+v,300,1,[1,0],{view:'front'});assert.ok(o['tail.r']<-45,id+' runs behind its own tail')}
 for(const id of ['patch','vesper','pip','rimeguard','flint'])for(const [n,c] of Object.entries(cast(id).clips))assert.ok(!c.front,`${id} ${n} must stay as approved`)
})
// Runs the real cloth. 240 is just over the ears; the fault reached 280 to 326. A tail that unrolls straight up behind the head reads as a hat.
test('seen from the front, a Grove tail never stands up like a cone on a stop, a turn back or a blow',async()=>{
 const was=globalThis.document;let boxes=[]
 globalThis.document={body:{append(){}},createElementNS:()=>({setAttribute(){},style:{},isConnected:true,replaceChildren(){},get children(){return boxes},set innerHTML(h){boxes=Array.from({length:h.split('<g>').length-1},()=>({getBBox:()=>({x:0,y:0,width:100,height:100})}))}})}
 try{
  const {sheet}=await import('../dist/ferry/crew/cast.js'),{Puppet}=await import('../dist/ferry/crew/puppet.js')
  // Only the squirrels still carry the high brush. Exercise every actual tail chain,
  // including the new cat and manta tails and the old reserve crews.
  const grove=everyone.filter(id=>id!=='kingbriar'&&dressed(id,true).layers.some(L=>L.chains?.some(c=>c.name==='tail')))
  for(const id of ['hazel','kingnut','juniper','sumac','oak','nib'])assert.ok(grove.includes(id),id+' needs a working brush')
  for(const id of grove){
   const rigs=sheet(id,1).views,lib=cast(id)
   const acts={slam:['slam'],pull:['pull'],near:['near'],raise:['raise'],stop:[[.5,.866,1]],across:[[1,0,1]],far:[[.5,.866,3]],back:[[1,0,1],[-1,0,1]]}
   for(const [name,steps] of Object.entries(acts)){
    const p=new Puppet(id,rigs,lib,{home:'front',seed:3});p.scale=.252;p.idling=false;p.aim=[1,0];for(let i=0;i<40;i++)p.update(1/60)
    let run=0,longest=0,top=0
    const watch=s=>{for(let i=0;i<s*60;i++){p.update(1/60);if(p.view!=='front')continue
     const o=p.chains.front.find(o=>o.c.name==='tail'),r=o.q[0],e=o.q.at(-1),up=r[1]-Math.min(...o.q.map(q=>q[1])),straight=Math.hypot(e[0]-r[0],e[1]-r[1])/o.c.len.reduce((a,b)=>a+b)
     top=Math.max(top,up);run=up>240&&straight>.6?run+1:0;longest=Math.max(longest,run)}}
    for(const s of steps){
     if(typeof s==='string'){p.play(s);watch(lib.clips[s].length+.6);continue}
     const [dx,dy,n]=s,[x,y]=p.pos,time=66*n/lib.pace+.16;p.move={t:0,time,length:66*n/.252,face:true,ease:u=>u<.2?u*u/.32:u>.8?1-(1-u)**2/.32:(u-.1)/.8,point:d=>({x:x+d*.252*dx,y:y+d*.252*dy,dir:[dx,dy]}),done(){}};watch(time+(s===steps.at(-1)?.8:0))}
    assert.ok(longest<=5,`${id} ${name}: tail stands up for ${longest} frames`);assert.ok(top<(name==='slam'?280:252),`${id} ${name}: tail reaches ${top|0}`)
   }}
 }finally{globalThis.document=was}
})
