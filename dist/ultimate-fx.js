// Damage-charged ultimates on the Last Ferry board. Rendering only.
//
// Two kinds of picture, and nothing else:
//  - Standing marks (a general's charge, an announced target, an empowered crew
//    member) are SVG on the ground under the figures. They are derived from
//    `next.ultimates` on every call, so resume, undo and replay need no history.
//  - Performances (a blow feeding the charge, the announcement, the release, the
//    fizzle) are painted on two sheets of canvas, one behind the figures and one
//    in front. Each is a pure function of its own time, so a slow phone drops
//    frames and never drifts. The sheets leave the page when the last one ends.
// With reduced motion a performance is one held picture instead.
// The engine has already decided everything. Nothing here is ever read back.
const NS='http://www.w3.org/2000/svg',{sin,cos,abs,min,max,hypot,atan2,PI,sqrt,floor,round}=Math,TAU=PI*2
const INK='#17313a',CREAM='#fff2ce',JADE='#2f9c8f',RUST='#b34a2d',AMBER='#ffc970',ICE='#dcf8fb',DEEPICE='#2a6b86',FROST='#9fd5e2',PLUM='#8a4e86',ROSE='#d98ba0',BLUSH='#f0c3b5',LEAF='#d7843c',BRASS='#dc963c',SLATE='#3d5a63',SMOKE='#8d9c98',WILT='#8b6a55',SILK='#a63f3b',NIGHT='#5a2f52'
const OURS='#104f60',THEIRS='#a64130',FOOT=9,FLAT=.42,LAID=.6,HX=38.1,HY=38.1
const NAMES={robots:'Overdrive',frost:'Blizzard',squirrels:'Stampede',aliens:'Metamorphosis'}
const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]

// ---- Small tools -------------------------------------------------------------
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,seg=(t,a,b)=>clamp((t-a)/(b-a))
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)},out=v=>1-(1-clamp(v))**3,into=v=>clamp(v)**3
const spring=v=>{v=clamp(v);return v===1?1:1-Math.exp(-6.2*v)*cos(9.5*v)}
const bump=(t,a,b,c,d)=>smooth(seg(t,a,b))*(1-smooth(seg(t,c,d)))
const chance=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const cache=new Map(),P=d=>{let p=cache.get(d);if(!p)cache.set(d,p=new Path2D(d));return p}
const key=h=>h.q+','+h.r,n1=v=>+v.toFixed(1)
const el=(tag,attrs={},html='')=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html)e.innerHTML=html;return e}

// ---- Cut-paper shapes, shared by the sheets and the standing marks ------------
const cog=(R,r,teeth,hole=0)=>{
 let d='';for(let i=0;i<teeth;i++)for(const [f,q] of [[-.3,r],[-.2,R],[.2,R],[.3,r]]){const a=(i+f)/teeth*TAU;d+=(d?'L':'M')+n1(cos(a)*q)+' '+n1(sin(a)*q)}
 return d+'Z'+(hole?`M${hole} 0A${hole} ${hole} 0 1 0 ${-hole} 0A${hole} ${hole} 0 1 0 ${hole} 0Z`:'')
}
const HEX=k=>`M0 ${-44*.866*k}L${HX*k} ${-22*.866*k}V${22*.866*k}L0 ${44*.866*k}L${-HX*k} ${22*.866*k}V${-22*.866*k}Z`
const BOLT='M-3-9L5-9 1-2 7-2-5 10-1 1-6 1Z',SPARK='M0-9Q1.4-1.4 9 0 1.4 1.4 0 9-1.4 1.4-9 0-1.4-1.4 0-9Z'
const LEAFP='M-8 3Q-7-6 8-5 6 4-8 3Z',VEIN='M-8 3L4-3',THORN='M-4 2L1-9 4 2Z',CHIP='M-5 1L0-4 6-1 1 4Z'
const SHARD='M-4 9L-2-10 4-4 3 9Z',MOTE='M0-4A4 4 0 1 1-.01-4Z',PUFF='M-6 2Q-8-4-2-5 2-9 5-4 10-2 6 3 0 6-6 2Z'
const PETAL='M0 0C-12-10-13-28 0-42 13-28 12-10 0 0Z',PETALV='M0-3V-33M-1-12L-6-20M1-12L6-20'
const NUT='M-6 1Q-6-5 0-6 6-5 6 1 4 8 0 10-4 8-6 1Z',CUP='M-7.4 0Q-7-7 0-8 7-7 7.4 0 0 3.4-7.4 0ZM-1-8V-12H1.4V-8Z'
const FLAKE=(()=>{let d='';for(let i=0;i<6;i++){const a=i/6*TAU-PI/2,X=cos(a),Y=sin(a),p=(l,s)=>n1(X*l-Y*s)+' '+n1(Y*l+X*s);d+=`M0 0L${p(38,0)}M${p(15,0)}L${p(22,8)}M${p(15,0)}L${p(22,-8)}M${p(26,0)}L${p(32,6)}M${p(26,0)}L${p(32,-6)}`}return d})()
const WING='M0 2C2-22 22-58 64-67 73-55 69-37 55-27 66-22 69-8 61 4 56 12 53 15 50 27 47 36 40 37 38 28 37 20 30 16 22 14 10 11 2 8 0 2Z',WINGIN='M9-6C18-28 36-48 58-56 59-45 51-36 40-29 29-23 18-14 9-6ZM13 0C25-9 40-15 55-12 56-3 50 3 42 5 30 8 20 6 13 0Z',WINGV='M4-1Q24-28 60-61M5 1Q28-13 58-15M8 4Q32 12 45 28'
// A bramble runner: squirrel from the crest, coat of leaves, tail like a torn banner.
const RUN={
 tail:'M-9-8C-17 5-39 3-39-15-39-28-29-35-33-46-36-53-45-53-50-47-51-62-32-70-21-58-11-46-22-33-22-23-22-15-14-15-8-17Z',
 plume:'M-33-46C-36-53-45-53-50-47-51-62-32-70-21-58-18-54-18-50-19-46-24-50-28-50-33-46Z',
 body:'M-17-6C-22-17-10-23 2-21 9-20 13-22 16-26 17-32 22-35 28-33 35-32 40-26 40-21 39-17 33-15 28-14 22-10 19-5 8-4-2-3-12-1-17-6Z',
 belly:'M25-14C18-6 6-5-4-4 2-10 14-12 25-14Z',
 ears:'M17-29L15-43 24-33ZM25-33L29-45 32-31Z',
 sprig:'M4-20C-4-22-7-30-4-36 2-33 7-28 4-20ZM5-20C7-27 13-30 18-30 17-24 12-20 5-20Z'
}

// ---- The two sheets ------------------------------------------------------------
let sheet=null,raf=0,runs=[],place=null,serial=0
// Behind and in front of the living crew when they are on the page. Otherwise the
// figures are part of the board itself, so the back sheet goes over them, faintly.
function raise(board){
 const stage=document.getElementById('crew-stage'),live=!!stage?.isConnected&&stage.previousElementSibling===board
 if(sheet&&sheet.live===live&&sheet.air.isConnected)return sheet
 drop()
 const make=id=>{const c=document.createElement('canvas');c.id=id;c.setAttribute('aria-hidden','true');c.style.pointerEvents='none';return c}
 const back=make('ufx-back'),air=make('ufx-air');let box=stage
 if(live){stage.prepend(back);const top=document.getElementById('board-top');top?.parentNode===stage?top.before(air):stage.append(air)}
 else{box=document.createElement('div');box.id='ufx-stage';box.style.cssText='position:absolute;pointer-events:none;z-index:1';for(const c of [back,air])c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';back.style.opacity='.5';box.append(back,air);board.after(box)}
 sheet={live,box,back,air,board,B:back.getContext('2d'),F:air.getContext('2d'),fit:''}
 return sheet
}
function drop(){
 if(!sheet)return
 sheet.back.remove();sheet.air.remove();if(!sheet.live)sheet.box.remove();sheet=null
}
function lens(){
 const {board,box,live,back,air}=sheet,vb=board.viewBox.baseVal
 let w,h
 if(live){w=box.clientWidth;h=box.clientHeight}
 else{const r=board.getBoundingClientRect(),o=(box.offsetParent||board.parentElement),q=o.getBoundingClientRect();w=r.width;h=r.height;Object.assign(box.style,{left:r.left-q.left+o.scrollLeft-o.clientLeft+'px',top:r.top-q.top+o.scrollTop-o.clientTop+'px',width:w+'px',height:h+'px'})}
 if(!w||!h||!vb?.width)return null
 const d=min(2,devicePixelRatio||1,sqrt(2.4e6/(w*h))),W=round(w*d),H=round(h*d)
 for(const c of [back,air])if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const s=min(w/vb.width,h/vb.height)
 return {s:s*d,x:vb.x-(w/s-vb.width)/2,y:vb.y-(h/s-vb.height)/2,W,H,w:w/s,h:h/s}
}
function wipe(v){for(const c of [sheet.B,sheet.F]){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,v.W,v.H);c.setTransform(v.s,0,0,v.s,-v.x*v.s,-v.y*v.s);c.lineJoin=c.lineCap='round'}}
function frame(){
 raf=0
 if(!runs.length||!sheet||!sheet.board.isConnected){finish();return}
 if(!sheet.air.isConnected)raise(sheet.board)
 const now=performance.now(),v=lens()
 for(const r of runs)for(const m of r.cues)if(!m.done&&now-r.born>=m[0]*1000){m.done=true;m[1]()}
 runs=runs.filter(r=>now-r.born<r.life*1000)
 if(!runs.length){finish();return}
 if(v){wipe(v);for(const r of runs)paint(r,max(0,(now-r.born)/1000))}
 raf=requestAnimationFrame(frame)
}
function paint(r,t){for(const c of [sheet.B,sheet.F])c.save();try{r.paint(sheet.B,sheet.F,t)}finally{for(const c of [sheet.B,sheet.F])c.restore()}}
function finish(){
 cancelAnimationFrame(raf);raf=0
 for(const r of runs)for(const m of r.cues)if(!m.done){m.done=true;m[1]()}
 runs=[];drop()
}
// One performance. `cues` are things the standing marks do on the way, and they
// always happen: when their time comes, or at once if the performance is cut off.
function perform(tag,life,draw,{cues=[],hero=life*.5,still=1700,quiet=false}={}){
 for(const r of runs)if(r.tag===tag||runs.length>7&&r===runs[0]){for(const m of r.cues)if(!m.done){m.done=true;m[1]()}r.life=0}
 if(place.reduced){for(const m of cues)m[1]();if(!quiet)hold(tag,draw,hero,still);return}
 raise(place.board)
 runs.push({tag,life,paint:draw,born:performance.now(),cues,id:++serial})
 if(!raf)raf=requestAnimationFrame(frame)
}
// Reduced motion: the telling frame, printed under and over the figures, then gone.
const stills=new Map()
function hold(tag,draw,t,ms){
 lift(tag);const v0=place.board.viewBox.baseVal,k=min(2,devicePixelRatio||1),w=round(v0.width*k),h=round(v0.height*k),nodes=[]
 const cs=[0,1].map(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.setTransform(k,0,0,k,-v0.x*k,-v0.y*k);x.lineJoin=x.lineCap='round';return x})
 draw(cs[0],cs[1],t)
 for(const [i,c] of cs.entries()){const g=el('image',{x:v0.x,y:v0.y,width:v0.width,height:v0.height,href:c.canvas.toDataURL(),'pointer-events':'none',class:'ufx-still'});(i?front():ground()).append(g);nodes.push(g)}
 stills.set(tag,{nodes,timer:setTimeout(()=>lift(tag),ms)})
}
function lift(tag){for(const [k,s] of [...stills])if(tag==null||k===tag){clearTimeout(s.timer);for(const n of s.nodes)n.remove();stills.delete(k)}}

