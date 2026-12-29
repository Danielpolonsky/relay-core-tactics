import combined from '../dist/content.json' with {type:'json'}
// Painted card effects: they follow the engine's outcome and nothing else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as E from '../dist/engine.js'
import content from './legacy-content.mjs'
import {SCENES,build,order,step} from './fixtures/spell-scenes.js'
import {SPELLS,forOrder,field,use} from '../dist/ferry/spells/index.js'
import {trapAtRest} from '../dist/ferry/spells/bramble.js'
import {Ink} from '../dist/ferry/spells/kit.js'
E.configure(content)
// Both ways up: the board is turned round for a player in the north seat.
const seen=d=>p=>({x:370+d*Math.sqrt(3)*44*(p.q+p.r/2),y:350+d*66*Math.sin(Math.PI/3)*p.r}),xy=seen(1)
class Sheet extends Ink{constructor(){super();this.marks=[]}shape(d,s={}){if(d&&(s.alpha??1)>.004)this.marks.push([d,s])}}
const draw=(fx,t)=>{const w=new Sheet(),a=new Sheet();fx.paint(t,w,a);return {water:w.marks,air:a.marks,all:[...w.marks,...a.marks]}}
const html=(fx,t)=>{const w=new Ink(),a=new Ink();fx.paint(t,w,a);return w.html+a.html}
const cases=SCENES.flatMap(x=>['S','N'].flatMap(side=>[false,true].map(crowded=>({x,side,crowded,name:[x.id,side,crowded?'crowded':'open'].join(' ')}))))
const play=({x,side,crowded},change)=>{const prev=build(E,x,{side,crowded,change}),command=order(E,prev,x,side);assert.ok(command,x.id+' is legal');return {command,prev,next:E.apply(prev,command)}}
const wait=({x,side},after)=>{const s=E.apply(after,{type:'end'}),command=step(E,s,x,side);assert.ok(command,x.id+' can be entered');return {command,prev:s,next:E.apply(s,command)}}
const touched=(o,tells)=>new Set(o.next.events.filter(e=>e.unitId&&tells.has(e.type)&&(e.type!=='damage'||e.sourceId===o.command.actorId)).map(e=>e.unitId))

