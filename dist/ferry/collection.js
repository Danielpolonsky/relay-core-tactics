import { C, CA, CH } from '../engine.js'
import { getRarityMeta } from '../rarity.js'
import { crewCard, orderCard, paintingSlot } from './cards.js'
import { crewPortrait, buildingArt, builderNote } from './field.js'
import { lantern } from './trimmings.js'
import { insignia } from './insignia.js'

export const ferryCollection = () => globalThis.document?.body?.classList?.contains?.('ferry-ui')
// Always read the active collection. Switching accounts or upgrading a card
// must never leave the previous level cached on the next card face.
let collectionLevel = null
export function setCollectionLevels(readLevel) {
  collectionLevel = typeof readLevel === 'function' ? readLevel : null
}
const esc = text => String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

// The surrounding button retains ownership, selection and navigation. A locked
// order receives a separate illustration with no hidden title or face in the DOM.
export function collectionFace(def, cost, locked = false) {
  if (!def) return ''
  const order = def.energy != null
  const rarity = getRarityMeta(order ? 'card' : 'unit',def.id)?.label
  if (cost === undefined) cost = order ? def.energy : def.deploymentCost
  const level = locked ? 0 : collectionLevel?.(def.id)
  const card = locked ? orderCard({id:'locked', name:'Locked'},cost,rarity) :
    order ? orderCard(def,cost,rarity,level) : crewCard(def,cost,rarity,null,level)
  return `<div class="ferry-face ${order || locked ? 'fc-order':'fc-crew'}">${card}</div>`
}

export function collectionPortrait(id) {
  return `<span class="fc-portrait" aria-hidden="true">${crewPortrait(id)}</span>`
}

export function collectionHeader({lights=true}={}) {
  return `<svg viewBox="0 0 400 66" class="fc-canopy" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#1d444b" d="M0 0H400V34Q291 32 200 19Q91 32 0 34Z"/>
    <path fill="none" stroke="#e7a45d" stroke-width="1.5" d="M0 18Q84 31 200 6Q315 31 400 18"/>
    <path fill="#772e2a" d="M97 15H303L299 57 200 65 101 57Z"/>
    <path fill="#a4442e" stroke="#f6c47d" stroke-width="1.5" d="M103 16H297L293 52 200 59 107 52Z"/>
    <path fill="#1d5157" stroke="#eec077" stroke-width="1.5" d="M85 9Q145 23 200 2Q255 23 315 9L307 19Q250 23 200 11Q150 23 93 19Z"/>
    <path fill="#b0462c" stroke="#ffdd89" stroke-width="2" d="M200 2L206 9 200 16 194 9Z"/>
    ${lights?`<g class="fc-lamp"><path stroke="#b77a42" stroke-width="2" d="M76 19V36 M324 19V36"/>${lantern(76,39,1)}${lantern(324,39,2)}</g>`:''}
  </svg>`
}

const statMarks={hp:'heart',health:'heart',move:'move',jab:'attack',attack:'attack',range:'range',shield:'exact-shield'}
export const statGlyph=name=>insignia(statMarks[String(name).toLowerCase()])

// Gatehouse Lanterns: the inspector is a painting under the harbor roof. Every
// number hangs beside it as a lantern, lit while it is above zero.
const ink = (fill,d,more='') => `<path fill="${fill}" d="${d}" ${more}/>`
const rope = (color,width,d,more='') => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}" ${more}/>`
const lampMarks = {
  health:(a,b)=>ink(a,'M12 22C7 17 2 14 2 8C2 2 10 2 12 7C15 2 22 2 22 8Q22 14 12 22Z')+ink(b,'M5 10Q4 5 10 6Z'),
  shield:(a,b)=>ink(a,'M2 6L12 1 22 6Q22 17 12 23Q2 17 2 6Z')+ink(b,'M12 5L19 8Q18 14 12 19Z'),
  move:(a,b)=>ink(a,'M3 15L13 4 21 4 16 11 13 12 14 14 10 18 3 20 8 13Z')+ink(b,'M7 17L18 6 13 14Z'),
  attack:(a,b)=>ink(a,'M20 3L18 11 10 17 7 14 14 5Z')+ink(b,'M5 11L14 20 9 19 7 22 3 18 6 15Z'),
  range:(a,b)=>rope(a,2,'M12 3A9 9 0 1 0 12 21A9 9 0 0 0 12 3M12 0V6M12 18V24M0 12H6M18 12H24')+ink(b,'M12 7L16 12 12 17 8 12Z'),
  chill:a=>rope(a,2.6,'M12 1V23M2.5 6.5L21.5 17.5M21.5 6.5L2.5 17.5M8 2.5L12 6 16 2.5M8 21.5L12 18 16 21.5'),
  adjacent:(a,b)=>ink(a,'M12 0L14.4 7 21 3.6 17.4 10 24 12 17.4 14.4 21 21 14.4 17.4 12 24 9.6 17.4 3 21 6.6 14.4 0 12 6.6 10 3 3.6 9.6 7Z')+ink(b,'M12 7L16 12 12 17 8 12Z'),
  heal:a=>ink(a,'M8 2H16V8H22V16H16V22H8V16H2V8H8Z'),
  push:a=>ink(a,'M1 9H13V3L23 12 13 21V15H1Z'),
  pull:a=>ink(a,'M23 9H11V3L1 12 11 21V15H23Z'),
  spores:(a,b)=>ink(a,'M12 1C19 1 23 7 22 13H2C1 7 5 1 12 1ZM8 13H16L17 23H7Z')+ink(b,'M7 6H11V10H7ZM15 5H18V9H15Z')
}
// Account lanterns
lampMarks.trophies = (a,b)=>ink(a,'M6 2H18V5H23Q22 13 16 14 14.5 16.5 13.5 17V19H17V22H7V19H10.5V17Q9.5 16.5 8 14 2 13 1 5H6Z')+(a===b ? '' : ink('#ffe28c','M4 7H6.2L7 11Q4.5 10 4 7ZM20 7H17.8L17 11Q19.5 10 20 7Z'))
lampMarks.ranked = (a,b)=>ink(a,'M2 2L7 3 21 18 18 21 3 7ZM22 2L17 3 3 18 6 21 21 7Z')+ink(b,'M1 15L9 23 7 24 0 17ZM23 15L15 23 17 24 24 17Z')
lampMarks.factions = (a,b)=>ink(a,'M1 6L7 11 12 2 17 11 23 6 20 21H4Z')+ink(a===b ? '#74525a' : '#ffe28c','M12 12L14.5 15 12 18 9.5 15Z')
lampMarks.wins = (a,b)=>ink(a,'M5 1V24H2V1ZM5 2Q12 6 22 2L19 9 22 16Q12 20 5 15Z')+ink(a===b ? '#74525a' : b,'M8 9L11 12 17 6 18 8 11 15 7 11Z')
lampMarks.damage = lampMarks.attack
export const lampArt = (part,lit) => `<svg viewBox="-34 -36 68 90" class="gd-lamp" aria-hidden="true"><g transform="scale(2.75)">${lit ?
  ink('#af482d','M-6 -10Q-18 0 -6 10L6 10Q18 1 6 -10Z')+ink('#fb9951','M-5 -10Q-14 0 -6 10L6 10Q14 0 5 -10Z')+
  ink('#ffe28c','M-4 -10Q-12.5 0 -4 10L4 10Q12.5 -2 4 -10Z')+ink('#fff3ae','M-1.5 -9.6Q-7.5 0 -1.5 9.6H1.5Q7.5 0 1.5 -9.6Z') :
  ink('#4b3440','M-6 -10Q-18 0 -6 10L6 10Q18 1 6 -10Z')+ink('#74525a','M-5 -10Q-14 0 -6 10L6 10Q14 0 5 -10Z')+ink('#8d6a69','M-3 -10Q-11 0 -3 10L3 10Q11 -2 3 -10Z')}
  ${rope('#682f2c',2.4,'M-5 -11H5M-5 11H5')}${rope('#f4b163',.9,'M-5 -11.8H4M-4 10.6H3')}${ink('#d36b33','M-1 12L-2.6 18L0 17L2 18.6L1 12Z')}</g>
  <g transform="translate(-8 -22) scale(.667)">${(lampMarks[part]||lampMarks.range)(...(lit?['#a4442e','#7a3022']:['#dcc6ad','#dcc6ad']))}</g></svg>`

