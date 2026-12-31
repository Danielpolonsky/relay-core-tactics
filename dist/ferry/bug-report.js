// Keep this independent of the game modal stack. The player can return to
// a selected unit, an open inspector or a partially completed form.
const REPORT_VERSION='0.15.8'
const visible=selector=>[...document.querySelectorAll(selector)].find(e=>e.getClientRects().length&&!e.closest('[inert],[hidden]'))
function screenAtOpen(context){
 const modal=visible('#modal-root .modal')
 const lesson=visible('#ferry-lesson section')
 const campaign=document.querySelector('#app[data-view]')
 const parts=[]
 if(visible('#rotate-hint'))parts.push('Rotate device')
 if(campaign)parts.push('Campaign',campaign.dataset.view)
 if(lesson||context.step&&!modal?.querySelector('.home-shell'))parts.push('Tutorial '+context.lesson,lesson?.closest('#ferry-lesson').dataset.step||context.step)
 if(modal){
  if(modal.querySelector('.home-shell'))parts.push('Home',context.tab)
  else parts.push([...modal.classList].filter(c=>!['modal','standard-sheet','has-inner-paper'].includes(c)).join(' ')||'Dialog')
  const pane=visible('#modal-root .modal [role=tabpanel][id],#modal-root .modal [role=tab][aria-selected=true][id]')
  if(pane)parts.push(pane.id)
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
  if(action&&!hub&&!modal.querySelector('.home-shell'))parts.push(action.id)
 }
 if(!parts.length)parts.push(context.page||'Battle',context.mode,context.phase,context.action,context.unit)
 if(visible('.art-settings[open],.secondary-settings[open],.log-settings,.rope-pause details[open]'))parts.push('Settings')
 if(visible('.lr-more:not([hidden])'))parts.push('More')
 if(visible('#ferry-guide'))parts.push('Guide')
 if(visible('#order-help'))parts.push('Order help')
 if(visible('.wb-sheet:not([hidden])'))parts.push('Deck editor')
 return parts.filter(Boolean).join(' / ').slice(0,240)
}

export function installBugReport(context){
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
  const screen=screenAtOpen(context())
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
  if(globalThis.RELAY_STANDALONE||!/^https?:$/.test(location.protocol)){
   draft.message='This copy is offline. Copy your note and send it in the online game.'
   refresh();return
  }
  draft.sending=true;draft.message='Sending…';refresh()
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000)
  try{
   draft.id??=crypto.randomUUID()
   const response=await fetch('/api/bug-reports',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json'},signal:abort.signal,
    body:JSON.stringify({id:draft.id,version,screen:draft.screen,comment:draft.comment})})
   if(response.status===429){draft.message='Too many reports. Try again later.';return}
   if(!response.ok||(await response.json()).saved!==true)throw Error()
   drafts.delete(draft.screen)
   draft.message='Report sent. Thank you!';draft.comment=''
   if(current===draft)comment.value=''
  }catch{draft.message='Couldn’t confirm delivery. Your note is here. Try again when connected.'}
  finally{clearTimeout(timer);draft.sending=false;if(current===draft)refresh()}
 }
}
