import {crewPortrait} from '../ferry/field.js'
import {TRACKS,firstChallengeFaction} from '../progression/campaign.js'
// A rehearsal uses exactly the current Campaign recipe, never an account
// deck, an old faction default, or a deck supplied by a URL.
export function starterTrialOptions(content,faction){
 const route=TRACKS.find(t=>t.faction===faction)
 if(!route)return null
 const target=firstChallengeFaction(faction)
 const rival=TRACKS.find(t=>t.faction===target)?.opponents[0]
 if(!rival)return null
 const deck=id=>content.assaultPresets.find(d=>d.id===id)
 const south=deck(route.deckId),north=deck(rival.deckId)
 if(!south||!north)return null
 return {objective:'assault',deploymentMode:'paid',mode:'solo',firstTeam:'S',
   difficulty:rival.difficulty,mapId:rival.mapId,south:structuredClone(south),north:structuredClone(north)}
}
// A selection only previews the starter. Campaign owns the explicit claim action.
const names=['mechanarch','matriarch','kingbriar','wintermere']
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function royalStarter({candidate,factions,generals,styles,faction,crew,orders,animate,hint}){
 const selection=factions.map((f,i)=>`<button type="button" class="codex-choice scene-${i} ${i===candidate?'chosen':''}"
  data-pick="${i}" aria-pressed="${candidate===i}" aria-label="${esc(f+', led by '+generals[i]+', '+styles[i])}">
  <span class="codex-hero">${crewPortrait(names[i]).replaceAll('href="ferry/','href="../ferry/')}</span>
  <span class="codex-name">${esc(f)}</span><small>${esc(styles[i])}</small>
  <span class="codex-bookmark" aria-hidden="true">✓</span>
 </button>`).join('')
 const details=faction?`<details class="codex-preview">
  <summary>Preview ${esc(generals[candidate])}’s crew</summary>
  <div class="codex-preview-panel">${esc(hint||faction.tagline)}<strong>Crew · ${esc(crew.join(' · '))}</strong><strong>Orders · ${esc(orders.join(' · '))}</strong></div>
 </details>`:'<p class="codex-instruction">Choose a general to preview their crew.</p>'
 return `<div class="body codex-body">
  <section class="codex-stage ${animate?'opening':'open'}" aria-label="Choose a starter">
   <div class="codex-heading">
    <h2>Choose your faction</h2>
    <p>Keep 6 crew, their personal actions and 2 faction orders. Choose 4 crew for battle.</p>
   </div>
   <div class="codex-book"><div class="codex-interactions">${selection}</div></div>
   <div class="codex-actions" aria-live="polite">
    ${details}
    <div class="codex-decide">
     ${faction?`<button type="button" class="woodbtn codex-try" data-trial="${esc(faction.id)}" aria-label="Try ${esc(factions[candidate])} in a practice battle" aria-describedby="codex-warning">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="#ffd98b" aria-hidden="true"><path d="M19 2L22 2 22 6 11 16 8 13ZM5 12L12 19 10 21 8 19 5 22 2 19 5 16 3 14Z"/></svg>Try a battle
     </button>`:''}
     <button type="button" class="woodbtn jade codex-confirm" ${candidate===null?'disabled':'data-confirm="1"'} aria-describedby="codex-warning"
      aria-label="${candidate===null?'Choose a faction before confirming':'Confirm Starter: '+esc(factions[candidate])}">${candidate===null?'Confirm starter':'Choose '+esc(factions[candidate])}</button>
    </div>
    <p class="codex-warning" id="codex-warning">Trials give no rewards. Your starter choice is permanent.</p>
   </div>
  </section>
 </div>`
}
function bindRoyalStarter(root){
 const stage=root.querySelector('.codex-stage.opening')
 if(!stage)return
 const finish=()=>stage.classList.replace('opening','open')
 if(document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches)finish()
 else stage.querySelector('.codex-choice:last-child').addEventListener('animationend',finish,{once:true})
}
export {royalStarter,bindRoyalStarter}
