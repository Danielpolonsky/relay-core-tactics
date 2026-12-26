import { CA, CH } from '../engine.js'
import { getRarityMeta } from '../rarity.js'
import { crewCard, orderCard } from './cards.js'
import { crewPortrait, buildingArt } from './field.js'
import { lantern } from './trimmings.js'
import { insignia, inspectionHarbor } from './insignia.js'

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

// Battle, catalog and deck-builder inspectors use live rule and keyword markup.
// The existing close hooks preserve focus, draft contents and scroll position.
export function collectionDetail(props) {
  const {id,title,rarity,rule='',cost,printedCost,owner,target,notes='',extra='',actions='',
    priceLabel=null,closeMode='battle',detailStats=[]}=props
  const def=CA?.[id] || CH?.[id]
  if (!def) return null
  const face = def.isBuilding ? buildingArt(id,'S',112) : collectionFace(def,cost)
  const price = priceLabel ?? (cost != null ? cost+' energy' : '')
  const changed = printedCost != null && printedCost !== cost
  const order = def.energy != null
  const ability = order ? '' : def.passive?.name || def.ability?.name
  const details = extra === '<p>'+esc(ability)+'</p>' ? '' : extra
  const onBoard = !order && detailStats[0]?.[0]==='HP' && detailStats[1]?.[0]==='Shield'
  const statList = rows => rows.map(([name,value])=>`<div><dt>${esc(name)}</dt><dd>${statGlyph(name)}${esc(value)}</dd></div>`).join('')
  const stats = statList(onBoard ? detailStats.slice(2) : detailStats)
  const live = onBoard ? `<div class="fd-live"><dl class="fc-stats">${statList(detailStats.slice(0,2))}</dl><div class="fc-notes">${details}</div></div>` : ''
  const line = (label,text) => text ? `<div><dt>${label}</dt><dd>${esc(text)}</dd></div>` : ''
  const facts = line('Printed cost',changed ? printedCost+' energy':'')+line('Target',target)+line('Played by',order && owner)
  const state = [!order && owner,!onBoard && price].filter(Boolean).map(esc).join(' · ')
  const closeLabel = closeMode === 'deck' ? 'Back to Card Catalog' : 'Close card details'
  return `<article class="fc-detail" aria-label="${esc(title)} details" data-card-inspected="${esc(id)}" data-fd-land="${esc(def.faction)}">
    <button class="fc-close${closeMode==='builder'?' wb-sheet-close':''}" type="button" data-close ${closeMode==='deck'?'id="def-back"':''} aria-label="${closeLabel}">×</button>
    <section class="fc-detail-body" tabindex="0" aria-label="Rules and stats">
      <div class="fc-detail-portrait">${inspectionHarbor()}${face}</div>
      <div class="fd-copy">
      ${live}
      <div class="fc-caption" data-user-text>${esc(rarity)}${state ? ' · '+state : ''}</div>
      <h2 data-user-text>${esc(title)}</h2>
      ${stats?'<dl class="fc-stats">'+stats+'</dl>':''}
      ${ability?'<div class="fd-skill" data-user-text>'+insignia(def.passive?'passive':'star')+esc(ability)+'</div>':''}
      <div class="fc-rule">${rule}</div>
      ${facts?'<dl class="fd-facts">'+facts+'</dl>':''}
      ${notes||(!onBoard&&details)?'<div class="fc-notes">'+notes+(onBoard?'':details)+'</div>':''}
      </div>
    </section>
    ${actions?'<footer class="fc-actions">'+actions+'</footer>':''}
  </article>`
}
