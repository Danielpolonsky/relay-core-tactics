// The garden around the battle board is alive. Bugs take turns crawling around the island's edge (along the ring of
// off-board hexes), stopping to eat the mushrooms, grass tufts and flowers that grow there. Anything eaten stays eaten
// for the rest of the match (saved per match in localStorage). One bug is always eating or on the move. Purely visual:
// nothing here touches the match state. drawTiles() (app.js) hands over the scene each time it redraws the board.
const NS='http://www.w3.org/2000/svg',STORE='relay.garden.v1',INK='#1e1620';
const el=(tag,attrs={},html='')=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(html)e.innerHTML=html;return e;};
const f1=n=>n.toFixed(1);

// ---- the plants: whole, part-eaten (progress 0..1) and eaten ----
// Base points (where a bug stands to eat) are relative to the plant's origin; `reach` is how far its leaves stick out.
const PLANT={
 grass:{base:4,reach:10,draw:id=>`<g class="sb-sway">${[['M-9 4c-2-8 0-15 3-18',0],['M0 4c0-9 1-16 4-20',1],['M8 4c1-7 0-12-3-16',2]].map(([d,i])=>`<g data-blade="${i}"><path d="${d}" stroke="#173b2b" stroke-width="6" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#4f9a5e" stroke-width="3" stroke-linecap="round" fill="none"/></g>`).join('')}</g>`,
  eat(g,p){g.querySelectorAll('[data-blade]').forEach((b,i)=>{const k=Math.min(1,Math.max(0,(p-i*.28)/.34));b.setAttribute('transform',`translate(0 4) scale(1 ${f1(1-k*.78)}) translate(0 -4)`);});if(p>=1)g.querySelector('.sb-sway')?.classList.remove('sb-sway');}},
 flower:{base:8,reach:12,draw:id=>`<path data-stem d="M0 8V-6" stroke="#102225" stroke-width="5"/><path data-stem d="M0 8V-6" stroke="#5a9b5e" stroke-width="2.4"/><g data-head><g stroke="#102225" stroke-width="2">${[0,72,144,216,288].map((a,i)=>`<ellipse data-petal="${i}" cx="${f1(7*Math.cos(a*Math.PI/180))}" cy="${f1(-9+7*Math.sin(a*Math.PI/180))}" rx="5" ry="5" fill="#f6c1d6"/>`).join('')}</g><circle data-heart cy="-9" r="3.6" fill="#f4c443" stroke="#102225" stroke-width="2"/></g>`,
  eat(g,p){g.querySelectorAll('[data-petal]').forEach((e,i)=>e.style.display=p>.12+i*.13?'none':'');const h=g.querySelector('[data-heart]');if(h)h.setAttribute('r',f1(Math.max(0,3.6*(1-Math.max(0,(p-.8)/.2)))));if(p>=1)g.querySelectorAll('[data-stem]').forEach(s=>s.setAttribute('d','M0 8V1'));}},
 mushroom:{base:8,reach:13,draw:id=>`<path d="M-3 8v-9h6v9z" fill="#efe3c6" stroke="#102225" stroke-width="2"/><mask id="gm-${id}" maskUnits="userSpaceOnUse" x="-20" y="-24" width="40" height="40"><rect x="-20" y="-24" width="40" height="40" fill="#fff"/><circle data-bite="0" cx="-14" cy="-5" r="0" fill="#000"/><circle data-bite="1" cx="2" cy="-18" r="0" fill="#000"/></mask><g mask="url(#gm-${id})"><path d="M-13 0c0-10 6-15 13-15s13 5 13 15z" fill="#df785e" stroke="#102225" stroke-width="2.2"/><circle cx="-5" cy="-7" r="2.4" fill="#fbf4e4"/><circle cx="5" cy="-4" r="1.8" fill="#fbf4e4"/></g>`,
  eat(g,p,side=1){const b=g.querySelectorAll('[data-bite]');if(b[0]){b[0].setAttribute('cx',f1(-14*side));b[0].setAttribute('r',f1(Math.min(1,p/.6)*15));}if(b[1])b[1].setAttribute('r',f1(Math.max(0,(p-.45)/.55)*10));}}
};

