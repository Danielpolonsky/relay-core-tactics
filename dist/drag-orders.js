// Leave taps, long presses, and native zoom panning alone. Capture on
// the window so a hand redraw cannot orphan an active touch.
export function dragOrders(getPlan,board,xy){
 let press=null,block=0;
 const selector='#hand [data-card],[data-deploy-pick],#tokens .unit,[data-crew],#selected-details .order-art,[data-actor],[data-deploy]:not(:disabled)';
 function cleanup(){
  const old=press;press=null;
  if(!old?.plan)return;
  old.ghost.remove();old.plan.clearPreview();document.body.classList.remove('order-drag');
  if(document.body.hasPointerCapture(old.id))document.body.releasePointerCapture(old.id);
  block=performance.now()+600
 }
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
   document.body.append(a.ghost);document.body.classList.add('order-drag');
   plan.preview();
   try{document.body.setPointerCapture(a.id)}catch{}
  }
  if(e.cancelable)e.preventDefault();
  const cell=point(e),valid=cell&&a.plan.allowed(cell);
  a.ghost.style.transform='translate3d('+(e.clientX-32)+'px,'+(e.clientY-104)+'px,0)';
  a.ghost.classList.toggle('valid',!!valid);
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
 window.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return;
  const plan=press.plan,cell=plan&&point(e);cleanup();
  if(!plan)return;
  if(e.cancelable)e.preventDefault();
  if(cell)plan.drop(cell)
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
