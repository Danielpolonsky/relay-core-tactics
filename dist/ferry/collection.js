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

// Battle, catalog and deck-builder inspectors use live rule and keyword markup.
// The existing close hooks preserve focus, draft contents and scroll position.
export function collectionDetail(props) {
  const {id,title,rarity,rule='',cost,printedCost,owner,target,notes='',extra='',actions='',
    priceLabel=null,closeMode='battle',detailStats=[]}=props
  const def=CA?.[id] || CH?.[id]
  if (!def) return null
  const named = !def.isBuilding
  const face = def.isBuilding ? buildingArt(id,'S',112) : collectionFace(def,cost)
  const price = priceLabel ?? (cost != null ? cost+' energy' : '')
  const order = def.energy != null && !def.isBuilding
  const ability = order ? '' : def.passive?.name || def.ability?.name
  const details = extra === '<p>'+esc(ability)+'</p>' ? '' : extra
  const onBoard = !order && detailStats[0]?.[0]==='HP' && detailStats[1]?.[0]==='Shield'
  const statList = rows => rows.map(([name,value])=>`<div data-part="${esc(name==='HP'?'health':String(name).toLowerCase())}"><dt>${statGlyph(name)}${esc(name==='HP'?'Health':name)}</dt><dd>${esc(value).replace(/ \/ (.+)$/,'<i>/ $1</i>')}</dd></div>`).join('')
  // One sign carries every number, in the same order for reserves and the field.
  const deploy = !order && cost != null && !onBoard && detailStats.length
  const readingOrder = ['HP','Health','Shield','Move','Attack','Range']
  const sound = def.isBuilding && /^(.+) HP$/.exec(price)
  const rows = [...detailStats]
  if (sound) rows.push(['Health',sound[1]])
  const stats = statList(rows.sort((a,b)=>readingOrder.indexOf(a[0])-readingOrder.indexOf(b[0]))) + (deploy ? `<div data-part="cost"><dt>Deploy</dt><dd>${esc(cost)}<i>energy</i></dd></div>` : '')
  const line = (part,label,text) => text ? `<div data-part="${part}"><dt>${label}</dt><dd>${esc(text)}</dd></div>` : ''
  const changed = printedCost != null && printedCost !== cost
  const facts = (order ? line('cost','Costs',price) : '')+line('printed','Printed cost',changed ? printedCost+' energy':'')+
    line('owner','Played by',order && owner)+line('target','Target',target)
  const caption = [rarity,order ? 'Action card' : owner].filter(Boolean).map(esc).join(' · ')
  const status = [details,!onBoard && !order && !deploy && !sound && price ? '<p>'+esc(price)+'</p>' : ''].join('')
  const closeLabel = closeMode === 'deck' ? 'Back to Card Catalog' : 'Close card details'
  // The R01 card carries the visible name and cost. Repeat neither.
  return `<article class="fc-detail" aria-label="${esc(title)} details" data-card-inspected="${esc(id)}" data-fd-land="${esc(def.faction)}"${named?'':' data-unnamed'}>
    <header class="fd-rail"><div class="fc-caption" data-user-text>${caption}</div>
    <button class="fc-close${closeMode==='builder'?' wb-sheet-close':''}" type="button" data-close ${closeMode==='deck'?'id="def-back"':''} aria-label="${closeLabel}">×</button></header>
    <section class="fc-detail-body" tabindex="0" aria-label="Rules and stats">
      <h2 data-user-text>${esc(title)}</h2>
      <div class="fd-deck">
        <div class="fc-detail-portrait">${face}</div>
        <div class="fd-sign">${order || !stats ? '<dl class="fd-facts">'+facts+(stats||'')+'</dl>' : '<dl class="fc-stats">'+stats+'</dl>'}</div>
      </div>
      <div class="fd-copy">
        ${onBoard ? '<div class="fd-live"><div class="fc-notes">'+status+'</div></div>' : !order && status ? '<div class="fc-notes fd-status">'+status+'</div>' : ''}
        <div class="fd-ability">
          ${ability?'<div class="fd-skill" data-user-text>'+insignia(def.passive?'passive':'star')+esc(ability)+'</div>':''}
          <div class="fc-rule">${rule}</div>
        </div>
        ${notes||(order&&status)?'<div class="fc-notes fd-more">'+notes+(order?status:'')+'</div>':''}
      </div>
    </section>
    ${actions?'<footer class="fc-actions">'+actions+'</footer>':''}
  </article>`
}