export const roofArt = plaque => `<svg viewBox="-30 -40 380 104" class="gd-roof" aria-hidden="true">
  ${ink('#4a2430','M-24 8Q70 20 160 -14Q250 20 344 8L328 38H-8Z')}
  ${ink('#23525a','M-28 1Q72 17 160 -18Q248 17 348 1L329 28Q160 36 -9 28Z')}${ink('#50837a','M-20 7Q82 22 152 -10Q100 26 20 27L-7 26Z')}
  ${ink('#50837a','M340 7Q238 22 168 -10Q220 26 300 27L327 26Z','opacity=".55"')}
  ${rope('#f4ba6e',2.6,'M-28 -1Q72 15 160 -20Q248 15 348 -1')}${rope('#f4ba6e',1.4,'M-9 26Q160 34 329 26')}
  ${plaque ? `<g transform="translate(160 -14)">${ink('#0a162066','M-52 -21H52L64 2 52 25H-52L-64 2Z')}${ink('#8a5130','M-49 -23H49L62 0 49 23H-49L-62 0Z')}
    ${ink('#ffc874','M-47.5 -20.5H47.5L59 0 47.5 20.5H-47.5L-59 0Z')}${ink('#17343a','M-45.5 -17H45.5L55 0 45.5 17H-45.5L-55 0Z')}
    <g transform="translate(-29 -14) scale(1.167)">${ink('#ffc874','M14 0L3 14H11L8 24L21 9H13Z')}</g></g>` :
    `<g transform="translate(160 -14)">${ink('#8a5130','M0 -20L21 0 0 20 -21 0Z')}${ink('#ffc874','M0 -17L18 0 0 17 -18 0Z')}${ink('#17343a','M0 -13L13 0 0 13 -13 0Z')}${ink('#ffc874','M0 -6L6 0 0 6 -6 0Z')}</g>`}
</svg>`
export const footArt = `<svg viewBox="0 0 328 38" preserveAspectRatio="none" class="gd-foot" aria-hidden="true">
  ${ink('#242332','M4 0H324Q234 12 164 32Q94 12 4 0Z')}${rope('#2a1f2c',8,'M4 0Q94 12 164 32Q234 12 324 0')}${rope('#e9b160',1.8,'M4 0Q94 12 164 32Q234 12 324 0')}</svg>`
export const signArt = half => `<svg viewBox="${-half-4} -2 ${2*half+8} 68" class="gd-cloth" aria-hidden="true">
  ${ink('#0a162055',`M${4-half} 4H${half-4}L${half-11} 58Q0 66 ${11-half} 58Z`)}${ink('#743327',`M${-half} 0H${half}L${half-7} 54Q0 64 ${7-half} 54Z`)}
  ${ink('#a4412a',`M${3-half} 0H${half-3}L${half-10} 49Q0 58 ${10-half} 49Z`)}${rope('#f0b065',1.2,`M${10-half} 6L${15-half} 43Q0 52 ${half-15} 43L${half-10} 6`,'opacity=".9"')}</svg>`
const medalArt = `<svg viewBox="-24 -32 48 76" class="gd-medal" aria-hidden="true">${rope('#d79554',1.4,'M-14 -18L-7 -30M14 -18L7 -30')}
  <circle cy="2" r="23" fill="#0a162088"/><circle r="22.5" fill="#4a2b2c"/><circle r="21" fill="#ffd68a"/><circle r="19" fill="#302533"/>
  ${ink('#b0402c','M-1 21L-6 38L-2 36L0 42L3 37L6 39L1 21Z')}<circle cy="22.5" r="3" fill="#ffd68a"/></svg>`

