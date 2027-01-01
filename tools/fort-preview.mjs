// Private preview only. Use the stock standalone builder, temporary storage and
// actual game saves. Nothing here is imported by the game or deployed server.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {buildStandalone} from '../build-standalone.mjs'
import * as E from '../dist/engine.js'
import {checkSavedBattle} from '../dist/portable-replay.js'
import {displayBuilding} from '../dist/keywords.js'
import {getRarity} from '../dist/rarity.js'
import raw from '../dist/content.json' with {type:'json'}
import pkg from '../package.json' with {type:'json'}

const [out,rosterFile]=process.argv.slice(2)
assert(out&&rosterFile,'Usage: node tools/fort-preview.mjs OUTPUT_DIR ROSTER.json')
mkdirSync(out,{recursive:true})
const C=E.configureClient(raw)
const rows=JSON.parse(readFileSync(rosterFile,'utf8'))
const factions={robots:'Circuit',aliens:'Bloom',squirrels:'Bramblefolk',frost:'Rimebound'}
const accents={robots:'#ffca76',aliens:'#ff9e92',squirrels:'#abdf9f',frost:'#91d9fa'}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fixture={},demo=[]
for(const [f,name] of Object.entries(factions)){
 const bs=rows.filter(b=>b.faction===f),plans=bs.filter(b=>b.standalone),builders=bs.filter(b=>b.builderId).map(b=>b.builderId)
 assert.equal(plans.length,5)
 assert.equal(builders.length,2)
 const characters=[...new Set([...builders,...C.characters.filter(c=>c.active&&c.faction===f).map(c=>c.id)])].slice(0,4)
 for(let i=0;i<2;i++){
  const set=i?plans.slice(3):plans.slice(0,3)
  // Unlike a gate, the underground passage requires two separate cards.
  const ids=set.flatMap(x=>x.kind==='tunnel'?[x.cardId,x.cardId]:[x.cardId])
  const south={characters,commonCards:[...ids,...C.assaultPresets[0].commonCards].slice(0,10),faction:f}
  const north=C.assaultPresets.find(d=>d.recommended&&d.faction!==f)
  E.validateDeck(south)
  const key=f+i
  // Pick a real shuffle with all featured plans visible. For the more
  // expensive orders, pass two quiet rounds so both players have 4 energy.
  let initial,seed
  for(seed=1;seed<=4096;seed++){
   const s=E.createMatch({objective:'assault',deploymentMode:'classic',mode:'solo',difficulty:'easy',south,north,seed})
   const opening=s.players.S.hand.map(id=>s.cardInstances[id].definitionId)
   if(ids.every(id=>opening.includes(id))){initial=s;break}
  }
  assert(initial)
  let state=initial
  for(let turn=0;turn<4;turn++)state=E.apply(state,{type:'end'})
  checkSavedBattle(initial,state)
  for(const who of builders)assert(E.legalActions(state,{mode:'construct',actorId:'S:'+who}).length,who)
  for(const id of ids){
   const cardId=state.players.S.hand.find(k=>state.cardInstances[k].definitionId===id)
   assert(cardId&&E.legalActions(state,{cardId,mode:'printed'}).length,id)
  }
  fixture[key]={initial,state}
  demo.push({key,seed,south,north:north.id,plans:ids,builders,turn:state.globalTurn})
 }
}
assert.equal(new Set(rows.map(b=>b.id)).size,C.buildings.length)
const header=`<small>RELAY &nbsp; / &nbsp; PRIVATE v${esc(pkg.version)} &nbsp; / &nbsp; ${E.CONTENT_HASH}</small>`
const css=`
#fort{position:fixed;inset:0;max-width:none;max-height:none;margin:0;border:none;width:100%;height:100%;height:100dvh;overflow:auto;box-sizing:border-box;color:#fef1ce;background:radial-gradient(ellipse at 15% 0%,#214d54,#102732 54%);font:16px/1.45 system-ui;text-align:left;padding:max(env(safe-area-inset-top),24px) 18px max(env(safe-area-inset-bottom),28px)}
#fort *{box-sizing:border-box}
#fort main{max-width:930px;margin:auto}
#fort small,#fort code{font:600 11px/1.5 system-ui;letter-spacing:.08em;color:var(--tint,#ffd087);overflow-wrap:anywhere}
#fort code{display:block;font-family:monospace;letter-spacing:0}
#fort h1,#fort h2,#fort h3{font:bold clamp(28px,6vw,42px)/1.1 Georgia;margin:12px 0 8px;color:var(--tint,#ffdfa6)}
#fort h2{font-size:26px}#fort h3{font-size:21px;color:#ffedcb}
#fort p{margin:6px 0 12px;color:#e1ece4;font-size:15px;max-width:75ch}
#fort section{margin:22px 0 30px}
#fort .rows{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr))}
#fort article,#fort button{background:#0a1b26a3;color:#fff1d0;border:1px solid #84b8b65c;border-top:3px solid var(--tint,#ffcb83);border-radius:12px;padding:14px;text-align:left}
#fort button{width:100%;font:600 16px/1.4 system-ui;min-height:48px;cursor:pointer;touch-action:manipulation}
#fort button:focus-visible,#fort button:hover{outline:2px solid var(--tint,#ffcb83);background:#254749}
#fort button span{display:block;color:#d1e1d9;font-weight:400;font-size:14px}
#fort b{color:var(--tint,#ffcb83)}
#fort .plain{margin-top:10px;background:#ffda96;color:#112938;text-align:center;border:0}
@media print{#fort{position:static;height:auto;padding:0;background:white}#fort article{break-inside:avoid;background:white;border:1px solid #777}#fort,#fort *{color:black!important}#fort .rows{grid-template-columns:1fr 1fr}}
`
let menu=header+'<h1>Choose a field test</h1><p>Tap a builder, then Build and a highlighted hex. Or choose a plan from your hand and a crew member to place it. Both crews start on the board with two quiet rounds played. Reload to change kits. Saves stay in this tab. New art is temporary.</p>'
let sheet=header+'<h1>Twenty plans, eight crew builds</h1><p>Choose four crew and ten shared orders. Up to two copies of each order. Decks with a new plan may take four building cards in total. Earlier recipes remain valid. A crew build uses energy once per deployment, no card or basic action. Both types use the same slots.</p><p>Place within two hexes and clear sight of your crew, outside the two-hex exclusion around the enemy general. Leave an open route and room for deployment. Structures occupy a hex and can be attacked during construction. They activate at the start of your next turn. One of each kind per side except paired gates and tunnels. Dismantle for one energy. An attached plan goes to discard when its last structure leaves. Crew builds survive their builder but never return a card.</p><p>Base values shown before training. Guns need sight, power and one energy per shot. No direct gunfire at generals. Adjacent Circuit crew can repair two HP once per structure each turn for one energy. New visuals are provisional.</p>'
for(const [f,label] of Object.entries(factions)){
 const bs=rows.filter(b=>b.faction===f)
 const start=`<section style="--tint:${accents[f]}"><h2>${label} · ${C.rules.buildingLimits[f]} slots</h2>`
 menu+=start+'<p>Builders · '+bs.filter(b=>b.builderId).map(b=>esc(E.CH[b.builderId].name)+' → '+esc(b.name)).join(' &nbsp; / &nbsp; ')+'</p><div class="rows">'
 for(const d of demo.filter(d=>d.south.faction===f))menu+=`<button data-kit="${d.key}">${label} ${d.key.endsWith('0')?'I':'II'} &nbsp;›<span>${d.plans.map(id=>esc(E.CH[E.CA[id].effect.buildingId].name)).join(' · ')}</span></button>`
 menu+='</div></section>'
 sheet+=start+'<div class="rows">'
 for(const r of bs){
  const b=E.CH[r.id],c=E.CA[r.cardId]
  assert(b.isBuilding&&b.faction===f&&b.energy===r.energy&&b.maxHealth===r.maxHealth&&b.name===r.name)
  if(r.standalone)assert(c?.effect?.buildingId===r.id&&c.energy===b.energy)
  else assert.equal(b.builderId,r.builderId)
  const via=r.standalone?'PLAN · '+getRarity('card',c.id).toUpperCase():'BUILDER · '+E.CH[b.builderId].name.toUpperCase()
  sheet+=`<article><small>${esc(via)} · ${esc(r.role.toUpperCase())}</small><h3>${esc(b.name)}</h3><b>${b.energy} energy · ${b.maxHealth} HP${r.count===2?' each · 2 slots':''}</b><p>${esc(displayBuilding(b).text)}</p><p><b>Counter</b> · ${esc(r.counter)}</p><code>${esc(r.cardId||r.builderId)} → ${esc(r.id)}</code>${b.fort?'<small>TEMPORARY ART</small>':''}</article>`
 }
 sheet+='</div></section>'
}
const title='Relay · Private field test'
writeFileSync(join(out,'Structures.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relay · Structures</title><style>${css}</style><div id="fort"><main>${sheet}</main></div>`)
writeFileSync(join(out,'kits.json'),JSON.stringify(demo,null,2))
const file=join(out,'Relay-Fort.html')
const result=buildStandalone(file,{temporary:true})
const html=readFileSync(file,'utf8')
const open=html.lastIndexOf('<script>'),close=html.lastIndexOf('</script>')
assert(open>0&&close>open)
const chooser=`<style id="kit-style">${css}</style><dialog id="fort"><main>${menu}<button class="plain" data-kit="lesson">Original guest tutorial</button></main></dialog>`
function launch(data,boot){
 const picker=document.querySelector('#fort')
 picker.showModal()
 picker.addEventListener('cancel',e=>e.preventDefault())
 picker.onclick=e=>{
  const btn=e.target.closest('button[data-kit]')
  if(!btn)return
  const match=data[btn.dataset.kit]
  if(match){
   const store=globalThis.relayPreviewLocal
   store.setItem('relay.settings.v1',JSON.stringify({coach:99,sound:false,music:false,tutorialComplete:true}))
   store.setItem('relay.first-visit-tutorial.v1','skip')
   store.setItem('relay.match.v7',JSON.stringify({version:1,...match,log:[]}))
   store.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['screen:home','battle:1','training:ready']}))
  }
  picker.close()
  picker.remove()
  document.querySelector('#kit-style').remove()
  const begin=new MutationObserver(()=>{
   const start=document.querySelector('#battle')
   if(!start?.onclick||document.querySelector('#relay-boot'))return
   begin.disconnect()
   requestAnimationFrame(()=>{
    start.click()
    if(match)document.getElementById('resume-match')?.click()
   })
  })
  begin.observe(document.body,{childList:true,subtree:true})
  boot()
 }
}
const content=html.slice(0,open).replace(/<title>.*?<\/title>/,'<title>'+title+'</title>')+chooser+'<script>('+launch.toString()+')('+JSON.stringify(fixture).replaceAll('<','\\u003c')+',()=>{\n'+html.slice(open+8,close)+'\n})'+html.slice(close)
assert(Buffer.byteLength(content)<25*1024*1024,'Preview exceeds offline budget')
writeFileSync(file,content)
console.log(JSON.stringify({...result,finalBytes:Buffer.byteLength(content),kits:demo.length,hash:E.CONTENT_HASH}))
