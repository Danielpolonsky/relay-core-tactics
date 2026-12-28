// The other 124 painted spells. Each is played from a real position by the
// engine, from both seats, with room and in a crowd, and must follow the outcome.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import content from '../dist/content.json' with {type:'json'}
import {SCENES,build,order} from './fixtures/spell-scenes.js'
import {LIBRARY} from './fixtures/spell-library.js'
import {SPELLS,forOrder} from '../dist/ferry/spells/index.js'
import {Ink} from '../dist/ferry/spells/kit.js'
E.configure(content)
const seen=d=>p=>({x:370+d*Math.sqrt(3)*44*(p.q+p.r/2),y:350+d*66*Math.sin(Math.PI/3)*p.r})
class Sheet extends Ink{constructor(){super();this.marks=[]}shape(d,s={}){if(d&&(s.alpha??1)>.004)this.marks.push([d,s])}}
const draw=(fx,t)=>{const w=new Sheet(),a=new Sheet();fx.paint(t,w,a);return [...w.marks,...a.marks]}
const plays=LIBRARY.flatMap(x=>['S','N'].flatMap(side=>[false,true].map(crowded=>{
 const prev=build(E,x,{side,crowded}),command=order(E,prev,x,side),name=[x.card,side,crowded?'crowded':'open'].join(' ');assert.ok(command,name+' is a legal order')
 return {x,side,name,command,prev,next:E.apply(prev,command)}
})))
const sound=all=>!/NaN|Infinity|undefined/.test(all.map(([d,s])=>d+[s.fill,s.stroke,s.width,s.alpha].map(v=>v??'').join()).join())
const paint=(o,d=1)=>forOrder({command:o.command,prev:o.prev,next:o.next,E,xy:seen(d)}).main
// What the engine changed: told by an event, or plain to see in the two positions.
function changed(o){
 const ids=new Set(o.next.events.filter(e=>e.unitId&&SPELLS[o.x.card].tells.has(e.type)&&(e.type!=='damage'||e.sourceId===o.command.actorId)).map(e=>e.unitId))
 for(const u of E.combatants(o.prev)){const v=E.entity(o.next,u.id);if(u.id===o.command.actorId||!v?.position||!u.position)continue
  if(!E.eq(u.position,v.position)||(u.shield||0)>(v.shield||0)||u.id===o.command.targetId&&u.mark&&!v.mark)ids.add(u.id)}
 return ids
}
test('eight approved spells and these 124 are the whole library',()=>assert.deepEqual([...SCENES,...LIBRARY].map(x=>x.card).sort(),Object.keys(SPELLS).sort()))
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
