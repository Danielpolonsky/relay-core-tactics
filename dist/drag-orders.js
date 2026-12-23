// Leave taps, long presses, and native zoom panning alone. Capture on
// the window so a hand redraw cannot orphan an active touch.
export function dragOrders(getPlan,board,xy){
 let press=null,block=0;
 const selector='#hand [data-card],[data-deploy-pick],#tokens .unit,[data-crew],#selected-details .order-art,[data-actor],[data-deploy]:not(:disabled)';
 const svg='http://www.w3.org/2000/svg';
 function cleanup(){
  const old=press;press=null;
  if(!old?.plan)return;
  old.ghost.remove();old.rings.remove();document.body.classList.remove('order-drag');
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
   a.rings=document.createElementNS(svg,'g');a.rings.setAttribute('pointer-events','none');
   a.rings.setAttribute('aria-hidden','true');
   for(const cell of plan.cells){
    if(!plan.allowed(cell))continue;
    const {x,y}=xy(cell),ring=document.createElementNS(svg,'circle');
    ring.setAttribute('cx',x);ring.setAttribute('cy',y);ring.setAttribute('r',30);
    ring.setAttribute('class','drag-site');ring.setAttribute('data-site',cell.q+','+cell.r);
    a.rings.append(ring)
   }
   board.append(a.rings);
   try{document.body.setPointerCapture(a.id)}catch{}
  }
  if(e.cancelable)e.preventDefault();
  const cell=point(e),valid=cell&&a.plan.allowed(cell);
  a.ghost.style.transform='translate3d('+(e.clientX-32)+'px,'+(e.clientY-104)+'px,0)';
  a.ghost.classList.toggle('valid',!!valid);
  const key=cell&&cell.q+','+cell.r;
  if(key!==a.key){
   a.key=key;
   for(const el of a.rings.children)el.classList.toggle('drop-here',el.dataset.site===key)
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
 for(const type of ['pointercancel','blur','pagehide'])window.addEventListener(type,cleanup,true);
 document.addEventListener('visibilitychange',cleanup);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cleanup()},true);
 document.addEventListener('dragstart',e=>{if(e.target.closest?.(selector))e.preventDefault()},true)
}
