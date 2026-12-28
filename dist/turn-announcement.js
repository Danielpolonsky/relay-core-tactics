// A turn ribbon crosses the open water above the hexes and is gone in 600ms.
// It never takes input, and it never sits over a tile, a unit or a control.
const DUR={enter:140,hold:330,exit:130,still:900};let cancelCurrent=null,serial=0;
const textures=[];export function warmTurnArt(){
 if(textures.length)return;for(const name of ['garden/folio.webp','lagoon/kit.webp','garden/page.webp']){const im=new Image();im.decoding='async';im.src=new URL(name,import.meta.url);textures.push(im);im.decode?.().catch(()=>{});}
}
export function clearTurnNote(){serial++;cancelCurrent?.();cancelCurrent=null}
const box=q=>{const r=document.querySelector(q)?.getBoundingClientRect();return r?.width&&r.height?r:null};
// The gap between the HUD plates, the turn seal, the reserves flag and the
// first row of hexes. Measured live, so every screen size keeps its own gap.
export function openWater(){
 const field=box('#board .ff-land')&&box('.board-wrap')||box('#board');if(!field)return null;
 const tiles=box('#tiles'),tile=box('#tiles [data-hex]');
 const firstRow=tiles?.top??field.top+field.height*.3;
 const seal=box('#board-zoom'),flag=box('#ferry-reserves'),menu=box('#menu');
 const left=Math.max(field.left,seal&&seal.top<firstRow?seal.right:field.left)+4,right=Math.min(field.right,flag&&flag.top<firstRow?flag.left:field.right)-4;
 // A general stands taller than the hex it holds.
 const report=box('#turn-recap:not([hidden])')||box('#action-caption:not([hidden])');
 const bottom=Math.min(firstRow-(tile?.height||0)*.3,(report?.top??Infinity)-3),owner=box('#ferry-owner');
 let top=Math.max(field.top,menu&&menu.top<firstRow?menu.bottom:field.top)+4;
 // An ultimate paints its name just above the first row. Use the gap beside
 // the turn counter for the brief ribbon instead of covering that name.
 const head=box('#ferry-head');
 if(!owner&&head&&flag&&document.querySelector('#ufx-air,.ufx-still')){
  const start=head.left+head.width*.31,stop=flag.left-3;
  // The invisible menu hit area extends beyond the painted 12cqw header.
  const ribbonTop=head.top+head.width*.125;
  if(stop-start>=120)return {left:start,right:stop,top:ribbonTop,bottom:ribbonTop+32,free:false};
 }
 // Sit below the standing turn plate whenever both fit.
 if(owner&&owner.bottom>top&&bottom-owner.bottom>=32)top=owner.bottom+2;
 return {left,right,top,bottom,free:document.body.classList.contains('board-focus')||bottom-top<24||right-left<110};
}
let live;
function speak(text){
 if(!live?.isConnected){live=document.createElement('div');live.id='match-turn-live';live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');live.style.cssText='position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none';document.body.append(live);}
 // The ribbon is brief, so the spoken line outlives it.
 live.textContent='';setTimeout(()=>{live.textContent=text},30);
}
export function announceTurn({label,tip='',own=true,reduce=false,ready=()=>true}){
 clearTurnNote();if(document.hidden)return;const ticket=serial;warmTurnArt();
 // A complete rendered HUD frame must occur between removing the fly-in and starting this animation.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(ticket!==serial||document.hidden||!ready())return;
  const note=document.createElement('div');note.id='match-turn-note';note.setAttribute('aria-hidden','true');note.dataset.side=own?'own':'rival';
  const card=document.createElement('div');card.className='turn-note-card';const badge=document.createElement('i');badge.className='tn-crown';
  const title=document.createElement('strong');title.textContent=label;card.append(badge,title);
  if(tip){const sub=document.createElement('small');sub.textContent=tip;card.append(sub);}
  const initialGap=openWater();
  note.append(card);document.body.append(note);speak(tip?label+'. '+tip:label);
  const vp=window.visualViewport,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  let initialGapForFrame=initialGap;
  const place=()=>{const vw=vp?.width||innerWidth,vh=vp?.height||innerHeight,vx=vp?.offsetLeft||0,vy=vp?.offsetTop||0,water=initialGapForFrame||openWater();initialGapForFrame=null;if(!water)return;
   const room=water.free?vw*.5:water.right-water.left,w=clamp(room,126,196);note.style.width=w+'px';const h=card.offsetHeight;
   // Enlarged and very short boards have no open water; there it hugs the top edge.
   const cx=water.free?vx+vw/2:(water.left+water.right)/2,cy=water.free?vy+h/2+10:(water.top+Math.max(water.bottom,water.top+h))/2;
   note.style.left=clamp(cx-w/2,vx+6,vx+vw-w-6)+'px';note.style.top=clamp(cy-h/2,vy+4,vy+vh-h-4)+'px';};
  place();window.addEventListener('resize',place);vp?.addEventListener('resize',place);
  let timeout,anim,closed=false;const remove=()=>{if(closed)return;closed=true;clearTimeout(timeout);anim?.cancel();note.remove();window.removeEventListener('resize',place);vp?.removeEventListener('resize',place);document.removeEventListener('visibilitychange',visibility);if(cancelCurrent===remove)cancelCurrent=null;};
  const visibility=()=>{if(document.hidden)clearTurnNote()};document.addEventListener('visibilitychange',visibility);cancelCurrent=remove;
  const total=DUR.enter+DUR.hold+DUR.exit;note.dataset.readableMs=String(reduce?DUR.still:DUR.hold);
  if(reduce||!card.animate){timeout=setTimeout(remove,DUR.still);return;}
  anim=card.animate([{opacity:0,transform:'translateX(-34px)',easing:'cubic-bezier(.2,.8,.2,1)'},{opacity:1,transform:'none',offset:DUR.enter/total},{opacity:1,transform:'none',offset:(DUR.enter+DUR.hold)/total,easing:'cubic-bezier(.4,0,1,1)'},{opacity:0,transform:'translateX(30px)'}],{duration:total,fill:'both'});
  anim.finished.then(remove,()=>{});timeout=setTimeout(remove,total+500);
 }));
}
