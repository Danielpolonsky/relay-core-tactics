// A turn notice belongs above the clipped board, never inside a moving matchup layer.
const DUR={enter:250,hold:1850,exit:330};let cancelCurrent=null,serial=0;
const textures=[];export function warmTurnArt(){
 if(textures.length)return;for(const name of ['garden/folio.webp','lagoon/kit.webp','garden/page.webp']){const im=new Image();im.decoding='async';im.src=new URL(name,import.meta.url);textures.push(im);im.decode?.().catch(()=>{});}
}
export function clearTurnNote(){serial++;cancelCurrent?.();cancelCurrent=null}
export function announceTurn({label,tip='',own=true,reduce=false,ready=()=>true}){
 clearTurnNote();if(document.hidden)return;const ticket=serial;warmTurnArt();
 // A complete rendered HUD frame must occur between removing the fly-in and starting this animation.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(ticket!==serial||document.hidden||!ready())return;
  const note=document.createElement('div');note.id='match-turn-note';note.setAttribute('role','status');note.setAttribute('aria-live','polite');note.setAttribute('aria-atomic','true');note.dataset.side=own?'own':'rival';
  const card=document.createElement('div');card.className='turn-note-card';const badge=document.createElement('i');badge.className='tn-crown';badge.setAttribute('aria-hidden','true');
  const title=document.createElement('strong');title.textContent=label;card.append(badge,title);
  if(tip){const sub=document.createElement('small');sub.textContent=tip;card.append(sub);}
  note.append(card);document.body.append(note);
  const vp=window.visualViewport,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const place=()=>{const a=document.querySelector('#board')?.getBoundingClientRect();if(!a)return;const vw=vp?.width||innerWidth,vh=vp?.height||innerHeight,vx=vp?.offsetLeft||0,vy=vp?.offsetTop||0;
   const w=Math.min(314,Math.max(164,vw*.63),vw-24);note.style.width=w+'px';const h=card.offsetHeight, cx=clamp(a.x+a.width*.5,vx+w*.5+10,vx+vw-w*.5-10),cy=clamp(a.y+a.height*.47,vy+h*.5+16,vy+vh-h*.5-16);
   note.style.left=(cx-w*.5)+'px';note.style.top=(cy-h*.5)+'px';};
  place();window.addEventListener('resize',place);vp?.addEventListener('resize',place);
  let timeout,anim,closed=false;const remove=()=>{if(closed)return;closed=true;clearTimeout(timeout);anim?.cancel();note.remove();window.removeEventListener('resize',place);vp?.removeEventListener('resize',place);document.removeEventListener('visibilitychange',visibility);if(cancelCurrent===remove)cancelCurrent=null;};
  const visibility=()=>{if(document.hidden)clearTurnNote()};document.addEventListener('visibilitychange',visibility);cancelCurrent=remove;
  note.dataset.readableMs=String(DUR.hold);
  // Give the reader a complete hold *after* a fully visible frame, even when WebKit
  // has to composite a busy board. One long animation could spend the hold offscreen.
  const hold=()=>{if(closed)return;requestAnimationFrame(()=>{if(closed)return;requestAnimationFrame(()=>{
   if(closed)return;timeout=setTimeout(()=>{if(closed)return;
    if(reduce||!card.animate){remove();return;}
    anim=card.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-8px) scale(.985)'}],{duration:DUR.exit,easing:'ease-in',fill:'forwards'});
    anim.finished.then(remove,()=>{});
   },DUR.hold);
  });});};
  if(!reduce&&card.animate){
   anim=card.animate([{opacity:0,transform:'translateY(12px) scale(.95)'},{opacity:1,transform:'none'}],{duration:DUR.enter,easing:'cubic-bezier(.18,.7,.25,1)'});
   anim.finished.then(hold,()=>{});
  }else hold();
 }));
}
