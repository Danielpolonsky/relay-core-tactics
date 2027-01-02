// The three opening battles: fair to win, closed where they should be closed,
// identical on every replay, and guided by something that can only point.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as E from '../dist/engine.js'
import {VERSION,BATTLES,createBattle,opened,permits,rivalOrder,plan,practised} from '../dist/onboarding.js'
import {LESSONS,lessonVersion,nextLesson,scripted,createTraining} from '../dist/training.js'

E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))))
const source=name=>fs.readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
const general=(s,t)=>E.general(s,t)
const crew=(s,t)=>E.alive(s,t).filter(u=>!u.isGeneral)
const open=(s,n)=>E.legalActions(s).filter(a=>permits(s,n,a))
const spot=(s,t)=>t.hex||s.units[t.unit]?.position
const same=(a,b)=>!!a&&!!b&&E.dist(a,b)===0

// The real order behind a demonstration, or undefined when nothing legal matches.
function orderFor(s,n,p){
 const {from,to}=p.gesture,all=open(s,n)
 if(p.id==='end')return {type:'end'}
 if(p.id==='general')return all.find(a=>a.type==='general'&&a.targetId===p.pick)
 if(p.id==='cycle'){const o={type:'cycle',cardId:from.card};return permits(s,n,o)?o:undefined}
 if(p.id==='ultimate'){const o={type:'ultimateSignal',targetId:p.pick};return permits(s,n,o)?o:undefined}
 const at=spot(s,to)
 if(from.reserve)return all.find(a=>a.type==='deploy'&&a.unitId===from.reserve&&same(a.hex,at))
 if(from.unit)return to.unit?all.find(a=>a.action==='jab'&&a.actorId===from.unit&&a.targetId===to.unit)
  :all.find(a=>a.action==='step'&&a.actorId===from.unit&&same(a.path.at(-1),at))
 return all.find(a=>a.cardId===from.card&&(!p.actor||a.actorId===p.actor)&&(a.targetId===to.unit||same(a.hex||a.path?.at(-1)||s.units[a.targetId||a.actorId]?.position,at)))
}
function follow(n,seed){
 let {s}=createBattle(n,seed);const events=[],plans=[],start=s.players.S.turnsStarted
 for(let i=0;i<160&&!s.winner;i++){
  let order
  if(s.activeTeam==='S'){
   const p=plan(s,n,events)
   order=orderFor(s,n,p)
   assert.ok(order,`battle ${n} points at an order the rules allow: ${JSON.stringify(p)}`)
   plans.push(p)
  }else order=rivalOrder(s,n)
  s=E.apply(s,order);E.invariants(s);events.push(order)
 }
 return {s,events,plans,turns:s.players.S.turnsStarted-start+1}
}

test('The opening is three battles on script version 4',()=>{
 assert.equal(VERSION,4)
 assert.deepEqual(LESSONS,[1,2,3]);assert.deepEqual(BATTLES,LESSONS)
 assert.deepEqual(LESSONS.map(nextLesson),[2,3,null])
 for(const n of LESSONS){assert.equal(lessonVersion(n),4);assert.ok(scripted[4].includes(n))}
 assert.equal(createTraining(1,5,4).step,null,'there is no scripted step to be stuck on')
 assert.throws(()=>createTraining(4,5,4))
})

test('Battle one starts with two generals, Kiro in reserve and exactly his price',()=>{
 const {s}=createBattle(1,9)
 assert.deepEqual(crew(s,'S'),[]);assert.deepEqual(crew(s,'N'),[])
 assert.equal(general(s,'N').health,1)
 assert.equal(s.players.S.energy,2)
 const deploys=open(s,1).filter(a=>a.type==='deploy')
 assert.ok(deploys.length>1,'more than one tile is a good answer')
 assert.deepEqual([...new Set(deploys.map(a=>a.unitId))],['S:zip'])
 assert.equal(E.apply(s,deploys.at(-1)).players.S.energy,0)
})

test('The enemy generals grow from 1 to 6 to 9 health',()=>{
 assert.deepEqual(BATTLES.map(n=>general(createBattle(n,3).s,'N').health),[1,6,9])
})