// ---- Painting tools ------------------------------------------------------------
const at=(c,x,y,r,sx,sy,fn)=>{c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(sx,sy??sx);fn(c);c.restore()}
const laid=(c,x,y,r,s,k,fn)=>{c.save();c.translate(x,y);c.scale(s,s*k);c.rotate(r);fn(c);c.restore()}
const cut=(c,d,fill,w=1.5,line=INK)=>{const p=P(d);if(fill){c.fillStyle=fill;c.fill(p,'evenodd')}if(w){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}}
const ring=(c,x,y,r,w,color,flat=FLAT)=>{if(r<=0||w<=0)return;c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.ellipse(x,y,r,r*flat,0,0,TAU);c.stroke()}
const ripple=(c,x,y,r,u)=>{if(u<=0||u>=1)return;c.save();c.globalAlpha*=(1-u)**1.4;ring(c,x,y+3,r*(.2+.8*out(u)),3*(1-u)+.6,'#f7f3d2');ring(c,x,y+3,r*(.12+.7*out(u)),1.1,INK);c.restore()}
const bez=(a,m,b,t)=>{const u=1-t;return [u*u*a[0]+2*u*t*m[0]+t*t*b[0],u*u*a[1]+2*u*t*m[1]+t*t*b[1]]}
const over=(a,b,h=70)=>[(a[0]+b[0])/2,min(a[1],b[1])*.6+max(a[1],b[1])*.4-h]
// A thrown scatter: closed form, so any moment can be drawn on its own.
function scatter(seed,n,o={}){
 const r=chance(seed),bits=Array.from({length:n},()=>({a:(o.dir??0)+(r()*2-1)*(o.spread??PI),v:mix(.45,1,r())*(o.speed??120),up:mix(.4,1,r())*(o.up??110),r:r()*TAU,vr:(r()*2-1)*(o.vr??8),s:mix(.7,1.2,r())*(o.size??1),l:mix(.7,1,r())*(o.life??.8),w:r()*(o.over??0),i:floor(r()*97),j:(r()*2-1)*(o.jitter??5)}))
 const g=o.g??300,shapes=[].concat(o.shape??CHIP),colors=o.colors??[CREAM],drag=o.drag??1.4
 return (c,x,y,t)=>{for(const b of bits){const q=t-b.w,u=q/b.l;if(u<=0||u>=1)continue;const k=(1-Math.exp(-drag*q))/drag,X=x+b.j+cos(b.a)*b.v*k,G=y+sin(b.a)*b.v*k*.42,Z=max(0,b.up*q-g*q*q/2),s=b.s*smooth(u*14)*smooth((1-u)*2.8);at(c,X,G-Z-(o.z??0),b.r+b.vr*q,s,s*(o.flutter?mix(.35,1,abs(cos(q*o.flutter+b.r))):1),c=>cut(c,shapes[b.i%shapes.length],colors[b.i%colors.length],...(o.line??[1.1])))}}
}
const star=(c,x,y,s,u,fill=CREAM,turn=0,line=INK)=>{if(u<=0||u>=1)return;const o=out(u*2.6),i=smooth((u-.2)/.8);c.beginPath();for(let k=0;k<18;k++){const a=k/18*TAU+turn,l=k%2?s*(.38+.1*sin(k*7))*o:s*(1+.28*sin(k*5.3))*o;c.lineTo(x+cos(a)*l,y+sin(a)*l*.9)}for(let k=17;k>=0;k--){const a=k/18*TAU+turn,l=(k%2?s*.38:s)*i*.98;c.lineTo(x+cos(a)*l,y+sin(a)*l*.9)}c.closePath();c.fillStyle=fill;c.fill('evenodd');c.lineWidth=1.4;c.strokeStyle=line;c.stroke()}

// ---- The name, on cloth -----------------------------------------------------------
// Hung over open water behind the far row, in its owner's colour, so it never covers
// a hex or the command deck. A countered order's cloth comes untied.
let names=0
function cloth(general,text,mine,{from=0,till=1.6,failed=false,tilt=1}={}){
 const x=general.middle,Y=general.sky,own=++names
 return (c,t)=>{
  if(own<names)return // one name at a time: a newer order takes the rod
  const u=t-from,end=till-from;if(u<=0||u>=end+.5)return
  const open=spring(u/.42),slip=failed?seg(u,.55,1.25):0,gone=failed?smooth(seg(u,.95,1.35)):smooth(seg(u,end-.22,end))
  if(gone>=1)return
  c.save();c.font='bold 17px Georgia,serif';const w=max(74,c.measureText(text).width+30),h=25
  c.translate(clamp(x,place.left+w/2+8,place.right-w/2-8),Y);c.globalAlpha=1-gone
  c.save();c.scale(out(u/.18),1);c.lineWidth=4.4;c.strokeStyle='#754433';c.beginPath();c.moveTo(-w/2-7,0);c.lineTo(w/2+7,0);c.stroke();c.lineWidth=1.8;c.strokeStyle='#ffcb77';c.beginPath();c.moveTo(-w/2-7,-1);c.lineTo(w/2+7,-1);c.stroke();c.restore()
  // Untied at one end, the cloth swings from the other.
  if(slip){c.translate(-w/2*tilt,0);c.rotate(tilt*.2*spring(slip));c.translate(w/2*tilt,into(seg(u,.9,1.4))*8)}
  const H=h*open,sag=3+2*sin(u*7)*Math.exp(-u*2.4)
  c.beginPath();c.moveTo(-w/2,1);c.lineTo(w/2,1);c.lineTo(w/2-2,H);c.quadraticCurveTo(w*.2,H+sag,0,H-1);c.quadraticCurveTo(-w*.25,H+sag+1,-w/2+3,H);c.closePath()
  c.fillStyle=failed?'#aaa5a3':mine?'#1d6162':'#b4472b';c.fill();c.lineWidth=1.8;c.strokeStyle=failed?'#6f6a6c':mine?'#82bca6':'#813327';c.stroke()
  c.lineWidth=1.8;c.strokeStyle='#ffe4af';for(const q of [-1,1]){c.beginPath();c.moveTo(q*(w/2-10),-3.4);c.lineTo(q*(w/2-10),4.4);c.stroke()}
  if(open>.55){c.globalAlpha*=seg(open,.55,.9);c.fillStyle=failed?'#2d2331':'#fff0cd';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,h*.55+1);if(failed){c.strokeStyle='#a64130';c.lineWidth=2.6;c.beginPath();const l=(w/2-13)*out(seg(u,.2,.45));c.moveTo(-w/2+13,h*.6+1);c.quadraticCurveTo(-w/4,h*.46,-w/2+13+l*2,h*.56);if(l>1)c.stroke()}}
  c.restore()
 }
}

