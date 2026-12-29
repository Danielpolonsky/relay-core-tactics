// The other 167 painted spells. Each is played from a real position by the
// engine, from both seats, with room and in a crowd, and must follow the outcome.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import content from './legacy-content.mjs'
import {SCENES,build,order} from './fixtures/spell-scenes.js'
import {LIBRARY,ROADS} from './fixtures/spell-library.js'
import {branches,scenario} from './mantle-scenarios.mjs'
import {SPELLS as allSpells,forOrder} from '../dist/ferry/spells/index.js'
import {Ink} from '../dist/ferry/spells/kit.js'
E.configure(content)
const SPELLS=Object.fromEntries(Object.entries(allSpells).filter(([id])=>!id.startsWith('family_')))
test('the native set adds one painted effect for each family signature',()=>{
 const family=Object.keys(allSpells).filter(id=>id.startsWith('family_'))
 assert.equal(family.length,90)
 for(const id of family)assert.equal(typeof allSpells[id].make,'function',id)
})
const seen=d=>p=>({x:370+d*Math.sqrt(3)*44*(p.q+p.r/2),y:350+d*66*Math.sin(Math.PI/3)*p.r})
class Sheet extends Ink{constructor(){super();this.marks=[]}shape(d,s={}){if(d&&(s.alpha??1)>.004)this.marks.push([d,s])}}
const draw=(fx,t)=>{const w=new Sheet(),a=new Sheet();fx.paint(t,w,a);return [...w.marks,...a.marks]}
const plays=[...LIBRARY,...ROADS].flatMap(x=>['S','N'].flatMap(side=>[false,true].map(crowded=>{
 const prev=build(E,x,{side,crowded}),command=order(E,prev,x,side),name=[x.card,x.note,side,crowded?'crowded':'open'].join(' ');assert.ok(command,name+' is a legal order')
 return {x,side,name,command,prev,next:E.apply(prev,command)}
})))
const sound=all=>!/NaN|Infinity|undefined/.test(all.map(([d,s])=>d+[s.fill,s.stroke,s.width,s.alpha].map(v=>v??'').join()).join())
const paint=(o,d=1)=>forOrder({command:o.command,prev:o.prev,next:o.next,E,xy:seen(d)}).main
// What the engine changed: told by an event, or plain to see in the two positions.
const MANTLE=new Set(content.cards.filter(c=>c.effect?.handler==='mantle').map(c=>c.id)),plain=v=>JSON.stringify(v??null)
// The newer crews change much without an event, so for them the two states are compared
// outright: every number a player can read on a unit, and every lasting bond that names it.
// A blow dealt by somebody else on the way is that unit's own, and combat plays it.
function told(o){
 const ids=new Set(),before=new Set((o.prev.mantle?.fields||[]).map(plain)),fresh=o.next.mantle.fields.filter(f=>!before.has(plain(f)))
 for(const u of E.combatants(o.prev)){const v=E.entity(o.next,u.id);if(!u.position||!v)continue
  const foreign=o.next.events.some(e=>e.type==='damage'&&e.unitId===u.id&&(e.sourceId!==o.command.actorId||u.id===o.command.actorId)),me=u.id===o.command.actorId
  if(['spores','chill',...foreign?[]:['health','shield']].some(k=>(u[k]||0)!==(v[k]||0))||!!u.stasis!==!!v.stasis||!!u.inside!==!!v.inside||!me&&v.position&&!E.eq(u.position,v.position)
   ||plain(u.m?.cement)!==plain(v.m?.cement)||fresh.some(f=>f.who===u.id||f.ends?.includes(u.id)))ids.add(u.id)}
 for(const e of o.next.events)if(e.unitId&&SPELLS[o.x.card].tells.has(e.type)&&(e.type!=='damage'||e.sourceId===o.command.actorId&&e.unitId!==o.command.actorId))ids.add(e.unitId)
 return ids
}
function changed(o){
 if(MANTLE.has(o.x.card))return told(o)
 const ids=new Set(o.next.events.filter(e=>e.unitId&&SPELLS[o.x.card].tells.has(e.type)&&(e.type!=='damage'||e.sourceId===o.command.actorId)).map(e=>e.unitId))
 for(const u of E.combatants(o.prev)){const v=E.entity(o.next,u.id);if(u.id===o.command.actorId||!v?.position||!u.position)continue
  if(!E.eq(u.position,v.position)||(u.shield||0)>(v.shield||0)||u.id===o.command.targetId&&u.mark&&!v.mark)ids.add(u.id)}
 return ids
}
test('eight approved spells and these 167 are the whole library',()=>assert.deepEqual([...SCENES,...LIBRARY].map(x=>x.card).sort(),Object.keys(SPELLS).sort()))
test('no two spells share a recipe',()=>assert.equal(new Set(Object.values(SPELLS).map(s=>s.make)).size,Object.keys(SPELLS).length))
test('contact reaches exactly the units the engine changed',()=>{for(const o of plays){
 const fx=paint(o);assert.deepEqual(new Set(Object.keys(fx.contacts)),changed(o),o.name)
 for(const t of Object.values(fx.contacts))assert.ok(t>=140&&t<=860&&t<fx.length-300,`${o.name} contact ${t}`)
 assert.ok(fx.length<=2100&&fx.first>0&&fx.still>0&&fx.still<=fx.length,o.name)
}})
test('drawing is finite from either seat, stays near the board and ends clean',()=>{for(const [i,o] of plays.entries()){
 const fx=paint(o,i%2?1:-1);let most=0
 for(let t=0;t<=fx.length+20;t+=43){const all=draw(fx,t);most=Math.max(most,all.length)
  assert.ok(sound(all),`${o.name} at ${t}`)
  if(t%86===0)for(const [path] of all){if(/[aAqQ]/.test(path))continue
   const v=path.match(/-?\d+(\.\d+)?/g).map(Number);for(let j=0;j<v.length;j+=2)assert.ok(v[j]>20&&v[j]<720&&v[j+1]>-60&&v[j+1]<740,`${o.name} leaves the board: ${v[j]},${v[j+1]}`)}}
 assert.equal(draw(fx,fx.length).filter(([,s])=>(s.alpha??1)>.12).length,0,o.name+' is cut off at its end')
 assert.ok(most>=8&&most<=245,`${o.name} draws ${most} shapes at once`)
}})
test('the still picture for reduced motion is never empty, and always the same',()=>{for(const o of plays){const a=paint(o),b=paint(o),still=draw(a,a.still);assert.ok(still.length>=4,`${o.name} ${still.length}`);assert.deepEqual(still,draw(b,b.still))}})
test('an effect that rides on a walk keeps to the real pace',()=>{for(const o of plays.filter(o=>SPELLS[o.x.card].ride))for(const ms of [180,430,900]){
 const n=o.command.path?.length||1,main=paint(o),fx=main.ride(ms,[0,...Array.from({length:n},(_,i)=>ms*(i+1)/n)]);assert.deepEqual(Object.keys(fx.contacts),Object.keys(main.contacts))
 for(const t of Object.values(fx.contacts))assert.ok(t>0&&t<=ms+330,`${o.name} ${t} of ${ms}`)
 for(let t=0;t<fx.length;t+=60)assert.ok(sound(draw(fx,t)),o.name)
}})
test('a full guard, a last hit point and armour that stops a blow are all drawn',()=>{for(const x of LIBRARY.filter(x=>x.target))for(const side of ['S','N'])for(const change of [u=>{u.shield=3},u=>{u.health=1}]){
 const prev=build(E,x,{side,change:(s,{unit})=>change(unit(x.target))}),command=order(E,prev,x,side);if(!command)continue // some orders need something to give
 const o={x,command,prev,next:E.apply(prev,command)},fx=paint(o);assert.deepEqual(new Set(Object.keys(fx.contacts)),changed(o),x.card)
 assert.ok(fx.first>0&&fx.length<=2100,x.card+' has an end even when nothing changed');for(let t=0;t<fx.length;t+=90)assert.ok(sound(draw(fx,t)),x.card)
}})
// ---- The newer crews ----------------------------------------------------------------------
test('all 43 orders of the newer crews are among them, and none is left to the old look',()=>{
 const theirs=content.cards.filter(c=>MANTLE.has(c.id)&&c.id.startsWith('sig_')&&c.kind!=='building').map(c=>c.id);assert.equal(theirs.length,43)
 for(const id of theirs){assert.ok(SPELLS[id],id);assert.equal(LIBRARY.filter(x=>x.card===id).length,1,id)}
})
test('what an order sets down on the water is drawn on that very hex',()=>{let count=0;for(const o of plays.filter(o=>MANTLE.has(o.x.card))){
 const old=new Set(o.prev.mantle.fields.map(plain)),fx=paint(o),marks=draw(fx,fx.first+120)
 for(const f of o.next.mantle.fields.filter(f=>!old.has(plain(f))))for(const p of f.tiles){const c=seen(1)(p);count++
  const near=marks.filter(([d])=>{const m=d.match(/-?\d+(\.\d+)?/g).map(Number);return Math.hypot(m[0]-c.x,m[1]-c.y)<62});assert.ok(near.length>=3,`${o.name} ${f.kind} ${near.length}`)}
}assert.ok(count>=40,`${count} hexes`)})
test('every evolution of the 43, with every choice it offers, keeps the same promises',()=>{let count=0;const missed=[]
 for(const id of [...MANTLE].filter(id=>SPELLS[id]))for(const on of [true,false])for(const branch of branches){
  const f=scenario(`${id}.${branch[0]}.${branch[1]}`,on),all=E.legalActions(f.s,{cardId:f.cardId}).filter(c=>c.type==='play')
  for(const command of all.filter((_,i)=>i%Math.ceil(all.length/24)===0)){
   const o={x:{card:id},name:`${id} ${branch} ${on} ${plain(command.hex)} ${plain(command.mantle)}`,command,prev:f.s,next:E.apply(f.s,command)},fx=paint(o);count++
   const a=[...new Set(Object.keys(fx.contacts))].sort(),b=[...changed(o)].sort();if(plain(a)!==plain(b)){missed.push(`${o.name}: drawn ${a} changed ${b}`);continue}
   for(const t of Object.values(fx.contacts))assert.ok(t>=140&&t<=860&&t<fx.length-300,`${o.name} contact ${t}`);assert.ok(fx.length<=2100,o.name)
   let most=0;for(let t=0;t<fx.length;t+=130){const l=draw(fx,t);most=Math.max(most,l.length);assert.ok(sound(l),`${o.name} at ${t}`)}
   assert.ok(most>=8&&most<=245,`${o.name} draws ${most} shapes`);assert.ok(draw(fx,fx.still).length>=4,o.name+' still')
   assert.equal(draw(fx,fx.length).filter(([,s])=>(s.alpha??1)>.12).length,0,o.name)
  }}
 assert.deepEqual(missed,[]);assert.ok(count>800,`${count} orders`)
})