test('Tools stay shut until their battle, at the rule and not only on screen',()=>{
 const shut=['general','cycle','ultimateSignal','thaw','construct','evolve','unknown']
 for(const n of [1,2]){const {s}=createBattle(n,4);for(const type of shut)assert.equal(permits(s,n,{type}),false,type+' in battle '+n)}
 const one=createBattle(1,4).s,two=createBattle(2,4).s,three=createBattle(3,4).s
 for(const cardId of one.players.S.hand)assert.equal(permits(one,1,{type:'play',cardId}),false)
 assert.ok(two.players.S.hand.every(cardId=>permits(two,2,{type:'play',cardId})),'every card in the first hand of battle two can be used')
 const pylon=Object.keys(two.cardInstances).find(id=>id.startsWith('S:')&&E.CA[two.cardInstances[id].definitionId].effect.handler==='build')
 if(pylon)assert.equal(permits(two,2,{type:'play',cardId:pylon}),false)
 for(const type of ['general','cycle','ultimateSignal','thaw'])assert.equal(permits(three,3,{type}),true)
 for(const n of BATTLES)for(const type of ['end','concede','basic'])assert.equal(permits(createBattle(n,1).s,n,{type}),true)
 assert.deepEqual([opened(1).cards,opened(2).cards,opened(2).more,opened(3).more],[false,true,false,true])
})

test('Every demonstration is a legal order, and following them wins in a few turns',()=>{
 for(const n of BATTLES)for(const seed of [1,77]){
  const {s,turns,plans}=follow(n,seed)
  assert.equal(s.winner,'S','battle '+n)
  assert.ok(turns>=3&&turns<=6,`battle ${n} took ${turns} turns`)
  if(n===1)assert.deepEqual([...new Set(plans.map(p=>p.id))],['deploy','end','move','attack'])
 }
})

test('Battle two shows a shared card then a personal one, and steps back',()=>{
 const {plans}=follow(2,5)
 assert.deepEqual(plans.slice(0,2).map(p=>p.id),['shared','personal'])
 assert.ok(plans.slice(2).every(p=>!p.guided),'the rest waits until the player is stuck')
})

test('Battle three introduces one tool at a time, each when it can be used',()=>{
 const {plans,s,events}=follow(3,5),taught=plans.filter(p=>p.guided).map(p=>p.id)
 assert.deepEqual(taught,['general','attack','cycle','build','ultimate'])
 const did=practised(s,events)
 for(const tool of ['general','attack','cycle','build','ultimate'])assert.ok(did[tool]>0,tool)
})

test('Ignoring the guide is fine: other legal orders move it on',()=>{
 let {s}=createBattle(1,6);const events=[],act=o=>{s=E.apply(s,o);events.push(o)}
 const shown=plan(s,1,events),other=open(s,1).filter(a=>a.type==='deploy').find(a=>!same(a.hex,shown.gesture.to.hex))
 act(other)
 assert.equal(plan(s,1,events).id,'end','any free tile counts')
 act({type:'end'});while(s.activeTeam==='N')act(rivalOrder(s,1))
 const a=plan(s,1,events);assert.equal(a.id,'move')
 // Ending the turn without moving is allowed and the guide simply tries again.
 act({type:'end'});while(s.activeTeam==='N')act(rivalOrder(s,1))
 assert.equal(plan(s,1,events).id,'move')
})

test('The guide never goes quiet on a player who starts another way',()=>{
 let {s}=createBattle(1,6);const general=open(s,1).find(a=>a.action==='step'&&a.actorId==='S:mechanarch')
 s=E.apply(s,general)
 const p=plan(s,1,[general]);assert.equal(p.id,'end');assert.notEqual(p.say,'energy','one energy is left, so Wick does not say it is gone')
 const kiro=createBattle(1,6).s;Object.assign(kiro.units['S:zip'],{deployments:2,health:0})
 kiro.players.S.energy=4
 assert.ok(open(kiro,1).some(a=>a.type==='deploy'&&a.unitId!=='S:zip'),'a friend steps in once Kiro is out for good')
 assert.equal(plan(kiro,1,[{type:'deploy',unitId:'S:zip'},{type:'end'},{type:'end'}]).id,'deploy')
})

test('The rival is restrained, legal and the same every time',()=>{
 for(const n of BATTLES){
  const a=follow(n,31),b=follow(n,31)
  assert.deepEqual(a.events,b.events)
  let {s}=createBattle(n,31);for(const e of a.events)s=E.apply(s,e)
  assert.deepEqual(s,a.s,'a saved battle replays exactly')
 }
 for(const n of BATTLES){
  let {s}=createBattle(n,8),most=crew(s,'N').length,hits=0
  const start=s.players.S.turnsStarted
  for(let i=0;i<400&&s.players.S.turnsStarted<start+20&&!s.winner;i++){
   const o=s.activeTeam==='S'?{type:'end'}:rivalOrder(s,n)
   if(s.activeTeam==='N'){assert.ok(['basic','deploy','end'].includes(o.type));if(o.action==='jab')hits++;if(o.type==='end'){assert.ok(hits<=(n===3?2:1));hits=0}}
   s=E.apply(s,o);most=Math.max(most,crew(s,'N').length)
  }
  assert.ok(most<=n,`battle ${n} never has more than ${n} rival crew`)
  // Losing is possible, as in any battle, but only after standing still for a long time.
  const idle=s.players.S.turnsStarted-start;assert.ok(!s.winner||idle>=5,`battle ${n} was lost after ${idle} idle turns`)
 }
})

