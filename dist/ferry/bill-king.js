// The King who welcomes new players on the Playbill. The printed illustration
// is always in the page and shows first. Home's King fades in over it once his
// painted sheet and the empty window are ready. Reduced motion, a missing file
// or a canvas error leaves the illustration in place.
import {mount} from './harbor-king.js'
const WELCOME=['wave','bow','salute','light','chuckle','flourish','tap','bird']
// Start partway into his first breath so the wave comes about a second later.
const START=1.2
export const billKing=()=>`<relay-bill-king class="bill-stage"><span class="bill-view"><img class="bill-king" src="ferry/playbill-king.webp" width="750" height="924" alt="" decoding="async" draggable="false"></span></relay-bill-king>`

if(globalThis.customElements&&!customElements.get('relay-bill-king'))customElements.define('relay-bill-king',class extends HTMLElement{
 connectedCallback(){
  this.calm=matchMedia('(prefers-reduced-motion: reduce)')
  this.calm.addEventListener('change',this.sync)
  document.addEventListener('visibilitychange',this.sync)
  this.watch=new MutationObserver(this.sync);this.watch.observe(document.body,{attributes:true,attributeFilter:['class']})
  this.sync()
 }
 disconnectedCallback(){
  this.calm.removeEventListener('change',this.sync);document.removeEventListener('visibilitychange',this.sync)
  this.watch.disconnect();this.clear()
 }
 still(){return this.calm.matches||document.body.classList.contains('reduced-motion')}
 sync=()=>{
  this.stop()
  if(this.still()){this.clear();return}
  if(document.hidden)return
  if(!this.live)this.raise()
  else if(this.king)this.frame=requestAnimationFrame(this.tick)
 }
 raise(){
  if(this.failed)return
  const live=this.live=document.createElement('span');live.className='bill-live';live.setAttribute('aria-hidden','true')
  live.innerHTML='<img class="bill-window" src="ferry/playbill-window.webp" alt="" draggable="false"><span class="bill-cast"><span class="bill-actor"></span></span>'
  // A phone short of memory can drop the canvas. Show the print until it returns.
  live.addEventListener('contextlost',()=>{delete this.dataset.live},true)
  live.addEventListener('contextrestored',()=>{if(this.live===live&&this.king)this.dataset.live=''},true)
  this.querySelector('.bill-view').append(live)
  try{
   const king=mount(live.querySelector('.bill-actor'),0,{first:'wave',cast:WELCOME})
   this.leave=()=>king.destroy()
   Promise.all([king.ready,live.firstChild.decode()]).then(([painted])=>{
    if(this.live!==live)return
    if(!painted){this.fail();return}
    this.king=king;this.elapsed=START;king.draw(START);this.dataset.live='';this.sync()
   }).catch(()=>{if(this.live===live)this.fail()})
  }catch{this.fail()}
 }
 fail(){this.failed=true;this.clear()}
 stop(){cancelAnimationFrame(this.frame);this.frame=0;this.before=null}
 clear(){
  this.stop();this.leave?.();this.live?.remove()
  this.leave=this.live=this.king=null;delete this.dataset.live
 }
 tick=now=>{
  this.frame=requestAnimationFrame(this.tick)
  // The turn-your-phone notice covers him. Keep the wave for when it closes.
  if(this.closest('[inert]')){this.before=null;return}
  if(this.before!=null)this.elapsed+=Math.min(.1,(now-this.before)/1000)
  this.before=now
  try{this.king.draw(this.elapsed)}catch{this.fail()}
 }
})
