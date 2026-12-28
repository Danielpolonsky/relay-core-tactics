// The Bloom. Everything breathes: it swells, holds, opens, and leaves something growing.
import {INK,CREAM,PLUM,ROSE,LIME,pt,add,lerp,unit,gap,put,soft,brush,arc,slice,along,seg,out,outHard,inn,inOut,spring,life,mix,clamp,random,hash,foot,chest,toss,landing,measure} from './kit.js'
const DARK='#4b2a52',FLESH='#b9679c',PALE='#f6d3e2',GLOW='#f4f7b4'

// A lobed, living outline. `t` slowly turns the lobes so it never looks stamped.
export function lobes(c,r,seed,t=0,count=7,squash=.72){
 const q=random(seed),p=[];for(let i=0;i<count*2;i++){const a=i/(count*2)*Math.PI*2+t,k=(i%2?.8:1.1)*mix(.9,1.1,q());p.push(pt(c.x+Math.cos(a)*r*k,c.y+Math.sin(a)*r*k*squash))}
 return soft(p)
}
// Puffs share one outline, so together they read as a single low, rolling cloud.
export function billow(c,r,seed,t){
 const q=random(seed),l=[{x:c.x,y:c.y+2,r:r*.74}];for(let i=0;i<6;i++){const a=i/6*Math.PI*2+t+q()*.5,k=mix(.52,.7,q());l.push({x:c.x+Math.cos(a)*r*k,y:c.y+Math.sin(a)*r*k*.58,r:r*mix(.36,.54,q())})}return l
}
export function cloud(pen,puffs){
 const all=puffs.flat(),tops=(size,up)=>all.map(l=>({x:l.x-l.r*.12,y:l.y-l.r*up,r:l.r*size}))
 pen.mass(all.map(l=>({...l,y:l.y+4})),{fill:DARK},2.4,.66);pen.mass(all,{fill:'#87507f'},0,.66);pen.mass(tops(.8,.14),{fill:'#a5619a'},0,.6);pen.mass(tops(.5,.3),{fill:'#c483b1'},0,.5)
}
export function spore(pen,c,r,alpha=1){pen.dot(c,r+1.5,{fill:DARK,alpha});pen.dot(c,r,{fill:LIME,alpha});if(r>2.6)pen.dot(pt(c.x-r*.3,c.y-r*.35),r*.34,{fill:'#fffef0',alpha})}
// A small cap that comes up out of the water where spores took hold.
export function cap(pen,c,h,k,lean=0,tone=FLESH){
 if(k<=.02)return
 const top=pt(c.x+lean*h*k,c.y-h*k),w=h*.52*mix(.5,1,k);pen.shape(brush([c,lerp(c,top,.5),top],v=>mix(h*.26,h*.17,v)+2.6),{fill:DARK});pen.shape(brush([c,lerp(c,top,.5),top],v=>mix(h*.26,h*.17,v)),{fill:PALE})
 const dome=[pt(-1,.22),pt(-.86,-.5),pt(0,-1.02),pt(.86,-.5),pt(1,.22),pt(0,.42)];pen.shape(soft(put(dome,top,lean*.5,w+1.7)),{fill:DARK});pen.shape(soft(put(dome,top,lean*.5,w)),{fill:tone});pen.dot(add(top,pt(-w*.3,-w*.38)),w*.17,{fill:PALE});pen.dot(add(top,pt(w*.28,-w*.2)),w*.12,{fill:PALE})
}

