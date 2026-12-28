// The far channel, in the same 852-wide painting as the ferries. The small
// unmanned lantern boat belongs to this scene, independent of normal traffic.
const {sin,cos,PI}=Math
function ease(a,b,x){
 const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
 return u*u*(3-2*u)
}

// The scene owns the clock. Closing the menu, backgrounding the page or
// changing frame rate cannot leave a timer firing over a different screen.
export function encounter(time,seed,live){
 if(!live)time=0
 const period=32+seed%7
 const t=live?(time+period-6)%period:period-6
 const chase=t>period-10?t-period:t
 const reach=ease(-1.4,-.12,chase)
 const dive=ease(.6,2.15,chase)-ease(5.7,9.5,chase)
 const jaw=ease(-1.15,-.31,chase)*(1-ease(-.22,.09,chase))
 const lunge=reach-ease(.22,1.85,chase)
 const glide=sin(time*.32)*14
 const x=385+glide+49*lunge
 return {chase,x,dive,jaw,lunge,
  direction:seed%2?1:-1,
  boat:ease(-9.9,-8.5,chase)*(1-ease(-.19,0,chase)),
  boatX:535+glide-20*chase+.42*chase*chase-63*ease(-.52,.025,chase),
  blink:ease(.93,1,cos(time*1.25+1.1))}
}

