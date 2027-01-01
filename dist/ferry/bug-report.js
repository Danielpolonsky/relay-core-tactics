// Keep this independent of the game modal stack. The player can return to
// a selected unit, an open inspector or a partially completed form.
const REPORT_VERSION='0.15.11'
const visible=selector=>[...document.querySelectorAll(selector)].find(e=>e.getClientRects().length&&!e.closest('[inert],[hidden]'))
// Only static interface labels. Never use a player's text or the identity
// of a card or unit as a key for a private draft.
const reportViews=[
 ['#keep-match','Confirm concede'],['#keep-training','Confirm skip'],
 ['#keep-attempt','Confirm restart'],['#training-reconnect','Training recovery'],
 ['#continue-tutorial','Resume tutorial'],['#return-tutorial','Lesson pause'],
 ['#return-game,#trial-resume,.rope-pause','Pause'],['#result-home,.result-sheet','Result'],
 ['.battle-picker','Battle picker'],['.match-setup','Match setup'],
 ['#resume-match','Resume match'],['#ranked-cancel','Ranked queue'],['#ranked-start','Ranked'],
 ['#online-ready','Friend lobby'],['#online-join','Join friend'],['#online-back','Friend match'],
 ['#arena-practice','Arenas'],['#trial-back','Starter trial'],['#all-training','Help'],
 ['#acct-recovery','Account recovery'],['#sync-now','Account'],
 ['#choose-replay','Import replay'],['#history-import','Match history'],
 ['.painted-inspector,.hf-explain,#inspector-codex','Card inspector'],
 ['#sp-tab-evolution','Progression'],['#sp-back','Collection'],['#gallery-back','Gallery'],
 ['.journal-sheet','Journal'],['.battle-evo-sheet','Battle upgrades'],
 ['[data-cancel-delete]','Deck confirmation'],['#deck-name','Deck editor'],['.difficulty-sheet','Difficulty']
]
const knownViews=new Set(reportViews.map(([,name])=>name))
function screenAtOpen(context){
 const modal=visible('#modal-root .modal')
 const lesson=visible('#ferry-lesson section')
 const campaign=document.querySelector('#app[data-view]')
 const parts=[]
 if(visible('#rotate-hint'))parts.push('Rotate device')
 if(campaign)parts.push('Campaign',campaign.dataset.view)
 if(lesson||context.step&&!modal?.querySelector('.home-shell'))parts.push('Tutorial '+context.lesson,lesson?.closest('#ferry-lesson').dataset.step||context.step)
 if(modal){
  const crewTab=visible('#modal-root .crew-inspection [data-crew-page][aria-selected=true]')
  const view=reportViews.find(([selector])=>modal.matches(selector)||visible('#modal-root .modal :is('+selector+')'))
  if(view)parts.push(view[1])
  if(crewTab)parts.push('Unit details',crewTab.id.replace('crew-tab-',''))
  else if(modal.querySelector('.home-shell'))parts.push('Home',context.tab)
  else parts.push([...modal.classList].filter(c=>!['modal','standard-sheet','has-inner-paper'].includes(c)).join(' ')||'Dialog')
  const pane=visible('#modal-root .modal [role=tabpanel][id],#modal-root .modal [role=tab][aria-selected=true][id]')
  if(!crewTab&&pane)parts.push(pane.id)
  const gallery=visible('.realm-library[data-gallery]')
  if(gallery)parts.push(gallery.dataset.gallery)
  const hub=visible('.fp-hub [aria-current=page]')
  if(hub)parts.push(hub.getAttribute('aria-label').split(',')[0])
  const account=visible('.ac-post[data-mode]')
  if(account)parts.push(account.dataset.mode)
  const deck=visible('.relay-deck-catalog[data-tab]')
  if(deck)parts.push('Decks',deck.dataset.tab)
  if(visible('.hf-help:not([hidden])'))parts.push('Ability details')
  const inspected=visible('[data-card-inspected]')
  if(inspected)parts.push(inspected.dataset.cardInspected)
  const action=modal.querySelector('button[id]:not([data-close]),input[id]')
  if(!crewTab&&action&&!hub&&!modal.querySelector('.home-shell'))parts.push(action.id)
 }
 if(!parts.length){
  parts.push(context.page||'Battle',context.mode,context.phase,context.action,context.unit)
  if(document.body.classList.contains('placing-structure'))parts.push('Construction')
  else if(document.body.classList.contains('deploy-mode'))parts.push('Deploy')
  else if(document.body.classList.contains('building-mode'))parts.push('Building details')
  else if(document.body.classList.contains('card-mode'))parts.push('Order')
 }
 if(visible('.art-settings[open],.secondary-settings[open],.log-settings,.rope-pause details[open],.rp-options[open],.rp-drawer:not([hidden])'))parts.push('Settings')
 if(visible('.lr-more:not([hidden])'))parts.push('More')
 if(visible('#ferry-guide'))parts.push('Guide')
 if(visible('#order-help'))parts.push('Order help')
 if(visible('.wb-sheet:not([hidden])'))parts.push('Deck editor')
 return parts.filter(Boolean).join(' / ').slice(0,240)
}

