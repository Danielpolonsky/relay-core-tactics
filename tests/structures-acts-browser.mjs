// The five structures that only act on an order or a trap, in the real game: both guns fire, both
// gateways carry someone across, and the drey springs. node tests/structures-acts-browser.mjs   (SHOTS=folder)
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import C from '../dist/content.json' with {type:'json'}
import {launch} from './ferry-crew-game.mjs'
import {scene} from './structures-scenes.mjs'
E.configure(C)
const dist=E.dist,near=(s,at)=>{for(let q=-5;q<=5;q++)for(let r=-5;r<=5;r++){const h={q,r};if(dist(h,at)===1&&![...Object.values(s.units),...Object.values(s.buildings)].some(u=>u.position?.q===q&&u.position.r===r))return h}}
function staged(id){
 const m=scene(id),s=structuredClone(m.state),kind=E.CH[id].kind,mine=Object.values(s.buildings).filter(b=>b.team==='S'&&b.characterId===id)
 s.players.S.energy=s.players.N.energy=6
 const far=[[4,-4],[3,-4],[2,-4],[4,-3]];let n=0
 for(const u of Object.values(s.units))if(u.team==='N'&&!u.isGeneral&&u.position)u.position={q:far[n][0],r:far[n++][1]}
 if(kind==='tunnel')s.buildings['S:pair']={...structuredClone(s.buildings[m.uid]),id:'S:pair',position:{q:2,r:0},cardId:Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&k!==mine[0].cardId)}
 if(['turret','cannon','gate'].includes(kind)){
  const spare=Object.keys(s.cardInstances).filter(k=>s.cardInstances[k].owner==='S')
  mine.forEach((b,i)=>{const at=near(s,b.position);s.buildings['S:gen'+i]={id:'S:gen'+i,characterId:'charge_generator',kind:'generator',isBuilding:true,team:'S',position:at,health:6,shield:0,spores:0,mark:null,cardId:spare[i],readyAtOwnerTurn:1}})
 }
 const foe=Object.values(s.units).find(u=>u.team==='N'&&!u.isGeneral&&u.position)
 let act
 if(kind==='turret'||kind==='cannon'){foe.position={q:2,r:-2};act=E.legalActions(s).find(a=>a.buildingId===m.uid&&a.action==='fire'&&a.targetId===foe.id)}
 if(kind==='gate'||kind==='tunnel')act=E.legalActions(s).find(a=>a.type==='travel'&&a.buildingId===m.uid)
 if(kind==='decoy'){
  s.activeTeam='S';const at=E.apply(s,{type:'end'});foe.position={q:2,r:-1};Object.assign(at.units[foe.id],{position:{q:2,r:-1}});at.players.N.energy=6
  const to=E.legalActions(at).find(a=>a.actorId===foe.id&&a.action==='step'&&a.path&&dist(a.path.at(-1),{q:0,r:0})===1)||E.legalActions(at).find(a=>a.actorId===foe.id&&JSON.stringify(a).includes('step'))
  return {initial:at,commands:[to],state:E.apply(at,to),uid:m.uid}
 }
 assert(act,id+' has an order to give');return {initial:s,commands:[act],state:E.apply(s,act),uid:m.uid}
}
const ids=process.argv.length>2?process.argv.slice(2):['arc_turret','siege_cannon','phase_gate','tunnel_entrance','decoy_drey']
const all=ids.map(id=>[id,staged(id)]);if(process.env.DRY){for(const [id,m] of all)console.log(id,JSON.stringify(m.commands),m.state.events.map(e=>e.type).join());process.exit(0)}
const g=await launch({width:393,height:852,scale:+process.env.SCALE||1,speed:1})
try{
 let first=true
 for(const [id,m] of all){
  if(first)await g.open(m);else await g.show(m);first=false
  await g.page.waitForFunction(u=>QACREW.actors.get(u)?.puppet,m.uid,{timeout:60000})
  await g.page.evaluate(()=>{globalThis.PLAYED=[];clearInterval(globalThis.SPY);globalThis.SPY=setInterval(()=>{for(const a of QACREW.actors.values())if(a.building&&a.puppet?.clip){const k=a.id+' '+a.puppet.playing;if(!PLAYED.includes(k))PLAYED.push(k)}for(const a of QACREW.leaving||[])if(a.building&&a.puppet?.clip){const k=a.id+' '+a.puppet.playing;if(!PLAYED.includes(k))PLAYED.push(k)}},16);QA.step()})
  await g.page.waitForFunction(k=>PLAYED.includes(k),id+' act',{timeout:30000}).catch(()=>{})
  if(process.env.SHOTS){await g.page.waitForTimeout(250);await g.page.locator('#board').screenshot({path:process.env.SHOTS+'/act-'+id+'.png'})}
  await g.page.waitForTimeout(1800)
  const played=await g.page.evaluate(()=>PLAYED);console.log(id,played.join());assert.ok(played.includes(id+' act'),id+' plays its own act')
 }
 assert.deepEqual(g.errors,[]);console.log(all.length+' ordered or sprung in the real game')
}finally{await g.browser.close()}
