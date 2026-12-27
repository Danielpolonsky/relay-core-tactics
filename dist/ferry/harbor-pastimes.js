import {dockActs,dockPainter} from './mechanarch.js'
// Everything lives in the portrait's 100-unit space. No input targets, extra
// image requests or changes to the board's animation clock.
const {sin,cos,PI}=Math
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,u)=>a+(b-a)*u
function ease(x){
 const u=clamp(x)
 return u*u*(3-2*u)
}
const fade=(t,a,b)=>ease((t-a)/(b-a))
const hold=(t,a,b,c,d)=>fade(t,a,b)*(1-fade(t,c,d))
const bell=(t,center,width)=>.5+.5*cos(PI*Math.min(1,Math.abs(t-center)/width))
const point=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
const move=(el,x,y,angle=0,size=1)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${size})`)
const alpha=(el,value)=>el.setAttribute('opacity',clamp(value))
const shape=(el,d)=>el.setAttribute('d',d)
const ink='#102934',ivory='#fff0c7',brass='#ecac4c',bronze='#ad572e',glass='#97ead5'
const cut=(fill,d)=>`<path fill="${fill}" d="${d}"/>`
const disc=(fill,r,x=0,y=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const star=cut('#fffbe1','M0 -7L1 -1 6 0 1 1 0 7 -1 1 -6 0 -1 -1Z')
function group(parent,art=''){
 const el=document.createElementNS('http://www.w3.org/2000/svg','g')
 el.innerHTML=art
 parent.append(el)
 return el
}

const uniforms={
 mechanarch:{eye:[48,33],sleeve:'#2f6b63',cuff:'#e6d2af',glove:'#153640'},
 kingbriar:{eye:[51,33],sleeve:'#803832',cuff:'#e8ab4e',glove:'#853927'},
 wintermere:{eye:[50,36],sleeve:'#375375',cuff:'#bde1db',glove:'#23405b'},
 matriarch:{eye:[51,33],sleeve:'#9e412b',cuff:'#e69949',glove:'#193741'}
}

// The elbow bows away from the body and folds as the wrist comes in.
// Draw the cuff behind the prop and the curled fingers in front of it.
function arm(back,front,side,{sleeve,cuff,glove}){
 const sleeveArt=group(back,`<path fill="none" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/>
  <path fill="none" stroke="${sleeve}" stroke-width="8" stroke-linejoin="round"/>`)
 const bracer=group(back,cut(ink,'M-6 -4L0 -7 6 -3 5 10 1 15 -5 12Z')+
  cut(sleeve,'M-5 -3L0 -6 5 -2 4 10 1 13 -4 11Z')+
  cut(cuff,'M-5 1L5 -1 5 2 -5 5ZM-3 7L0 5 -3 11Z')+
  cut(glove,'M0 12L4 5 4 10Z'))
 const wrist=group(back,cut(ink,'M-7 3L-7 -4 6 -5 7 4 4 9 -5 8Z')+
  cut(cuff,'M-7 2L6 0 6 5 -6 7Z')+cut(brass,'M-6 5L5 3 4 5 -6 7Z'))
 const hand=group(front,cut(ink,'M-7 -2L-4 -6 0 -5 2 -3 6 -4 7 0 4 5 -3 6 -7 3Z')+
  cut(glove,'M-6 -2L-4 -5 0 -4 2 -1 5 -3 4 2 -2 4 -5 2Z')+
  cut(cuff,'M-6 -2L-4 -5 0 -4 1 -2 -3 -3ZM2 0L5 -3 4 0Z')+
  cut(ink,'M-3 -1L-2 3 -1 0ZM0 -1L1 3 2 1Z'))
 const palm=group(front,cut(ink,'M-8 -6L-4 -1 3 -1 7 -7 9 -5 7 2 2 6 -5 4 -9 -2Z')+
  cut(glove,'M-7 -3L-4 0 4 0 7 -4 5 2 2 4 -4 3Z')+
  cut(cuff,'M-8 -6L-3 -2 4 -2 8 -7 5 -1 -4 0ZM-4 2L2 3 1 4Z'))
 return ([x,y],turn,open)=>{
  const sx=50+side*19,sy=49
  const bend=Math.sqrt(Math.max(0,19**2-((x-sx)**2+(y-sy)**2)/4))
  const ex=(x+sx)/2+side*bend*.53,ey=(y+sy)/2+bend*.85
  const d=`M${sx} ${sy}L${ex} ${ey} ${x} ${y}`
  for(const layer of sleeveArt.children)shape(layer,d)
  const angle=Math.atan2(x-ex,ey-y)*180/PI
  move(bracer,x,y,angle)
  move(wrist,x,y,angle)
  alpha(palm,open)
  alpha(hand,1-open)
  move(palm,x,y,turn)
  hand.setAttribute('transform',`translate(${x} ${y}) rotate(${turn}) scale(${side} 1)`)
 }
}

function rig(svg,name){
 const uniform=uniforms[name],body=svg.querySelector('.ff-idle')
 const head=body.querySelector('.ff-head')
 const gear=body.querySelector('.ff-staff,.ff-gear')
 const hands=[...body.querySelectorAll('[data-quay-hand]')]
 const neck=group(body)
 head.before(neck)
 neck.append(head)
 const stage=group(svg)
 const back=group(stage),props=group(stage),front=group(stage)
 const left=arm(back,front,-1,uniform),right=arm(back,front,1,uniform)
 const homeL=name==='kingbriar'?[30,62]:[20,61]
 const homeR=name==='kingbriar'?[76,43]:[76,58]
 const flash=group(front,star)
 function pose(weight,lean,nod,turn,l,r,rollL=0,rollR=0,open=0){
  // Pivot the spine at the feet. The head leads the shoulders on turns.
  body.setAttribute('transform',`rotate(${lean} 50 94)`)
  neck.setAttribute('transform',`translate(${turn*.55} ${nod}) rotate(${turn} 50 40)`)
  for(const hand of hands)alpha(hand,1-clamp(weight*3))
  if(gear){
   const folded=ease(weight*1.35)
   const [x,y]=homeR
   const art=gear.firstElementChild
   art.setAttribute('transform',`translate(${x} ${y}) scale(${1-folded}) translate(${-x} ${-y})`)
   move(flash,x,y,weight*90,sin(PI*folded)*1.25)
  }
  alpha(stage,clamp(weight*3))
  left(point(homeL,l,weight),rollL,open)
  right(point(homeR,r,weight),rollR,open)
 }
 if(gear){
  const shaft=group(gear)
  shaft.append(...[...gear.children].filter(el=>el!==shaft&&!el.hasAttribute('data-quay-hand')))
  gear.prepend(shaft)
 }else alpha(flash,0)
 const reset=()=>{
  props.replaceChildren()
  alpha(stage,0)
  body.removeAttribute('transform')
  neck.removeAttribute('transform')
  gear?.firstElementChild.removeAttribute('transform')
  for(const hand of hands)hand.removeAttribute('opacity')
 }
 reset()
 // Allow room for the ball radius, breath and shadow under the title.
 const clearance=()=>{
  const box=svg.parentElement.getBoundingClientRect()
  const title=svg.closest('.harbor-scene').parentElement.querySelector('.harbor-title')
  return title&&box.height?(box.top-title.getBoundingClientRect().bottom)*100/box.height:16
 }
 return {props,pose,reset,clearance,eye:uniform.eye}
}

function lookout({props,pose,eye:[cx,cy]}){
 const lens=disc(ink,9.6)+disc(bronze,8.7)+disc(brass,8,0,-.7)+disc(ink,6.7,0,-.4)+
  disc('#23636b',5.3,0,-.4)+cut('#50a89c','M-5 1Q-1 0 5 -3Q6 2 1 4L-3 4Z')+
  cut(glass,'M-4 -3Q-1 -6 3 -4L-4 1Z')+disc(ivory,1.2,-2,-3)+cut(ivory,'M-8 -2Q-6 -9 0 -9L-4 -7Z')
 const gull=group(props,cut(ink,'M-8 0L-12 -2 -10 2 -13 4 -6 3Q0 5 7 0L12 -1 7 -2Q5 -4 2 -2Z')+
  cut(ivory,'M-9 0L-12 -2 -10 1Q-1 4 7 -1L5 -3 1 -1Z')+cut(brass,'M7 -2L12 -1 7 0Z'))
 const wing=group(gull,cut(ink,'M-4 1Q-9 -11 -20 -10Q-10 -17 -4 -11L3 0Z')+
  cut(ivory,'M-4 1Q-9 -11 -15 -11Q-7 -15 -2 -8L3 0Z'))
 const glasses=group(props,cut(ink,'M-19 0L-16 -10 -6 -11 -3 -6 3 -6 6 -11 16 -10 19 1 8 4 -8 4Z')+
  cut(brass,'M-4 -4H4V0H-4Z')+disc(bronze,2.5)+disc(ivory,1.4,0,-.6)+
  `<g transform="translate(-10 0)">${lens}</g><g transform="translate(10 0)">${lens}</g>`)
 const gleam=group(glasses,star)
 return t=>{
  const w=hold(t,0,.86,6.48,7.38),raise=hold(t,.82,1.72,5.64,6.55)
  const scan=-5*fade(t,1.5,2.45)+10*fade(t,2.8,4.66)-6*fade(t,5,5.97)+fade(t,6.2,7)
  const surprise=bell(t,4.7,.38),tilt=scan*.83-4*surprise
  const lean=scan*.45
  const lift=bell(t,1.67,.33)+surprise*3
  const x=cx+scan*.94,y=mix(65,cy+1,raise)-lift+sin(t*3)*raise
  const span=17+3*(1-raise),dy=tilt*.29
  pose(w,lean,2*(w-raise)-lift+sin(t*3)*raise,tilt,[x-span,y+3-dy],[x+span,y+3+dy],-22*raise,22*raise)
  move(glasses,x,y,tilt,hold(t,.49,1.03,6.26,6.89))
  move(gleam,14,-4,30*t,bell(t,1.95,.34)+bell(t,4.84,.36))
  const u=clamp((t-2.34)/2.76)
  move(gull,-42+184*u,23-19*sin(PI*u)+3*sin(2*PI*u),-11*cos(2*PI*u),.48+.32*u)
  wing.setAttribute('transform',`scale(1 ${.25+.77*sin(u*PI*8)})`)
  alpha(gull,hold(u,0,.09,.92,1))
 }
}

// Three-beat cascade. Two and a half beats aloft, half a beat in the
// catching hand. The throw and catch share the same wrist coordinates.
function cascade({props,pose,clearance}){
 const beat=.46,air=2.5,throws=10
 const balls=[['#b84528','#ff8951'],['#246766','#73d6c7'],['#bf6a22','#ffcf56']].map(([shade,light])=>
  group(props,disc(ink,5.9)+disc(shade,5.15)+disc(light,4.3,-.3,-.7)+
   cut(shade,'M0 -4L3 0 0 4 -3 0Z')+cut(ivory,'M0 -3L1 0 0 2 -1 0Z')+disc(ivory,1.15,-2.5,-2.6)))
 const trails=balls.map(()=>group(props,'<path stroke="#ffe5a3" stroke-width=".9" stroke-linecap="round" fill="none"/>'))
 const height=Math.min(49,Math.max(38,43+clearance()-10))
 const flight=(side,u)=>[50+side*mix(28,-44,u),43-4*height*u*(1-u)]
 function palm(side,b){
  const phase=((b+(side<0?1:0))%2+2)%2
  if(phase<1.5){
   const v=phase/1.5
   // Follow through, then sweep out to meet the next falling ball.
   return [50+side*(mix(28,44,ease(v))-4.5*sin(2*PI*v)),51-11*sin(PI*v)]
  }
  const v=(phase-1.5)*2
  return [50+side*mix(44,28,v),51+9*v*(1-v)*4]
 }
 return t=>{
  const b=(t-1.52)/beat,end=throws-1+air
  const w=hold(b,-3,-1.35,end+.65,end+2.4),play=hold(b,-1.28,0,end,end+1.25)
  const pulse=sin(PI*b)*play
  const hand=side=>point([50+side*28,62],palm(side,b),play)
  pose(w,1.5*pulse,play*(3.2-1.2*sin(2*PI*b)),3*cos(PI*(b+.3))*play,
   hand(-1),hand(1),6+10*pulse,-6+10*pulse,w)
  for(let i=0;i<3;i++){
   const first=i,last=i+3*Math.floor((throws-1-i)/3)
   const n=Math.min(last,first+3*Math.max(0,Math.floor((b-first)/3)))
   const side=n%2?-1:1,u=(b-n)/air
   const size=hold(b,first-.56,first-.1,last+air+.05,last+air+.54)
   let p
   if(u>=0&&u<=1)p=flight(side,u)
   else{
    p=hand(u<0?side:-side)
    p[1]-=8
   }
   move(balls[i],...p,b*104+i*60,size)
   alpha(trails[i],.65*hold(u,0,.12,.91,1))
   if(u>0&&u<1){
    const tail=flight(side,Math.max(0,u-.082)),mid=flight(side,Math.max(0,u-.04))
    shape(trails[i].firstChild,`M${tail}Q${mid} ${p}`)
   }
  }
 }
}

function fishing({props,pose}){
 const pole=group(props,`<path fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="2.5"/>
  <path fill="none" stroke="${brass}" stroke-width="1.1"/>
  <path fill="none" stroke="${ink}" stroke-width=".85"/>
  <path fill="none" stroke="${ivory}" stroke-width=".48"/>`)
 const [shaft,trim,thread,silk]=pole.children
 const reel=group(props,disc(ink,5)+disc(brass,4)+disc(bronze,3)+disc(ivory,1.5,1.4,0))
 const float=group(props,cut(ink,'M-1 -8H1V0H-1Z')+disc(ink,3.6)+disc(ivory,3)+cut('#dc4f2d','M-3 0A3 3 0 0 1 3 0Z'))
 const rings=[0,1,2].map(()=>group(props,'<path d="M-15 0Q-13 -3 -1 -3M4 -3Q21 -1 12 1Q4 4 -10 2" fill="none" stroke="#ffe8b1" stroke-width="1"/>'))
 const fish=group(props,cut('#80382d','M-10 0Q0 -9 10 -1Q4 8 -10 1Z')+
  cut('#eb6935','M-10 0L-2 -4 -3 -7 3 -5Q8 -4 10 -1Q4 4 -2 3Z')+
  cut('#ffc65f','M-8 0Q-2 -5 6 -3L2 -1 -3 -1 -1 1Z')+
  cut(ivory,'M-6 1Q2 3 9 -1Q4 6 -6 1Z')+disc(ink,1.1,6,-1.5))
 const tail=group(fish,cut('#c04b2c','M-7 0L-15 -6 -14 1 -17 5Z')+cut(brass,'M-8 0L-15 4 -12 0Z'))
 const drops=Array.from({length:9},()=>group(props,cut('#fcf6ce','M0 -2Q2 1 0 2Q-2 1 0 -2')))
 return t=>{
  const w=hold(t,0,.83,8.2,9)
  const cast=fade(t,1.36,2.06),pull=hold(t,5.05,5.51,6.21,7.65)
  const load=bell(t,1.36,.58),bite=bell(t,4.07,.22)+1.6*bell(t,4.9,.28)
  const recoil=bell(t,5.48,.34),relax=fade(t,7.35,8.26)
  const reach=cast*(1-relax),show=hold(t,.56,1.23,7.76,8.48)
  const miss=bell(t,6.83,.51)
  const lean=3*reach-4*load-6*pull+bite+1.7*miss
  const x=78+7*reach-7*load-10*pull,y=56-6*reach-10*load-8*pull+2*bite-2*recoil
  pose(w,lean,3*reach-4*pull+2*bite+2*miss,4*reach-7*pull-3*load+5*miss,[28+6*reach,62-8*pull],[x,y],-13,26*reach-18*pull)
  const lineOut=hold(t,1.6,2.6,5.24,6.48)
  const tipX=x+(13+24*reach-17*pull-19*load)*show
  const tipY=y+(-43+23*reach-13*pull+4*bite+4*bell(t,2.02,.27))*show
  const bend=show*(6+4*reach+4*bite-4*recoil)
  const rod=`M${x-4} ${y+8}L${x} ${y}Q${(tipX+x)/2} ${(tipY+y)/2-bend} ${tipX} ${tipY}`
  shape(shaft,rod)
  shape(trim,rod)
  move(reel,x-4,y+5,540*pull,show)
  const bobX=mix(tipX+3*sin(5*t),117+sin(3*t)*1.4,lineOut)+9*bell(t,2.11,.52)
  const bobY=mix(tipY+9,61+.9*sin(t*5)+bite*2,lineOut)-20*bell(t,2.08,.52)
  const line=`M${tipX} ${tipY}Q${(tipX+bobX)/2+5*sin(t*2)} ${(tipY+bobY)/2+2} ${bobX} ${bobY}`
  shape(thread,line)
  shape(silk,line)
  alpha(pole,show)
  move(float,bobX,bobY,8*sin(5*t)+15*pull,show)
  // The catch breaks free at the apex and dives back into the harbor.
  const u=clamp((t-5.21)/1.28)
  const angle=Math.atan2(91*(1-2*u),24)*180/PI
  const size=hold(u,0,.085,.91,1)
  fish.setAttribute('transform',`translate(${119-17*u} ${65-132*u*(1-u)}) rotate(${angle}) scale(${-size} ${size})`)
  tail.setAttribute('transform',`rotate(${22*sin(11*PI*u)} -8 0)`)
  const splash=t<3.8?2.51:t<4.87?4.02:t<6.42?5.21:6.42
  const at=splash===6.42?102:117
  rings.forEach((ring,i)=>{
   const q=clamp((t-splash-.22*i)/1.21)
   move(ring,at,62,0,.2+.84*q)
   alpha(ring,hold(q,0,.1,.16,1))
  })
  drops.forEach((drop,i)=>{
   const a=(i-4)*.29,q=clamp((t-splash)/(.46+.06*(i%4)))
   move(drop,at+15*sin(a)*q,62-(12+i%3*5)*cos(a)*4*q*(1-q),a*55,
    sin(q*PI)*(splash<5?.53:1))
  })
 }
}

const acts={juggle:[cascade,7.95],lookout:[lookout,7.4],fish:[fishing,9.02]}
const queues=new Map()
function nextAct(set){
 const bag=queues.get(set)||{queue:[]}
 let {queue,last}=bag
 if(!queue.length){
  queue=Object.keys(set)
  for(let i=queue.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[queue[i],queue[j]]=[queue[j],queue[i]]
  }
  if(queue.at(-1)===last)queue.unshift(queue.pop())
 }
 const name=queue.pop()
 queues.set(set,{queue,last:name})
 return name
}

// The home tab is sometimes detached and cached. Its own lifecycle owns the
// clock so there is no background loop on other tabs, in battle or in a hidden tab.
export const harborActor=art=>`<relay-pastimes class="port-figure">${art}</relay-pastimes>`
if(globalThis.customElements&&!customElements.get('relay-pastimes')){
 customElements.define('relay-pastimes',class extends HTMLElement{
  connectedCallback(){
   const svg=this.querySelector('svg')
   const name=svg?.querySelector('[data-actor-art]')?.dataset.actorArt
   if(!Object.hasOwn(uniforms,name))return
   if(!this.actor&&name==='mechanarch'){
    const canvas=document.createElement('canvas')
    canvas.width=1200;canvas.height=900
    canvas.style.cssText='position:absolute;left:-50%;top:-39%;width:200%;height:150%;max-width:none;pointer-events:none'
    this.append(canvas)
    svg.style.display='none'
    this.paint=dockPainter(canvas)
    this.clock=0
    this.actor={reset:()=>this.paint(null,0,this.clock)}
    this.actor.reset()
   }
   this.actor??=rig(svg,name)
   this.plane=this.closest('[data-cohesive-home]')||this.parentElement
   this.reduced=matchMedia('(prefers-reduced-motion: reduce)')
   this.watch=new MutationObserver(this.sync)
   this.watch.observe(document.body,{attributes:true,attributeFilter:['class']})
   for(const el of this.plane.querySelectorAll('details'))this.watch.observe(el,{attributes:true,attributeFilter:['open']})
   document.addEventListener('visibilitychange',this.sync)
   this.reduced.addEventListener('change',this.sync)
   this.sync()
  }
  disconnectedCallback(){
   this.watch?.disconnect()
   document.removeEventListener('visibilitychange',this.sync)
   this.reduced?.removeEventListener('change',this.sync)
   this.stop()
  }
  stop(){
   clearTimeout(this.timer)
   cancelAnimationFrame(this.frame)
   this.previous=null
  }
  sync=()=>{
   this.stop()
   if(!this.isConnected)return
   if(this.reduced.matches||document.body.classList.contains('reduced-motion')){
    this.actor.reset()
    this.draw=null
    this.wait=null
    delete this.dataset.pastime
    return
   }
   if(document.hidden||this.plane.querySelector('details[open]'))return
   if(this.paint){
    this.wait??=1.4+Math.random()*.7
    this.frame=requestAnimationFrame(this.tick)
   }else if(this.draw)this.frame=requestAnimationFrame(this.tick)
   else this.timer=setTimeout(this.start,1450+Math.random()*750)
  }
  start=()=>{
   const name=nextAct(acts)
   const [build,duration]=acts[name]
   this.dataset.pastime=name
   this.draw=build(this.actor)
   this.duration=duration
   this.time=0
   this.frame=requestAnimationFrame(this.tick)
  }
  tick=now=>{
   if(this.paint){
    const delta=this.previous===null?0:Math.min(.06,(now-this.previous)/1000)
    this.previous=now
    this.clock+=delta
    if(this.wait>0){
     this.wait-=delta
     if(this.wait<=0){
      this.dataset.pastime=nextAct(dockActs)
      this.time=0
     }
    }else{
     this.time+=delta
     if(this.time>=dockActs[this.dataset.pastime]){
      delete this.dataset.pastime
      this.wait=2.5+Math.random()*1.8
     }
    }
    this.paint(this.dataset.pastime,this.time||0,this.clock)
    this.frame=requestAnimationFrame(this.tick)
    return
   }
   if(this.previous!==null)this.time+=Math.min(.06,(now-this.previous)/1000)
   this.previous=now
   if(this.time<this.duration){
    this.draw(this.time)
    this.frame=requestAnimationFrame(this.tick)
   }else{
    this.actor.reset()
    this.previous=null
    this.draw=null
    delete this.dataset.pastime
    this.timer=setTimeout(this.start,2800+Math.random()*2500)
   }
  }
 })
}
