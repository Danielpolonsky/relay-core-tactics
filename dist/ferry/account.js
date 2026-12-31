// The Account page: a posted notice for guests, the player's own gatehouse once
// signed in. app.js supplies plain values and wires every control by id.
import {roofArt,footArt,signArt,lampArt} from './collection.js'
import {crewPortrait} from './field.js'

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const go='<svg class="ac-go" viewBox="-2.5 0 14 14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M1.5 1.5L7 7 1.5 12.5"/></svg>'
const rule='<svg class="ac-rule" viewBox="0 0 278 12" aria-hidden="true"><path fill="none" stroke="#211c2a" stroke-width="1.5" stroke-linecap="round" d="M4 6H96M182 6H274"/><path fill="#ab4229" d="M139 0L143.3 6 139 12 134.7 6Z"/><path fill="#211c2a" d="M120 2.6L122.4 6 120 9.4 117.6 6ZM158 2.6L160.4 6 158 9.4 155.6 6Z"/></svg>'
const line='<svg class="ac-line" aria-hidden="true" viewBox="0 0 390 16" preserveAspectRatio="none" fill="none"><path d="M-6 4Q195 20 396 4" stroke="#5f3a2c" stroke-width="4.4"/><path d="M-6 4Q195 20 396 4" stroke="#c99757" stroke-width="3"/><path d="M-6 4Q195 20 396 4" stroke="#5f3a2c" stroke-width="2.85" stroke-dasharray="1 3.75" opacity=".55"/></svg>'
const lantern=side=>`<svg class="ac-lantern" data-side="${side}" aria-hidden="true" viewBox="0 0 40 62"><defs><radialGradient id="ac-${side}" gradientUnits="userSpaceOnUse" cx="0" cy="14" r="17"><stop stop-color="#fff6cf"/><stop offset=".55" stop-color="#ffd07a"/><stop offset="1" stop-color="#e58a3c"/></radialGradient></defs><g transform="translate(20 20) scale(.95)" fill="none"><path d="M0-8V-1" stroke="#3b2430" stroke-width="1.8"/><path d="M-7-2H7L9 3H-9Z" fill="#8c3a28"/><path d="M-9 3H9Q15 14 9 26H-9Q-15 14-9 3Z" fill="url(#ac-${side})"/><path d="M-3.4 3Q-6 14-3.4 26M3.4 3Q6 14 3.4 26M-12 10H12M-12 19H12" stroke="#b8622d" stroke-width=".9" opacity=".75"/><path d="M-9 26H9L6.5 30H-6.5Z" fill="#8c3a28"/><path d="M0 30V39M-2 33V38M2 33V38" stroke="#d9843f" stroke-width="1.4"/></g></svg>`
const historyButton='<button id="match-history" type="button" class="ac-cloth" data-cloth="teal">Match history &amp; stats</button>'
const privacy='<a class="ac-text ac-night" href="./privacy/">Privacy Policy</a>'
const back='<button type="button" class="ac-back" data-home-tab="battle" aria-label="Back to Home"><svg viewBox="0 0 18 18" aria-hidden="true"><path fill="none" stroke="#fff1d3" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M11.5 2.5L5 9 11.5 15.5"/></svg></button>'
const region=html=>`<div class="account-page-scroll" role="region" aria-label="Account" data-user-text>${html}</div>`
const title=(text,size)=>`<h1 class="ac-title" data-title="${text}" style="--size:${size}">${text}</h1>${rule}`

const words={
 signin:{label:'Sign in',size:62,lead:'Your decks and progress, on this device.'},
 create:{label:'Create account',size:41,lead:'No email needed.'},
 recover:{label:'Reset password',size:38,lead:'Use your saved key and choose a new password.'}
}
export const accountLabel=mode=>(words[mode]||words.signin).label

function guest(mode){
 const {label,size,lead}=words[mode],create=mode==='create',recover=mode==='recover',other=mode==='signin'?'create':'signin'
 return `${region(`${back}<div class="ac-post" data-mode="${mode}">${recover?'':'<i class="ac-king" aria-hidden="true"></i>'}<div class="ac-paper">
  ${title(label,size)}<p class="ac-lead">${lead}</p>
  ${recover?'<p class="ac-warn">Your one-time key signs out every other device. Relay cannot recover accounts without it.</p>':'<button type="button" id="acct-google" class="ac-google" disabled>Checking Google…</button><p class="ac-or">or</p>'}
  <form id="account-form" novalidate>
   <div class="ac-field"><div><label for="acct-user">Username</label>${create?'<small>3–20 characters</small>':''}</div><input id="acct-user" name="username" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" required aria-describedby="acct-user-err"><p id="acct-user-err" class="ac-error" hidden></p></div>
   ${recover?'<div class="ac-field"><div><label for="acct-recovery">Recovery key</label></div><input id="acct-recovery" maxlength="96" autocomplete="off" autocapitalize="none" spellcheck="false" required></div>':''}
   <div class="ac-field"><div><label for="acct-pass">${recover?'New password':'Password'}</label>${mode==='signin'?'':'<small>8+ characters</small>'}</div><div class="ac-secret"><input id="acct-pass" name="password" type="password" maxlength="128" autocomplete="${mode==='signin'?'current-password':'new-password'}" required aria-describedby="acct-pass-err"><button type="button" id="pw-toggle" class="ac-show" aria-controls="acct-pass" aria-pressed="false" aria-label="Show password">Show</button></div><p id="acct-pass-err" class="ac-error" hidden></p></div>
   <p id="account-error" class="ac-error" role="alert" hidden></p>
  </form>
  ${create?'<p class="ac-warn ac-next">Afterwards, set up a recovery key in Account.</p>':recover?'':'<button type="button" class="ac-text" data-account-mode="recover">Forgot password?</button>'}
 </div></div>
 <div class="ac-hang">${line}<button id="account-submit" class="ac-main" type="submit" form="account-form">${label}</button>
  <div class="ac-pair">${lantern('l')}<button type="button" class="ac-second" data-account-mode="${other}">${words[other].label}</button>${lantern('r')}</div>${mode==='signin'?historyButton:''}${privacy}</div>`)}`
}

