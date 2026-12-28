import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
const root=import.meta.dirname+'/../'
const E=await import(root+'dist/engine.js'),X=await import(root+'dist/extras.js'),{build}=await import(root+'tests/ferry-crew-scenes.mjs'),{costs}=await import(root+'dist/ferry/combat.js')
let src=readFileSync(root+'dist/app.js','utf8')
function part(a,b){let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const app=(ctx,body)=>new Function(...Object.keys(ctx),body)(...Object.values(ctx))
const create=o=>E.createMatch({deploymentMode:'paid',objective:'assault',seed:81,...o})
test('alternating turns, caps, rewind and cursor isolation',()=>{
 let wrong=0,total=0
 for(const objective of ['assault','heist'])for(const firstTeam of ['N','S']){
  const initial=create({objective,firstTeam}),states=[initial]
  while(states.at(-1).phase!=='ended')states.push(E.apply(states.at(-1),{type:'end'}))
  const commands=states.at(-1).history,n=commands.length,seek=X.replayCursor(E,initial,commands)
  assert.equal(n,objective==='assault'?64:48)
  const what=app({E,replay:{initial,commands}},'let state;'+part('function replayWhat(','function renderReplayBar(')+'return (s,a)=>{state=s;replay.index=s.history.length;return replayWhat(a)}')
  for(const i of [...states.keys(),...states.keys()].reverse()){
   const s=seek(i);assert.deepEqual(s,states[i])
   if(i){total++;const expected=states[i-1].activeTeam==='N'?'North':'South';if(what(s,commands[i-1])!==expected+' ends the turn')wrong++}
   s.history.push({type:'dummy'})
  }
 }
 assert.equal(total,448);assert.equal(wrong,0)
})
for(const hurt of [false,true])test('Link Line at '+(hurt?'one HP below max':'full health'),()=>{
 const {initial,commands}=build({us:[['loom',0,1],['coil',1,1,{shield:1}]],them:[['hazel',0,-1]],card:'sig_link_line'})
 if(hurt)initial.units['S:coil'].health--
 const played=E.apply(initial,commands[0]),state=E.apply(played,{type:'concede'})
 const story=X.matchStory(E,initial,state.history)
 const html=app({E,X,state,initial,CH:E.CH,Field:{crewPortrait:()=>''},esc:String,recordHTML:()=>''},part('const resultRow=','function recordHTML(')+'return storyHTML(null)')
 const delta=['S:coil','S:loom'].reduce((n,k)=>n+played.units[k].health-initial.units[k].health,0)
 const labels=played.events.filter(e=>e.type==='heal').flatMap(costs)
 if(hurt)assert.match(html,/1<\/var> healed/)
 assert.equal(delta,+hurt);assert.equal(story.teams.S.healing,delta);assert.equal(labels.length,delta);assert.equal(story.mvp.S,hurt?'S:loom':null)
})
test('journal records first action cycle without exposing card',()=>{
 const initial=create({mode:'local',firstTeam:'N'}),state=E.apply(initial,{type:'cycle',cardId:initial.players.N.hand[0]})
 const html=app({initial,state,onlineEnabled:false,viewTeam:()=> 'N',esc:String,closeButton:()=>'',wireClose:()=>{},Ult:null,teamName:t=>t==='S'?'Your crew':'Rival crew'},'let html;const modal=x=>html=x;'+part('function eventText(','function effects(')+part('function journalSide(','function startBoardTest(')+'const log=state.events.map(eventText).filter(Boolean);journal();return html')
 assert.match(html,/North crew cycled a card/i);assert(!html.includes(initial.players.N.hand[0]))
})
test('rematch reconstructs decks, objective, difficulty, map, starting side and bot or daily flags',()=>{
 for(const objective of ['assault','heist'])for(const mode of ['solo','local'])for(const firstTeam of ['N','S'])for(const kind of ['ordinary',...(mode==='solo'?['bot']:[]),...(mode==='solo'&&objective==='assault'?['daily']:[])]){
  const initial=create({objective,mode,firstTeam,mapId:'depot',difficulty:'hard'})
  if(kind==='bot')initial.botOpponentId='fixture'
  if(kind==='daily')initial.daily=X.dayKey()
  const state=E.apply(initial,{type:'concede'})
  const opts=app({E,X,C:E.C,CA:E.CA,initial,state},'let setupObjective,opts;const start=o=>opts=o,setup=()=>assert.fail();'+part('function rematch(','function downloadReplay(')+'rematch();return opts')
  const next=create(opts)
  for(const k of ['mode','objective','firstTeam','mapId','difficulty','cardInstances','botOpponentId','daily'])assert.deepEqual(['botOpponentId','daily'].includes(k)?opts[k]:next[k],initial[k])
  if(initial.daily)assert.equal(opts.seed,X.daily(E.C,initial.daily).seed)
 }
})
test('bar + menu, empty, midmatch, result, exit restores state and log',()=>{
 for(const length of [0,1,2]){
  const initial=create({firstTeam:'N'});let state=initial
  if(length)state=E.apply(initial,{type:'end'})
  if(length===2)state=E.apply(state,{type:'concede'})
  const log=['test'],noop=()=>{},nodes={},outcome={tag:'fixture'},root={firstElementChild:outcome,replaceChildren(v){this.restored=v}}
  const $=id=>id==='#modal-root'?root:id==='#modal-root .result'?(length===2?outcome:null):nodes[id]??={replaceChildren:noop,focus:noop,remove:noop}
  const api=app({E,X,state,initial,log,$,onlineEnabled:false,document:{body:{classList:{toggle:noop}}},arrangeBattle:noop,esc:String,modal:html=>nodes.menu=html,closeModal:noop,clearSelection:noop,drawTiles:noop,Action:{reset:noop},Combat:{reset:noop,enabled:()=>false},Pond:{clear:noop},Crew:{clear:noop},Field:{clearRoute:noop},Ult:{played:noop},settings:{motion:false},followWalk:noop,botTimer:null,syncBattleAccess:noop},'let replay,animK;const render=()=>renderReplayBar();'+part('function startReplay(','function journalSide(')+'return {startReplay,replayMenu,read:()=>({state,initial,log,replay})}')
  api.startReplay();assert.match($('#replay-bar').innerHTML,/id="rb-prev" disabled/)
  if(!length)assert.match($('#replay-bar').innerHTML,/id="rb-next" disabled/)
  for(let i=0;i<length;i++)$('#rb-next').onclick()
  assert.deepEqual(api.read().state,state);api.replayMenu();assert.match(nodes.menu,/id="next" class="primary" disabled/)
  if(length){$('#prev').onclick();assert.equal(api.read().replay.index,length-1);$('#next').onclick();assert.equal(api.read().replay.index,length)}
  $(length===2?'#leave-replay':'#rb-leave').onclick()
  assert.deepEqual(api.read(),{state,initial,log,replay:null});assert.equal(root.restored,length===2?outcome:undefined)
 }
})