// An order's lanterns repeat numbers its printed rule already states. A value
// that the current mode's rule or target does not state is never hung.
const stated = {
  Damage:'deals? N damage|takes? N damage|deal N\\b', Adjacent:'N damage to other|adjacent units take N\\b', Heal:'heal[^.;]*\\bN\\b',
  Shield:'N (?:more )?shield', Push:'push[^.;]*N hex', Pull:'pull[^.;]*N hex', Spores:'N spores?', Chill:'N chill'
}
export function orderLamps(def,rule='',target='') {
  const e = def?.effect
  if (!e) return []
  const text = String(rule).replace(/<[^>]+>/g,'')
  const ops = e.ops || [], op = (...types) => ops.find(o=>types.includes(o.type) && o.amount > 0)
  const scales = o => o && (o.perSpore || o.perConsumed || o.ifSpored || o.chilledBonus)
  const hit = op('hit','areaHit','drain','detonate','shatter')
  const facts = [
    ['Damage',e.damage ?? e.centerDamage ?? hit?.amount,scales(hit) || e.flankBonus || e.markedDamage],
    ['Adjacent',e.neighborDamage ?? op('splash')?.amount],
    ['Heal',(e.handler === 'heal' ? e.amount : 0) || op('heal','teamHeal')?.amount],
    ['Shield',(e.handler === 'shield_self' ? e.amount : e.shield ?? e.shieldEach ?? e.pickupShield) || op('shield','teamShield')?.amount,e.formationBonus || e.markedBonus],
    ['Move',/move up to (\d+)/i.exec(text)?.[1]],
    ['Push',e.push ?? op('push')?.amount],
    ['Pull',e.pull ?? op('pull')?.amount],
    ['Spores',op('spore','spread','proliferate','adjacentSpores')?.amount],
    ['Chill',op('chill','areaChill','spreadChill')?.amount]
  ].filter(([name,n])=>n > 0 && (name === 'Move' || new RegExp(stated[name].replaceAll('N',n),'i').test(text))).slice(0,3)
    .map(([name,n,more])=>[name,n+(more ? '+' : '')])
  const reach = /\d+/.exec(target)?.[0] ?? (/adjacent/i.test(target) ? 1 : 0)
  if (e.range > 0 && Number(reach) === e.range) facts.push(['Range',e.range])
  return facts
}