// The caster exhales; the cloud rolls over the water and settles on every host.
export function miasma(brief){
 const seed=hash(brief.seed),from=foot(brief.from),open=250,pace=1.55
 const struck=brief.units.filter(u=>u.enemy&&(u.spores||u.damage!=null)).map(u=>({...u,hit:open+gap(brief.from,u)*pace+70})),last=Math.max(open+200,...struck.map(u=>u.hit)),contacts=Object.fromEntries(struck.map(u=>[u.id,u.hit]))
 // Puffs fill the covered spaces themselves, so the cloud is exactly as wide as the rule.
 const puffs=brief.cells.filter(c=>c.steps>0).map((c,i)=>{const r=random(hash(c.hex)+seed),host=struck.some(u=>u.hex===c.hex),to=pt(c.x+(r()-.5)*10,c.y+6+(r()-.5)*8);return {path:arc(from,to,(r()-.5)*.36,12),at:open+r()*40,span:gap(from,to)*pace+60,r:(host?50:47)*mix(.93,1.07,r()),seed:i*13+seed,wait:r()*150,host}}).sort((a,b)=>a.path.at(-1).y-b.path.at(-1).y)
 const motes=Array.from({length:26},(_,i)=>{const r=random(seed+i*29),c=brief.cells.length?brief.cells[Math.floor(r()*brief.cells.length)]:brief.from,to=pt(c.x+(r()-.5)*46,c.y+(r()-.5)*34);return {path:arc(chest(brief.from),to,(r()-.5)*.5,12),at:open-10+r()*150,span:mix(430,760,r()),r:mix(1.9,3.4,r()),up:mix(14,40,r()),wave:r()*6}})
 const bulbs=[[-27,2,26,-.16],[25,5,22,.18],[3,16,17,.04]]
 return {first:Math.min(...struck.map(u=>u.hit),last),contacts,still:last+60,length:last+900,paint(t,water,air){
  // Swell, hold, breathe out.
  bulbs.forEach(([x,y,h,l],i)=>{const inhale=out(seg(t,i*30,180+i*20)),hold=1+.16*Math.sin(seg(t,150,open)*Math.PI),blow=t>open?1-.42*Math.sin(Math.PI*seg(t,open,open+190)):1,gone=1-inn(seg(t,last+60,last+360));cap(i===2?air:water,pt(from.x+x,from.y+y-4),h*hold*blow,inhale*gone,l,i===1?ROSE:FLESH)})
  cloud(water,puffs.map(p=>{const k=seg(t,p.at,p.at+p.span),settle=inn(seg(t,last+110+p.wait,last+560+p.wait));if(k<=0||settle>=1)return [];const c=along(p.path,Math.max(.02,out(k)));return billow(pt(c.x+Math.sin(t*.003+p.seed)*3,c.y),p.r*mix(.4,1,out(k))*(1-settle),p.seed,t*.0013*(p.seed%2?1:-1))}))
  for(const m of motes){const k=seg(t,m.at,m.at+m.span);if(k<=0||k>=1)continue;const c=along(m.path,Math.max(.02,out(k)));spore(air,pt(c.x+Math.sin(k*7+m.wave)*5,c.y-m.up*Math.sin(Math.PI*Math.min(1,k*1.05))),m.r*Math.min(1,(1-k)*5),1)}
  for(const u of struck){
   // Each added spore finds the host and sticks.
   const n=clamp(u.spores||0,0,5),after=t-u.hit
   for(let i=0;i<n;i++){const k=seg(t,u.hit-190+i*30,u.hit+i*30),stay=1-inn(seg(after,280,520));if(k<=0||stay<=0)continue;const a=2.2+i*2.1+(1-out(k))*3.4,r=mix(48,15,out(k)),c=chest(u),q=k>=1?1+.35*Math.sin(Math.PI*seg(after-i*30,0,130)):1;spore(air,pt(c.x+Math.cos(a)*r*(1+.1*i),c.y+Math.sin(a)*r*.8+4),6.6*q*stay)}
   if(after>=0&&after<240){const k=outHard(clamp(after/80)),gone=1-inn(seg(after,90,240));for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.2,e=pt(Math.cos(a),Math.sin(a)*.85),c=chest(u);water.shape(brush([add(c,e,14*k),add(c,e,30*k),add(c,e,46*k)],v=>Math.sin(Math.PI*mix(.12,.94,v))*13*gone+1),{fill:i%2?LIME:ROSE,stroke:DARK,width:1.8,alpha:Math.min(1,gone*1.5)})}}
   water.ripple(foot(u),after,1.25,ROSE,560)
   const f=foot(u);[[-25,5,19,-.1],[26,3,16,.14],[-15,13,12,.06]].slice(0,1+Math.max(1,n)).forEach(([x,y,h,l],i)=>{const k=spring(seg(after,60+i*70,230+i*70))*(1-inn(seg(t,last+470+i*40,last+800)));cap(i===2?air:water,pt(f.x+x,f.y+y),h,k,l,i%2?ROSE:FLESH)})
  }
 }}
}

