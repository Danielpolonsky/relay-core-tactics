// Leave taps, long presses, and native zoom panning alone. Capture on
// the window so a hand redraw cannot orphan an active touch.
export function dragOrders(getPlan,board,xy){
 let press=null,block=0;
 const selector='#hand [data-card],[data-deploy-pick],#tokens .unit,[data-crew],#selected-details .order-art,[data-actor],[data-deploy]:not(:disabled)';
 function cleanup(){
  const old=press;press=null;
  if(!old?.plan)return;
  if(!old.sunk)old.ghost.remove();
  old.el.classList.remove('lifted');old.plan.clearPreview();document.body.classList.remove('order-drag','cycle-offer','cycle-over');
  if(document.body.hasPointerCapture(old.id))document.body.releasePointerCapture(old.id);
  block=performance.now()+600
 }
 // A card let go over Cycle drops the last little way into it.
 function sink(a,e){
  const to=a.plan.tray.center();
  if(!to||document.body.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches||!a.ghost.animate)return;
  a.sunk=true;
  a.ghost.animate([{transform:held(a),opacity:1},{transform:'translate3d('+(to.x-32)+'px,'+(to.y-52)+'px,0) scale(.25) rotate(14deg)',opacity:0}],{duration:190,easing:'cubic-bezier(.4,0,.8,.5)'}).finished.catch(()=>{}).then(()=>a.ghost.remove())
 }
 // Over Cycle the card settles in the middle of the open banner.
 const held=a=>{const c=a.plan.tray.center();return 'translate3d('+(c.x-32)+'px,'+(c.y-52)+'px,0) scale(.85) rotate(5deg)'};
 const tray=(e,a)=>!!a.plan.tray?.over(e.clientX,e.clientY,a.x);
 function point(e){
  const m=board.getScreenCTM();
  if(!m||!m.a||!m.d)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
  let best=null,distance=Infinity;
  for(const cell of press.plan.cells){
   const {x,y}=xy(cell),dx=Math.abs(pt.x-x),dy=Math.abs(pt.y-y);
   const d=dx*dx+dy*dy;
   if(d<distance){distance=d;best=cell}
  }
  return distance<46*46?best:null
 }
 function move(e){
  const a=press;if(!a||a.id!==e.pointerId)return;
  if(!a.plan){
   if(Math.hypot(e.clientX-a.x,e.clientY-a.y)<=10)return;
   const plan=getPlan(a.el);if(!plan){cleanup();return}
   a.plan=plan;
   a.ghost=document.createElement('div');a.ghost.className='relay-drag-ghost';
   a.ghost.setAttribute('aria-hidden','true');a.ghost.innerHTML=plan.art;
   document.body.append(a.ghost);document.body.classList.add('order-drag');document.body.classList.toggle('cycle-offer',!!plan.tray);a.el.classList.add('lifted');
   plan.preview();
   try{document.body.setPointerCapture(a.id)}catch{}
  }
  if(e.cancelable)e.preventDefault();
  const over=tray(e,a),cell=over?null:point(e),valid=cell&&a.plan.allowed(cell);
  a.ghost.style.transform=over?held(a):'translate3d('+(e.clientX-32)+'px,'+(e.clientY-104)+'px,0)';
  document.body.classList.toggle('cycle-over',over);
  a.ghost.classList.toggle('valid',!!valid||over);a.ghost.classList.toggle('settled',over);
  const key=cell&&cell.q+','+cell.r;
  if(key!==a.key){
   a.key=key;
   a.plan.preview(key)
  }
 }
 window.addEventListener('pointerdown',e=>{
  if(press)cleanup();block=0;
  if(e.button!==0||e.isPrimary===false||document.body.classList.contains('board-focus'))return;
  const el=e.target.closest?.(selector);
  if(el&&!el.disabled)press={el,x:e.clientX,y:e.clientY,id:e.pointerId}
 },true);
 window.addEventListener('pointermove',move,{capture:true,passive:false});
 // The hand never scrolls. Left to itself, a quick swipe counts as a fling and
 // the browser can swallow the next tap.
 window.addEventListener('touchmove',e=>{if(e.cancelable&&press?.el.matches('#hand [data-card],.crew-token'))e.preventDefault()},{capture:true,passive:false});
 window.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return;
  const a=press,plan=a.plan,over=plan&&tray(e,a),cell=plan&&!over&&point(e);if(over)sink(a,e);cleanup();
  if(!plan)return;
  if(e.cancelable)e.preventDefault();
  if(over)plan.tray.drop();
  else if(cell)plan.drop(cell)
 },true);
 window.addEventListener('click',e=>{if(e.detail&&block>performance.now()){e.preventDefault();e.stopImmediatePropagation();block=0}},true);
 // A mouse press transfers focus from the last button. Capturing the
 // button's blur here would cancel the new drag before its first move.
 window.addEventListener('blur',cleanup);
 for(const type of ['pointercancel','pagehide'])window.addEventListener(type,cleanup,true);
 document.addEventListener('visibilitychange',cleanup);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cleanup()},true);
 document.addEventListener('dragstart',e=>{if(e.target.closest?.(selector))e.preventDefault()},true)
}
