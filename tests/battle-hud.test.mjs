import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as E from '../dist/engine.js'
E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url),'utf8')))
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')

// Just enough page for the two modules: holders with real class lists.
const holder=(actor,...classes)=>{const set=new Set(classes);return {dataset:{actor},set,classList:{contains:c=>set.has(c),add:c=>set.add(c),remove:c=>set.delete(c),toggle:(c,on)=>on?set.add(c):set.delete(c)}}}
let holders=[]
const node=()=>({style:{},getAttribute:()=>null,dataset:{},children:[],classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},append(){},remove(){},animate(){},querySelector:()=>node(),querySelectorAll:()=>[]})
const layer={children:[],set innerHTML(_){}},board={...node(),viewBox:{baseVal:{x:0,y:0,width:539,height:825}},querySelector:q=>q==='#tiles'?layer:{...node(),set innerHTML(_){}},getAttribute:()=>null,getBoundingClientRect:()=>({width:390,height:600}),closest:()=>null}
board.style={setProperty(){},getPropertyValue:()=>''}
globalThis.document={body:{classList:{contains:c=>c==='ferry-ui'}},createElementNS:()=>node(),querySelector:()=>null,
 getElementById:id=>id==='board'?board:id==='effects'?node():null,
 querySelectorAll:q=>q==='#ff-readings>[data-actor]'?holders:q==='#ff-readings>.cx-quiet'?holders.filter(h=>h.set.has('cx-quiet')):[]}
globalThis.ResizeObserver=class{observe(){}};globalThis.matchMedia=()=>({matches:false})
const Field=await import('../dist/ferry/field.js'),Combat=await import('../dist/ferry/combat.js')