test('every spell in the rules has a painted effect, buildings and basic orders do not',()=>{
 assert.deepEqual(Object.keys(SPELLS).sort(),combined.cards.filter(c=>c.effect.handler!=='build').map(c=>c.id).sort())
 for(const c of cases.filter(c=>!c.crowded&&c.side==='S')){const o=play(c),other=E.legalActions(o.prev).filter(a=>a.type!=='play'||!SPELLS[o.prev.cardInstances[a.cardId].definitionId]);assert.ok(other.length)
  for(const command of other.slice(0,40)){const next=E.apply(o.prev,command);assert.equal(forOrder({command,prev:o.prev,next,E,xy})?.main??null,null)}}
})
test('contact reaches exactly the units the engine changed, on both sides and in a crowd',()=>{
 for(const c of cases){const o=play(c),main=forOrder({...o,E,xy}).main,spell=SPELLS[c.x.card]
  assert.deepEqual(new Set(Object.keys(main.contacts)),touched(o,spell.tells),c.name)
  for(const t of Object.values(main.contacts))assert.ok(t>=140&&t<=860&&t<main.length-300,`${c.name} contact ${t}`)
  assert.ok(main.length<=2100&&main.first>0&&main.still>0&&main.still<=main.length,c.name)
 }
})
test('nothing is drawn on a unit that is immune, armoured units are still reached',()=>{
 const drift=cases.find(c=>c.x.id==='snowdrift'&&!c.crowded&&c.side==='S')
 const o=play(drift,(s,{unit})=>{unit('vesper').warm={untilOwnerTurn:99};const g=E.units(s).find(u=>u.isGeneral&&u.team==='N');assert.ok(g)})
 const main=forOrder({...o,E,xy}).main;assert.ok(!('N:vesper' in main.contacts)&&'N:mycel' in main.contacts,'a Warm unit takes no cold')
 const arc=play(cases.find(c=>c.x.id==='arc-network'&&c.crowded&&c.side==='S'));assert.equal(arc.next.events.find(e=>e.unitId==='N:bramble').amount,0);assert.ok('N:bramble' in forOrder({...arc,E,xy}).main.contacts)
})
test('shields, knockouts and spent cold keep their own contact',()=>{
 for(const id of ['arc-network','shatter','miasma','host-rupture','pincer-attack'])for(const side of ['S','N']){
  const c=cases.find(c=>c.x.id===id&&c.side===side&&!c.crowded),name=c.x.target||'patch',foe=(side==='S'?'N:':'S:')+name
  for(const change of [(s,{unit})=>{unit(name).shield=2},(s,{unit})=>{unit(name).health=1}]){const o=play(c,change),m=forOrder({...o,E,xy}).main;assert.ok(m.contacts[foe]>0,`${id} ${side}`)
   for(let t=0;t<m.length;t+=70)draw(m,t)}
 }
})
test('a set trap closes on whoever enters it, wherever the walk ends, and only once',()=>{
 for(const c of cases.filter(c=>c.x.step)){
  const o=play(c),cast=forOrder({...o,E,xy});assert.equal(cast.traps.length,0);assert.equal(cast.main.field,E.key(o.command.hex))
  const s=wait(c,o.next),r=forOrder({...s,E,xy});assert.equal(r.main,null);assert.equal(r.traps.length,1,c.name);const [t]=r.traps
  assert.equal(t.unitId,s.command.actorId);assert.equal(t.hit.amount,2);assert.deepEqual(t.at,xy(o.command.hex));assert.equal(t.lead,t.contacts[t.unitId])
  assert.equal(html(t,-60),html(t,0),'it lies still until then')
  const after=E.apply(s.next,{type:'end'});assert.equal(forOrder({command:{type:'end'},prev:s.next,next:after,E,xy}),null)
 }
 // Expired, not sprung: nothing plays.
 const c=cases.find(c=>c.x.step&&!c.crowded&&c.side==='S');let s=play(c).next;for(let i=0;i<8&&s.zones.length;i++){const next=E.apply(s,{type:'end'});assert.equal(forOrder({command:{type:'end'},prev:s,next,E,xy}),null);s=next}
 assert.equal(s.zones.length,0)
})
test('a lethal trap names the hex where the walk ended',()=>{
 for(const side of ['S','N']){const c=cases.find(c=>c.x.step&&!c.crowded&&c.side===side),o=play(c,(s,{unit})=>{unit('patch').health=2}),s=wait(c,o.next);assert.equal(E.entity(s.next,s.command.actorId).position,null)
  const [t]=forOrder({...s,E,xy}).traps;assert.deepEqual(t.at,xy(o.command.hex))}
})
test('area effects cover exactly the spaces the rule covers',()=>{
 for(const c of cases.filter(c=>['snowdrift','miasma','shield-grid'].includes(c.x.id))){const o=play(c),def=E.matchCardDefinition(o.prev,o.command.cardId).effect,radius=Math.max(...def.ops.map(v=>v.radius||0)),from=E.entity(o.prev,o.command.actorId).position
  const reach=E.cells(o.prev).filter(p=>!E.blocked(o.prev,p)&&E.dist(from,p)<=radius&&(!def.requiresLOS||E.los(o.prev,from,p)));assert.ok(reach.length>6)
  for(const e of o.next.events.filter(e=>SPELLS[c.x.card].tells.has(e.type)))assert.ok(reach.some(p=>E.eq(p,E.entity(o.prev,e.unitId).position)),c.name)}
})
test('drawing is finite from either seat, stays near the board, starts empty and ends clean',()=>{
 for(const c of cases)for(const d of [1,-1]){
  const at=seen(d),o=play(c),list=[forOrder({...o,E,xy:at}).main];if(c.x.step)list.push(forOrder({...wait(c,o.next),E,xy:at}).traps[0])
  for(const fx of list){let most=0
   for(let t=0;t<=fx.length+20;t+=29){const {all}=draw(fx,t);most=Math.max(most,all.length)
    for(const [path,s] of all){assert.ok(!/NaN|Infinity|undefined/.test(path+JSON.stringify(s)),`${c.name} at ${t}`);const v=path.match(/-?\d+(\.\d+)?/g).map(Number);if(/^M[^aAqQ]*$/.test(path))for(let i=0;i<v.length;i+=2)assert.ok(v[i]>20&&v[i]<720&&v[i+1]>-60&&v[i+1]<740,`${c.name} leaves the board: ${v[i]},${v[i+1]}`)}}
   const end=draw(fx,fx.length).all.filter(([,s])=>(s.alpha??1)>.12)
   if(fx.field){const rest=draw(trapAtRest(at(o.command.hex),fx.field),0).all;assert.deepEqual(end,rest,'the set trap does not jump or change colour when its spell ends')}else assert.equal(end.length,0,`${c.name} is cut off at its end`)
   assert.ok(most<=240,`${c.name} draws ${most} shapes at once`)}
 }
})
test('the same moment always draws the same picture',()=>{for(const c of cases.filter(c=>c.crowded)){const o=play(c),a=forOrder({...o,E,xy}).main,b=forOrder({...o,E,xy}).main;for(const t of [90,300,520,900])assert.deepEqual(draw(a,t).all,draw(b,t).all)}})
test('Host Rupture opens beside its host: nothing is drawn over the chest once it lands',()=>{
 for(const c of cases.filter(c=>c.x.id==='host-rupture'))for(const spores of [1,2,3]){const o=play(c,(s,{unit})=>{unit('rook').spores=spores}),fx=forOrder({...o,E,xy}).main,u=xy(E.entity(o.prev,o.command.targetId).position)
  for(let t=fx.first+10;t<fx.first+330;t+=20)for(const [path] of draw(fx,t).air){const v=path.match(/-?\d+(\.\d+)?/g).map(Number),x=v[0]-u.x,y=v[1]-u.y;assert.ok(Math.abs(x)>9||y<-62||y>-4,`${c.name} ${spores} at ${t-fx.first}: ${x},${y}`)}}
})
test('the board only swaps the mark of the plain trap, and the switch restores today\'s look',()=>{
 assert.match(field({kind:'mine'},'0,1'),/data-trap="0,1"/);for(const kind of ['spore','minePass','mineRoot'])assert.equal(field({kind},'0,1'),'')
 const o=play(cases[0]);use(false);assert.equal(forOrder({...o,E,xy}),null);assert.equal(field({kind:'mine'},'0,1'),'');use(true)
})
test('effects never read card names or printed amounts, and offline installs carry them',()=>{
 const sw=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8')
 for(const f of readdirSync(new URL('../dist/ferry/spells/',import.meta.url))){assert.ok(sw.includes(`"ferry/spells/${f}"`),f);if(f!=='index.js')assert.ok(!/content\.json|\bCA\[|sig_|fac_|Math\.random/.test(readFileSync(new URL('../dist/ferry/spells/'+f,import.meta.url),'utf8')),f)}
})