// Threads find the host, its spores ripen all at once, and it bursts from outside in.
export function hostRupture(brief){
 const seed=hash(brief.seed),u=brief.units.find(v=>v.main)||brief.units[0]||{...brief.to},a=foot(brief.from),b=foot(u),r=random(seed),run=clamp(gap(a,b)*1.7,170,300),ripe=70+run,hit=ripe+330
 const root=arc(a,b,.13,20),wriggle=root.map((p,i)=>{const d=unit(root[Math.max(0,i-1)],root[Math.min(20,i+1)]),w=Math.sin(i*1.25)*5*Math.sin(Math.PI*i/20);return pt(p.x-d.y*w,p.y+d.x*w)})
 const twigs=[3,6,9,12,15].map((i,j)=>{const p=wriggle[i],d=unit(wriggle[i-1],wriggle[i+1]),s=j%2?1:-1,l=mix(15,27,r());return {k:i/20,p:arc(p,add(add(p,d,l*.75),pt(-d.y,d.x),s*l*.8),s*.22,6)}})
 const seats=[pt(-36,-26),pt(36,-20),pt(33,9),pt(-32,-54),pt(33,-51)],many=clamp(u.spent||0,0,5),size=many?mix(18,15,(many-1)/4):10,pods=seats.slice(0,Math.max(1,many)).map((s,i)=>({at:add(u,s),wait:i*38,seed:seed+i*11,lean:Math.atan2(s.y+22,s.x)}))
 const drops=pods.flatMap((p,i)=>Array.from({length:many?6:3},(_,j)=>{const q=random(p.seed+j*5),dir=p.lean+(q()-.5)*2.6,v=pt(Math.cos(dir)*mix(.07,.24,q()),Math.sin(dir)*.09-.12-q()*.15),floor=foot(u).y+(q()-.35)*36;return {o:p.at,v,s:mix(2.8,5.6,q()),land:landing(p.at,v,floor),lime:j%2}}))
 const beat=t=>{const k=seg(t,0,330);return k<=0?0:.52*spring(seg(k,0,.3))+.16*Math.sin(Math.PI*seg(k,.3,.52))+.24*spring(seg(k,.52,.7))+.34*inOut(seg(k,.74,1))}
 return {first:hit,contacts:u.id?{[u.id]:hit}:{},still:hit+150,length:hit+1000,paint(t,water,air){
  const after=t-hit,grown=inOut(seg(t,40,ripe)),wither=inn(seg(after,40,420))
  if(grown>0&&wither<1){
   const stem=slice(wriggle,wither,grown),w=k=>mix(8.5,3.6,k);water.shape(brush(stem,k=>w(k)+4.4),{fill:DARK});water.shape(brush(stem,w),{fill:FLESH});water.shape(brush(stem,k=>w(k)*.3),{fill:PALE})
   for(const g of twigs){const k=out(seg(grown,g.k,g.k+.24));if(k>0&&wither<g.k){const p=slice(g.p,0,k);water.shape(brush(p,v=>mix(5,1.2,v)+3),{fill:DARK});water.shape(brush(p,v=>mix(5,1.2,v)),{fill:FLESH});if(k>.95)spore(water,g.p.at(-1),2.7)}}
   // A feeding pulse travels ahead of the damage.
   if(t>ripe-60&&after<0){const k=((t-ripe+60)%165)/165,p=along(wriggle,Math.max(.02,k));water.dot(p,8,{fill:LIME,stroke:DARK,width:2},6)}
  }
  if(t>ripe-30&&after<360){const k=out(seg(t,ripe-30,hit-60)),gone=1-inn(seg(after,60,360));water.shape(lobes(b,36*k,seed,0,8,.42),{fill:DARK,alpha:.5*gone});water.shape(lobes(b,30*k,seed+4,0,8,.42),{fill:PLUM,alpha:.8*gone})}
  for(const p of pods){
   const s=beat(t-ripe-p.wait*.7);if(s<=0)continue
   if(after<0){
    const strain=seg(t,hit-120,hit),R=size*s*(1+.05*Math.sin(t*.09)*strain),skin=soft([pt(-.72,.55),pt(-1,-.25),pt(-.45,-1),pt(.45,-1),pt(1,-.25),pt(.72,.55),pt(0,1.22)].map(v=>add(p.at,v,R+2)))
    air.shape(skin,{fill:DARK});air.shape(soft([pt(-.72,.55),pt(-1,-.25),pt(-.45,-1),pt(.45,-1),pt(1,-.25),pt(.72,.55),pt(0,1.22)].map(v=>add(p.at,v,R))),{fill:FLESH});air.dot(pt(p.at.x,p.at.y-R*.05),R*mix(.42,.78,strain),{fill:strain>.55?GLOW:LIME,alpha:mix(.75,1,strain)});air.line([add(p.at,pt(-.62,-.5),R),add(p.at,pt(-.28,.35),R)],{stroke:PALE,width:1.7});air.line([add(p.at,pt(.6,-.4),R),add(p.at,pt(.3,.45),R)],{stroke:DARK,width:1.5,alpha:.7})
   }else if(after<330){
    // Skins peel back like petals.
    const k=mix(.35,1,outHard(clamp(after/110))),gone=1-inn(seg(after,130,330));for(let i=0;i<5;i++){const g=p.lean+i/5*Math.PI*2,e=pt(Math.cos(g),Math.sin(g)),o=add(p.at,e,size*.35),m=add(add(p.at,e,size*(.7+.75*k)),pt(-e.y,e.x),size*.4*k),q=add(add(p.at,e,size*(.8+1.05*k)),pt(-e.y,e.x),size*1.05*k);const pen=e.x*Math.sign(p.at.x-u.x)>.25?air:water;pen.shape(brush([o,m,q],v=>Math.sin(Math.PI*mix(.2,.96,v))*size*.85*gone+2.8),{fill:DARK});pen.shape(brush([o,m,q],v=>Math.sin(Math.PI*mix(.2,.96,v))*size*.85*gone),{fill:i%2?FLESH:ROSE})}
    water.dot(p.at,size*mix(1.05,.1,seg(after,0,140)),{fill:GLOW})
   }
  }
  if(after>=0){
   const k=outHard(clamp(after/95)),gone=1-inn(seg(after,110,330)),c=chest(u),m=many?11:7
   if(after<330)for(let i=0;i<m;i++){const g=(i+.4)/m*Math.PI*2,e=pt(Math.cos(g),Math.sin(g)*.85),l=(i%2?48:66)*(many?1:.66)*k;water.shape(brush([add(c,e,10),add(add(c,e,l*.6),pt(-e.y,e.x),4),add(c,e,l)],v=>Math.sin(Math.PI*mix(.1,.97,v))*17*gone+1),{fill:i%2?LIME:ROSE,stroke:DARK,width:2,alpha:Math.min(1,gone*1.6)})}
   if(after<760){const s=1-inn(seg(after,340,760));water.shape(lobes(b,mix(26,45,k)*(many?1:.7),seed+8,.3,9,.44),{fill:DARK,alpha:.6*s});water.shape(lobes(b,mix(22,39,k)*(many?1:.7),seed+8,.3,9,.44),{fill:LIME,alpha:.85*s});water.shape(lobes(pt(b.x-5,b.y-3),20*k,seed+9,.1,7,.4),{fill:GLOW,alpha:.8*s})}
   for(const d of drops){if(after<d.land){const p=toss(d.o,d.v,after),v=pt(d.v.x,d.v.y+.0022*after),g=Math.atan2(v.y,v.x);const drop=[pt(-2.1,0),pt(-.3,-.8),pt(.9,-.55),pt(1.05,.1),pt(.8,.6),pt(-.3,.8)];air.shape(soft(put(drop,p,g,d.s+1.5)),{fill:DARK});air.shape(soft(put(drop,p,g,d.s)),{fill:d.lime?LIME:ROSE})}else if(after<d.land+420)water.dot(toss(d.o,d.v,d.land),d.s*1.5*(1-inn(seg(after,d.land+60,d.land+420))),{fill:d.lime?LIME:ROSE,stroke:DARK,width:1.5},d.s*.7*(1-inn(seg(after,d.land+60,d.land+420))))}
   [[-24,4,17,-.12],[25,2,15,.14],[8,14,11,0]].slice(0,clamp(many,1,3)).forEach(([x,y,h,l],i)=>cap(i===2?air:water,pt(b.x+x,b.y+y),h,spring(seg(after,280+i*60,430+i*60))*(1-inn(seg(after,720+i*30,960))),l,i%2?ROSE:FLESH))
   water.ripple(b,after,1.7,LIME,640)
  }
 }}
}
