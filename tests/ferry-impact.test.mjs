// What the moment of contact says: a wound, a shield, a knockout or the end.
// The orders are the real engine's; the crew only write down what they are told.
import test from 'node:test'
import assert from 'node:assert/strict'
import content from '../dist/content.json' with {type:'json'}
import legacy from './legacy-content.mjs'
import * as E from '../dist/engine.js'
import * as Combat from '../dist/ferry/combat.js'
import {cast} from '../dist/ferry/crew/roster.js'
import {build} from './ferry-crew-scenes.mjs'
// The browser's path type, which Node does not have.
globalThis.Path2D??=class{}
const {Fx}=await import('../dist/ferry/crew/fx.js'),{fallRate,on}=await import('../dist/ferry/crew/live.js')
const xy=p=>({x:100+p.q*76+p.r*38,y:100+p.r*57})
const jab=(them,us=[['ram',0,0]])=>({us,them,basic:'jab'})

function board(t,motion=true){
 t.after(()=>motion&&Combat.reset())
 const all=[],ids=new Map()
 const node=()=>{
  const n={children:[],attrs:{},style:{setProperty(){}},dataset:{},isConnected:true,classList:{add(){},remove(){},toggle(){},contains:()=>false},
   setAttribute(k,v){n.attrs[k]=v},getAttribute:k=>n.attrs[k]??null,removeAttribute(k){delete n.attrs[k]},append(...c){for(const x of c){x.parentNode=n;n.children.push(x)}},before(){},after(){},remove(){},cloneNode:()=>node(),querySelector:()=>null,querySelectorAll:()=>[],closest:()=>null,
   animate(){return {pause(){},cancel(){},finished:new Promise(()=>{})}}}
  Object.defineProperty(n,'firstElementChild',{get:()=>n.children[0]});all.push(n);return n
 }
 ids.set('board',node());ids.set('effects',node())
 const classes=motion?['ferry-ui']:['ferry-ui','reduced-motion']
 const doc={body:{classList:{contains:c=>classes.includes(c)}},timeline:{currentTime:0},getElementById:id=>ids.get(id)||null,querySelectorAll:()=>[],createElementNS:node,addEventListener(){}}
 for(const [k,v] of Object.entries({document:doc,requestAnimationFrame:()=>0,matchMedia:()=>({matches:!motion}),setTimeout:()=>0})){
  const old=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k])
 }
}
function told(t,m){
 if(!globalThis.document)board(t)
 const hits=[],marks=[],before=structuredClone([m.initial,m.state])
 const crew=new Proxy({on:()=>true,has:()=>false,summon:()=>false,hit:(uid,at,when,dir,o)=>hits.push({at,when,...o}),mark:(type,at,when)=>{marks.push(type);return true}},{get:(o,k)=>o[k]||(()=>0)})
 const end=Combat.play({command:m.commands[0],prev:m.initial,next:m.state,plan:null,E,xy,faction:id=>E.CH[id]?.faction,drawActor(){},crew})
 assert.deepEqual([m.initial,m.state],before,'presentation only')
 return {hits,marks,end,first:hits[0]}
}
const ending=(m,id)=>{const next=structuredClone(m.state);next.phase='ended';next.winner='S';if(id)next.events.find(e=>e.type==='ko').unitId=id;return {...m,state:next}}