// ---- the bugs: side view, facing right, feet at y=0, head at about x=+11 ----
const LEGS=['M-6 -3l-2.5 3M0 -3l0 3M6 -3l2.5 3','M-6 -3l2.5 3M0 -3l-2.5 3M6 -3l-2.5 3'];
const BUG={
 ladybug:{speed:17,eat:5.5,draw:`<ellipse cx="0" cy=".6" rx="11" ry="2.2" fill="#0b1a14" opacity=".35"/><path data-legs d="${LEGS[0]}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/><g data-body><path d="M-10 -2.5a10 9.5 0 0 1 20 0z" fill="#e0483c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="-4.5" cy="-6.5" r="1.8" fill="${INK}"/><circle cx="2.5" cy="-8.6" r="1.6" fill="${INK}"/><circle cx="5.6" cy="-4.4" r="1.3" fill="${INK}"/><path d="M-6.5 -8.8q3-2.6 6.5-2.8" stroke="#ffb3a8" stroke-width="1.4" fill="none" stroke-linecap="round"/></g><g data-head><circle cx="11" cy="-4.4" r="4" fill="${INK}"/><circle cx="12.7" cy="-5.6" r="1.1" fill="#fff6e0"/><path d="M12 -7.8q2-4 5.2-4.4M10 -8q.2-4 2.4-5.4" stroke="${INK}" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`},
 beetle:{speed:12,eat:7,draw:`<ellipse cx="0" cy=".6" rx="13" ry="2.4" fill="#0b1a14" opacity=".35"/><path data-legs d="${LEGS[0]}" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/><g data-body><path d="M-12.5 -2.5c0-6 5-9.5 12-9.5s11 3.5 11 9.5z" fill="#2f7f73" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-1 -11.6v9" stroke="${INK}" stroke-width="1.4"/><path d="M-9 -6.5q3-3.6 7-4.2" stroke="#8fe0c8" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M3 -9.5q4 .4 6 3" stroke="#5fbfa8" stroke-width="1.2" fill="none" stroke-linecap="round"/></g><g data-head><path d="M9.5 -2.5a4.5 4.5 0 0 1 8 -2.5" fill="${INK}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M16.5 -4.5l3 -1.5M16.5 -2.8l3 .8" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/><circle cx="14.4" cy="-5.2" r=".9" fill="#d8f5ea"/></g>`},
 caterpillar:{speed:8,eat:4.5,draw:`<ellipse cx="0" cy=".8" rx="14" ry="2.2" fill="#0b1a14" opacity=".35"/>${[-12,-7,-2,3].map((x,i)=>`<circle data-cseg="${i}" cx="${x}" cy="-3.6" r="3.9" fill="${i%2?'#9fd062':'#86bf4c'}" stroke="${INK}" stroke-width="1.7"/>`).join('')}<g data-head><circle cx="9" cy="-5" r="4.6" fill="#b5dd72" stroke="${INK}" stroke-width="1.8"/><circle cx="10.6" cy="-6" r="1.1" fill="${INK}"/><path d="M8 -9.4l-1 -3.4M10.6 -9.2l1.2 -3.2" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/><circle cx="12" cy="-3.4" r=".8" fill="#e36b7b"/></g>`}
};
const BUG_ORDER=['ladybug','beetle','caterpillar'];