test('Planning never touches the position',()=>{
 for(const n of BATTLES){
  const {s}=createBattle(n,12),before=JSON.stringify(s)
  plan(s,n,[]);rivalOrder(s,n);E.legalActions(s).forEach(a=>permits(s,n,a))
  assert.equal(JSON.stringify(s),before)
 }
})

test('The glove is only a picture: its file has no way to act',()=>{
 const code=source('ferry/tutor.js').replace(/^\s*\/\/.*$/gm,'')
 for(const word of ['dispatchEvent','.click(','new PointerEvent','new MouseEvent','new TouchEvent','.focus(','localStorage','fetch(','legalActions','E.apply','preventDefault','stopPropagation'])assert.ok(!code.includes(word),word)
 // The app hands it a view and a pause button, never a way to give an order.
 assert.match(code,/constructor\(\{pause\}\)/)
 assert.match(source('ferry/tutor.css'),/#tutor\{[^}]*pointer-events:none/)
 assert.match(source('ferry/tutor.css'),/#tutor img\{[^}]*pointer-events:none/)
})

test('Highlights change the thing itself, never an outline around it',()=>{
 const css=source('ferry/tutor.css').replace(/\/\*[\s\S]*?\*\//g,'')
 const lit=css.split('}').filter(r=>/tutor-(lit|wash|tile|sign|bright|fill|face)/.test(r)).join('}')
 assert.ok(lit.length>200)
 assert.doesNotMatch(lit,/outline|box-shadow|drop-shadow|border|stroke:(?!none)/)
})

// What Wick can say, read from the file that draws him.
const spoken=()=>{
 const code=source('ferry/tutor.js'),block=code.slice(code.indexOf('const LINES={'),code.indexOf('const generalOf'))
 return Object.fromEntries([...block.matchAll(/^ (\w+):\{(.*)\},?$/gm)].map(m=>[m[1],m[2].split('html:')[1].replace(/^.*?=>/,'').replace(/\$\{strong\('([^']*)'\)\}/g,'$1').replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g,'X').replace(/<[^>]+>/g,' ').replace(/[`']?$/,'')]))
}
test('Nothing Wick says appears twice, and every line is short',()=>{
 const lines=Object.values(spoken());assert.equal(lines.length,28)
 const seen=new Set()
 for(const said of lines.flatMap(l=>l.split(/(?<=[.!?])\s+/)).map(l=>l.trim().toLowerCase()).filter(Boolean)){assert.ok(!seen.has(said),said);seen.add(said)}
 for(const l of lines)assert.ok(l.trim().split(/\s+/).length<=16,l)
})

test('Every gesture the guide can show comes with its own instruction',()=>{
 const lines=spoken(),met=new Set()
 // Guided play, free play and standing still: nothing is ever shown unexplained.
 const check=(s,n,events)=>{const p=plan(s,n,events);if(!p)return;assert.ok(lines[p.say],n+' '+p.id+' has no words');met.add(p.say);if(p.intro)assert.ok(lines[p.intro],p.intro)
  if(p.id==='deploy')assert.equal(p.glow.length-1,open(s,n).filter(a=>a.type==='deploy'&&a.unitId===p.gesture.from.reserve).length,'every tile that would do is highlighted')
  if(p.say==='energy')assert.equal(s.players.S.energy,0)
  if(p.say==='finish')assert.equal(E.apply(s,orderFor(s,n,p)).winner,'S','it really does win')}
 for(const n of BATTLES)for(const seed of [3,21]){
  let {s}=createBattle(n,seed),random=seed;const events=[]
  for(let i=0;i<80&&!s.winner;i++){
   check(s,n,events);let o
   if(s.activeTeam==='N')o=rivalOrder(s,n)
   else{const all=open(s,n);random=random*16807%2147483647;o=random%4&&all[random%all.length]||{type:'end'}}
   s=E.apply(s,o);events.push(o)
  }
 }
 for(const n of BATTLES)for(const p of follow(n,5).plans){assert.ok(lines[p.say],p.id);met.add(p.say)}
 for(const id of ['deploy','energy','move','attack','shared','personal','general','boosted','cycle','build','ultimate','finish'])assert.ok(met.has(id),id)
 // The steps inside an order have words as well.
 for(const id of ['user','target','friend','swap','mark','announce'])assert.ok(lines[id],id)
 const code=source('ferry/tutor.js');for(const m of code.matchAll(/return '(\w+)'/g))assert.ok(lines[m[1]],m[1])
})
