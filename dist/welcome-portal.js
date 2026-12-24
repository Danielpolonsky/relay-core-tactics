import {warmPortalSign} from './welcome-portal-sign.js';
import {mountPortalAmbient} from './welcome-portal-ambient.js';
// Illustrated first-visit scene, camera and input lock. The existing app owns
// the tutorial/skip actions; this module never creates a player or match.
const baseArt='first-chapter-assets/welcome-portals.webp';
const tallArt='first-chapter-assets/welcome-portals-tall.webp';
const portrait=()=>matchMedia('(max-aspect-ratio: 3/4)').matches;
export const welcomePortalArt=()=>portrait()?tallArt:baseArt;
export async function warmWelcomePortal(){
 const sign=warmPortalSign().catch(()=>null),image=new Image();image.src=welcomePortalArt();
 try{await Promise.race([image.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('art timeout')),4000))]);await Promise.race([sign,new Promise(resolve=>setTimeout(resolve,250))]);return true;}catch{return false;}
}
export function welcomePortalHTML(ready=true){
 return `<h2 id="welcome-portal-title" class="portal-sr">Your first battle</h2><p class="portal-sr" id="welcome-portal-description">Learn the basics or jump straight in.</p><div class="portal-world${ready?'':' portal-art-failed'}"><div class="portal-camera"><picture><source media="(max-aspect-ratio: 3/4)" srcset="${tallArt}"><img class="portal-art" src="${baseArt}" alt="" draggable="false"></picture><button type="button" id="first-tutorial-start" class="portal-choice portal-left" aria-label="Play tutorial"><span>Play tutorial</span></button><button type="button" id="first-tutorial-skip" class="portal-choice portal-right" aria-label="Skip for now. Find the tutorial anytime in Learn" data-close><span>Skip for now<small>Find it anytime in Learn</small></span></button><div class="portal-aura" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>`;
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
function animate(el,frames,options){
 if(!el.animate)return {finished:delay(options.duration)};
 return el.animate(frames,{fill:'forwards',...options});
}
export function bindWelcomePortal(dialog,{choose,reduced=false}={}){
 const world=dialog.querySelector('.portal-world'),camera=dialog.querySelector('.portal-camera'),art=dialog.querySelector('.portal-art'),aura=dialog.querySelector('.portal-aura'),choices=[...dialog.querySelectorAll('.portal-choice')];
 let locked=false;
 dialog.setAttribute('aria-describedby','welcome-portal-description');
 dialog.tabIndex=-1;dialog.focus({preventScroll:true});
 art.addEventListener('error',()=>world.classList.add('portal-art-failed'));
 art.addEventListener('load',()=>world.classList.remove('portal-art-failed'));
 const ambient=mountPortalAmbient({dialog,world,camera,art,reduced});
 async function enter(choice){
  if(locked||!dialog.isConnected)return;locked=true;ambient.pause();
  dialog.dataset.entering=choice;dialog.setAttribute('aria-busy','true');choices.forEach(b=>{b.disabled=true;b.setAttribute('aria-disabled','true');});
  const reduce=typeof reduced==='function'?reduced():reduced;
  const fade=document.createElement('div');fade.className='welcome-portal-veil';fade.dataset.path=choice;fade.setAttribute('aria-hidden','true');document.body.append(fade);
  const motion=!reduce&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!world.classList.contains('portal-art-failed')&&!document.hidden;
  try{
   if(motion){
    const c=camera.getBoundingClientRect(),v=world.getBoundingClientRect();
    // A true zoom around the doorway's center, followed by translation so
    // the selected doorway (rather than the page center) fills the viewport.
    const targetX=choice==='tutorial'?.318:.765,targetY=choice==='tutorial'?Number(getComputedStyle(camera).getPropertyValue('--left-center')):Number(getComputedStyle(camera).getPropertyValue('--right-center'));
    const px=c.width*targetX,py=c.height*targetY;
    const dx=v.left+v.width/2-(c.left+px),dy=v.top+v.height/2-(c.top+py);
    camera.style.transformOrigin=px+'px '+py+'px';
    aura.style.left=targetX*100+'%';aura.style.top=targetY*100+'%';aura.dataset.path=choice;
    animate(aura,[{opacity:0,scale:.72},{opacity:.48,scale:.9,offset:.22},{opacity:1,scale:1.05,offset:.52},{opacity:1,scale:1.28}],{duration:900,easing:'ease-in-out'});
    const zoom=Math.max(4.5,v.width/(c.width*(choice==='tutorial'?.29:.24))*1.18);
    const move=animate(camera,[{transform:'translate3d(0,0,0) scale(1)'},{transform:`translate3d(${dx*.50}px,${dy*.50}px,0) scale(1.34)`,offset:.38},{transform:`translate3d(${dx*.86}px,${dy*.86}px,0) scale(2.4)`,offset:.68},{transform:`translate3d(${dx}px,${dy}px,0) scale(${zoom})`}],{duration:900,easing:'cubic-bezier(.38,.04,.37,1)'});
    const cover=animate(fade,[{opacity:0},{opacity:0,offset:.57},{opacity:.32,offset:.77},{opacity:1}],{duration:900,easing:'linear'});
    await Promise.race([Promise.allSettled([move.finished,cover.finished]),delay(990)]);
   }
   fade.style.opacity='1';
   // The persistent cover is outside modal-root so a synchronous modal or
   // async ranked-entry replacement cannot expose an intermediate screen.
   fade.getAnimations?.().forEach(a=>a.cancel());
   await choose(choice);ambient.dispose();
   await nextPaint();
  } catch(error){
   if(dialog.isConnected){
    camera.getAnimations?.().forEach(a=>a.cancel());aura.getAnimations?.().forEach(a=>a.cancel());delete dialog.dataset.entering;dialog.removeAttribute('aria-busy');locked=false;
    choices.forEach(b=>{b.disabled=false;b.removeAttribute('aria-disabled');});ambient.resume();
    choices[choice==='tutorial'?0:1].focus({preventScroll:true});
   }
   console.error('Welcome portal destination unavailable',error);
  } finally {
   const out=animate(fade,[{opacity:1},{opacity:0}],{duration:motion?250:0,easing:'ease-out'});
   await Promise.race([Promise.resolve(out.finished).catch(()=>{}),delay(300)]);
   fade.remove();
  }
 }
 choices[0].onclick=()=>void enter('tutorial');
 choices[1].onclick=()=>void enter('skip');
}
