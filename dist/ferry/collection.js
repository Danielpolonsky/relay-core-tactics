import { CA, CH } from '../engine.js'
import { getRarityMeta } from '../rarity.js'
import { crewCard, orderCard } from './cards.js'
import { crewPortrait, buildingArt } from './field.js'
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
  const seal = cost ?? (order || def.isBuilding ? null : def.deploymentCost)
  const readingOrder = ['HP','Health','Shield','Move','Attack','Range']
  const sound = def.isBuilding && /^(.+) HP$/.exec(price)
  const rows = order ? orderLamps(def,rule,target) : [...detailStats]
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
  const facts = line('printed','Printed cost',changed ? printedCost+' energy' : '')+line('target','Target',target)
  const caption = [rarity,!order && owner].filter(Boolean).map(esc).join(' · ')
  const player = order && owner ? `<div class="fd-sign gd-owner"><dl><div data-part="owner"><dt>Played by</dt><dd>${esc(owner === 'Any crew' ? 'Any crew can play it' : owner)}</dd></div></dl></div>` : ''
  const status = [details,!onBoard && !order && seal == null && !sound && price ? '<p>'+esc(price)+'</p>' : ''].join('')
  const closeLabel = closeMode === 'deck' ? 'Back to Card Catalog' : 'Close card details'
  // Newsreader averages just under half an em. Long names shrink, then the
  // cloth widens to the lanterns and no further.
  const letters = Math.max(1,String(title).length)
  const nameSize = Math.min(letters > 6 ? 33 : 37,208/(letters*.5))
  const half = Math.round(Math.max(88,Math.min(122,letters*nameSize*.25+30)))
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