// ---- Standing marks: the charge a general has gathered -----------------------------
// One mark per hit point. What is still missing stays visible as a faint outline.
const around=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,(i+.5)/n*360-90)).join('')
const dials={
 robots(k,n,full){
  const w=min(17,560/n*.5)
  return `<circle r="29" fill="none" stroke="${INK}" stroke-width="7" opacity=".62"/><circle r="29" fill="none" stroke="${full?AMBER:BRASS}" stroke-width="3.6"/><g class="ufx-turn">${around(n,(i,a)=>`<path transform="rotate(${n1(a+90)})" d="M${-w/2}-31L${n1(-w*.36)}-43H${n1(w*.36)}L${w/2}-31Z" fill="${i<k?AMBER:SLATE}" fill-opacity="${i<k?1:.55}" stroke="${INK}" stroke-width="2"/>`)}</g>`},
 frost(k,n,full){
  const f=k/n*6,arm=(l,b1,b2)=>`M0-9V${-l}${b1?'M0-19L-8-27M0-19L8-27':''}${b2?'M0-29L-6-36M0-29L6-36':''}`
  return around(6,(i,a)=>{const p=clamp(f-i),r=n1(i*60);return `<g transform="rotate(${r})"><path d="${arm(42,1,1)}" fill="none" stroke="${INK}" stroke-width="2.6" opacity=".3"/>${p>0?`<path d="${arm(n1(10+32*p),p>.45,p>.8)}" fill="none" stroke="${DEEPICE}" stroke-width="7.4"/><path class="ufx-arm" style="animation-delay:${i*.14}s" d="${arm(n1(10+32*p),p>.45,p>.8)}" fill="none" stroke="#fff" stroke-width="4"/>`:''}</g>`})+`<circle r="8" fill="${full?'#fff':ICE}" stroke="${DEEPICE}" stroke-width="2.4"/>`},
 squirrels(k,n,full){
  const R=35,C=TAU*R,step=C/n
  return `<circle r="${R}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-dasharray="2 7" opacity=".4"/>${k?`<circle r="${R}" transform="rotate(-90)" fill="none" stroke="${INK}" stroke-width="7" stroke-dasharray="${n1(step*k)} ${n1(C)}"/><circle r="${R}" transform="rotate(-90)" fill="none" stroke="#7d4a2c" stroke-width="3.6" stroke-dasharray="${n1(step*k)} ${n1(C)}"/>`:''}${around(n,(i,a)=>i<k?`<g transform="rotate(${n1(a+90)}) translate(0 ${-R})"><g class="ufx-leaf" style="animation-delay:${-i*.21}s"><path transform="translate(1 ${i%2?7:-7}) rotate(${i%2?28:-24}) scale(1.15 1.5)" d="${LEAFP}" fill="${full&&i%3===0?AMBER:i%2?LEAF:RUST}" stroke="${INK}" stroke-width="1.5"/></g></g>`:'')}`},
 aliens(k,n,full){
  const s=n>12?.72:.86
  return around(n,(i,a)=>`<g transform="rotate(${n1(a+90)}) translate(0 -7)"><path class="${i<k?'ufx-petal':''}" style="animation-delay:${-i*.17}s" transform="scale(${s*min(1,11/n)} ${s})" d="${PETAL}" ${i<k?`fill="${i%2?SILK:NIGHT}" stroke="${INK}" stroke-width="2"`:`fill="${BLUSH}" fill-opacity=".1" stroke="${INK}" stroke-width="1.8" stroke-opacity=".42"`}/></g>`)+`<circle r="${full?10:7}" fill="${full?AMBER:BLUSH}" stroke="${INK}" stroke-width="2"/>`}
}
// ---- Standing marks: where the announced order will land ----------------------------
const rim=(mine,d)=>`<path d="${d}" fill="none" stroke="${mine?'#bfe3d6':'#ffd9b0'}" stroke-width="6.4" stroke-opacity=".85"/><path d="${d}" fill="none" stroke="${mine?OURS:THEIRS}" stroke-width="3.2"/>`
const oval=r=>`M${r} 0A${r} ${n1(r*LAID)} 0 1 0 ${-r} 0A${r} ${n1(r*LAID)} 0 1 0 ${r} 0Z`
// The outer edge of a set of hexes, so an area's limits can be read at a glance.
const near=(a,b)=>abs(a-b)<4,CORNERS=[[0,-HY],[HX,-HY/2],[HX,HY/2],[0,HY],[-HX,HY/2],[-HX,-HY/2]],SIDES=[[HX,-HY*1.5],[HX*2,0],[HX,HY*1.5],[-HX,HY*1.5],[-HX*2,0],[-HX,-HY*1.5]]
const edges=(cells,k=.95)=>cells.flatMap(c=>SIDES.flatMap(([x,y],i)=>cells.some(o=>near(o.x,c.x+x)&&near(o.y,c.y+y))?[]:[[CORNERS[i],CORNERS[(i+1)%6]].map(([a,b])=>[c.x+a*k,c.y+b*k])]))
const outline=list=>list.map(([a,b])=>`M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`).join('')
const warnings={
 robots:mine=>`<g transform="translate(0 ${FOOT})">${rim(mine,oval(48))}<g transform="scale(1 ${LAID})"><path class="ufx-turn" d="${cog(42,34,12,24)}" fill="${BRASS}" fill-rule="evenodd" stroke="${INK}" stroke-width="2.4"/></g>${[[-1,-.5],[1,-.5],[-1,.62],[1,.62]].map(([x,y])=>`<path class="ufx-blink" transform="translate(${x*43} ${y*34}) scale(1.05)" d="${BOLT}" fill="${AMBER}" stroke="${INK}" stroke-width="1.6"/>`).join('')}</g>`,
 squirrels:(mine,ways)=>`<path d="${ways.map(([x,y])=>`M${n1(x)} ${n1(y-HY*.95)}l${HX*.95} ${HY*.475}v${HY*.95}l${-HX*.95} ${HY*.475}l${-HX*.95} ${-HY*.475}v${-HY*.95}Z`).join('')}" fill="${mine?'#bfe3d6':'#ffd9b0'}" fill-opacity=".26"/>${rim(mine,outline(edges([[0,0],...ways].map(([x,y])=>({x,y})))))}<g transform="translate(0 ${FOOT*.6})">${ways.map(([x,y],i)=>`<g transform="translate(${n1(x*.72)} ${n1(y*.72)}) rotate(${n1(atan2(y,x)*180/PI)})"><path class="ufx-push" d="M-11-13L10 0-11 13-5 0Z" fill="${i%2?LEAF:RUST}" stroke="${INK}" stroke-width="1.9"/></g>`).join('')}</g>`,
 aliens:mine=>`<g transform="translate(0 ${FOOT})">${rim(mine,oval(47))}${[-78,-46,-16,16,46,78].map((a,i)=>`<path class="ufx-petal" style="animation-delay:${-i*.2}s" transform="rotate(${a}) translate(0 ${-10-6*cos(a/57)}) scale(${.92} ${n1(1.05+.42*cos(a/57))})" d="${PETAL}" fill="${i%2?SILK:NIGHT}" stroke="${INK}" stroke-width="1.7"/>`).join('')}${[-60,60,-120,120,180].map((a,i)=>`<path transform="scale(1 ${LAID}) rotate(${a}) translate(0 -14) scale(1 .8)" d="${PETAL}" fill="${i%2?ROSE:SILK}" stroke="${INK}" stroke-width="1.9"/>`).join('')}</g>`
}
const frostZone=(mine,cells)=>{
 const list=edges(cells),edge=outline(list);let spikes=''
 for(const [a,b] of list)for(const u of [.28,.62]){const x=mix(a[0],b[0],u),y=mix(a[1],b[1],u);spikes+=`M${n1(x-4)} ${n1(y+1)}L${n1(x+(u-.4)*5)} ${n1(y-(u<.5?13:9))}L${n1(x+4)} ${n1(y+1)}Z`}
 return `${cells.map(c=>`<path transform="translate(${n1(c.x)} ${n1(c.y)})" d="${HEX(.95)}" fill="${ICE}" fill-opacity=".4"/>`).join('')}${rim(mine,edge)}<path d="${spikes}" fill="#fff" stroke="${DEEPICE}" stroke-width="1.5" stroke-linejoin="round"/>`
}
const eye=`<g transform="scale(1 ${LAID})"><g class="ufx-turn"><path d="${FLAKE}" fill="none" stroke="${DEEPICE}" stroke-width="8"/><path d="${FLAKE}" fill="none" stroke="#fff" stroke-width="4.4"/></g></g>`
// A pennant over whoever carries the order. It stands above the figures, between the
// two hexes behind, so a crowd cannot hide it and it hides nobody's hit points.
const badge={robots:`<path transform="scale(1.02)" d="${BOLT}" fill="${AMBER}" stroke="${INK}" stroke-width="1.5"/>`,squirrels:`<path transform="rotate(38) scale(1.25 1.3)" d="${LEAFP}" fill="${LEAF}" stroke="${INK}" stroke-width="1.3"/>`,aliens:[1,-1].map(q=>`<path transform="translate(0 1) scale(${q*.16} .16) translate(0 18)" d="${WING}" fill="${CREAM}" stroke="${INK}" stroke-width="8"/>`).join('')}
const pennant=(kind,mine)=>`<g class="ufx-bob"><path d="M0-51V-62" stroke="${INK}" stroke-width="4.6"/><path d="M0-52V-62" stroke="#ffcb77" stroke-width="2"/><path d="M-13-89H13V-63L0-57-13-63Z" fill="${mine?OURS:THEIRS}" stroke="${INK}" stroke-width="2"/><path d="M-15.5-89.5H15.5" stroke="${INK}" stroke-width="5"/><path d="M-15-89.5H15" stroke="#ffcb77" stroke-width="2.2"/><g transform="translate(0 -74.5)">${badge[kind]}</g></g>`
// ---- Standing marks: an ultimate at work this turn ----------------------------------
const lamp=(x,left,d)=>`<g transform="translate(${x} 0)"><circle r="8.4" fill="${left?AMBER:SLATE}" stroke="${INK}" stroke-width="2"/><path d="${d}" fill="none" stroke="${left?INK:'#9fb0b0'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${[0,1].map(i=>`<circle cx="${i*6-3}" cy="11" r="2.7" fill="${left>i?AMBER:SLATE}" stroke="${INK}" stroke-width="1.4"/>`).join('')}</g>`
const works={
 robots:(mine,a)=>`<g transform="translate(0 ${FOOT})"><g transform="scale(1 ${LAID})"><path class="ufx-spin" d="${cog(43,35,12,27)}" fill="${AMBER}" fill-rule="evenodd" stroke="${INK}" stroke-width="2.4"/></g><g transform="translate(-13 27) scale(1.12)">${lamp(0,2-(a.step||0),'M-4 0H3M0-3.4L3.6 0 0 3.4')}${lamp(18,2-(a.jab||0),'M-3.6 3.6L3.6-3.6M-.4-3.8H3.8V.4')}</g></g>`,
 aliens:(mine,a)=>a.jab?'':`<g transform="translate(0 -12)"><g class="ufx-beat"><path transform="scale(.74 .8)" d="${WING}" fill="${SILK}" stroke="${INK}" stroke-width="2"/><path transform="scale(.74 .8)" d="${WINGIN}" fill="${NIGHT}"/><path transform="scale(.74 .8)" d="${WINGV}" fill="none" stroke="${BLUSH}" stroke-width="1.6"/></g><g transform="scale(-1 1)"><g class="ufx-beat"><path transform="scale(.74 .8)" d="${WING}" fill="${SILK}" stroke="${INK}" stroke-width="2"/><path transform="scale(.74 .8)" d="${WINGIN}" fill="${NIGHT}"/><path transform="scale(.74 .8)" d="${WINGV}" fill="none" stroke="${BLUSH}" stroke-width="1.6"/></g></g></g>`
}
const css=`#ufx-ground,#ufx-ground *,#ufx-front,#ufx-front *{pointer-events:none!important}
#ufx-ground .ufx-mark,#ufx-front .ufx-mark{transition:transform .34s cubic-bezier(.4,0,.2,1)}
#ufx-ground [data-wait],#ufx-front [data-wait]{visibility:hidden}
@media (prefers-reduced-motion:no-preference){
body:not(.reduced-motion) #ufx-ground [data-full] .ufx-turn{animation:ufx-turn 7s steps(56) infinite}
body:not(.reduced-motion) #ufx-ground .ufx-aim .ufx-turn{animation:ufx-turn 12s steps(72) infinite}
body:not(.reduced-motion) #ufx-ground .ufx-spin{animation:ufx-turn 2.4s steps(29) infinite}
body:not(.reduced-motion) #ufx-ground [data-full] .ufx-arm{animation:ufx-glint .9s steps(6) infinite alternate}
body:not(.reduced-motion) #ufx-ground [data-full] .ufx-leaf{animation:ufx-leaf .7s steps(5) infinite alternate}
body:not(.reduced-motion) #ufx-ground :is([data-full],.ufx-aim) .ufx-petal{animation:ufx-glint 1.1s steps(7) infinite alternate}
body:not(.reduced-motion) #ufx-ground .ufx-blink{animation:ufx-glint .55s steps(3) infinite alternate}
body:not(.reduced-motion) #ufx-ground .ufx-push{animation:ufx-push .8s steps(8) infinite}
body:not(.reduced-motion) #ufx-ground .ufx-beat{animation:ufx-beat .62s steps(6) infinite alternate}}
@media (prefers-reduced-motion:no-preference){body:not(.reduced-motion) #ufx-front .ufx-bob{animation:ufx-bob .8s steps(6) infinite alternate}}
@keyframes ufx-bob{to{transform:translateY(-4px)}}
@keyframes ufx-turn{to{transform:rotate(360deg)}}
@keyframes ufx-glint{to{opacity:.55}}
@keyframes ufx-leaf{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
@keyframes ufx-push{from{transform:translateX(-5px)}60%,to{transform:translateX(7px)}}
@keyframes ufx-beat{to{transform:scaleX(.72)}}`
function ground(){
 if(!document.getElementById('ufx-css')){const s=document.createElement('style');s.id='ufx-css';s.textContent=css;document.head.append(s)}
 let g=place.board.querySelector('#ufx-ground');if(g)return g
 g=el('g',{id:'ufx-ground','pointer-events':'none','aria-hidden':'true'})
 const tokens=place.board.querySelector('#tokens'),build=place.board.querySelector('#building-tokens'),first=build&&tokens&&build.compareDocumentPosition(tokens)&4?build:tokens||build
 first?first.before(g):place.board.append(g);return g
}
// Above the figures, under their hit points: on the living crew's glass when it is up.
function front(){
 const glass=document.getElementById('board-top'),host=glass?.isConnected?glass:place.board
 let g=document.getElementById('ufx-front');if(!g)g=el('g',{id:'ufx-front','pointer-events':'none','aria-hidden':'true'})
 if(g.parentNode!==host)host===glass?host.prepend(g):host.append(g)
 return g
}
// Which hexes exist is read from the drawn board. The zone the engine announced is
// kept while its announcement stands, and only rebuilt from the state on a resume.
const hexAt=h=>{const t=place.board.querySelector(`#tiles [data-wrap="${key(h)}"]`);return t&&!t.classList.contains('blocked')}
const zones={S:null,N:null},shown={S:null,N:null},waits=new Map()
const mineOf=team=>place.board.querySelector(`#tokens .unit[id^="unit-${team}:"]`)?.classList.contains('rival')===false
function marks(s){
 const list=[];if(!s.ultimates?.ultimate||s.phase==='ended')return list
 for(const team of ['S','N']){
  const L=s.ultimates[team],kind=s.players[team].faction;if(!L||!dials[kind])continue
  const mine=mineOf(team),boss=Object.values(s.units).find(u=>u.team===team&&u.isGeneral)
  if(!L.signalled&&boss?.position){
   const need=L.need||6,k=clamp(round(shown[team]??L.charge??(L.earned?need:0)),0,need)
   if(k)list.push({id:'charge-'+team,at:boss.position,full:k>=need,html:`<g transform="translate(0 ${FOOT}) scale(1 ${LAID})">${dials[kind](k,need,k>=need)}</g>`})
  }
  const q=L.pending
  if(q&&kind==='frost'){
   const z=zones[team],hexes=z&&key(z.at)===key(q.position)?z.hexes:[[0,0],...DIRS].map(([a,b])=>({q:q.position.q+a,r:q.position.r+b})).filter(hexAt),o=place.xy(q.position)
   list.push({id:'aim-'+team,at:q.position,aim:true,html:frostZone(mine,hexes.map(h=>{const p=place.xy(h);return {x:p.x-o.x,y:p.y-o.y}}))+eye})
  }else if(q&&s.units[q.id]?.position&&(q.deployment==null||s.units[q.id].deployments===q.deployment)){
   const p=s.units[q.id].position,o=place.xy(p),ways=kind==='squirrels'?DIRS.map(([a,b])=>({q:p.q+a,r:p.r+b})).filter(hexAt).map(h=>{const v=place.xy(h);return [v.x-o.x,v.y-o.y]}):[]
   list.push({id:'aim-'+team,at:p,aim:true,html:warnings[kind](mine,ways)},{id:'tag-'+team,at:p,over:true,hold:'aim-'+team,html:pennant(kind,mine)})
  }
  const a=L.active
  if(a&&a.turn===s.globalTurn&&works[kind]&&s.units[a.id]?.position&&s.units[a.id].deployments===a.deployment&&!(a.step>1&&a.jab>1)){const html=works[kind](mine,a);if(html)list.push({id:'work-'+team,at:s.units[a.id].position,html})}
 }
 return list
}
let last=null
function stand(s){
 last=s;const list=marks(s),old=new Map()
 for(const host of [place.board.querySelector('#ufx-ground'),document.getElementById('ufx-front')])for(const n of host?.children||[])if(n.dataset.id)old.set(n.dataset.id,n)
 for(const m of list){
  let g=old.get(m.id);old.delete(m.id)
  if(!g){g=el('g',{class:'ufx-mark','data-id':m.id});if(!m.over)ground().append(g)}
  if(m.over){ground();const f=front();if(g.parentNode!==f)f.prepend(g)}
  const {x,y}=place.xy(m.at),t=`translate(${n1(x)}px,${n1(y)}px)`
  if(g.style.transform!==t)g.style.transform=t
  if(g.drawn!==m.html){g.innerHTML=m.html;g.drawn=m.html}
  g.toggleAttribute('data-full',!!m.full);g.classList.toggle('ufx-aim',!!m.aim);g.toggleAttribute('data-wait',waits.has(m.hold||m.id))
 }
 for(const g of old.values())g.remove()
}
// Keep one mark back until the performance that delivers it arrives.
const wait=id=>{const token={};waits.set(id,token);return ()=>{if(waits.get(id)===token)waits.delete(id);if(last&&place)stand(last)}}

