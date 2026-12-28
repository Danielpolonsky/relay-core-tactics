// What a hit cost, who struck and who was meant: read by the player, never by
// the engine. The numbers use the real engine; the cues use a tiny SVG surface.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
import * as Combat from '../dist/ferry/combat.js'
import {build} from './ferry-crew-scenes.mjs'
const xy=p=>({x:100+p.q*76+p.r*38,y:100+p.r*57})

// Nodes remember their parts, animations finish when the clock says so.
function stage(t,motion){
 t.after(()=>globalThis.document&&Combat.reset())
 const all=[],ids=new Map(),timed=[]
 const node=(tag='g')=>{
  const n={tag,children:[],attrs:{},style:{setProperty(){}},dataset:{},listed:new Set(),isConnected:true,
   setAttribute(k,v){n.attrs[k]=v},getAttribute:k=>n.attrs[k]??null,append(...c){for(const x of c){x.parentNode=n;n.children.push(x)}},before(x){n.parentNode?.append(x)},after(x){n.parentNode?.append(x)},
   remove(){n.gone=true;const l=n.parentNode?.children;if(l?.includes(n))l.splice(l.indexOf(n),1)},querySelector:()=>null,querySelectorAll:()=>[],closest:()=>null,
   animate(frames,o){const a={frames,o,end:(o.delay||0)+(o.duration||0),pause(){},cancel(){a.off=true;a.no?.()}};a.finished=new Promise((yes,no)=>{a.yes=yes;a.no=no});a.finished.catch(()=>{});timed.push(a);n.plays=(n.plays||[]).concat(a);if(!motion)assert.fail('nothing may move with reduced motion');return a}}
  n.classList={add:c=>n.listed.add(c),remove:c=>n.listed.delete(c),toggle:(c,on)=>on?n.listed.add(c):n.listed.delete(c),contains:c=>n.listed.has(c)||(n.attrs.class||'').split(' ').includes(c)}
  Object.defineProperty(n,'firstElementChild',{get:()=>n.children[0]});all.push(n);return n
 }
 const board=node(),route=node(),effects=node();board.append(route);board.querySelector=q=>q==='#route'?route:q==='#tokens'?route:null
 ids.set('board',board);ids.set('effects',effects)
 const body={classList:{contains:c=>c==='ferry-ui'||c==='reduced-motion'&&!motion}}
 const doc={body,timeline:{currentTime:0},getElementById:id=>ids.get(id)||all.find(n=>n.attrs.id===id&&!n.gone)||null,querySelectorAll:()=>[],createElementNS:(_,tag)=>node(tag)}
 for(const [k,v] of Object.entries({document:doc,requestAnimationFrame:f=>f(),matchMedia:()=>({matches:!motion})})){
  const old=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k])
 }
 // Let every cue up to `ms` fire, in order.
 const run=async ms=>{for(const a of timed.filter(a=>!a.off&&!a.done&&a.end<=ms).sort((a,b)=>a.end-b.end)){a.done=true;a.yes(a);await null;await null}await null}
 return {all,effects,run,unit(id,rival){const n=node();n.id='unit-'+id;if(rival)n.listed.add('rival');ids.set('unit-'+id,n);return n},numbers:()=>effects.children.map(n=>[n.textContent,n.attrs.class]),
  cues:name=>all.filter(n=>n.listed.has(name)).map(n=>({at:n.attrs.transform.match(/-?[\d.]+/g).slice(0,2).map(Number),start:n.children[0].plays[0].o.delay,length:n.children[0].plays[0].o.duration,easing:n.children[0].plays[0].o.easing}))}
}
const spot=(id,s)=>{const p=xy(s.units[id].position);return [p.x,p.y]}
function perform(t,m,intent=false,extra={}){
 const s=stage(t,true);for(const u of [...E.units(m.initial)])if(u.position&&m.state.units[u.id]?.position)s.unit(u.id,u.team==='N')
 const c=m.commands[0],targets=[m.initial.units[c.targetId]?.position].filter(Boolean)
 const end=Combat.play({command:c,prev:m.initial,next:m.state,plan:{uid:c.actorId,targets,move:{style:'strike'}},intent,E,xy,faction:id=>E.CH[id]?.faction,drawActor(){},...extra})
 return {...s,end}
}
const armor={us:[['drift',0,0]],them:[['bastion',0,-1]],basic:'jab'}
const shielded=(id,shield)=>({us:[['ram',0,0]],them:[[id,0,-1,{shield}]],basic:'jab'})
const counter={us:[['patch',0,1],['rook',1,1]],them:[['thorn',0,0],['vesper',-1,0]],basic:'jab'}