// Numbers are unknown, not zero, until the account's collection has answered.
function lamp(part,label,value,side,row,of=''){
 const known=value!=null
 return `<div class="ac-lamp" data-side="${side}" data-row="${row}"${value?' data-lit':''}${value>999?' data-long':''}>${lampArt(part,value>0)}<dt><span>${label}</span></dt><dd>${known?value.toLocaleString('en-US')+(of?`<small>/${of}</small>`:''):'<span aria-label="Not available yet">–</span>'}</dd></div>`
}
const row=(name,value,body,cls='')=>`<details class="ac-more ${cls}"><summary><span>${name}</span><span class="ac-value">${value}${go}</span></summary><div>${body}</div></details>`

function gatehouse(v){
 const p=v.progress
 const recovery=v.googleOnly?'<p class="ac-row account-recovery"><span>Account recovery</span><span class="ac-value">Managed by Google</span></p>':
  row('Recovery key',v.recoveryEnabled?'Set':'Not set',`<p>A single-use key resets your password if you lose it. No email needed.${v.recoveryEnabled?' A new key replaces the old one.':''}</p>
   <form id="recovery-generate"><div class="ac-field"><div><label for="recovery-current">Current password</label></div><input id="recovery-current" type="password" autocomplete="current-password" maxlength="128" required></div><p id="recovery-status" class="ac-error" role="status" hidden></p><button type="submit" class="ac-cloth" data-cloth="sand">Generate recovery key</button></form>
   <div id="recovery-reveal" hidden><p>Save this key privately now. It will never be shown again.</p><output id="recovery-key"></output><button id="recovery-hide" type="button" class="ac-cloth" data-cloth="sand">I saved it</button></div>`,'account-recovery')
 return region(`<div class="ac-gate"><h1 class="ac-sr">Account</h1><i class="ac-wall" aria-hidden="true"></i>${footArt}
  <section class="account-progression" aria-label="Account progression"><div class="ac-stage">
   <div class="ac-scene" aria-hidden="true">${v.general==='mechanarch'?'<i class="ac-figure ac-regent"></i>':`<span class="ac-figure">${crewPortrait(v.general)}</span>`}</div><i class="ac-cord" data-side="a"></i><i class="ac-cord" data-side="b"></i>${roofArt(false)}
   <p class="account-who">${signArt(134)}<b>${esc(v.name)}</b></p>
   <dl>${lamp('trophies','Trophies',p?.trophies,'a',0)}${lamp('factions','Factions',p?.factions,'a',1,4)}${lamp('ranked','Ranked wins',p?.wins,'b',0)}${lamp('wins','All wins',p?.verified,'b',1)}</dl></div>
   <p class="ac-arena">${p?`<b>${esc(p.arena)}</b>Level cap ${p.cap}`:v.connecting?'Collection progress is connecting. Try Sync now if unavailable.':'Your progress is saved to your account.'}</p></section>
  <div class="ac-desk"><div class="ac-row sync-line"><p><i class="sync-dot ${v.dot}"></i><span role="status" class="audit-sync-copy">${esc(v.sync)}</span></p><button id="sync-now" type="button" class="ac-cloth" data-cloth="teal">Sync now</button></div>
   ${p?row('Ranked record',`<span class="ac-score"><span><b>${p.wins}</b>W</span> <span><b>${p.losses}</b>L</span> <span><b>${p.draws}</b>D</span></span>`,'<p>All wins counts verified wins in every mode.</p><p><strong>General XP</strong> is earned by individual generals. See Factions for each general.</p>'):''}
   ${row('Practice',esc(v.rank),v.record)}
   ${historyButton}
   ${recovery}
   <div class="ac-last"><button id="sign-out" type="button" class="ac-cloth" data-cloth="sand">Sign out</button>${privacy}</div>
   <p class="ac-public">Your username is your public player name.</p></div></div>`)
}

export function accountPage(view){
 if(!view.online)return region(`${back}<div class="ac-post" data-mode="offline"><i class="ac-king" aria-hidden="true"></i><div class="ac-paper">${title('Account',58)}<p class="ac-lead">Accounts: website or installed app. Offline decks stay on this device.</p>${historyButton}</div></div>`)
 return view.name?gatehouse(view):guest(view.mode)
}

// Usernames run to 20 characters. Shrink one line until it would be hard to
// read, then use two lines.
export function fitAccountName(root){
 const name=root?.querySelector('.account-who b')
 if(!name)return
 name.style.removeProperty('--fit');delete name.dataset.lines
 const room=parseFloat(getComputedStyle(name).maxWidth),size=parseFloat(getComputedStyle(name).fontSize),width=name.scrollWidth
 if(!(width>room))return
 const fit=Math.floor(size*room/width*10)/10
 if(fit<15)name.dataset.lines='2'
 else name.style.setProperty('--fit',fit+'px')
}