// ---- What each faction's power looks like in the air ----------------------------------
const mote={
 robots:(c,x,y,r,s)=>at(c,x,y,r,s,s,c=>cut(c,BOLT,AMBER,1.6)),
 frost:(c,x,y,r,s)=>at(c,x,y,r,s,s,c=>cut(c,SHARD,'#fff',1.7,DEEPICE)),
 squirrels:(c,x,y,r,s)=>at(c,x,y,r,s,s,c=>{cut(c,LEAFP,RUST,1.5);cut(c,VEIN,null,1.2)}),
 aliens:(c,x,y,r,s)=>at(c,x,y,0,s*1.25,s*1.25,c=>{cut(c,MOTE,ROSE,1.3);c.fillStyle=CREAM;c.beginPath();c.arc(-1,-1,1.3,0,TAU);c.fill()})
}
const TINT={robots:[AMBER,CREAM,BRASS],frost:['#fff',ICE,FROST],squirrels:[RUST,LEAF,CREAM],aliens:[ROSE,SILK,BLUSH]}
const BITS={robots:[BOLT,CHIP],frost:[SHARD],squirrels:[LEAFP],aliens:[MOTE]}
const G={robots:300,frost:250,squirrels:110,aliens:-26},SWAY={squirrels:9,aliens:0}
const spray=(kind,seed,n,o={})=>scatter(seed,n,{shape:BITS[kind],colors:TINT[kind],g:G[kind],flutter:SWAY[kind],line:kind==='frost'?[1.3,DEEPICE]:undefined,...o})
const steam=(c,x,y,u,dir,s=1)=>{if(u<=0||u>=1)return;for(let i=0;i<6;i++){const q=seg(u,i*.07,.62+i*.07);if(q<=0||q>=1)continue;const d=(14+(30+i*5)*out(q))*s;at(c,x+dir*d,y-(3+(i%3)*9+30*q*q)*s,dir*(.3+i),(.45+1.15*sin(PI*min(1,q*.62+.2)))*s*(1-into(q))*(i%2?.72:1),undefined,c=>cut(c,PUFF,i%3?CREAM:'#e7dcc0',1.2))}}
const spike=(c,x,y,h,w,lean,fill='#fff')=>{if(h<1)return;c.beginPath();c.moveTo(x-w,y);c.lineTo(x+lean*.4-w*.2,y-h*.72);c.lineTo(x+lean,y-h);c.lineTo(x+w,y);c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=1.5;c.strokeStyle=DEEPICE;c.stroke();c.beginPath();c.moveTo(x+lean,y-h);c.lineTo(x+w*.15,y);c.lineTo(x+w,y);c.closePath();c.fillStyle=FROST;c.fill()}
// Ice that breaks up round someone's feet. The far half goes behind them.
const crown=(B,F,x,y,u,size,seed,low)=>{if(u<=0||u>=1)return;const r=chance(seed),h=spring(u/.2)*(1-into(seg(u,.66,1)));for(const [c,A,H,W] of [[B,-2.5,46,9],[B,-1.95,30,7],[B,-1.2,58,10.5],[B,-.62,36,8],[F,2.72,25,8],[F,2.2,13,6.5],[F,.5,31,9],[F,.98,16,7]]){if(low&&(c===F?A!==2.72&&A!==.5:A<-2||A>-.7))continue;const k=mix(.86,1.12,r()),X=x+cos(A)*31*size,Y=y+sin(A)*15*size;spike(c,X,Y,H*k*h*size,W*size,cos(A)*(c===B?13:8)*size)}}
// A bramble runner at full stretch or gathered, facing the way it goes.
const runner=(c,x,y,stride,flip,s,lean,fade=1)=>{if(s<=.02||fade<=0)return
 c.save();c.globalAlpha*=fade;c.translate(x,y);c.scale(flip*s,s);c.rotate(lean)
 const g=sin(stride),reach=cos(stride);c.translate(0,-4-5*max(0,g));c.rotate(-.1*reach)
 const leg=(X,Y,a,l,col)=>{const kx=X+sin(a)*l*.55,ky=Y+cos(a)*l*.55,b=a*.4-.35;for(const [w,k] of [[5.8,INK],[3,col]]){c.lineWidth=w;c.strokeStyle=k;c.beginPath();c.moveTo(X,Y);c.lineTo(kx,ky);c.lineTo(kx+sin(b)*l*.5+2,ky+cos(b)*l*.5);c.stroke()}}
 leg(-11,-7,.2-1.15*reach,13,'#7e3421');leg(15,-9,-.1+1.2*reach,12,'#7e3421')
 at(c,-11,-13,-.3+.2*g,1,1,c=>{c.translate(11,13);cut(c,RUN.tail,LEAF,2.2);cut(c,RUN.plume,CREAM,2)})
 cut(c,RUN.ears,'#7e3421',1.8);cut(c,RUN.body,RUST,2.2);cut(c,RUN.belly,CREAM,0);cut(c,RUN.sprig,'#5f7d3d',1.5)
 leg(-8,-6,.1-1.25*cos(stride+.5),13,RUST);leg(18,-9,1.25*cos(stride+.4),12,RUST)
 c.fillStyle=INK;c.beginPath();c.arc(30,-25,2.2,0,TAU);c.fill();c.beginPath();c.arc(39.4,-21.5,1.9,0,TAU);c.fill();c.restore()}