function duel(){
 const s=E.createMatch({objective:'assault',mode:'local'}),actor=E.alive(s,'S').find(u=>u.characterId==='ram'),foe=E.alive(s,'N').find(u=>!u.isGeneral)
 s.players.S.energy=6;actor.position={q:0,r:0};foe.position={q:1,r:0};foe.shield=0
 const orders=()=>E.legalActions(s,{mode:'jab',actorId:actor.id}).filter(a=>a.targetId===foe.id)
 return {s,actor,foe,orders,read:(more={})=>Field.outcome({E,state:s,orders:orders(),target:foe,...more})}
}
test('a forecast is exactly what the engine will do, and changes nothing',()=>{
 const {s,foe,orders,read}=duel(),before=JSON.stringify(s);assert(orders().length)
 const row=read(),after=E.apply(s,orders()[0]).units[foe.id]
 assert.equal(row.to.hp,after.position?after.health:0);assert.equal(row.ko,!after.position);assert.equal(row.from.hp,foe.health)
 assert.equal(JSON.stringify(s),before)
})
test('shield falls before health, a knockout reads KO and a fallen building reads 0',()=>{
 const {foe,read}=duel(),text=r=>Field.forecastInk(r,true,()=>'').art.match(/>([^<>]+)<\/text>/g).map(t=>t.slice(1,-7))
 foe.shield=1;const guarded=read();assert.equal(guarded.from.shield,1);assert.equal(guarded.to.shield,0)
 foe.shield=0;foe.health=1;const last=read();assert(last.ko);assert.deepEqual(text(last),['1','KO'])
 assert.deepEqual(text({...last,building:true}),['1','0'])
})
test('orders that still need a choice have no forecast',()=>{
 const {foe,orders,read}=duel()
 assert.equal(read({orders:[]}),null);assert.equal(read({orders:orders().map(a=>({...a,hexes:[]}))}),null)
 assert.equal(read({skip:()=>true}),null);assert.equal(read({target:{...foe,position:null}}),null)
 assert.equal(read({orders:[{type:'basic',action:'jab',actorId:'nobody'}]}),null,'a refused order')
})
test('the plate finds a spot off every face, inside the board, at phone sizes and in a crush',()=>{
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647
 const xy=p=>({x:370+Math.sqrt(3)*44*(p.q+p.r/2),y:350+66*Math.sin(Math.PI/3)*p.r}),wide=539.3
 const covers=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
 let tried=0,far=0,melee=0
 for(const map of E.C.maps){
  const cells=E.cells(E.createMatch({objective:'assault',mode:'local',mapId:map.id})).filter(p=>!map.blocked.some(b=>E.eq(b,p)))
  for(let run=0;run<60;run++){
   // Ten bodies packed around one hex: a full match at its most crowded.
   const heart=cells[Math.floor(random()*cells.length)],near=[...cells].sort((a,b)=>E.dist(a,heart)-E.dist(b,heart)||random()-.5).slice(0,run%2?10:6)
   const figures=near.map((p,i)=>({id:'u'+i,...xy(p),big:(i>7?1.15:1)*[1,.89,.81][Math.min(2,near.filter(q=>E.dist(p,q)===1).length)],building:i===5}))
   const marks=figures.map((f,i)=>({id:f.id,cx:f.x+(i%2?26:-26),cy:f.y+10,rx:15,ry:16}))
   for(const size of [1,1.2,1.43])for(const w of [46,68,78]){
    const at=run%near.length,target=figures[at],actor=figures[(at+1)%near.length],bounds=[370-wide/2+4,-153,370+wide/2-4,664]
    const spot=Field.placeForecast({target,actor,figures,marks,w,rise:18,size,sy:1,bounds});tried++;if(near.length<10&&size<1.3&&w<78){melee++;far+=Math.hypot(spot?.dx,spot?.dy)>140}
    const where=JSON.stringify([map.id,heart,size,w,spot])
    assert(spot,where);assert.equal(spot.faces,0,where)
    assert(spot.box[0]>=bounds[0]&&spot.box[1]>=bounds[1]&&spot.box[2]<=bounds[2]&&spot.box[3]<=bounds[3],where)
    const own=marks[at];assert.equal(covers(spot.box,[own.cx-own.rx,own.cy-own.ry,own.cx+own.rx,own.cy+own.ry]),0,'real health stays readable '+where)
   }
  }
 }
 assert(tried>1000);assert(far/melee<.2,'in a normal melee the plate stays by its target: '+far+' of '+melee)
})
test('in open water the plate sits straight above, and a dragged card is given room',()=>{
 const target={id:'a',x:0,y:0,big:1},open={target,figures:[target],w:68,bounds:[-300,-300,300,300]}
 const spot=Field.placeForecast(open);assert.deepEqual([spot.dx,spot.dy],[0,-84])
 const beside=Field.placeForecast({...open,avoid:[[-64,-160,64,0]]});assert(beside.box[0]>=64||beside.box[2]<=-64||beside.box[1]>=0||beside.box[3]<=-160,JSON.stringify(beside))
})
test('a hit involves its striker, everyone struck and anyone whose marks change',()=>{
 const ids=e=>e&&[...e].sort()
 assert.deepEqual(ids(Combat.involved([{type:'damage',unitId:'N:a',sourceId:'S:x',amount:3},{type:'damage',unitId:'N:b',sourceId:'S:x',amount:1},{type:'chill',unitId:'N:c'},{type:'move',unitId:'S:y'}])),['N:a','N:b','N:c','S:x'])
 assert.equal(Combat.involved([{type:'move',unitId:'S:x'}]),null);assert.equal(Combat.involved([{type:'damage',unitId:'N:a',sourceId:'S:x',amount:0}]),null)
})
const blow=[{type:'damage',unitId:'N:stalker',sourceId:'S:ram',amount:3}],quiet=()=>holders.filter(h=>h.set.has('cx-quiet')).map(h=>h.dataset.actor)
const cast=()=>{holders=[holder('unit-S:ram'),holder('unit-N:stalker'),holder('unit-N:carapace'),holder('unit-S:g','ff-general'),holder('unit-N:g','ff-general'),holder('building-B1')]}
test('without motion, uninvolved marks step back only while the number shows',t=>{
 t.mock.timers.enable({apis:['setTimeout']});cast();Combat.reset()
 Combat.tally(blow,()=>null);assert.deepEqual(quiet(),['unit-N:carapace','building-B1'])
 t.mock.timers.tick(899);assert.equal(quiet().length,2);t.mock.timers.tick(1);assert.deepEqual(quiet(),[])
})
test('remove hit numbers before the first neighbouring badge returns, even on the same timer tick',t=>{
 t.mock.timers.enable({apis:['setTimeout']});cast();Combat.reset()
 const visible=new Set(),restore=holders[2].classList.remove,order=[]
 t.mock.method(document,'getElementById',id=>id==='effects'?{...node(),append:n=>visible.add(n)}:null)
 t.mock.method(document,'createElementNS',()=>{
  const n=node();n.remove=()=>visible.delete(n);return n
 })
 holders[2].classList.remove=c=>{if(c==='cx-quiet')order.push(visible.size);restore(c)}
 Combat.tally(blow,()=>({x:100,y:120}))
 t.mock.timers.tick(899);assert.equal(visible.size,1);assert.equal(quiet().length,2)
 t.mock.timers.tick(1);assert.deepEqual(order,[0]);assert.equal(visible.size,0)
})
test('interruption, replay steps and reset restore every mark, and a late cue cannot hide them again',t=>{
 t.mock.timers.enable({apis:['setTimeout']});cast();Combat.reset()
 for(const keep of [true,false]){Combat.tally(blow,()=>null);assert.equal(quiet().length,2);Combat.reset(keep);assert.deepEqual(quiet(),[])}
 Combat.tally(blow,()=>null,200);Combat.reset(true);t.mock.timers.tick(5000);assert.deepEqual(quiet(),[])
 // A second blow moves the spotlight and restarts the clock.
 Combat.tally(blow,()=>null);t.mock.timers.tick(600);Combat.tally([{...blow[0],unitId:'N:carapace'}],()=>null)
 assert.deepEqual(quiet(),['unit-N:stalker','building-B1']);t.mock.timers.tick(600);assert.equal(quiet().length,2);t.mock.timers.tick(300);assert.deepEqual(quiet(),[])
 Combat.tally([{type:'heal',unitId:'S:ram',amount:2}],()=>null);assert.deepEqual(quiet(),[],'a heal alone hides nobody')
})
test('only the real Narrows darkens its available wash, and every other fill still wins',()=>{
 const draw=(mapId,boardTest)=>{Field.draw({state:{mapId,boardTest},cells:[],map:{blocked:[]},xy:()=>({x:0,y:0}),viewTeam:'S',homeOf:()=>null,assault:true});return [board.dataset.map,board.dataset.field]}
 assert.deepEqual(draw('narrows'),['narrows','1']);assert.deepEqual(draw('narrows',true),['narrows','0'],'the map, not the landscape');assert.deepEqual(draw('atrium'),['atrium','0'])
 const css=read('ferry/field.css'),at=css.indexOf('#board:where([data-map=narrows]) #tiles .hex-wrap:is([data-signal=aqua],.available,.ff-drop) .ff-cell{fill:#5f9c93;fill-opacity:.46}')
 assert(at>0);assert.equal(css.split('#5f9c93').length,2)
 assert(css.indexOf('fill:#f1fff8;fill-opacity:.34')<at)
 for(const later of ['[data-signal=coral] .ff-cell{','.origin,.ff-over) .ff-cell{fill','.ff-focus .ff-cell{fill','[data-walk=plan]','[data-walk=trail]'])assert(css.lastIndexOf(later)>at,later)
})