export function createGarden({isActive=()=>true,reduced=()=>false}={}){
 let scene=null,host=null,eaten=new Map(),bug=null,last=0,raf=0,turn=0,crumbs=[];
 const load=key=>{try{const s=JSON.parse(localStorage.getItem(STORE)||'null');return s?.key===key?new Map(s.eaten):new Map();}catch{return new Map();}};
 const save=()=>{try{localStorage.setItem(STORE,JSON.stringify({key:scene.key,eaten:[...eaten]}));}catch{}};
 const inView=(x,y,m=6)=>x>scene.view.x0+m&&x<scene.view.x1-m&&y>scene.view.y0+m&&y<scene.view.y1-m;
 const edible=()=>scene.items.filter(i=>!eaten.has(i.id)&&inView(i.x,i.y,10));
 const plantEl=id=>host?.querySelector(`[data-plant="${CSS.escape(id)}"]`);

 // A walk follows the ring around the island (shorter way round), then steps to the goal.
 function route(from,to){const R=scene.ring,n=R.length;if(n<3)return [to];const near=p=>{let k=0,d=1e9;R.forEach((r,i)=>{const v=(r.x-p.x)**2+(r.y-p.y)**2;if(v<d){d=v;k=i;}});return k;};
  const a=near(from),b=near(to),fw=(b-a+n)%n,bw=(a-b+n)%n,step=fw<=bw?1:-1,pts=[];for(let i=a;i!==b;i=(i+step+n)%n)pts.push(R[i]);pts.push(R[b]);
  if(pts.length>1&&Math.hypot(pts[1].x-from.x,pts[1].y-from.y)<Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y))pts.shift();
  const v=scene.view,cl=(n,a,b)=>Math.min(b,Math.max(a,n));return [...pts.map(p=>({x:cl(p.x,v.x0+8,v.x1-8),y:cl(p.y+6,v.y0+12,v.y1-4)})),to];}
 const standAt=(item,fromX)=>{const P=PLANT[item.kind],side=fromX<=item.x?1:-1;return {x:item.x-side*(P.reach*item.s+(item.kind==='mushroom'?9:8)),y:item.y+P.base*item.s,side};};
 // the nearest way off screen: an off-view ring hex, else straight out of the nearer side
 const offscreen=near=>{const v=scene.view,d=r=>(r.x-near.x)**2+(r.y-near.y)**2,R=scene.ring.filter(r=>!inView(r.x,r.y,-4)).sort((a,b)=>d(a)-d(b)),side=near.x<(v.x0+v.x1)/2?v.x0-18:v.x1+18;return R[0]&&d(R[0])<(side-near.x)**2?R[0]:{x:side,y:Math.min(v.y1-12,Math.max(v.y0+20,near.y))};};
 function plan(){if(!bug)return;const food=edible();
  if(bug.meals>=bug.appetite||(!food.length&&bug.wanders>=3)){const out=offscreen(bug);bug.path=route(bug,{x:out.x,y:out.y+6});bug.goal={leave:true};return;}
  if(food.length){const near=food.map(i=>({i,d:Math.hypot(i.x-bug.x,i.y-bug.y)})).sort((a,b)=>a.d-b.d),pick=near[Math.min(near.length-1,Math.random()<.7?0:1)].i,st=standAt(pick,bug.x);bug.path=route(bug,{x:st.x,y:st.y});bug.goal={eat:pick,side:st.side};return;}
  const spots=scene.ring.filter(r=>inView(r.x,r.y,14)),s=spots[Math.floor(Math.random()*spots.length)]||offscreen(bug);bug.wanders++;bug.path=route(bug,{x:s.x,y:s.y+6});bug.goal={sniff:true};}
 function spawn(){const kind=BUG_ORDER[turn++%BUG_ORDER.length],food=edible(),aim=food.length?food[Math.floor(Math.random()*food.length)]:{x:(scene.view.x0+scene.view.x1)/2,y:scene.view.y1},at=offscreen(aim);bug={kind,x:at.x,y:at.y+6,face:1,path:[],goal:null,meals:0,appetite:1+Math.floor(Math.random()*3),wanders:0,pause:0,t:0,eatT:0};plan();drawBug();}
 function drawBug(){host?.querySelector('.garden-bug')?.remove();if(!bug||!host)return;const g=el('g',{class:'garden-bug crit-anim','pointer-events':'none'},`<g data-flip>${BUG[bug.kind].draw}</g>`);host.append(g);bug.node=g;place();}
 function place(){const g=bug?.node;if(!g)return;const bob=bug.moving?Math.sin(bug.t*18)*.5:0;g.setAttribute('transform',`translate(${f1(bug.x)} ${f1(bug.y+bob)})`);g.firstChild.setAttribute('transform',`scale(${bug.face} 1)`);
  const legs=g.querySelector('[data-legs]');if(legs)legs.setAttribute('d',LEGS[bug.moving?Math.floor(bug.t*7)%2:0]);
  g.querySelectorAll('[data-cseg]').forEach((s,i)=>s.setAttribute('cy',f1(-3.6-(bug.moving?Math.max(0,Math.sin(bug.t*5-i*.9))*2.2:0))));
  const head=g.querySelector('[data-head]');if(head)head.setAttribute('transform',bug.eating?`rotate(${f1(Math.max(0,Math.sin(bug.t*15))*18)} 9 -4)`:'');
  g.style.opacity=inView(bug.x,bug.y,-2)?'1':'0';}
 function crumb(x,y,color){if(!host)return;const c=el('circle',{cx:f1(x),cy:f1(y),r:'1.2',fill:color,class:'crit-anim','pointer-events':'none'});host.append(c);crumbs.push({c,x,y,vx:(Math.random()-.5)*14,vy:-8-Math.random()*6,life:.8});}
 function tick(now){raf=requestAnimationFrame(tick);const dt=Math.min(.1,(now-(last||now))/1000);last=now;if(!scene||!host||!bug||reduced()||!isActive())return;
  bug.t+=dt;crumbs=crumbs.filter(k=>{k.life-=dt;k.vy+=40*dt;k.x+=k.vx*dt;k.y+=k.vy*dt;k.c.setAttribute('cx',f1(k.x));k.c.setAttribute('cy',f1(k.y));k.c.setAttribute('opacity',f1(Math.max(0,k.life/.8)));if(k.life<=0)k.c.remove();return k.life>0;});
  if(bug.pause>0){bug.pause-=dt;bug.moving=false;place();if(bug.pause<=0)plan();return;}
  if(bug.eating){const item=bug.eating,P=PLANT[item.kind],g=plantEl(item.id);bug.eatT+=dt;const p=Math.min(1,bug.eatT/BUG[bug.kind].eat);if(g)P.eat(g.firstChild,p,bug.goal.side);
   if(Math.random()<dt*4)crumb(item.x-bug.goal.side*P.reach*item.s*.6,item.y-4*item.s,item.kind==='mushroom'?'#df785e':item.kind==='flower'?'#f6c1d6':'#4f9a5e');
   if(p>=1){eaten.set(item.id,bug.goal.side);save();bug.eating=null;bug.meals++;bug.pause=.8+Math.random();}place();return;}
  const next=bug.path[0];if(!next){if(bug.goal?.leave){spawn();return;}if(bug.goal?.eat){const item=bug.goal.eat;if(eaten.has(item.id)){plan();return;}bug.face=bug.goal.side;bug.eating=item;bug.eatT=0;bug.moving=false;place();return;}bug.pause=1.5+Math.random()*2;place();return;}
  const dx=next.x-bug.x,dy=next.y-bug.y,d=Math.hypot(dx,dy),v=BUG[bug.kind].speed*dt;bug.moving=true;if(Math.abs(dx)>.5)bug.face=dx>0?1:-1;
  if(d<=v){bug.x=next.x;bug.y=next.y;bug.path.shift();}else{bug.x+=dx/d*v;bug.y+=dy/d*v;}place();}

 return {
  // scene: {key, items:[{id,kind:'grass'|'flower'|'mushroom',x,y,s}], ring:[{x,y}] in loop order, view:{x0,y0,x1,y1}}
  mount(island,next){const fresh=!scene||scene.key!==next.key;scene=next;if(fresh){eaten=load(next.key);bug=null;turn=Math.floor(Math.random()*BUG_ORDER.length);}
   host=el('g',{class:'garden','aria-hidden':'true'});island.append(host);crumbs=[];
   for(const it of scene.items){const g=el('g',{transform:`translate(${f1(it.x)} ${f1(it.y)}) scale(${it.s.toFixed(2)})`,'data-plant':it.id,'pointer-events':'none'},`<g>${PLANT[it.kind].draw(it.id.replace(/[^\w-]/g,'_'))}</g>`);
    const sw=g.querySelector('.sb-sway');if(sw)sw.style.animationDelay=`-${((it.x*7+it.y*3)%40/10).toFixed(1)}s`;
    if(eaten.has(it.id))PLANT[it.kind].eat(g.firstChild,1,eaten.get(it.id));host.append(g);}
   if(!bug)spawn();else{drawBug();if(bug.eating&&!eaten.has(bug.eating.id)){const g=plantEl(bug.eating.id);if(g)PLANT[bug.eating.kind].eat(g.firstChild,Math.min(1,bug.eatT/BUG[bug.kind].eat),bug.goal.side);}}
   if(!raf)raf=requestAnimationFrame(tick);},
  eatenCount:()=>eaten.size,
  state:()=>bug&&{kind:bug.kind,x:bug.x,y:bug.y,eating:bug.eating?.id||null,moving:!!bug.moving,goal:bug.goal&&Object.keys(bug.goal)[0]}
 };
}