test('a plain hit is sized by the health it cost',t=>{
 const {first,marks}=told(t,build(jab([['hazel',0,-1,{shield:0}]])))
 assert.equal(first.fells,'');assert(!first.caught&&!first.held&&!first.spent);assert(!marks.includes('shield'))
 assert([1,1.2,1.4].includes(first.power))
})
test('a shield that holds never shows the shield-gained emblem',t=>{
 const {first,marks}=told(t,build(jab([['hazel',0,-1,{shield:3}]],[['hook',0,0]])))
 assert(first.held&&first.caught&&!first.broken&&!first.fells);assert(!marks.includes('shield'))
})
test('a broken shield tells a stopped blow from one that got through',t=>{
 const m=build(jab([['hazel',0,-1,{shield:1}]])),hit=m.state.events.find(e=>e.type==='damage')
 const through=told(t,m).first
 assert(through.broken&&through.caught);assert.equal(!!through.spent,hit.amount===hit.absorbed)
 Combat.reset()
 const exact=build(jab([['hazel',0,-1,{shield:hit.amount}]])),spent=told(t,exact).first
 assert(spent.broken&&spent.spent,'the last of the shield, and no health');assert.equal(spent.fells,'')
})
test('only the blow that fells is a knockout, and only the one that settles the match is final',t=>{
 const m=build('ko'),timing=told(t,m);assert.equal(timing.first.fells,'ko')
 Combat.reset();const last=told(t,ending(m));assert.equal(last.first.fells,'final','the last crew member standing')
 assert.equal(last.end,timing.end,'the next order is let in at the same moment')
 // A swing that takes a crew member with the general: only the general's fall is final.
 Combat.reset();const both=ending(m),general=E.units(both.initial).find(u=>u.isGeneral&&u.team==='N')
 both.state.events.push({type:'ko',unitId:general.id});assert.equal(told(t,both).first.fells,'ko')
 // An earlier blow on the same target is a wound, not a knockout.
 Combat.reset();const twice=structuredClone(m.state),i=twice.events.findIndex(e=>e.type==='damage');twice.events.splice(i,0,{...twice.events[i],sourceId:'S:other'})
 assert.deepEqual(told(t,{...m,state:twice}).hits.map(h=>h.fells),['','ko'])
})
test('holding a knockout never makes a figure, or the general, leave later',()=>{
 for(const c of [...E.C.characters,...E.C.generals]){
  const length=cast(c.id).clips.die.length
  for(const pace of [.34,.55,1])for(const hold of [.165,.21]){
   const rate=1.12/Math.max(.55,pace),quick=fallRate(length,rate,hold)
   assert(hold+length/quick<=.075+length/rate+1e-9,c.id);assert(quick>0&&quick/rate<(pace===1?1.15:1.45),c.id+' would fall too fast')
  }
 }
 assert.equal(fallRate(2,1.12),1.12);assert.equal(fallRate(2,1.12,.06),1.12)
})
test('the stopped-blow mark draws finite shapes and cleans up after itself',()=>{
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
  const fx=new Fx();fx.guard(10,20,dx,dy);assert.equal(fx.list.length,2);let drawn=0
  const c=new Proxy({},{get:(o,k)=>o[k]??((...a)=>{drawn++;for(const v of a)if(typeof v==='number')assert(Number.isFinite(v))}),set:(o,k,v)=>{if(k==='globalAlpha')assert(v>=0&&v<=1);o[k]=v;return true}})
  for(let i=0;i<60;i++){fx.draw(c,'over');fx.update(1/60)}
  assert(drawn>0);assert.equal(fx.list.length+fx.bits.length,0)
 }
})
test('reduced motion hands the crew nothing to perform',async t=>{
 board(t,false);assert.equal(on(),false)
 const src=(await import('node:fs')).readFileSync(new URL('../dist/app.js',import.meta.url),'utf8'),body=src.slice(src.indexOf('function animateCommand('))
 assert(body.indexOf("'reduced-motion'")<body.indexOf('ferryOrder('),'still pictures return before any choreography')
})
// The current crew families, on their own content and their own bodies.
test('a mixed family order tells the same endings',t=>{
 board(t);t.after(()=>E.configure(structuredClone(legacy)));E.configure(content)
 const deck=(...characters)=>E.completeDeck({characters})
 const staged=(foe,more)=>{
  const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',south:deck('fresnel','zip','cairn','breakwater'),north:deck('coil','spark','volt','ohm'),firstTeam:'S',seed:11,difficulty:'easy'})
  assert.equal(s.familyVersion,1);const them=foe==='general'?E.general(s,'N'):s.units['N:'+foe]
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6
  if(foe!=='general')them.position={q:0,r:0}
  const {q,r}=them.position;Object.assign(them,{deployments:1,health:E.CH[them.characterId].maxHealth,...more})
  Object.assign(s.units['S:zip'],{position:{q,r:r+1},deployments:1,health:E.CH.zip.maxHealth});E.invariants(s)
  const jab=E.legalActions(s).find(a=>a.type==='basic'&&a.action==='jab'&&a.actorId==='S:zip'&&a.targetId===them.id);assert(jab,foe+' can be struck')
  Combat.reset();const m={initial:s,commands:[jab],state:E.apply(s,jab)};return {...told(t,m),state:m.state}
 }
 const plain=staged('coil',{shield:0}).first;assert(!plain.held&&!plain.caught&&!plain.fells)
 const holds=staged('coil',{shield:3});assert(holds.first.held&&holds.first.caught&&!holds.first.broken);assert(!holds.marks.includes('shield'))
 const cost=staged('coil',{shield:0}).state.events.find(e=>e.type==='damage').amount
 const breaks=staged('coil',{shield:cost}).first;assert(breaks.broken&&breaks.spent&&!breaks.fells)
 assert.equal(staged('coil',{shield:0,health:1}).first.fells,'ko')
 const last=staged('general',{shield:0,health:1});assert.equal(last.state.phase,'ended');assert.equal(last.first.fells,'final')
})
test('every family body keeps still while held, then leaves no later than before',async t=>{
 const was=globalThis.document;let boxes=[];t.after(()=>{globalThis.document=was})
 globalThis.document={body:{append(){}},createElementNS:()=>({setAttribute(){},style:{},isConnected:true,replaceChildren(){},get children(){return boxes},set innerHTML(h){boxes=Array.from({length:h.split('<g>').length-1},()=>({getBBox:()=>({x:20,y:10,width:60,height:80})}))}})}
 const {sheet}=await import('../dist/ferry/crew/cast.js'),{Puppet}=await import('../dist/ferry/crew/puppet.js'),{familyFigure}=await import('../dist/ferry/crew/families.js')
 const drawn=E.C.characters.map(c=>c.id).filter(id=>familyFigure(id,true,false));assert.equal(drawn.length,90)
 for(const id of drawn){
  const views=sheet(id,1).views,lib=cast(id),length=lib.clips.die.length,rate=1.12/.55
  const ready=()=>{const p=new Puppet(id,views,lib,{home:'front',seed:3});p.scale=.252;p.idling=false;for(let i=0;i<20;i++)p.update(1/60);return p}
  const moved=(p,b)=>{let m=0;for(let i=0;i<p.rig.count*2;i++){assert(Number.isFinite(p.buffer[i]),id);m=Math.max(m,Math.abs(p.buffer[i]-b[i]))}return m*p.scale}
  // Half the figure moves less than this. Tips of cloth creep further, as they always have.
  const body=(p,b)=>Array.from({length:p.rig.count},(_,i)=>Math.hypot(p.buffer[2*i]-b[2*i],p.buffer[2*i+1]-b[2*i+1])).sort((x,y)=>x-y)[p.rig.count>>1]*p.scale
  const leave=(hold,fall)=>{const p=ready();p.play('hit');p.stop=hold;let t=0;for(;t<.0083;t+=1/120)p.update(1/120);p.play('die',{hold:true,rate:fall});const b=p.buffer.slice();let still=0;for(;p.at<length+.7&&t<4;t+=1/120){p.update(1/120);if(p.stop>0)still=body(p,b)}moved(p,b);return {t,still}}
  const now=leave(.075,rate),ko=leave(.21,fallRate(length,rate,.21))
  assert(ko.t<=now.t+1/120+1e-9,`${id} leaves at ${ko.t}, not ${now.t}`);assert(ko.still<4,`${id} drifts ${ko.still} while held`)
  // Bracing must read on a body whose arms and shield are one piece.
  const p=ready(),b=p.buffer.slice();p.play('guard',{aim:[1,0],rate:1.5});let brace=0;for(let i=0;i<40&&p.clip;i++){p.update(1/60);brace=Math.max(brace,moved(p,b)+Math.hypot(...p.along())*p.scale)}
  assert(brace>2,id+' does not visibly brace')
 }
})