// Cache the painted cutouts. The jaw, crest, eye and back have independent
// pivots, while the waterline stays horizontal throughout the strike.
const paths=new Map()
function paint(c,color,d){
 if(!paths.has(d))paths.set(d,new Path2D(d))
 c.fillStyle=color
 c.fill(paths.get(d))
}
function oval(c,color,x,y,w,h){
 c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=color;c.fill()
}
function wash(c,a,b,top,bottom){
 const g=c.createLinearGradient(0,a,0,b)
 g.addColorStop(0,top);g.addColorStop(1,bottom)
 return g
}
function boat(c,x,y,angle,alpha,dark){
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha
 paint(c,'#51382b','M1 0L0 -42H2L4 0Z')
 paint(c,'#ad3922','M-3 -39Q-20 -27 -22 -11L-2 -9Z')
 paint(c,'#f08740','M-3 -39Q-19 -27 -22 -11Q-11 -28 -3 -31Z')
 paint(c,'#ffdf93','M-11 -26L-8 -20L-12 -16L-15 -21Z')
 paint(c,'#ffda93','M4 -30Q13 -25 18 -11L4 -10Z')
 paint(c,'#1c3740','M-33 -13Q-5 -2 30 -11L23 -1Q6 4 -21 1Z')
 paint(c,'#e9a04c','M-33 -13Q-5 -2 30 -11L29 -8Q-5 0 -30 -10Z')
 if(dark>.05){
  c.globalAlpha=alpha*dark*.35
  oval(c,'#ffb443',20,-12,9,9)
 }
 c.globalAlpha=alpha
 oval(c,'#fff2b8',20,-12,3,4)
 c.restore()
}
function fin(c,x,y,scale,tilt){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(tilt)
 paint(c,'#9e462f','M-26 4Q-20 -8 -32 -29Q0 -25 19 6Z')
 paint(c,'#ed9351','M-32 -29Q0 -25 19 6L-1 -5L-17 -17L-10 -6Z')
 paint(c,'#ffd18a','M-32 -29Q0 -25 19 6Q-5 -21 -32 -29Z')
 c.restore()
}
function head(c,s,t,p){
 const {dark,sea,seaLight,lip,crest}=p
 const breathing=sin(t*1.42)
 const rise=6+82*s.dive+3*breathing-20*s.lunge
 const tilt=-.025*breathing-.06*s.lunge
 c.save();c.translate(s.x,rise)
 c.rotate(tilt)
 // The gape and the pale, hinged lower jaw.
 c.save();c.rotate(.26*s.jaw)
 paint(c,'#122e38','M-57 7Q-30 -27 9 -29L85 -20Q78 9 43 15L-32 17Z')
 paint(c,lip,'M-17 -9Q39 1 85 -20Q74 12 23 13Z')
 paint(c,'#b57346','M17 4Q47 7 77 -11Q60 9 29 10Z')
 c.restore()
 // Draw the hull between the jaws. It dips under the lip on the last beat.
 if(s.boat){
  const pull=ease(-.52,0,s.chase)
  c.save();c.rotate(-tilt);c.translate(-s.x,-rise)
  boat(c,s.boatX,1+sin(t*2.5)*1.7-29*pull,.05*sin(t*1.9)-.82*pull,s.boat,p.shadow)
  c.restore()
 }
 c.save();c.rotate(-.57*s.jaw)
 fin(c,-55,-30,1.04,sin(t*1.35)*.12)
 fin(c,-30,-41,1.18,sin(t*1.35+.3)*.15)
 fin(c,-5,-47,.78,sin(t*1.35+.6)*.11)
 // Long swept horns, a blunt nose and a hooked, gilded lip.
 paint(c,crest,'M-23 -34Q-70 -48 -94 -76Q-78 -45 -37 -29Z')
 paint(c,lip,'M-94 -76Q-68 -50 -24 -36Q-69 -45 -94 -76Z')
 paint(c,sea,'M-94 24Q-83 -29 -27 -48Q0 -64 31 -42Q38 -36 54 -36Q88 -42 92 -21Q72 -7 23 -10Q-35 -5 -34 23Z')
 paint(c,seaLight,'M-81 -6Q-63 -35 -27 -48Q4 -64 31 -42L15 -46Q0 -49 -37 -30Z')
 paint(c,dark,'M-69 14Q-47 -20 -5 -20Q-50 -2 -14 18Z')
 paint(c,'#102f39','M-13 -41Q2 -46 24 -34Q9 -13 -5 -26Z')
 const open=1-.94*s.blink
 oval(c,'#f5ad47',6,-34,10,8*open)
 oval(c,'#ffec9c',8,-35,7,6*open)
 oval(c,'#192937',10,-35,2.6,6*open)
 oval(c,'#fff7cf',7,-38,1.7,1.7*open)
 paint(c,crest,'M-13 -37Q0 -49 26 -33Q9 -52 -21 -44Z')
 paint(c,seaLight,'M35 -39Q80 -39 87 -29L57 -33Z')
 paint(c,dark,'M66 -32Q73 -39 80 -32L69 -29Z')
 paint(c,lip,'M-16 -16Q39 -6 91 -24L92 -20Q31 -1 -16 -16Z')
 paint(c,'#ffebc5','M69 -15L72 -5L79 -18Z M49 -11L52 -5L55 -12Z')
 for(let i=0;i<6;i++)oval(c,i%2?crest:lip,-24-i*9,-31+i*4,3.2-i*.3,2.5-i*.23)
 c.restore()
 // The ear fin folds back as the head lifts.
 c.save();c.translate(-32,-29);c.rotate(.14*sin(t*1.74)-s.lunge*.2)
 paint(c,'#a3442b','M5 3Q-32 -24 -70 -14Q-45 -8 -48 1Q-25 -5 -29 9Z')
 paint(c,crest,'M5 3Q-30 -24 -70 -14Q-34 -15 5 3L-48 1Q-26 -3 5 3Z')
 c.restore()
 c.restore()
}
function rings(c,x,y,size,t,alpha,light){
 c.save();c.translate(x,y)
 for(let i=0;i<3;i++){
  const u=(t*.63+i/3)%1
  c.globalAlpha=(1-u)*alpha
  c.strokeStyle=light;c.lineWidth=2.4-u
  c.beginPath();c.ellipse(0,u*3,size*(.64+.44*u),4+12*u,0,.12,PI-.15);c.stroke()
 }
 c.restore()
}
export function drawLeviathan(c,scene){
 const {seed,w}=scene,t=scene.lively?scene.t:0
 const s=encounter(t,seed,scene.lively)
 const night=w.night>.55
 const p={shadow:1-scene.clock.daylight,dark:night?'#102237':'#173b43',sea:night?'#14394a':'#20525a',
  seaLight:night?'#307272':'#488c83',lip:night?'#efbc76':'#ffdc96',crest:night?'#c6783a':'#e59748'}
 const foam=night?'#9cd9ca':'#fff2ca'
 c.save();c.translate(426,573);c.scale(s.direction,1);c.translate(-426,0)
 // Paint the submerged shadow first, then the back rolling through the surface.
 c.globalAlpha=.21-.12*s.dive
 oval(c,p.dark,s.x-43,6,162,13)
 c.globalAlpha=1
 const bx=s.x-127-33*s.lunge
 const bodyY=8+44*(ease(1.2,3,s.chase)-ease(4.3,8,s.chase))+5*sin(t*1.45-1.7)
 c.save();c.beginPath();c.rect(0,-150,852,157);c.clip()
 c.save();c.translate(bx,bodyY)
 fin(c,-39,-17,.56,.1*sin(t*1.3))
 fin(c,-14,-22,.75,.16*sin(t*1.3+.6))
 fin(c,15,-21,.59,.14*sin(t*1.3+1.2))
 paint(c,wash(c,-24,6,p.seaLight,p.dark),'M-84 9Q-35 -52 69 7L78 25H-90Z')
 paint(c,p.seaLight,'M-75 2Q-22 -48 65 5Q-22 -39 -75 2Z')
 for(let i=0;i<9;i++)oval(c,p.crest,-54+i*11,-8+(i-4)**2*.66,2.3,1.8)
 c.restore()
 head(c,s,t,p)
 c.restore()
 // Broken reflections thin out across the current.
 c.save()
 for(let i=0;i<6;i++){
  c.globalAlpha=.27*(1-i/6)*(1-s.dive)
  oval(c,p.dark,s.x+12+sin(t*2-i)*7,9+i*4,76-i*9,2)
  oval(c,p.crest,s.x-27+cos(t*3-i)*4,10+i*4,11-i,1.6)
 }
 c.restore()
 rings(c,bx,5,86,t,.66*(1-ease(10,48,bodyY)),foam)
 rings(c,s.x+4,6,102,t,.85*(1-s.dive),foam)
 if(s.boat)rings(c,s.boatX,1,31,t,.6*s.boat,foam)
 const a=s.chase
 if(a>=0&&a<3){
  for(let i=0;i<2;i++){
   const k=a-i*.34
   if(k<0)continue
   c.globalAlpha=.8*(1-ease(0,2.6,k))
   c.beginPath();c.ellipse(456,6,44+63*k,4+11*k,0,0,PI*2)
   c.strokeStyle=foam;c.lineWidth=2.4;c.stroke()
  }
  // Ballistic droplets fall back to the same waterline.
  for(let i=0;i<23;i++){
   const dt=a-.05*(i%5),v=98+((i*37)%120),y=dt*(200*dt-v)
   if(dt<0||y>0)continue
   c.globalAlpha=.86
   oval(c,foam,455+((i%2)?1:-1)*(40+(51+i*3)*dt),y,2+i%3,3+i%4)
  }
 }
 c.restore()
}