// Battle, catalog and deck-builder inspectors use live rule and keyword markup.
// The existing close hooks preserve focus, draft contents and scroll position.
export function collectionDetail(props) {
  const {id,title,rarity,rule='',cost,printedCost,owner,target,notes='',extra='',actions='',
    priceLabel=null,closeMode='battle',detailStats=[]}=props
  const def=CA?.[id] || CH?.[id]
  if (!def) return null
  const order = def.energy != null && !def.isBuilding
  const face = def.isBuilding ? buildingArt(id,'S',112) : collectionFace(def,cost)
    .replace('<div class="ferry-card-subject ferry-card-atlas"></div>',()=>`<div class="ferry-card-subject ferry-card-portrait">${crewPortrait(id)}</div>`)
  const price = priceLabel ?? (cost != null ? cost+' energy' : '')
  const ability = order ? '' : def.passive?.name || def.ability?.name
  const details = extra === '<p>'+esc(ability)+'</p>' ? '' : extra
  const onBoard = !order && detailStats[0]?.[0]==='HP' && detailStats[1]?.[0]==='Shield'
  const seal = cost ?? (def.isGeneral ? def.ability?.energy : order || def.isBuilding ? null : def.deploymentCost)
  const readingOrder = ['HP','Health','Shield','Move','Attack','Range']
  const sound = def.isBuilding && /^(.+) HP$/.exec(price)
  const rows = order ? orderLamps(def,rule,target) : [...detailStats]
  const plan=order && def.effect?.handler==='build' && CH[def.effect.buildingId]
  if(plan && closeMode!=='battle')rows.unshift(['Health',plan.maxHealth])
  if (sound) rows.push(['Health',sound[1]])
  if (!order) rows.sort((a,b)=>readingOrder.indexOf(a[0])-readingOrder.indexOf(b[0]))
  // Health and shield hang on the left, reach and actions on the right. An
  // order alternates, with its range always lowest on the right.
  const count = [0,0]
  const lamps = rows.map(([name,value],i)=>{
    const side = order ? (name === 'Range' ? 1 : i % 2) : ['HP','Health','Shield'].includes(name) ? 0 : 1
    return {name:name === 'HP' ? 'Health' : name,value:String(value),side,i:count[side]++}
  })
  const place = ({side,i}) => (order ? 134 : side ? 126 : 142) + (count[side] > 2 ? 108 : 116)*i
  const statList = lamps.map(lamp=>{
    const part = lamp.name.toLowerCase(), [now,max] = lamp.value.split(' / ')
    return `<div data-part="${esc(part)}" data-side="${lamp.side}"${max ? ' data-of' : ''}${parseInt(now) ? '' : ' data-out'} style="--y:${place(lamp)};--i:${lamp.i}"><dt>${lampArt(part,parseInt(now))}<span>${esc(lamp.name)}</span></dt><dd>${esc(now)}${max ? '<i>/ '+esc(max)+'</i>' : ''}</dd></div>`
  }).join('')
  const cords = [0,1].map(side=>count[side] ? `<i class="gd-cord" data-side="${side}" style="--y:${place({side,i:count[side]-1})};--i:${count[side]-1}" aria-hidden="true"></i>` : '').join('')
  const costRow = seal != null ? `<div class="gd-seal"${onBoard ? '' : ' data-part="cost"'}><dt>${order ? 'Costs' : 'Deploy'}</dt><dd>${esc(seal)}<i> energy</i></dd></div>` : ''
  const line = (part,label,text) => text ? `<div data-part="${part}"><dt>${label}</dt><dd>${esc(text)}</dd></div>` : ''
  const changed = printedCost != null && printedCost !== cost
  const facts = line('owner','Played by',!props.guided&&plan?.fort&&owner)+line('printed','Printed cost',changed ? printedCost+' energy' : '')+line('target','Target',target)
  const caption = [rarity,!order && owner].filter(Boolean).map(esc).join(' · ')
  const player = order && owner ? `<div class="fd-sign gd-owner"><dl><div data-part="owner"><dt>Played by</dt><dd>${esc(owner === 'Any crew' ? 'Any crew can play it' : owner)}</dd></div></dl></div>` : ''
  const status = [details,!onBoard && !order && seal == null && !sound && price ? '<p>'+esc(price)+'</p>' : ''].join('')
  const closeLabel = closeMode === 'deck' ? 'Back to Card Catalog' : 'Close card details'
  // Newsreader averages just under half an em. Long names shrink, then the
  // cloth widens to the lanterns and no further.
  const letters = Math.max(1,String(title).length)
  const nameSize = Math.min(letters > 6 ? 33 : 37,208/(letters*.5))
  const half = Math.round(Math.max(88,Math.min(122,letters*nameSize*.25+30)))
  // Large crew and order views share one frame in the collection, Workshop and battle.
  // Guided lessons spotlight live stats, owner and target simultaneously. Keep those facts exposed.
  const slot=(!props.guided || def.isGeneral) && !def.isBuilding && paintingSlot(def.id)
  if (slot) {
    return heraldry({id,def,plan,land:def.faction||CH[def.actor]?.faction,order,title,ability,slot,seal,onBoard,rarity,owner,lamps,rule,facts,status,notes,actions,closeLabel,closeMode})
  }
  return `<article class="fc-detail" aria-label="${esc(title)} details" data-card-inspected="${esc(id)}" data-fd-land="${esc(def.faction)}" data-kind="${def.isBuilding ? 'building' : order ? 'order' : 'crew'}" style="--name:${nameSize.toFixed(1)};--half:${half}">
    <div class="gd-panel" aria-hidden="true"></div>${footArt}
    <section class="fc-detail-body" aria-label="Rules and stats">
      <div class="fd-deck">
        <div class="fc-detail-portrait">${face}</div>
        <div class="gd-shade" aria-hidden="true"></div>${cords}${roofArt(seal != null)}
        <header class="fd-rail">${signArt(half)}<h2 data-user-text>${esc(title)}</h2></header>
        <div class="fd-sign gd-stats"><dl class="fc-stats">${statList}${costRow}</dl></div>
      </div>
      <div class="fd-copy" tabindex="0" role="group" aria-label="Card text">
        <div class="gd-line"><div class="fc-caption" data-user-text>${caption}</div>${player}${onBoard && status ? '<div class="fd-live"><div class="fc-notes">'+status+'</div></div>' : ''}</div>
        <div class="fd-ability">
          ${ability?'<div class="fd-skill" data-user-text>'+esc(ability)+'</div>':''}
          <div class="fc-rule">${rule}</div>
        </div>
        ${facts ? '<div class="fd-sign gd-facts"><dl class="fd-facts">'+facts+'</dl></div>' : ''}
        ${!onBoard && !order && status ? '<div class="fc-notes fd-status">'+status+'</div>' : ''}
        ${notes||(order&&status)?'<div class="fc-notes fd-more">'+notes+(order?status:'')+'</div>':''}
      </div>
      ${actions?'<footer class="fc-actions">'+actions+'</footer>':''}
    </section>
    <button class="fc-close${closeMode==='builder'?' wb-sheet-close':''}" type="button" data-close ${closeMode==='deck'?'id="def-back"':''} aria-label="${closeLabel}">×</button>${medalArt}
  </article>`
}