const wings=(c,x,y,open,beat,s,fade=1)=>{if(open<=0||fade<=0)return;c.save();c.globalAlpha*=fade;c.translate(x,y);for(const q of [-1,1]){c.save();c.scale(q*s*open*beat,s*(.55+.45*open));c.rotate(-.3*(1-open));cut(c,WING,SILK,2.2);cut(c,WINGIN,NIGHT,0);cut(c,WINGV,null,1.4,BLUSH);for(const [X,Y,r] of [[51,-45,5],[48,-4,4]]){c.beginPath();c.arc(X,Y,r,0,TAU);c.fillStyle=CREAM;c.fill();c.lineWidth=1.3;c.strokeStyle=INK;c.stroke();c.beginPath();c.arc(X,Y,r*.42,0,TAU);c.fillStyle=INK;c.fill()}c.restore()}c.restore()}
const petals=(c,x,y,n,open,len,front,fade=1,colors=[NIGHT,SILK])=>{c.save();c.globalAlpha*=fade;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,a=u*(front?1.35:1.05)*open+u*.2,l=len*(1-.16*abs(u))*(front?.8:1)/42;at(c,x+u*15*(1-.4*open),y+(front?5:-3),a,l*mix(1.05,.8,open),l,c=>{cut(c,PETAL,colors[i%2],1.7);cut(c,PETALV,null,1,front?BLUSH:'#b173a6')})}c.restore()}

