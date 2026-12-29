import {attach as attachTraining} from './training-save.js';
import {Account} from './account.js';
const api='/api/auth/google';
const GOOGLE_MARK='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.72 1.22 9.22 3.6l6.86-6.86C35.9 2.38 30.45 0 24 0 14.62 0 6.51 5.38 2.56 13.22l8.03 6.23C12.49 13.74 17.8 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.08-.38-4.55H24v9.02h12.94c-.58 2.97-2.26 5.49-4.79 7.17l7.73 6C44.39 38.02 46.98 31.95 46.98 24.55Z"/><path fill="#FBBC05" d="M10.59 28.55A14.9 14.9 0 0 1 9.8 24c0-1.58.27-3.1.76-4.55l-8.03-6.23A23.87 23.87 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l8.03-6.23Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.15 1.45-4.94 2.3-8.17 2.3-6.2 0-11.51-4.24-13.41-9.95l-8.03 6.23C6.51 42.62 14.62 48 24 48Z"/></svg>';
const allowedEntry=x=>['ranked','campaign'].includes(x)?x:'default';
const destination=entry=>'/?onboarding=1'+(entry==='ranked'?'&play=ranked':entry==='campaign'?'&entry=campaign':'');
const css=()=>{if(!document.querySelector('link[data-relay-google-css]')){const el=document.createElement('link');el.rel='stylesheet';el.href=new URL('./google-account.css',import.meta.url);el.dataset.relayGoogleCss='1';document.head.append(el);}};
async function send(path,body){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const r=await fetch(api+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store',signal:controller.signal});
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data)throw Object.assign(Error(data?.error||'Google sign-in is unavailable right now.'),{status:r.status});
  return data;
 }catch(e){if(e.name==='AbortError')throw Error('Connection timed out. Try again.');throw e;}finally{clearTimeout(timer);}
}
export async function wireGoogleAccount(button,{entry='default',onError=()=>{}}={}){
 if(!button||location.protocol==='file:')return;
 css();button.classList.add('relay-google-button');button.hidden=false;button.disabled=true;button.innerHTML=GOOGLE_MARK+'<span>Checking Google…</span>';
 try{
  const status=await send('/status');if(!button.isConnected)return;
  if(!status.available){button.innerHTML=GOOGLE_MARK+'<span>Google sign-in unavailable</span>';button.title='Google sign-in is not configured on this site yet.';return;}
  button.disabled=false;button.innerHTML=GOOGLE_MARK+'<span>Continue with Google</span>';
  button.onclick=async()=>{
   button.disabled=true;button.querySelector('span').textContent='Opening Google…';
   try{
    const data=await send('/start',{entry:allowedEntry(entry)}),url=new URL(data.url);
    if(url.origin!=='https://accounts.google.com'||url.pathname!=='/o/oauth2/v2/auth')throw Error('Invalid Google sign-in address.');
    location.assign(url.href);
   }catch(e){if(button.isConnected){button.disabled=false;button.querySelector('span').textContent='Continue with Google';onError(e.message);}}
  };
 }catch{if(button.isConnected){button.innerHTML=GOOGLE_MARK+'<span>Google sign-in unavailable</span>';button.title='Google sign-in could not be reached. Try username/password or retry later.';}}
}
export async function finishGoogleAccount(root=document.querySelector('[data-google-finish]')){
 if(!root)return;
 const intro=root.querySelector('[data-google-intro]'),form=root.querySelector('[data-google-form]'),field=root.querySelector('[data-google-username]'),submit=root.querySelector('[data-google-submit]'),error=root.querySelector('[data-google-error]'),again=root.querySelector('[data-google-back]');
 const showError=msg=>{error.textContent=msg;error.hidden=false;};let entry='default';
 const status=new URLSearchParams(location.search).get('result');
 // The redirect contains only a fixed outcome literal; it never contains
 // a session, Google code, provider ID, or any Google credentials.
 if(status){history.replaceState(null,'',location.pathname);intro.textContent=status==='cancelled'?'Google sign-in was cancelled.':'Google sign-in could not be verified.';again.hidden=false;return;}
 const complete=async(username)=>{
  submit.disabled=true;error.hidden=true;intro.textContent='Finishing your sign-in…';
  try{
   const data=await send('/complete',username===undefined?{}:{username});
   if(typeof data.token!=='string'||!data.profile?.username||data.profile.googleOnly!==true)throw Error('Could not finish account sign-in. Start again.');
   const account=new Account();account.adopt(data.token,data.profile);
   if(username!==undefined){
    attachTraining(account,true);
    // New accounts keep the guest's first-route locks, as password sign-up does.
    try{if(localStorage.getItem('relay.first-route.v1:guest:')==='on')localStorage.setItem('relay.first-route.v1:'+account.name.toLowerCase(),'on');}catch{/* Sign-in still completes without storage. */}
   }
   location.replace(destination(allowedEntry(data.entry||entry)));
  }catch(e){
   if(e.status===401){form.hidden=true;intro.textContent='This sign-in has expired. Start again.';again.hidden=false;}
   else if(e.status===409&&username!==undefined){intro.textContent='Choose a Relay username.';showError(e.message);field.focus();}
   else{intro.textContent='Google sign-in could not finish.';showError(e.status?e.message:'Check your connection and try again.');again.hidden=false;}
   submit.disabled=false;
  }
 };
 try{
  const data=await send('/complete');entry=allowedEntry(data.entry);
  if(data.needsUsername){
   intro.textContent='Choose your Relay username. This is what rivals will see.';form.hidden=false;field.focus();again.hidden=false;
   form.onsubmit=e=>{e.preventDefault();const value=field.value.trim();if(!/^[A-Za-z0-9_-]{3,20}$/.test(value)){showError('Use 3–20 letters, numbers, - or _.');field.focus();return;}void complete(value);};
  }else await complete(undefined);
 }catch(e){intro.textContent=e.status===401?'This sign-in expired. Start again.':'We couldn’t reach Google sign-in. Check your connection or use your Relay username and password.';again.hidden=false;}
}
if(document.querySelector('[data-google-finish]'))void finishGoogleAccount();