const heraldry = (()=>{
// Private card-detail experiments. SVG coordinates are in the existing inspector's units.
const ivory='#fff1cf',gold='#ffd583',pale='#d8edff',mint='#77efce',blue='#83e3ff',pink='#ffa8cd',wine='#32112c',navy='#071a33'
const colors={life:'#ff7266',move:'#68e5be',blade:'#ffd181',aim:'#9edfff',shield:'#80eddf',chill:'#90dfff',spore:'#ff94c5'}
const icons={
life:'<path fill="currentColor" d="M16 29 3 16Q-2 6 8 3Q13 2 16 8Q20 1 26 4Q34 9 28 17Z"/><path fill="#fff" opacity=".44" d="M4 13Q4 3 12 6L9 8 7 14Z"/><path opacity=".24" d="M16 29V15L29 9 28 17Z"/>',
move:'<path fill="currentColor" d="M5 3H19L17 15 26 21Q32 22 30 27H3V19L7 15Z"/><path fill="#ffdb8d" d="M4 2H21V7H4ZM2 26H30V29H2Z"/><path opacity=".32" d="M14 7H19L17 15 26 21H14L7 15Z"/><path fill="#fff" opacity=".38" d="M7 7H10L11 14H8Z"/>',
blade:'<path fill="currentColor" d="M10 19 23 4 31 1 28 10 14 23Z"/><path fill="#fff" opacity=".72" d="M10 19 23 4 31 1 12 21Z"/><path fill="#df9955" d="M9 20 13 24 5 31 1 27Z"/><path fill="#ffda87" d="M4 16 6 14 19 27 16 29Z"/><path fill="#fff" d="M18 2 19 6 22 7 19 8 18 11 17 8 14 7 17 6Z"/>',
aim:'<g stroke="currentColor" fill="none" stroke-width="2.7"><circle cx="16" cy="16" r="10.5"/><path d="M16 0V9M16 23V32M0 16H9M23 16H32"/></g><circle cx="16" cy="16" r="3.6" fill="#ffce85"/>',
shield:'<path fill="currentColor" d="M2 6 16 1 30 6 28 20Q25 27 16 31Q6 27 4 20Z"/><path fill="#07293f" d="M6 9 16 5 26 9 24 19Q21 24 16 27Q10 24 8 19Z"/><path fill="currentColor" d="M16 5 26 9 24 19Q21 24 16 27Z"/><path fill="#fff" opacity=".56" d="M2 6 16 1 30 6 26 9 16 5 6 9Z"/>',
chill:Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+' 16 16)" fill="currentColor" d="M14.6 16V10L10 6 11 4 14.6 7V2L16 0 17.4 2V7L21 4 22 6 17.4 10V16Z"/>').join('')+'<path fill="white" d="M16 10 21 16 16 22 11 16Z"/>',
spore:'<path fill="currentColor" d="M2 17Q10 -4 23 5L31 17Q23 13 16 19 10 14 2 17Z"/><path fill="#fff1c8" d="M12 19Q17 22 20 18L23 27Q16 32 9 28Z"/><path fill="#8c3360" d="M3 18Q10 15 16 20Q25 14 30 18Q16 24 3 18Z"/><g fill="#fff4d7"><circle cx="12" cy="11" r="2.6"/><circle cx="19" cy="7" r="1.6"/><circle cx="23" cy="12" r="1.4"/></g>',
bolt:'<path fill="currentColor" d="M16 1H26L18 13H28L6 32 12 19H3Z"/>'
}
const g=(x,y,s,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+s+'</g>'
const icon=(kind,x,y,size,c=colors[kind]||gold)=>'<g style="color:'+c+'">'+g(x-size/2,y-size/2,icons[kind],size/32)+'</g>'
const path=(d,fill,stroke='none',w=1,o=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" opacity="'+o+'"/>'
const circ=(x,y,r,f,s='none',w=1,o=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" opacity="'+o+'"/>'
const line=(a,b,c,d,s=gold,w=1,o=.5)=>path('M'+a+' '+b+'L'+c+' '+d,'none',s,w,o)
const txt=(x,y,t,n=16,f=ivory,font='Bill serif',weight=700,space=0,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+f+'" style="font-family:&quot;'+font+'&quot;,serif;font-size:'+n+'px;font-weight:'+weight+';letter-spacing:'+space+'px;text-anchor:'+anchor+'">'+t+'</text>'
const label=(x,y,t,n=12,f=ivory,space=1.1,a='middle')=>txt(x,y,t,n,f,'Harbor text',700,space,a)
const body=(x,y,t,n=16,f=ivory,a='middle')=>txt(x,y,t,n,f,'Harbor text',600,0,a)
const diamond=(x,y,r,c=gold)=>path('M'+x+' '+(y-r)+'l'+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+'Z',c)
const star=(x,y,r,c=ivory)=>g(x,y,path('M0 -10 2 -2 9 0 2 2 0 10 -2 2 -9 0 -2 -2Z',c),r/10)
const rule=(y,col=gold,x=10,w=294)=>line(x,y,x+w,y,col,1,.6)+diamond(x+w/2,y,4,col)+diamond(x,y,2,col)+diamond(x+w,y,2,col)
const lands={
 shared:['Shared','#101d28','#21404b','#8c633c','#e4ae69','#ffe4a9'],
 aliens:['Bloom','#1f0c25','#491338','#982766','#ee79a6','#ffc3cc'],
 robots:['Circuit','#071c27','#103748','#11737b','#53ceb9','#b9f2de'],
 frost:['Rimebound','#09152f','#152f5e','#305ea6','#6eaff3','#cbf1ff'],
 squirrels:['Bramblefolk','#141f1f','#273c2f','#4b7040','#b6c970','#f3e5ae']
}
const outer='M11 78Q11 22 56 22Q119 22 180 6Q241 22 304 22Q349 22 349 78L354 248Q354 310 347 386L349 537Q349 583 306 587Q223 589 204 599Q180 609 156 599Q137 589 54 587Q11 583 11 537L13 386Q6 310 6 248Z'
function grad(id,stops,x2='0%',y2='100%'){
return '<linearGradient id="'+id+'" x2="'+x2+'" y2="'+y2+'">'+stops.map((s,i)=>'<stop offset="'+(s[2]??100*i/(stops.length-1))+'%" stop-color="'+s[0]+'" stop-opacity="'+(s[1]??1)+'"/>').join('')+'</linearGradient>'}
const fill=id=>'url(#'+id+')',stroke=(d,c=gold,w=1,o=1)=>path(d,'none',c,w,o)
const mirror=s=>s+'<g transform="translate(360 0) scale(-1 1)">'+s+'</g>'
function decoration(f){
 const [,ink,shade,mid,edge,light]=lands[f],metal=fill('metal'),silk=fill('silk')
 const turn=(x,y,a,z,art)=>g(x,y,'<g transform="rotate('+a+')">'+art+'</g>',z)
 const flip=s=>'<g transform="translate(360 0) scale(-1 1)">'+s+'</g>'
 const seam=(d,w=1.1)=>stroke(d,metal,w)
 const gloss=(d,w=.85)=>stroke(d,light,w,.84)
 const inlay=(d,col=silk,w=1)=>path(d,col,metal,w)
 const pearl=(x,y,r)=>circ(x,y,r,mid,light,.8)+circ(x-.25*r,y-.25*r,.48*r,ivory)
 if(f==='shared')return mirror(seam('M13 103Q12 23 84 24M12 406L16 367 11 287M18 561Q47 594 126 589',2)+star(35,43,10)+diamond(65,26,4)+diamond(16,369,5)+star(62,584,8))
 if(f==='aliens'){
  // Curved fungal shelves grow from two asymmetric stems. The lower stalks wrap the coin.
  const cap=path('M-5 8Q-7 16 -26 23Q-12 25 6 11L7 8Z',light,shade,1)+path('M-19 6Q-11 20 12 13L22 7Z','#7d2347',light,.85)+[-14,-8,-2,4,10,16].map(x=>stroke('M'+x+' 7L4 13',edge,1)).join('')+inlay('M-20 7C-15 -7 -6 -14 2 -14Q13 -12 23 7Q1 3 -20 7Z',silk)+path('M-18 5Q1 -10 20 5Q1 2 -18 5','#cc456d')+gloss('M-17 3Q-10 -10 0 -12')+circ(-6,-5,2.3,ivory)+circ(1,-9,1.45,light)+circ(10,-2,1.45,ivory)
  const stem=d=>stroke(d,shade,5)+stroke(d,edge,2)+gloss(d,.7)
  const spore=path('M0 0Q-19 -15 -2 -36Q13 -22 0 0',silk,light,1)+gloss('M0 -3Q-1 -16 -6 -20')+pearl(-1,-23,2.2)
  return stem('M7 202C-3 141 24 125 17 86Q13 56 37 37')+turn(27,49,-32,.96,cap)+turn(17,85,-37,.64,cap)+turn(40,23,76,.9,spore)+
   flip(stem('M11 92C24 35 33 41 81 21')+turn(22,59,24,1.13,spore)+turn(22,59,61,.82,spore)+pearl(26,46,3.5)+pearl(48,28,2.4))+
   flip(stem('M7 216C-7 259 28 285 12 341S9 402 12 439')+turn(23,323,-28,1,cap)+turn(15,359,-37,.58,cap)+pearl(21,287,3.3)+pearl(25,277,1.8)+pearl(9,388,2.6))+
   stem('M10 311C1 366 38 366 15 431')+turn(16,412,18,1.07,spore)+turn(16,412,48,.82,spore)+pearl(12,369,2.9)+pearl(24,362,1.9)+
   mirror(inlay('M25 568Q56 594 106 584Q139 582 162 596C116 591 49 617 25 568Z')+gloss('M41 583Q56 594 92 590')+turn(142,591,-60,.74,spore)+pearl(77,593,2.5)+pearl(87,592,1.4))
 }
 if(f==='robots'){
  // One continuous paired trace, brass corner plates, mechanically inset nodes.
  const socket=(x,y,r)=>g(x,y,inlay('M-12 -5L-5 -12H5L12 -5V5L5 12H-5L-12 5Z',metal)+circ(0,0,9.1,shade,ink,1.2)+circ(0,0,6.5,mid,edge,1)+path('M-5 -1L2 -7V-2H6L-2 7V1H-5Z',ivory),r/12)
  const joint=mirror(inlay('M8 103V48L38 18H118L105 27H51L23 55V86Z',mid,1.6)+inlay('M11 65V48L39 19H70L57 30H44Z',metal)+
   stroke('M16 83V58L50 24H102',ink,3)+gloss('M17 81V59L51 25H102')+socket(31,44,12)+
   inlay('M7 154V292L20 305V181Z',shade)+gloss('M12 185V282L25 295M16 205V263L24 271')+diamond(25,295,2.8,light)+diamond(24,271,2,edge)+
   inlay('M11 440L21 430V388L14 381V350L8 344V425Z',mid)+seam('M15 448V413L25 403V378')+circ(25,377,3,light,shade,1)+
   inlay('M9 535L36 570H70L92 590H44L9 559Z',shade,1.4)+inlay('M11 546L37 576H69L79 586H46L11 558Z',metal)+
   stroke('M31 575H57L66 585H126L142 599H158',ink,5)+seam('M31 575H57L66 585H126L142 599H158',2)+[0,1,2].map(i=>g(80+9*i,576,path('M0 0H5L10 6H5Z',edge))).join('')+socket(38,575,8))
  return joint+mirror(seam('M98 18H137L147 12H176')+diamond(144,14,2.5,ivory))+inlay('M163 11L180 2 197 11 180 19Z',shade)+diamond(180,11,4.7,light)
 }
 if(f==='frost'){
  // Ice grows from the lower rail and hangs from the arch in unequal lengths.
  const shard=(x,y,a,z)=>turn(x,y,a,z,path('M0 0L-9 -21 -3 -54 8 -26Z','#497bc1','#bce9ff',1)+path('M-9 -21L-3 -54 -1 -23 0 0Z','#e0f8ff')+path('M-3 -54L8 -26 -1 -23Z','#91d8ff')+path('M-1 -23L8 -26 0 0Z','#254677')+gloss('M-3 -54L-1 -23 0 0'))
  const ice=mirror(inlay('M12 72Q20 22 62 21L100 20 80 30 43 36 30 55 17 126Z','#3a72a6')+gloss('M13 72L30 38 61 26 92 22')+
   shard(14,76,48,.95)+shard(20,53,67,.57)+shard(27,33,184,.77)+shard(40,28,181,.46)+
   path('M10 438L21 380 14 280 5 346Z',silk,light,.9)+shard(12,401,12,1.04)+shard(13,398,34,.6)+shard(12,399,-8,.7)+star(24,330,4,ivory)+
   shard(31,581,-22,.9)+shard(33,583,17,.48)+shard(35,582,56,.6)+inlay('M21 565L54 582 93 579 123 590 157 589 128 597 63 594Z',silk)+gloss('M24 568L62 589 92 580M64 589L123 590')+shard(119,593,-66,.55))
  return ice+mirror(shard(166,11,-83,.8)+shard(173,12,-109,.48))+g(180,14,icon('chill',0,0,23,light))
 }
 // Braided thorn branches, oak leaves and one acorn on a short stem.
 const leaf=(x,y,a,z)=>turn(x,y,a,z,inlay('M0 0Q-13 -4 -12 -14L-8 -13Q-12 -19 -10 -25L-6 -23Q-8 -30 0 -38Q8 -30 6 -23L10 -25Q12 -18 8 -13L12 -14Q13 -5 0 0Z',silk,.9)+path('M0 0Q10 -5 12 -14L8 -13Q12 -19 10 -25L6 -23Q8 -30 0 -38Z',shade,'none',0,.85)+gloss('M0 1V-30M0 -9L-6 -16M0 -16L6 -22'),z)
 const twig=d=>stroke(d,'#382a20',5)+stroke(d,'#b47c43',3)+seam(d,1)
 const nut=turn(29,129,-20,.9,path('M-8 -3Q-11 9 0 15Q11 9 8 -3Z','#dd8a37',gold,1)+path('M-9 0Q-13 -8 0 -10Q11 -9 10 -1Z','#7a4729',gold,1)+gloss('M-5 2Q-6 6 -2 10')+seam('M0 -10L-2 -16'))
 return twig('M7 200C-3 115 29 120 19 68Q12 29 78 25L131 15')+twig('M20 81Q39 91 23 118')+leaf(18,76,37,.95)+leaf(31,37,72,1.02)+leaf(70,26,80,.75)+leaf(21,100,-23,.64)+nut+
 flip(twig('M6 235C0 180 29 144 12 78Q8 37 53 23')+leaf(15,114,44,.9)+leaf(13,82,11,.87)+leaf(21,53,58,.99)+leaf(44,28,75,.75))+
 twig('M9 298Q0 341 21 371Q32 388 13 414')+leaf(15,361,18,.85)+leaf(20,401,43,.7)+
 mirror(twig('M11 493C8 543 13 572 59 583Q99 595 161 598')+leaf(30,572,-22,.93)+leaf(55,585,-39,.62)+leaf(66,587,76,.84)+leaf(106,595,-73,.54)+pearl(98,587,3)+pearl(106,590,2.3))
}
const passiveHelp={
 infectious:'A target can carry up to 3 Spores. Cleanse removes them.',
 armor:'This protection resets at the start of each turn, including your opponent’s.',
 counterfire:'A counterattack cannot trigger another counterattack.'
}
const marks={health:'life',move:'move',attack:'blade',range:'aim',shield:'shield',heal:'life',spores:'spore',chill:'chill',damage:'blade'}
function panel(p) {
 const {id,def,plan,order,title,ability,slot,seal,onBoard,rarity,owner,lamps,rule,facts,status,notes,actions,closeLabel,closeMode}=p
 const key=Object.hasOwn(lands,p.land)?p.land:'shared'
 const [land,ink,shade,mid,edge,light]=lands[key],metal=fill('metal'),silk=fill('silk')
 const type=def.passive?.type
 const shared=!order&&type&&type!=='mantle'&&Object.values(CH).some(x=>x.id!==id&&x.passive?.type===type)
 // Read the configured view so legacy inspections retain their original rules.
 const member=order ? (def.kind==='signature' && !def.legacy && CH[def.actor]) : def
 const crew=member?.active && member.family ? member : null
 const membership=crew && [crew.neutral?'Neutral':land,crew.family].join(' · ')
 const signature=crew && CA[crew.signatureCardIds[0]]
 const passive=!order && crew?.passive?.trigger ? crew.passive : null
 const signatureOnly=crew && !order && !passive
 const signatureName=signature && signature.name+' · '+signature.energy+' energy'
 const description=passive ? esc(passive.effect) : signatureOnly ? esc(signatureName)+'<br>'+esc(signature.text) :
   type==='infectious' && rule===esc(def.passive.text) && /1 Spore/.test(rule)
   ?'If the target survives '+esc(title)+'’s first basic attack of the turn, it gains 1 Spore.':rule.replace(/within 1 (?=\d)/g,'within 1 hex ').replace(/within 2 (?=\d)/g,'within 2 hexes ')
 const construction=!order&&crew&&C.buildings?.find(b=>b.builderId===crew.id)
 const summary=construction?(passive?.trigger||'Signature')+' · Build':plan?'Building plan':passive?.trigger || (signatureOnly?'Signature':order && crew?'Signature order':order?'Order effect':ability||'Ability')
 const long=description.replace(/<[^>]*>/g,'').length>68
 const statY=shared?483:long?423:443,typeY=statY-39,fy=statY+(shared?28:22)
 const y0=shared?83:72,size=346,artEnd=Math.min(y0+size,typeY-12)
 const meta=(crew ? [order?crew.name:rarity,membership] : [rarity,order?owner:def.isGeneral?(owner||land):land]).filter(Boolean).join(' · ').toUpperCase()
 const pretty=grad('metal',[['#ad6a34'],['#ffe7a0'],['#ffefc4'],['#daa561'],['#98582c'],['#f5cc85'],['#fff0ba'],['#b17436']],'100%','45%')+grad('silk',[[light],[edge],[mid],[shade],[edge]],'65%','100%')+grad('ink',[[shade],[ink],[shade]])+grad('curtain',[[ink,0],[ink,.56],[ink,1]])+grad('sky',[[shade],[shade,.65],[shade,0]])+grad('top',[[mid],[shade],[ink]])+grad('floor',[[ink],[ink],[shade]])+grad('accent',[[light,0],[light,1],[light,0]],'100%','0%')

 let s='<svg class="hf-frame" viewBox="0 0 360 628" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs>'+pretty+'<clipPath id="cut">'+path(outer,'white')+'</clipPath></defs>'
 s+=path(outer,ink,'#100e19',7)+'<g clip-path="url(#cut)">'+path(outer,fill('ink'))
const rect=(x,y,w,h,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>'

 // Keep the painting in the frame's SVG coordinate system. WebKit can
 // composite positioned HTML in foreignObject above the plaque at (0,0).
 {
  const file='ferry/mantle-cards-'+slot.page+'.webp'
  const src=globalThis.RELAY_MEDIA?.[file]||file
  s+=`<svg class="hf-paint" x="7" y="${y0}" width="${size}" height="${size}" overflow="hidden" viewBox="${slot.x} ${slot.y} 288 288"><image width="1776" height="2072" preserveAspectRatio="none" href="${esc(src)}"/></svg>`
 }
 s+=rect(0,y0-1,360,31,fill('sky'))+rect(0,artEnd-82,360,83,fill('curtain'))+rect(0,artEnd,360,630-artEnd,fill('floor'))

 const cap=d=>path(d,fill('top'),metal,1.9)
// The full width plaque turns into the two shoulders of the frame.
s+=cap('M9 35V50A171 37 0 0 0 351 50V0H9Z')
s+=mirror(stroke('M19 49Q23 64 74 73',edge,1.1,.78))

 s+=stroke(outer,silk,12,.9)+stroke(outer,shade,7,.7)
 if(lamps.length)s+=rect(27,fy-.65,306,1.3,fill('accent'))+diamond(180,fy,5,gold)+mirror(diamond(52,fy,2.6,gold)+diamond(169,fy,1.65,light))
 if(shared&&summary.length<17)s+=mirror(star(45,fy+30,5.4,gold))
 // Frame filaments converge on the same cost seal as the hand.
s+=mirror(stroke('M15 531Q26 580 91 581Q134 581 160 594',metal,1.5,.9)+stroke('M20 537Q37 579 96 577Q136 578 160 592',edge,.85,.65)+diamond(138,585,2.4,light))
s+='</g>'+stroke(outer,metal,2.25)+decoration(key)
s+=circ(180,602,23.3,'#061d2180')+circ(180,599,23.5,'#132d33',metal,1.25)+circ(180,599,20.5,order?'#ffda8d':'#ffdb8f')+path('M159.5 599a20.5 20.5 0 0 1 41 0Q180 566 159.5 599Z','#fff3bf')

 // Scope fragment references when an inspector is nested over another view.
 const scope='hf-'+id.replace(/[^a-z0-9_-]/gi,'')+'-'
 s=(s+'</svg>').replaceAll('url(#','url(#'+scope).replaceAll(' id="',' id="'+scope)
 const stats=lamps.map(({name,value})=>{
   const kind=marks[name.toLowerCase()],small=lamps.length>4||String(value).length>2
   return '<div data-part="'+esc(name.toLowerCase())+'"'+(parseInt(value)===0?' data-out':'')+'><dt title="'+esc(name)+'">'+(kind?'<svg viewBox="0 0 32 32" aria-hidden="true">'+icon(kind,16,16,31)+'</svg><span class="hf-sr">'+esc(name)+'</span>':'<span>'+esc(name)+'</span>')+'</dt><dd'+(small?' class="hf-small"':'')+'>'+esc(value.replaceAll(' / ','/'))+'</dd></div>'
 }).join('')
 const help=passiveHelp[type]
 const related=passive ? '<p><strong>Signature · '+esc(signatureName)+'</strong><br>'+esc(signature.text)+'</p>' : ''
 const heading=crew ? [order?rarity:title,membership,order?(owner||crew.name):passive?'Passive':''].filter(Boolean).join(' · ') : title+' · '+(order?'Order':def.isGeneral?'General ability':'Passive')
 const titlePx=Math.min(36,Math.floor(375/Math.max(title.length,1)))
 const statLine=stats?'<dl class="hf-stats" style="top:'+(statY-23)/6.28+'%">'+stats+'</dl>':''
 const copyTop=stats?fy:typeY+9
 const footer=actions?'<div class="hf-actions">'+actions+'</div>':''
 return '<article class="fc-detail herald-card" data-card-inspected="'+esc(id)+'" data-fd-land="'+key+'" data-kind="'+(order?'order':'crew')+'" aria-label="'+esc(title)+' details" style="--hf-ink:'+ink+';--hf-shade:'+shade+';--hf-edge:'+light+';--hf-title:'+titlePx+'">'+
 '<div class="hf-face">'+s+'<h2 data-user-text>'+esc(title)+'</h2>'+
 '<div class="hf-caption'+(crew?' hf-member':'')+'"'+(order&&owner?' data-part="owner"':'')+' style="top:'+(typeY-14)/6.28+'%">'+esc(meta)+'</div>'+statLine+
 '<div class="hf-info" style="top:'+copyTop/6.28+'%"><button type="button" class="hf-explain" aria-expanded="false" style="--hf-word:'+Math.min(shared?29:24,Math.floor(404/summary.length))+'">'+esc(summary)+'</button>'+
 (shared?'':'<div class="hf-short" tabindex="0">'+description+'</div>')+'</div>'+
 '<div class="hf-cost"'+(onBoard?'':' data-part="cost"')+' aria-label="'+(def.isGeneral?'Ability cost, ':'')+esc(seal)+' energy">'+esc(seal)+'</div>'+
 '<aside hidden class="hf-help" role="region" aria-label="'+esc(summary)+' details"><button class="hf-dismiss" type="button" aria-label="Close explanation">×</button><div class="hf-body" tabindex="0"><small>'+esc(heading)+'</small><h3>'+esc(summary)+'</h3><div class="fc-rule">'+description+'</div>'+
 builderNote(construction)+related+(help?'<p>'+esc(help)+'</p>':'')+(facts?'<dl>'+facts+'</dl>':'')+status+notes+'</div></aside>'+
 '<button type="button" class="tide-close hf-exit'+(closeMode==='builder'?' wb-sheet-close':'')+'" data-close '+(closeMode==='deck'?'id="def-back"':'')+' aria-label="'+closeLabel+'">×</button></div>'+footer+'</article>'
}
function toggle(card,open){
 const key=card.querySelector('.hf-explain'),help=card.querySelector('.hf-help')
 help.hidden=!open
 key.setAttribute('aria-expanded',String(open))
 if(open)help.querySelector('.hf-body').scrollTop=0
 ;(open?help.querySelector('.hf-dismiss'):key).focus({preventScroll:true})
}
if(typeof document!=='undefined'){
 document.addEventListener('click',event=>{
  const button=event.target.closest?.('.hf-explain,.hf-dismiss')
  if(!button)return
  event.stopPropagation()
  toggle(button.closest('.herald-card'),button.getAttribute('aria-expanded')==='false')
 },true)
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return
  const help=document.querySelector('.herald-card .hf-help:not([hidden])')
  if(help){event.preventDefault();event.stopImmediatePropagation();toggle(help.closest('.herald-card'),false)}
 },true)
}
return panel

})()