// ---- A blow feeds the general --------------------------------------------------------
function feed(kind,from,to,n,seed){
 const r=chance(seed),bits=Array.from({length:n},(_,i)=>({d:i*.055+r()*.03,a:[from[0]+(r()*2-1)*13,from[1]-20-r()*20],m:over(from,to,34+r()*62),r:r()*TAU,s:mix(.95,1.3,r())}))
 for(const b of bits)b.m[0]+=(r()*2-1)*46
 const pop=spray(kind,seed+3,7,{speed:70,up:70,life:.5,size:.6})
 return {end:.5+(n-1)*.055,paint(B,F,t){
  for(const b of bits){const u=seg(t,b.d,b.d+.5);if(u<=0||u>=1)continue;const e=u*u*(3-2*u)
   for(let j=3;j>=0;j--){const q=e-j*.05;if(q<=0)continue;const [x,y]=bez(b.a,b.m,to,q);F.globalAlpha=j?.42-.1*j:1;mote[kind](F,x,y,b.r+t*(kind==='squirrels'?6:9),b.s*(1-.17*j)*smooth(u*9)*mix(1,.72,e))}
   F.globalAlpha=1}
  const p=t-.46;ripple(B,to[0],to[1],44,p/.5);pop(F,to[0],to[1],p)
 }}
}
// ---- The charge is complete ------------------------------------------------------------
const ready={
 robots(x,y){const s=spray('robots',11,14,{speed:120,up:170,life:.75});return (B,F,t)=>{const u=seg(t,0,1.15),h=bump(t,0,.24,.62,1.05)
  laid(B,x,y-30*h,t*3.4,.55+.75*h,mix(LAID,.92,h),c=>{c.globalAlpha=smooth(u*8)*(1-smooth(seg(u,.72,1)));cut(c,cog(46,37,12,25),AMBER,2.2);cut(c,cog(24,24,12,17),BRASS,1.6)})
  steam(F,x-20,y-4,seg(t,.16,.8),-1,1.1);steam(F,x+20,y-4,seg(t,.16,.8),1,1.1);s(F,x,y,t-.2)
  for(const [i,q] of [-1,1].entries()){const k=seg(t,.16+i*.08,.44+i*.08);if(k>0&&k<1)at(F,x+q*30,y-46-26*k,q*.2,1.9*(1-k*.4),undefined,c=>cut(c,BOLT,AMBER,1.6))}ripple(B,x,y,72,seg(t,.12,.7))}},
 frost(x,y){const s=spray('frost',12,16,{speed:90,up:150,life:.9});return (B,F,t)=>{crown(B,F,x,y+2,seg(t,.04,1.1),1.25,21);const h=smooth(seg(t,.1,.5));at(B,x,y-44,t*.9,(.4+1.25*h),undefined,c=>{c.globalAlpha=bump(t,.08,.3,.6,1.05);cut(c,FLAKE,null,6.4,DEEPICE);cut(c,FLAKE,null,3.2,'#fff')});s(F,x,y,t-.1);ripple(B,x,y,74,seg(t,.05,.65))}},
 squirrels(x,y){const s=spray('squirrels',13,18,{speed:110,up:120,life:1});return (B,F,t)=>{for(let i=0;i<9;i++){const a=i/9*TAU+t*4.6,k=seg(t,i*.025,.95),h=k*78,r=46*(1-k*.45),c=sin(a)>0?F:B;if(k>0&&k<1)mote.squirrels(c,x+cos(a)*r,y-h+sin(a)*r*.4,a+1.2,1.35*smooth(k*8)*smooth((1-k)*4))}
  for(let i=0;i<5;i++){const u=seg(t,.1+i*.05,.72+i*.05);if(u>0&&u<1)at(F,x+(i-2)*19,y-sin(u*PI)*(52-abs(i-2)*9),(i-2)*.24*u*4,1.35,undefined,c=>{cut(c,NUT,LEAF,1.6);cut(c,CUP,'#7d4a2c',1.6)})}s(F,x,y,t-.06);ripple(B,x,y,72,seg(t,.05,.6));ripple(B,x,y,72,seg(t,.3,.85))}},
 aliens(x,y){const s=spray('aliens',14,22,{speed:62,up:64,life:1.1,over:.25,size:1.15});return (B,F,t)=>{const o=spring(seg(t,.02,.7)),f=1-smooth(seg(t,.72,1.12));petals(B,x,y,7,.35+1.15*o,58,false,f);petals(F,x,y,5,.6+1.25*o,30,true,f,[SILK,ROSE]);s(F,x,y-12,t-.12);ripple(B,x,y,72,seg(t,.1,.75))}}
}
// ---- The announcement: general to target. It lands at LANDS seconds --------------------
const LANDS=.92
const announce={
 robots(a,b){ // A live rail runs out along the water, link by link.
  const n=max(3,round(hypot(b[0]-a[0],b[1]-a[1])/17)),r=chance(31),pts=Array.from({length:n+1},(_,i)=>{const u=i/n,k=i&&i<n?(i%2?1:-1)*(5+r()*5):0,dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1;return [a[0]+dx*u-dy/l*k,a[1]+dy*u+dx/l*k]}),s=spray('robots',32,12,{speed:120,up:120,life:.6})
  return (B,F,t)=>{const head=seg(t,.44,LANDS)*n,tail=seg(t,.72,1.18)*n;const wind=bump(t,.04,.3,.42,.56);if(wind)laid(B,a[0],a[1],t*9,1+.2*wind,LAID,c=>{c.globalAlpha=wind;cut(c,cog(44,36,12,26),AMBER,2)})
   for(const [w,col] of [[9,INK],[5,AMBER],[1.8,'#fff']]){B.lineWidth=w;B.strokeStyle=col;B.beginPath();let on=false;for(let i=0;i<=n;i++){if(i<tail-1||i>head)continue;const p=pts[i];on?B.lineTo(...p):B.moveTo(...p);on=true}if(on&&head<n){const i=floor(head),q=head-i;B.lineTo(mix(pts[i][0],pts[min(n,i+1)][0],q),mix(pts[i][1],pts[min(n,i+1)][1],q))}if(on)B.stroke()}
   if(head>0&&head<n){const i=floor(head),q=head-i;at(F,mix(pts[i][0],pts[i+1][0],q),mix(pts[i][1],pts[i+1][1],q)-5,t*16,.42,undefined,c=>cut(c,cog(44,34,10,17),AMBER,4))}
   const u=t-LANDS;s(F,b[0],b[1],u);ripple(B,b[0],b[1],64,u/.5);for(const q of [-1,1]){const k=spring(seg(u,-.1,.18)),g=1-seg(u,.24,.4);if(u>-.1&&g>0)at(F,b[0]+q*(66-26*k),b[1]-2,0,q*g,g,c=>cut(c,'M-3-11H7V-6H2V6H7V11H-3Z',BRASS,1.8))}}},
 frost(a,b,cells){ // A crystal is sent up out of sight, and its shadow finds the hex first.
  const s=spray('frost',33,18,{speed:150,up:90,life:.7}),up=spray('frost',34,8,{speed:40,up:120,life:.7})
  return (B,F,t)=>{const rise=seg(t,.38,.66),fall=into(seg(t,.62,LANDS)),shade=seg(t,.52,LANDS);up(F,a[0],a[1]-40,t-.36)
   if(rise<1&&t>.12)at(F,a[0]+(b[0]-a[0])*.18*rise,a[1]-74-190*into(rise),t*5,1.05*spring(seg(t,.12,.4))*(1-.4*rise),undefined,c=>{c.globalAlpha=1-smooth(seg(rise,.7,1));cut(c,FLAKE,null,8,DEEPICE);cut(c,FLAKE,null,4.4,'#fff')})
   if(shade>0&&shade<1){B.fillStyle=`rgba(23,49,58,${.34*shade})`;B.beginPath();B.ellipse(b[0],b[1],mix(16,46,shade),mix(7,21,shade),0,0,TAU);B.fill()}
   if(fall>0&&fall<1)laid(F,mix(a[0]+(b[0]-a[0])*.62,b[0],fall),b[1]-250*(1-fall),t*6,1.35,mix(1,LAID,fall),c=>{c.globalAlpha=min(1,fall*9);cut(c,FLAKE,null,8,DEEPICE);cut(c,FLAKE,null,4.6,'#fff')})
   const u=t-LANDS;s(F,b[0],b[1],u);star(F,b[0],b[1]-4,34,u/.26,'#fff',0,DEEPICE);for(const h of cells){const d=hypot(h[0]-b[0],h[1]-b[1])/76,k=seg(u,d*.1,d*.1+.42);if(k>0&&k<1)at(B,h[0],h[1],0,mix(.35,1,out(k*2)),undefined,c=>{c.globalAlpha=.9*(1-k);cut(c,HEX(.95),'#fff',0)})}}},
 squirrels(a,b){ // A call goes out, and something runs under the water weeds to answer it.
  const d=hypot(b[0]-a[0],b[1]-a[1])||1,n=max(4,round(d/13)),ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d,s=spray('squirrels',35,16,{speed:120,up:120,life:.9})
  return (B,F,t)=>{for(let i=0;i<3;i++){const u=seg(t,.22+i*.11,.62+i*.11);if(u>0&&u<1){F.globalAlpha=1-u;const A=atan2(b[1]-a[1]+34,b[0]-a[0]);for(const [w,k] of [[6.4,INK],[3.2,AMBER]]){F.lineWidth=w*(1-u*.5);F.strokeStyle=k;F.beginPath();F.arc(a[0],a[1]-44,16+48*out(u),A-.62,A+.62);F.stroke()}F.globalAlpha=1}}
   for(let i=1;i<n;i++){const born=mix(.42,LANDS,i/n),u=seg(t,born,born+.62);if(u<=0||u>=1)continue;const q=i%2?1:-1,x=a[0]+ux*d*i/n-uy*q*6,y=a[1]+uy*d*i/n+ux*q*5,h=spring(u*2.2)*(1-into(seg(u,.6,1)));at(uy*q>0?F:B,x,y,q*.35,.85+.3*(i%3)/2,h*(1.1+.3*(i%2)),c=>{cut(c,'M-6 0Q-9-12-2-20-1-9 0 0Z',i%3?LEAF:RUST,1.5);cut(c,'M-1 0Q0-15 8-19 7-7 3 0Z','#5f7d3d',1.5)})}
   const u=t-LANDS;s(F,b[0],b[1],u);ripple(B,b[0],b[1],66,u/.5);ripple(B,b[0],b[1],66,(u-.12)/.5)}},
 aliens(a,b){ // A long breath of petals winds over and closes round its host.
  const r=chance(36),m=over([a[0],a[1]-50],[b[0],b[1]-34],58),n=26,bits=Array.from({length:n},(_,i)=>({d:.4+i/n*.24,p:r()*TAU,s:mix(.7,1.25,r()),q:r()})),s=spray('aliens',37,14,{speed:70,up:50,life:.9})
  return (B,F,t)=>{const g=bump(t,.05,.34,.42,.6);if(g)petals(B,a[0],a[1],7,.3+1.1*g,52,false,g)
   for(const [i,b0] of bits.entries()){const u=seg(t,b0.d,b0.d+LANDS-.64);if(u<=0)continue;if(u<1){const e=smooth(u),[x,y]=bez([a[0],a[1]-52],m,[b[0],b[1]-30],e),w=15*sin(e*PI),A=b0.p+t*9;const X=x+cos(A)*w,Y=y+sin(A)*w*.8;i%3?mote.aliens(F,X,Y,0,b0.s*smooth(u*8)):at(F,X,Y,A,.36*b0.s+.12,undefined,c=>cut(c,PETAL,i%2?SILK:NIGHT,3.2))}
    else{const k=seg(t,b0.d+LANDS-.64,LANDS+.34);if(k<1){const A=b0.p+t*8,R=40*(1-.35*k);mote.aliens(sin(A)>0?F:B,b[0]+cos(A)*R,b[1]-4-44*b0.q*(1-k)+sin(A)*R*.4,0,b0.s*(1-into(k)))}}}
   const u=t-LANDS,k=bump(u,-.08,.16,.3,.52);if(k){petals(B,b[0],b[1],6,1.5-1.1*k,62*k,false,min(1,k*2));petals(F,b[0],b[1],5,1.7-1.2*k,40*k,true,min(1,k*2),[SILK,ROSE])}s(F,b[0],b[1]-10,u);ripple(B,b[0],b[1],62,u/.5)}}
}
// ---- The release. The board's own blows and pushes land at about HIT seconds -------------
const HIT=.15
const release={
 robots(e){const {o}=e,s=spray('robots',41,20,{speed:190,up:200,life:.8}),r=chance(42),arcs=Array.from({length:4},()=>r()*TAU)
  return (B,F,t)=>{const [x,y]=o,spin=t*11-3*t*t,h=bump(t,0,.12,.9,1.4)
   laid(B,x,y,spin,mix(1,1.32,spring(seg(t,0,.4)))*h+.01,LAID,c=>{cut(c,cog(46,37,12,28),AMBER,2.4);cut(c,cog(24,24,8,18),BRASS,1.6)})
   // Current climbs the figure: two rails behind, two in front.
   for(let i=0;i<4;i++){const u=seg(t,.03+i*.05,.5+i*.06);if(u<=0||u>=1)continue;const c=i%2?F:B,X=x+[-34,-24,34,25][i],k=chance(50+i+floor(t*22));for(const [w,col] of [[7.4,INK],[4,AMBER],[1.5,'#fff']]){const q=chance(50+i*7+floor(t*20));c.lineWidth=w*(1-u*.55);c.strokeStyle=col;c.beginPath();for(let j=0;j<=6;j++){const Y=y+6-j*17*out(u*1.8);j?c.lineTo(X+(q()-.5)*16,Y):c.moveTo(X,Y)}c.stroke()}}
   star(F,x,y-34,50,seg(t,HIT-.05,HIT+.24),CREAM);steam(F,x-26,y,seg(t,.18,.95),-1,1.45);steam(F,x+26,y,seg(t,.18,.95),1,1.45);s(F,x,y,t-HIT)
   ripple(B,x,y,86,seg(t,.1,.75));ripple(B,x,y,86,seg(t,.24,.95))
   // Two fresh orders are struck like coins above them, then drop into the works.
   for(const [i,d] of ['M-4 0H3M0-3.4L3.6 0 0 3.4','M-3.6 3.6L3.6-3.6M-.4-3.8H3.8V.4'].entries()){const u=seg(t,.24+i*.12,1.22+i*.08);if(u<=0||u>=1)continue;const up=spring(seg(u,0,.4)),dn=into(seg(u,.72,1)),X=mix(x+(i?19:-19),x+(i?-5:-22),dn),Y=mix(y-34-46*up,y+15,dn);at(F,X,Y,0,mix(1.75*up,1,dn),undefined,c=>{c.scale(u<.3?abs(cos(u*21)):1,1);c.fillStyle=AMBER;c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(0,0,9,0,TAU);c.fill();c.stroke();cut(c,d,null,2.4)})}
  }},
 frost(e){const {o,cells,hits}=e,r=chance(43),W=1.05
  const snow=Array.from({length:46},()=>({a:r()*TAU,h:r()**1.4,q:.35+.75*sqrt(r()),v:mix(4.6,7.6,r()),s:mix(.42,1.05,r()),k:r()})),bands=Array.from({length:7},(_,i)=>({a:i*2.4+r(),h:i/6,l:mix(1.1,2.1,r()),v:mix(5.2,7.4,r()),w:mix(9,19,r())}))
  const [x,y]=o,RX=106,RY=66,crash=spray('frost',44,15,{speed:240,up:120,life:.8})
  return (B,F,t)=>{const on=bump(t,0,.13,W,1.7),lift=into(seg(t,W-.1,1.75)),grow=mix(.55,1,out(seg(t,0,.22)))+.35*lift
   for(const h of cells){const d=hypot(h[0]-x,h[1]-y)/76,u=out(seg(t,d*.07,d*.07+.16)),f=1-smooth(seg(t,1.25+d*.12,1.95));if(!u||!f)continue;at(B,h[0],h[1],0,.4+.58*u,undefined,c=>{c.globalAlpha=f*.74;cut(c,HEX(1.01),ICE,1.6,'#fff');c.globalAlpha=f;const q=chance(round(h[0]*3+h[1]));let p='';for(let i=0;i<3;i++){const a=q()*TAU;p+=`M0 0L${n1(cos(a)*16)} ${n1(sin(a)*13)}L${n1(cos(a+.35)*33)} ${n1(sin(a+.35)*28)}`}cut(c,p,null,1.6,'#8cc4d4')})}
   if(t<.2)laid(F,x,y-120*(1-into(t/.15)),t*9,1.7,mix(1,.6,t/.15),c=>{c.globalAlpha=t<.15?1:0;cut(c,FLAKE,null,8,DEEPICE);cut(c,FLAKE,null,4.4,'#fff')})
   star(F,x,y-6,56,seg(t,HIT-.02,HIT+.26),'#fff',0,DEEPICE);crash(F,x,y,t-HIT);ripple(B,x,y,140,seg(t,HIT,.95))
   // The wind itself: torn paper strips, the far side behind the crew.
   for(const b of bands){const A=b.a+b.v*t,R=(1-.2*b.h)*grow,Y0=y-6-b.h*92-60*lift;for(const c of [B,F]){const f=c===F;if(f&&b.h>.2&&b.h<.7)continue;c.globalAlpha=on*(f?.8:.95);const pts=[];for(let j=0;j<=16;j++){const q=A+j/16*b.l,front=sin(q)>=0;if(front!==f){if(pts.length>2)strip(c,pts);pts.length=0;continue}pts.push([x+cos(q)*RX*R,Y0+sin(q)*RY*R*.62,b.w*sin(j/16*PI)*(f?1:.7)])}if(pts.length>2)strip(c,pts)}}
   for(const b of snow){const A=b.a+b.v*t,R=b.q*grow,front=sin(A)>=0,c=front?F:B,X=x+cos(A)*RX*R,Y=y+4+sin(A)*RY*R*.8-b.h*100-70*lift*b.k;c.globalAlpha=on;b.k>.42?at(c,X,Y,0,b.s*(front?1:.8),undefined,c=>{c.beginPath();c.arc(0,0,3.6,0,TAU);c.fillStyle='#fff';c.fill();c.lineWidth=1.1;c.strokeStyle=DEEPICE;c.stroke()}):at(c,X,Y,A*2,b.s*.95,undefined,c=>cut(c,SHARD,'#fff',1.4,DEEPICE))}
   B.globalAlpha=F.globalAlpha=1
   for(const h of hits){const [X,Y]=h.to;if(h.resisted){steam(F,X,Y,seg(t,.2,.95),1,.9);steam(F,X,Y,seg(t,.2,.95),-1,.9);ring(B,X,Y,34*spring(seg(t,.1,.4)),4*(1-seg(t,.7,1.2)),AMBER)}
    else crown(B,F,X,Y,seg(t,HIT-.02,h.frozen?2:1.65),h.frozen?1.25:1,60+round(X),!h.frozen)}
  }},
 squirrels(e){const {o,ways,hits}=e,[x,y]=o,dust=scatter(45,16,{shape:PUFF,colors:[CREAM,'#e6d3ab'],speed:150,up:50,g:90,life:.7,size:1.25,vr:2}),burst=spray('squirrels',46,30,{speed:230,up:130,life:1})
  // Rank after rank wherever somebody stood in the way, a lone runner where nobody did.
  const herd=ways.flatMap((w,i)=>{const h=hits.find(h=>abs(h.from[0]-w[0])+abs(h.from[1]-w[1])<4),d=hypot(w[0]-x,w[1]-y)||1,ux=(w[0]-x)/d,uy=(w[1]-y)/d;return (h?[[0,0,1.1],[-46,-17,.88],[-78,15,.98],[-124,-6,.8]]:[[-34,0,.6]]).map(([b,n,s],j)=>({ux,uy,b,n,s,h,j,i}))}).sort((a,b)=>a.uy-b.uy||a.n-b.n)
  const spill=herd.map((q,i)=>spray('squirrels',70+i,q.h?10:5,{speed:120,up:100,life:.85}))
  return (B,F,t)=>{const k=bump(t,0,.1,.7,1.15);ring(B,x,y,30+34*out(seg(t,0,.3)),9*k*(1-seg(t,0,.8)),RUST,LAID);dust(F,x,y,t-.05);burst(F,x,y-10,t-.08);ripple(B,x,y,92,seg(t,.05,.7));ripple(B,x,y,92,seg(t,.3,1));star(F,x,y-18,40,seg(t,.02,.24),AMBER)
   for(const [i,q] of herd.entries()){const blocked=q.h&&!q.h.moved&&!q.h.ko,stop=q.h?(blocked?54:172-q.j*9):104,v=q.h?mix(400,300,q.j/3):250,run=10+v*t+q.b,D=min(stop,run),end=(stop-10-q.b)/v,gone=seg(t,end,end+.2),X=x+q.ux*D-q.uy*q.n,Y=y+q.uy*D+abs(q.ux)*q.n*.7+4
    // Up out of the reeds at the leader's feet, and back to loose leaves where they stop.
    if(run>0&&gone<1){const c=q.uy<-.1?B:F,dir=q.ux<-.05?-1:1;for(let j=1;j<4;j++){const u=(t*3+j*.31+q.j*.2)%1;at(c,X-q.ux*(20+j*13),Y-q.uy*(12+j*10)-3-9*u,j,(.3+.8*u)*q.s*(1-u)*1.4*(1-gone),undefined,c=>cut(c,PUFF,CREAM,1))}runner(c,X,Y,t*21+q.j*1.7+q.i,dir,.96*q.s*smooth(run/30)*(1-.35*gone),q.uy*.3*(abs(q.ux)>.1?1:0),1-gone)}
    spill[i](F,x+q.ux*stop-q.uy*q.n,y+q.uy*stop-8,t-end)}
   for(const h of hits){const u=t-HIT,free=h.moved||h.ko;star(F,mix(x,h.from[0],.76),mix(y,h.from[1],.76)-20,h.damage?48:h.resisted?26:36,u/.24,h.resisted?'#cfc6b4':CREAM);if(h.resisted){for(let i=0;i<3;i++){const q=seg(u,i*.04,.7);if(q>0&&q<1)at(F,h.from[0]+(i-1)*15,h.from[1]-52-14*q,(i-1)*.3,1.2*(1-into(q)),undefined,c=>cut(c,THORN,'#cfc6b4',1.4))}}else if(free)ripple(B,h.to[0],h.to[1],54,seg(t,.32,.85))}
  }},
 aliens(e){const {o}=e,[x,y]=o,s=spray('aliens',47,34,{speed:150,up:96,life:1.3,size:1.25,over:.12}),r=chance(48),fly=Array.from({length:9},(_,i)=>({a:mix(-2.75,-.4,(i+.5)/9)+r()*.2,v:mix(120,190,r()),r:r()*TAU,w:(r()-.5)*7,c:i%2}))
  return (B,F,t)=>{const shut=1-seg(t,.1,.3),tear=spring(seg(t,.1,.62)),open=spring(seg(t,.13,.62)),beat=1-.2*(.5+.5*sin((t-.5)*13))*bump(t,.5,.62,1.05,1.3),shrink=smooth(seg(t,1.12,1.5))
   if(open>0){const S=mix(1.42,.78,shrink);wings(B,x,mix(y-30,y-12-FOOT,shrink),open,beat,S,1-smooth(seg(t,1.46,1.6)))}
   star(B,x,y-34,66,seg(t,.09,.42),BLUSH);petals(B,x,y,6,.12+1.5*tear,74,false,1-smooth(seg(t,.55,1.1)));petals(F,x,y,5,.1+1.85*tear,mix(66,34,tear),true,min(1,.25+shut)*(1-smooth(seg(t,.6,1.05))),[SILK,NIGHT])
   for(const q of fly){const u=seg(t,.12,1.15);if(u<=0||u>=1)continue;const k=out(u),X=x+cos(q.a)*q.v*.62*k,Y=y-36+sin(q.a)*q.v*.5*k+58*u*u;at(F,X,Y,q.r+q.w*u,.62*(1-into(u)),undefined,c=>cut(c,PETAL,q.c?SILK:NIGHT,2.2))}
   s(F,x,y-24,t-.12);ripple(B,x,y,84,seg(t,.1,.75));ripple(B,x,y,84,seg(t,.26,1));ring(B,x,y,46*open,3.4*(1-seg(t,.6,1.3)),AMBER)
  }}
}
// When the board's own blow needs a wind-up, the power gathers for exactly as long.
const brew=(B,F,[x,y],kind,u)=>{for(let i=0;i<10;i++){const a=i/10*TAU+u*3,r=mix(62,14,u*u);mote[kind](sin(a)>0?F:B,x+cos(a)*r,y+sin(a)*r*.42-10*u,a,.5+.8*u)}ring(B,x,y,mix(60,30,u),4*u,TINT[kind][0])}
const strip=(c,pts)=>{c.beginPath();pts.forEach(([x,y,w],i)=>i?c.lineTo(x,y-w/2):c.moveTo(x,y-w/2));for(let i=pts.length-1;i>=0;i--)c.lineTo(pts[i][0],pts[i][1]+pts[i][2]/2);c.closePath();c.fillStyle='#fff';c.fill();c.lineWidth=1.4;c.strokeStyle=FROST;c.stroke()}
// ---- Countered. The power is spent and visibly comes to nothing ---------------------------
const fizzle={
 robots(o){const [x,y]=o,r=chance(51),teeth=Array.from({length:8},(_,i)=>({a:i/8*TAU+r()*.4,v:mix(60,130,r()),up:mix(80,170,r()),w:(r()-.5)*16})),smoke=scatter(52,9,{shape:PUFF,colors:[SMOKE,'#6f7f7d'],speed:34,up:52,g:-30,life:1.3,size:1.7,vr:1.5,over:.35})
  return (B,F,t)=>{const j=t<.34?sin(t*70)*2.6*(1-t/.34):0,f=1-smooth(seg(t,.95,1.3)),d=out(seg(t,.34,.6));if(f>0)laid(B,x+j,y+3*d,j*.05+.35*d,1,LAID,c=>{c.globalAlpha=f;cut(c,'M37 0A37 37 0 0 1-30 21L-20 15A24 24 0 0 0 24 0Z',SLATE,2.4);c.translate(0,-9*d);cut(c,'M-35-9A37 37 0 0 1 34-14L22-9A24 24 0 0 0-23-6Z',BRASS,2.4)})
   for(const b of teeth){const q=t-.32,u=q/.9;if(u<=0||u>=1)continue;const Z=b.up*q-420*q*q/2;at(F,x+cos(b.a)*(34+b.v*q),y+sin(b.a)*(14+b.v*q*.4)-max(0,Z),b.w*q,1-into(u),undefined,c=>cut(c,'M-5-4H5L3 5H-3Z',SLATE,1.6))}
   smoke(F,x,y-10,t-.3);for(let i=0;i<3;i++){const u=seg(t,.04+i*.12,.17+i*.12);if(u>0&&u<1)at(F,x+[-30,28,-4][i],y-[14,20,34][i],i,1.1*(1-u),undefined,c=>cut(c,BOLT,AMBER,1.5))}}},
 frost(o,cells){const r=chance(53),fall=Array.from({length:30},()=>{const c=cells[floor(r()*cells.length)]||o;return {x:c[0]+(r()-.5)*66,y:c[1]+(r()-.5)*44,d:r()*.5,s:mix(.5,1.1,r()),p:r()*TAU}}),bits=spray('frost',54,12,{speed:90,up:80,life:.8})
  return (B,F,t)=>{for(const h of cells){const f=1-smooth(seg(t,.1,1));if(f)at(B,h[0],h[1],0,.95*mix(1,.72,1-f),undefined,c=>{c.globalAlpha=.5*f;cut(c,HEX(1),ICE,0)})}
   const u=seg(t,0,.5);if(u<1)laid(B,o[0],o[1]-26*sin(u*PI*.6),t*2.4,1+.12*u,LAID+.35*u,c=>{c.globalAlpha=1-smooth(seg(u,.55,1));cut(c,FLAKE,null,7.4,DEEPICE);cut(c,FLAKE,null,4,'#fff')})
   bits(F,o[0],o[1]-22,t-.3);for(const b of fall){const q=seg(t,b.d,b.d+1);if(q<=0||q>=1)continue;at(F,b.x+sin(q*6+b.p)*7,b.y-66*(1-q),0,b.s*smooth(q*7)*smooth((1-q)*5),undefined,c=>{c.beginPath();c.arc(0,0,3.5,0,TAU);c.fillStyle='#fff';c.fill();c.lineWidth=1.1;c.strokeStyle=DEEPICE;c.stroke()})}}},
 squirrels(o,cells,hits,why){const [x,y]=o,leaves=scatter(55,20,{shape:LEAFP,colors:[WILT,'#a98a5e',LEAF],speed:80,up:80,g:80,life:1.2,size:1.05,flutter:8,over:.2}),puff=scatter(56,8,{shape:PUFF,colors:[CREAM,'#e6d3ab'],speed:70,up:30,g:60,life:.7,size:1.1})
  return (B,F,t)=>{const f=1-smooth(seg(t,.4,1.05));if(f)laid(B,x,y,-.5*into(seg(t,.1,.9)),1-.25*(1-f),LAID,c=>{c.globalAlpha=f;for(const [w,k] of [[8,INK],[4.4,mixc(t)]]){c.lineWidth=w;c.strokeStyle=k;c.setLineDash([36,14+t*40]);c.beginPath();c.arc(0,0,37,0,TAU);c.stroke()}c.setLineDash([])})
   // Nobody left to run at: one of them sets off anyway, pulls up short and falls to leaves.
   if(why==='avoided'){const u=seg(t,.02,.62),X=x+66*out(u),g=seg(t,.72,.95);if(g<1)runner(F,X,y+4,u<1?t*24:1.4+.2*sin(t*20),1,.8,u>.7?-.22*bump(u,.7,.85,.9,1):0,1-g);puff(F,x+62,y+4,t-.45);leaves(F,x+66,y-6,t-.74)}
   leaves(F,x,y-8,t-.1)}},
 aliens(o){const [x,y]=o,spores=scatter(57,16,{shape:MOTE,colors:['#b89a93',WILT],speed:44,up:46,g:70,life:1.2,size:.9,over:.3})
  return (B,F,t)=>{const a=seg(t,.05,.7),f=1-smooth(seg(t,.75,1.25));const dull=t<.22?[NIGHT,SILK]:['#7a5a66',WILT];petals(B,x,y,6,.25+1.6*into(a),mix(60,34,a),false,f,dull);petals(F,x,y,5,.35+1.9*into(a),mix(40,24,a),true,f,t<.22?[SILK,ROSE]:[WILT,'#b89a93'])
   for(let i=0;i<5;i++){const u=seg(t,.3+i*.07,1.2+i*.05);if(u>0&&u<1)at(F,x+(i-2)*(13+22*u)+sin(u*9+i)*7,y-44*(1-u)+8,i+u*3,.45*(1-into(u)),undefined,c=>cut(c,PETAL,i%2?WILT:'#7a5a66',2.4))}spores(F,x,y-22,t-.1)}}
}
const mixc=t=>t<.25?'#7d4a2c':WILT
// ---- The bonus is spent ----------------------------------------------------------------------
const spend={
 robots(o,to,e){const [x,y]=o,s=spray('robots',61,12,{speed:130,up:130,life:.55});return (B,F,t)=>{const u=seg(t,0,.75),k=bump(t,0,.12,.4,.75);laid(B,x,y,t*12,1.1*k+.01,LAID,c=>cut(c,cog(46,36,12,28),AMBER,2.2));s(F,x,y,t-.04);ripple(B,x,y,66,u)
   // The spent order winds back round, ready to be given again.
   F.globalAlpha=1-smooth(seg(t,.55,.8));const A=-PI/2,sw=out(seg(t,.06,.5))*5.2;for(const [w,c] of [[7.4,INK],[3.8,AMBER]]){F.lineWidth=w;F.strokeStyle=c;F.beginPath();F.arc(x,y-84,12,A,A+sw);F.stroke()}at(F,x+cos(A+sw)*12,y-84+sin(A+sw)*12,A+sw+PI/2,1.05,undefined,c=>cut(c,'M-3-7L8 0-3 7Z',AMBER,2));F.globalAlpha=1}},
 aliens(o,to){const [x,y]=o,b=to||o,a=atan2(b[1]-y,b[0]-x),s=spray('aliens',62,20,{speed:150,up:80,life:.9,size:1.15}),r=chance(63),fly=Array.from({length:8},()=>({a:a+(r()-.5)*1.3,v:mix(60,140,r()),r:r()*TAU}))
  return (B,F,t)=>{const k=seg(t,0,.5),sweep=out(seg(t,.12,.3));wings(B,x,y-26,1,k<1?mix(1,.42,sin(k*PI)):1,mix(1.05,1.25,out(k)),1-smooth(seg(t,.42,.85)))
   // Both wings close on the blow: two crossing petals of light at the target.
   if(to)for(const q of [-1,1]){const f=1-smooth(seg(t,.34,.62));if(sweep>0&&f>0)at(F,b[0],b[1]-26,q*.8,1.45*sweep*f+.01,1.45*sweep,c=>{c.translate(0,24);cut(c,PETAL,q<0?SILK:CREAM,1.9)})}
   s(F,b[0],b[1]-22,t-.26);star(F,b[0],b[1]-26,40,seg(t,.24,.5),CREAM);for(const q of fly){const u=seg(t,.4,1.05);if(u>0&&u<1)at(F,x+cos(q.a)*q.v*out(u)*.6,y-34+sin(q.a)*q.v*out(u)*.4+34*u*u,q.r+u*4,.5*(1-into(u)),undefined,c=>cut(c,PETAL,ROSE,2.4))}}}
}