// Private labels never read arbitrary DOM values or gameplay state.
export function reportLabel(screen){
 const safe=screen.split(' / ').filter(label=>knownViews.has(label)||/^(Unit details|stats|abilities|about|Construction|Deploy|Building details|Order|Ability details|Order help|signin|create|recover|campaign|unlock|rewards|meet|sight|shoot|construct|ready|melt|victory|Home|More|Decks|Settings|Guide|Campaign|Chests|Rewards|Achievements|Battle|Online battle|Campaign battle|Replay|Rotate device|Tutorial [1-3]|starter|goal|move|hit|rest|recruit|lend|refill|protocol|crossfire|trade|ultimate|warn|win|catalog|builder|friends|account|factions|battle)$/.test(label))
 return [...new Set(safe)].join(' / ')||'Dialog'
}

export function installBugReport(context){
 const privateBuild=REPORT_VERSION.includes('-private.')
 const deviceOnly=globalThis.RELAY_STANDALONE||!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||!/^https?:$/.test(location.protocol)
 const button=document.createElement('button'),dialog=document.createElement('dialog')
 button.id='bug-report';button.type='button';button.textContent='Bug report'
 button.setAttribute('aria-haspopup','dialog')
 dialog.id='bug-form'
 dialog.setAttribute('aria-labelledby','bug-title')
 dialog.innerHTML=`<form>
  <div class="bug-head"><h2 id="bug-title">Bug report</h2><button type="button" id="bug-close">Close</button></div>
  <p id="bug-screen"></p>
  <label for="bug-comment">What went wrong?</label>
  <textarea id="bug-comment" maxlength="2000" required autofocus placeholder="What did you do, and what happened instead?"></textarea>
  <p>Only your comment, screen and game version go to the developer. Leave out personal information and passwords.</p>
  <div class="bug-actions"><span role="status" aria-live="polite"></span><button type="submit">Send report</button></div>
 </form>`
 if(privateBuild){
  dialog.querySelector('textarea + p').textContent='Saved only on this '+(deviceOnly?'device':'computer')+'. Nothing goes to the developer. Leave out names, codes, passwords and hand details.'
  dialog.querySelector('[type=submit]').textContent='Save locally'
  dialog.querySelector('textarea').spellcheck=false
 }
 document.body.append(button,dialog)
 document.documentElement.classList.add('reports-on')
 const form=dialog.querySelector('form'),comment=form.querySelector('textarea'),send=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]')
 const drafts=new Map(),version='v'+REPORT_VERSION
 let current
 // Keep Send and Close inside the visible area above the phone keyboard.
 function fit(){
  const viewport=window.visualViewport
  if(!dialog.open||!viewport)return
  dialog.style.height=viewport.height+'px'
  dialog.style.top=viewport.offsetTop+'px'
 }
 dialog.onclose=()=>{
  window.visualViewport?.removeEventListener('resize',fit)
  window.visualViewport?.removeEventListener('scroll',fit)
 }
 function open(){
  const screen=privateBuild?reportLabel(screenAtOpen(context())):screenAtOpen(context())
  current=drafts.get(screen)||{screen,comment:'',message:''}
  form.querySelector('#bug-screen').textContent=screen+' · '+version
  comment.value=current.comment
  refresh()
  dialog.showModal()
  fit()
  window.visualViewport?.addEventListener('resize',fit)
  window.visualViewport?.addEventListener('scroll',fit)
 }
 function refresh(){
  status.textContent=current.message
  comment.readOnly=!!current.sending
  send.disabled=!!current.sending||!current.comment.trim()
 }
 comment.oninput=()=>{
  current.comment=comment.value
  current.id=null;current.message=''
  if(comment.value)drafts.set(current.screen,current)
  else drafts.delete(current.screen)
  refresh()
 }
 // Capture before tutorial click guards and game-wide keyboard shortcuts.
 window.addEventListener('click',event=>{
  if(button.contains(event.target)){event.stopImmediatePropagation();open()}
  else if(dialog.contains(event.target)){
   event.stopImmediatePropagation()
   if(event.target.id==='bug-close')dialog.close()
  }
 },true)
 window.addEventListener('keydown',event=>{
  if(dialog.open||event.target===button)event.stopImmediatePropagation()
 },true)
 form.onsubmit=async event=>{
  event.preventDefault()
  if(send.disabled)return
  const draft=current
  if(privateBuild&&deviceOnly){
   try{
    const key='relay.private.report.'+crypto.randomUUID()
    localStorage.setItem(key,JSON.stringify({version,screen:draft.screen,comment:draft.comment}))
    drafts.delete(draft.screen);draft.comment=comment.value=''
    draft.message='Saved on this device.'
   }catch{draft.message='Could not save. Your note is still here.'}
   refresh();return
  }
  if(globalThis.RELAY_STANDALONE||!/^https?:$/.test(location.protocol)){
   draft.message='This copy is offline. Copy your note and send it in the online game.'
   refresh();return
  }
  draft.sending=true;draft.message='Sending…';refresh()
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000)
  try{
   draft.id??=crypto.randomUUID()
   // WebKit sends Origin: null on no-referrer POSTs. Share only the
   // origin so the worker can authenticate the source without a URL path.
   const response=await fetch('/api/bug-reports',{method:'POST',credentials:'omit',referrerPolicy:'strict-origin',redirect:'error',mode:'same-origin',
    headers:{'Content-Type':'application/json'},signal:abort.signal,
    body:JSON.stringify({id:draft.id,version,screen:draft.screen,comment:draft.comment})})
   if(response.status===429){draft.message='Too many reports. Try again later.';return}
   if(!response.ok){
    draft.message=response.status===403?'Report blocked. Open the game directly and try again.':
     response.status===409?'Report ID already used. Your note is here. Try again.':
     response.status>=500?'Report service unavailable. Your note is here. Try again later.':
     'Report rejected ('+response.status+'). Your note is still here.'
    if(response.status===409)draft.id=null
    return
   }
   if((await response.json()).saved!==true)throw Error()
   drafts.delete(draft.screen)
   draft.message=privateBuild?'Saved on this computer.':'Report sent. Thank you!';draft.comment=''
   if(current===draft)comment.value=''
  }catch{draft.message=privateBuild?'Couldn’t confirm local save. Your note is here.':'Couldn’t confirm delivery. Your note is here. Try again when connected.'}
  finally{clearTimeout(timer);draft.sending=false;if(current===draft)refresh()}
 }
}