test('a cost is split into heart and shield, and a stopped hit is named',()=>{
 const hit=(amount,absorbed=0)=>Combat.costs({type:'damage',amount,absorbed})
 assert.deepEqual(hit(3),[['−3','damage']])
 assert.deepEqual(hit(3,2),[['−1','damage'],['−2','shield']])
 assert.deepEqual(hit(2,2),[['−2','shield']])
 assert.deepEqual(hit(0),[['Blocked','blocked']])
 assert.deepEqual(Combat.costs({type:'heal',amount:2}),[['+2','heal']])
 assert.deepEqual(Combat.costs({type:'shield',amount:0}),[])
})
for(const motion of [true,false])test('red equals the health lost and blue the shield lost, '+(motion?'moving':'still'),async t=>{
 for(const [name,scene] of Object.entries({armor,plain:shielded('hazel',0),part:shielded('hazel',1),full:shielded('hazel',3)})){
  const m=build(scene),s=stage(t,motion),c=m.commands[0],a=m.initial.units[c.targetId],b=m.state.units[c.targetId]
  let end=0;if(motion)end=Combat.play({command:c,prev:m.initial,next:m.state,plan:null,E,xy,faction:id=>E.CH[id]?.faction});else Combat.tally(m.state.events,e=>xy(e.position))
  await s.run(end)
  const sum=k=>s.numbers().filter(([,c])=>c==='cx-num '+k).reduce((n,[v])=>n-Number(v.replace('−','-')),0)
  assert.equal(sum('damage'),a.health-b.health,name);assert.equal(sum('shield'),a.shield-b.shield,name)
  assert.equal(s.numbers().some(([v])=>v==='Blocked'),name==='armor',name)
  Combat.reset()
 }
})
test('one blow stopped among several does not claim the others were',t=>{
 const s=stage(t,false),e=(unitId,amount)=>({type:'damage',unitId,sourceId:'S:x',amount,position:{q:unitId==='N:a'?0:2,r:0}})
 Combat.tally([e('N:a',0),e('N:a',2),e('N:b',0),e('N:b',0)],e=>xy(e.position))
 assert.deepEqual(s.numbers().map(n=>n[0]),['−2','Blocked'])
})
test('a counterattack is announced at its own origin after the first blow has landed',async t=>{
 const m=build(counter),hits=m.state.events.filter(e=>e.type==='damage'),before=structuredClone([m.initial,m.state])
 assert.deepEqual(hits.map(e=>e.sourceId),[m.commands[0].actorId,m.commands[0].targetId],'a real retaliation')
 const s=perform(t,m),first=Combat.TIME.wind+Combat.TIME.strike
 const [from]=s.cues('cx-origin'),[to]=s.cues('cx-aim')
 assert.deepEqual([from.at[0],from.at[1]-9],spot(hits[1].sourceId,m.initial));assert.deepEqual([to.at[0],to.at[1]-8],spot(hits[1].unitId,m.initial))
 assert.equal(s.cues('cx-origin').length,1,'your own blow needs no announcement')
 assert(from.start>=first+Combat.TIME.answer,'the first blow is over: '+from.start);assert(to.start>=from.start)
 assert(to.start+to.length-70<=s.end+1&&to.start+to.length>s.end,'the target cue lets go on contact')
 assert.deepEqual([from.easing,to.easing],['linear','linear'],'a curve over the whole cue would let go early')
 assert.deepEqual([m.initial,m.state],before,'presentation only')
 await s.run(from.start);assert.equal(s.numbers().length,1);await s.run(s.end);assert.equal(s.numbers().length,2)
})
test('a rival blow and a rival ability both show who and whom before they land',t=>{
 const blow=build(counter),turned={...blow,commands:blow.commands}
 const a=perform(t,turned,true);assert(a.cues('cx-origin')[0].start<a.cues('cx-aim')[0].start+1);assert(a.cues('cx-aim')[0].start<a.end-Combat.TIME.wind)
 Combat.reset()
 const m=build('repair'),c=m.commands[0],s=stage(t,true)
 for(const u of E.units(m.initial))if(u.position)s.unit(u.id,true)
 const end=Combat.play({command:c,prev:m.initial,next:m.state,plan:{uid:c.actorId,targets:[m.initial.units[c.targetId].position],move:{style:'aid'}},E,xy,faction:id=>E.CH[id]?.faction})
 const [who]=s.cues('cx-origin'),[whom]=s.cues('cx-aim')
 assert.deepEqual([who.at[0],who.at[1]-9],spot(c.actorId,m.initial));assert.deepEqual([whom.at[0],whom.at[1]-8],spot(c.targetId,m.initial));assert(end>=Combat.TIME.intent)
})
test('stopping an order part way leaves no cue and no number behind',async t=>{
 const s=perform(t,build(counter),true);await s.run(400);Combat.reset()
 for(const n of s.all.filter(n=>n.listed.has('cx-origin')||n.listed.has('cx-aim')))assert(n.gone)
 await s.run(9000);assert.equal(s.numbers().length+s.all.filter(n=>/cx-num/.test(n.attrs.class)&&!n.gone).length,0)
})
test('cues take no taps and stay off the board layers that do',()=>{
 const src=readFileSync(new URL('../dist/ferry/combat.js',import.meta.url),'utf8')
 assert.match(src,/#cx-ink\) \*\{pointer-events:none!important\}/)
 assert.doesNotMatch(src.slice(src.indexOf('function origin('),src.indexOf('const SHOTS=')),/#tiles|#tokens|addEventListener|setTimeout/)
})
test('one swing through two crew marks both, then lands on each in turn',async t=>{
 const m=build(counter),[a,b]=['N:thorn','N:vesper'],hit=id=>({type:'damage',unitId:id,sourceId:'S:patch',amount:1,absorbed:0,position:m.initial.units[id].position})
 // The engine's own board, with a second victim added to the record of the blow.
 // Both stand beside the striker, so this is a sweep and not a throw.
 const near=structuredClone(m.initial);near.units[b].position={q:1,r:0};const next=structuredClone(near);next.events=[hit(a),{...hit(b),position:{q:1,r:0}}]
 const s=perform(t,{...m,initial:near,state:next}),aims=s.cues('cx-aim'),first=Combat.TIME.wind+Combat.TIME.strike
 assert.equal(aims.length,2);assert.equal(s.end,first+Combat.TIME.spread);assert.deepEqual(aims.map(c=>c.start+c.length-70),[first,first+Combat.TIME.spread])
 await s.run(first);assert.equal(s.numbers().length,1);await s.run(s.end);assert.equal(s.numbers().length,2)
})