// ---- The two calls the game makes ----------------------------------------------------------
export function resetUltimateFX(){
 if(place)delete place.board.dataset.ultimateFx
 waits.clear();shown.S=shown.N=null;zones.S=zones.N=null;last=null
 for(const r of runs)r.cues=[]
 finish();lift()
 for(const id of ['ufx-ground','ufx-front','ufx-back','ufx-air'])document.querySelectorAll('#'+id).forEach(n=>n.remove())
}
export function updateUltimateFX({prev=null,next,events=[],xy,board,reduced=false,crew=null}){
 if(!next?.ultimates?.ultimate||!board){resetUltimateFX();return}
 if(place&&place.board!==board)resetUltimateFX()
 const vb=board.viewBox.baseVal,W=max(1,vb.width);place={board,xy,reduced,left:vb.x,right:vb.x+W,top:-1e4}
 // In phone landscape the drawing runs past the top of the screen. The name must not hang up there.
 const view=board.getScreenCTM?.(),up=document.getElementById('app')?.getBoundingClientRect().top;if(view?.d&&up!=null)place.top=(up-view.f)/view.d
 const foot=h=>{const p=xy(h);return [p.x,p.y+FOOT]},list=prev?events.filter(e=>/^ultimate/.test(e.type)):[],middle=xy({q:0,r:0}).y
 const boss=e=>{const u=next.units[e.generalId],h=u?.position||e.origin,p=foot(h);return {id:e.generalId,at:p,far:p[1]<middle,middle:xy({q:0,r:0}).x,sky:max(middle-329,place.top+8)}}
 // Figures join in through the crew's own public gestures, when they are offered.
 const gesture=(id,fn)=>{if(!crew||reduced)return;try{if(crew.on()&&next.units[id]?.position&&crew.has(id)){crew.begin((ms,go)=>{const born=serial;setTimeout(()=>{if(born<=serial&&next.units[id])try{go()}catch{}},max(0,ms))});fn(crew)}}catch{}}
 if(reduced&&list.some(e=>e.type!=='ultimateCharge'))lift()
 let after=0
 for(const e of list){
  const kind=e.kind||next.players[e.team]?.faction,mine=mineOf(e.team),o=foot(e.origin||{q:0,r:0}),T=e.team;if(!dials[kind])continue
  if(e.type==='ultimateCharge'){
   const id='charge-'+T,held=T,start=.3;shown[T]=e.charge-e.amount
   const parts=e.hits.filter(h=>h.position).map((h,i)=>feed(kind,foot(h.position),o,min(7,2+h.amount*2),e.charge*31+i*7)),end=start+max(.5,...parts.map(p=>p.end))
   perform('feed-'+T,end+.4,(B,F,t)=>{for(const p of parts){B.save();F.save();p.paint(B,F,t-start);B.restore();F.restore()}},{cues:[[end-.05,()=>{shown[held]=null;if(last)stand(last)}]],quiet:true});after=end
  }else if(e.type==='ultimateCharged'){
   const g=boss(e),d=reduced?0:after,p=ready[kind](...g.at),name=cloth(g,NAMES[kind]+' ready',mine,{from:d+.1,till:d+1.75})
   perform('ready-'+T,d+2.3,(B,F,t)=>{if(t>d&&t<d+1.3){B.save();F.save();p(B,F,t-d);B.restore();F.restore()}name(F,t)},{hero:.62})
   if(!reduced)setTimeout(()=>{if(last===next||last?.ultimates===next.ultimates)gesture(e.generalId,c=>c.cheer(e.generalId,0))},d*1000)
  }else if(e.type==='ultimateSignal'){
   const g=boss(e),h=foot(e.position||e.origin),cells=e.hexes.map(foot),show=reduced?()=>{}:wait('aim-'+T);if(kind==='frost')zones[T]={at:e.position,hexes:e.hexes}
   const p=announce[kind](g.at,h,cells),name=cloth(g,NAMES[kind],mine,{from:.12,till:2.1})
   perform('signal-'+T,2.7,(B,F,t)=>{B.save();F.save();if(t<1.7)p(B,F,t);B.restore();F.restore();name(F,t)},{cues:[[LANDS,show]],hero:LANDS+.1})
   gesture(e.generalId,c=>c.royal(e.generalId,0,440))
  }else if(release[kind]&&'ultimate'+NAMES[kind]===e.type){
   const lag=events.some(q=>q.type==='damage'&&q.unitId!==q.sourceId)?.3:0,g=boss(e),cells=e.hexes.map(foot),hits=(e.outcomes||[]).filter(q=>q.unitId!==e.unitId||kind==='frost').map(q=>({...q,from:foot(q.from),to:q.to?foot(q.to):foot(q.from)}))
   const p=release[kind]({o,cells,ways:cells,hits}),show=reduced||!works[kind]?()=>{}:wait('work-'+T),name=cloth(g,NAMES[kind],mine,{from:reduced?.06:.58,till:2.5})
   perform('release-'+T,2.6+lag,(B,F,t)=>{B.save();F.save();if(t<lag)brew(B,F,o,kind,t/lag);else if(t<2.05+lag)p(B,F,t-lag);B.restore();F.restore();name(F,t)},{cues:[[lag+(kind==='robots'?1.24:1.44),show]],hero:lag+{robots:.5,frost:.55,squirrels:.24,aliens:.62}[kind],still:2000})
   if(kind==='frost')gesture(e.generalId,c=>c.royal(e.generalId,0,(lag+HIT)*1000));else if(!lag)gesture(e.unitId,c=>kind==='squirrels'?c.act(e.unitId,0,{from:{x:o[0],y:o[1]-FOOT},to:[],K:.4,gesture:'slam'}):c.act(e.unitId,0,{from:{x:o[0],y:o[1]-FOOT},to:[],K:.62,gesture:'raise'}))
  }else if(e.type==='ultimateCountered'){
   const g=boss(e),cells=e.hexes.map(foot),p=fizzle[kind](o,cells,e.outcomes||[],e.reason),name=cloth(g,NAMES[kind],mine,{from:reduced?.06:.5,till:2.4,failed:true,tilt:g.far?1:-1})
   perform('release-'+T,2.45,(B,F,t)=>{B.save();F.save();if(t<2.05)p(B,F,t);B.restore();F.restore();name(F,t)},{hero:.62,still:2000})
  }else if(e.type==='ultimateUse'&&spend[kind]){
   const p=spend[kind](o,e.hexes?.[0]&&e.targetId?foot(e.hexes[0]):null,e),d=e.action==='jab'?.22:0
   perform('use-'+T,1.3+d,(B,F,t)=>{if(t>d)p(B,F,t-d)},{hero:.3+d,still:900})
  }
 }
 stand(next);board.dataset.ultimateFx='marks'
}
