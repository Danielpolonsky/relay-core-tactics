// Guide a single control or expose the whole hand for an unaided choice.
export class TutorialSpotlight{
 constructor({onAction,onNext,onPause}){
  this.onAction=onAction;this.onNext=onNext;this.onPause=onPause;
  this.root=document.createElement('section');this.root.id='tutorial-guide';this.root.className='spotlight-tutorial';this.root.hidden=true;this.root.setAttribute('role','dialog');this.root.setAttribute('aria-modal','true');this.root.setAttribute('aria-labelledby','spotlight-title');
  this.root.innerHTML='<svg class="spotlight-veil" aria-hidden="true"><defs><marker id="spotlight-arrowhead" markerWidth="10" markerHeight="10" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="none" stroke="#ffd76a" stroke-width="2"/></marker></defs><path class="spotlight-shade" fill-rule="evenodd"/><circle class="spotlight-aura" opacity="0"/><g class="spotlight-isolated" aria-hidden="true"/><rect class="spotlight-ring" rx="13"/><path class="spotlight-arrow" marker-end="url(#spotlight-arrowhead)"/></svg><button type="button" id="spotlight-action" class="spotlight-action"></button><div class="spotlight-card"><div class="spotlight-top"><span id="spotlight-progress"></span><button type="button" id="tutorial-pause" aria-label="Pause or exit tutorial"><svg class="tutorial-exit-mark" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5 5l10 10M15 5L5 15" stroke="#794415" stroke-width="3" stroke-linecap="round" fill="none"/></svg> Exit tutorial</button></div><h2 id="spotlight-title"></h2><p id="spotlight-prompt" aria-live="polite"></p><button type="button" id="tutorial-next" class="primary"></button></div>';
  document.body.append(this.root);this.card=this.root.querySelector('.spotlight-card');this.action=this.root.querySelector('#spotlight-action');this.next=this.root.querySelector('#tutorial-next');
  this.cards=document.createElement('div');this.root.append(this.cards);
  this.action.onclick=()=>this.onAction();this.next.onclick=()=>this.current?.choices?this.onAction("hint"):this.onNext();this.root.querySelector('#tutorial-pause').onclick=()=>this.onPause();
  document.addEventListener('keydown',e=>{
   if(this.root.hidden||!document.querySelector('#kw-pop')?.hidden)return;
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.onPause();return;}
   if(e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();const items=[this.root.querySelector('#tutorial-pause'),...this.card.querySelectorAll('[data-kw]'),...this.cards.children,this.action,this.next].filter(el=>el&&!el.hidden),i=items.indexOf(document.activeElement);items[(i+(e.shiftKey?-1:1)+items.length)%items.length]?.focus({preventScroll:true});}
  },true);
  window.addEventListener('resize',()=>{if(!this.root.hidden){this.current?.target?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});this.lastLayout=null;this.layout();}});
 }
 show(data){
  const changed=this.root.hidden||this.current?.key!==data.key;this.current=data;this.root.hidden=false;document.querySelector('#app').inert=true;
  this.root.dataset.step=data.step;this.root.dataset.phase=data.phase;this.root.dataset.waiting=String(!data.interactive);
  this.root.querySelector('#spotlight-title').textContent=data.title;this.root.querySelector('#spotlight-prompt').textContent=data.prompt;this.root.querySelector('#spotlight-progress').textContent=data.progress.replace(/^Circuit buildings/i,'Buildings').replace(/\s+\/\s+/g,'/');
  this.action.hidden=!data.interactive||!!data.choices;
  if(changed){
   this.cards.replaceChildren();
   data.choices?.forEach((el,i)=>{
    const b=document.createElement('button');b.type='button';b.className='spotlight-action';b.dataset.lessonCard=i;
    b.setAttribute('aria-label',el.getAttribute('aria-label'));b.onclick=()=>this.onAction(i);this.cards.append(b);
   });
  }
  this.root.querySelector('.spotlight-arrow').style.display=data.choices?'none':'';
  this.action.setAttribute('aria-label',data.prompt);this.next.hidden=!!data.interactive&&!data.choices;this.next.textContent=data.choices?'Hint':data.nextLabel||'Continue';
  if(changed&&data.target){const r=data.target.getBoundingClientRect();if(r.top<8||r.bottom>innerHeight-8||r.left<0||r.right>innerWidth)data.target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}
  this.lastLayout=null;this.layout();if(!this.frame)this.tick();
  if(changed)(this.cards.firstElementChild||(data.interactive?this.action:this.next)).focus({preventScroll:true});
 }
 hide(){this.root.hidden=true;document.querySelector('#app').inert=false;cancelAnimationFrame(this.frame);this.frame=null;this.lastLayout=null;this.previousPlacement=null;}
 tick(){if(this.root.hidden){this.frame=null;return;}this.layout();this.frame=requestAnimationFrame(()=>this.tick());}
 layout(){
  const data=this.current,target=data?.target;if(!target?.isConnected)return;
  const isolated=target.closest?.('.unit,.building')||target.closest?.('[data-wrap]')?.querySelector('.lily-paver');
  const r=target.getBoundingClientRect(),w=innerWidth,h=innerHeight,small=Math.max(r.width,r.height)<40,pad=small?3:7,min=small?22:44;
  // The lit ring hugs the real target (small units stay distinct from their neighbours); the invisible tap area stays 44px.
  const box={x:Math.max(4,r.x-(Math.max(min,r.width)-r.width)/2-pad),y:Math.max(4,r.y-(Math.max(min,r.height)-r.height)/2-pad),w:Math.min(w-8,Math.max(min,r.width)+pad*2),h:Math.min(h-8,Math.max(min,r.height)+pad*2)};
  // The painted cost seal extends below the card button.
  const seal=target.querySelector('.ferry-card-cost');
  if(seal)box.h=Math.min(h-box.y-3,Math.max(box.h,seal.getBoundingClientRect().bottom-box.y+4));
  box.x=Math.min(box.x,w-box.w-4);box.y=Math.min(box.y,h-box.h-4);
  const hit={w:Math.max(44,box.w),h:Math.max(44,box.h)};hit.x=Math.max(0,Math.min(w-hit.w,box.x+box.w/2-hit.w/2));hit.y=Math.max(0,Math.min(h-hit.h,box.y+box.h/2-hit.h/2));
  const cw=this.card.offsetWidth,ch=this.card.offsetHeight;
  const cards=data.choices?.map(el=>{
   const c=el.getBoundingClientRect(),bottom=el.querySelector('.ferry-card-cost')?.getBoundingClientRect().bottom;
   return {x:c.x,y:c.y,width:c.width,height:Math.max(c.height,(bottom||0)-c.y)};
  })||[];
  const key=[...cards.flatMap(c=>[c.x,c.y,c.width,c.height]).map(Math.round),...Object.values(box).map(Math.round),w,h,cw,ch,data.key].join(':');if(key===this.lastLayout)return;this.lastLayout=key;
  cards.forEach((r,i)=>Object.assign(this.cards.children[i].style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'}));
  const svg=this.root.querySelector('svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);
  const x=box.x,y=box.y,bw=box.w,bh=box.h,k=12;
  const painted=isolated?.getScreenCTM(),layer=this.root.querySelector('.spotlight-isolated'),aura=this.root.querySelector('.spotlight-aura'),ring=this.root.querySelector('.spotlight-ring');
  layer.replaceChildren();
  if(painted){
   // Do not punch a square hole through the neighbouring sprites. Display the
   // selected board art itself, at its exact current board projection.
   this.root.querySelector('.spotlight-shade').setAttribute('d',`M0 0H${w}V${h}H0Z`);
   let copy=isolated.cloneNode(true);copy.removeAttribute('id');copy.removeAttribute('role');copy.removeAttribute('tabindex');copy.removeAttribute('aria-label');copy.removeAttribute('transform');copy.style.transform='none';copy.style.animation='none';copy.style.pointerEvents='none';
   copy.querySelectorAll('.unit-hit,.building-hit,.unit-name,[data-hex]').forEach(e=>e.remove());copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
   const projected=document.createElementNS('http://www.w3.org/2000/svg','g');
   projected.setAttribute('transform',`matrix(${painted.a} ${painted.b} ${painted.c} ${painted.d} ${painted.e} ${painted.f})`);projected.append(copy);layer.append(projected);
   for(const [key,value]of Object.entries({cx:x+bw/2,cy:y+bh/2,r:Math.max(19,Math.min(bw,bh)*.42),opacity:1}))aura.setAttribute(key,value);
   ring.setAttribute('opacity','0');
  }else{
   aura.setAttribute('opacity','0');ring.setAttribute('opacity','1');
   this.root.querySelector('.spotlight-shade').setAttribute('d',`M0 0H${w}V${h}H0Z M${x+k} ${y}H${x+bw-k}Q${x+bw} ${y} ${x+bw} ${y+k}V${y+bh-k}Q${x+bw} ${y+bh} ${x+bw-k} ${y+bh}H${x+k}Q${x} ${y+bh} ${x} ${y+bh-k}V${y+k}Q${x} ${y} ${x+k} ${y}Z`);
  }
  for(const [key,value]of Object.entries({x,y,width:bw,height:bh}))ring.setAttribute(key,value);
  Object.assign(this.action.style,{left:hit.x+'px',top:hit.y+'px',width:hit.w+'px',height:hit.h+'px'});
  {let tag=this.root.querySelector('.spotlight-tag');const name=small&&target.closest?.('.unit')?.getAttribute('aria-label')?.match(/^(?:Your|Rival) ([^.]+)\./)?.[1];if(name){if(!tag){tag=document.createElement('span');tag.className='spotlight-tag';tag.setAttribute('aria-hidden','true');this.root.append(tag);}tag.textContent=name;tag.hidden=false;Object.assign(tag.style,{left:(x+bw/2)+'px',top:Math.max(2,y-22)+'px'});}else if(tag)tag.hidden=true;}
  // Anchor the panel to the same safe edge; move only if it would obscure
  // the target. Use the available side rails on roomy desktop viewports.
  const margin=14,gap=26,cx=(w-cw)/2,cy=(h-ch)/2,preferBottom=y+bh/2<h/2;
  const edges=[{edge:'bottom',x:cx,y:h-ch-margin},{edge:'top',x:cx,y:margin}],sides=[{edge:'left',x:margin,y:cy},{edge:'right',x:w-cw-margin,y:cy}];
  if(!preferBottom)edges.reverse();if(x+bw/2<w/2)sides.reverse();
  const choices=[...(w>=850?sides:edges),...(w>=850?edges:sides),{edge:'near-bottom',x:cx,y:y+bh+gap},{edge:'near-top',x:cx,y:y-ch-gap}];
  const overlap=c=>Math.max(0,Math.min(c.x+cw,x+bw+10)-Math.max(c.x,x-10))*Math.max(0,Math.min(c.y+ch,y+bh+10)-Math.max(c.y,y-10));
  const candidates=choices.map((c,i)=>({...c,x:Math.max(margin,Math.min(c.x,w-cw-margin)),y:Math.max(margin,Math.min(c.y,h-ch-margin)),rank:i}));
  // Keep the enemy general and its health visible while comparing cards.
  if(data.choices&&w<850){
   const top=Math.min(h*.42,y-ch-18);
   if(top>=margin)candidates.unshift({edge:'middle',x:cx,y:top,rank:-1});
  }
  const stable=c=>!data.choices&&this.previousPlacement?.edge===c.edge?0:1;
  candidates.sort((a,b)=>overlap(a)-overlap(b)||stable(a)-stable(b)||a.rank-b.rank);const place=candidates[0];this.previousPlacement=place;Object.assign(this.card.style,{left:place.x+'px',top:place.y+'px'});
  const center={x:x+bw/2,y:y+bh/2},cardCenter={x:place.x+cw/2,y:place.y+ch/2};
  const below=cardCenter.y>center.y,sx=Math.max(place.x+18,Math.min(center.x,place.x+cw-18)),sy=below?place.y-9:place.y+ch+9,ex=center.x,ey=below?y+bh+8:y-8;
  // In a side-by-side landscape layout, point at the nearest edge of
  // the actual target rather than below a button on the opposite rail.
  const horizontal=place.x+cw+14<x||x+bw+14<place.x;
  if(horizontal){const right=cardCenter.x<center.x,start=right?place.x+cw+8:place.x-8,end=right?x-8:x+bw+8,ay=Math.max(place.y+18,Math.min(center.y,place.y+ch-18));this.root.querySelector('.spotlight-arrow').setAttribute('d',`M${end+(right?-1:1)*Math.min(46,Math.abs(end-start))} ${center.y-12} Q${end+(right?-1:1)*17} ${center.y-9} ${end} ${center.y}`);}
  else this.root.querySelector('.spotlight-arrow').setAttribute('d',`M${ex-(ex>w/2?-1:1)*16} ${ey+(below?1:-1)*Math.min(40,Math.abs(sy-ey))} Q${ex} ${ey+(below?1:-1)*17} ${ex} ${ey}`);
 }
}
