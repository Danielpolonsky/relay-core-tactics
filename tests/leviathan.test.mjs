import {test} from 'node:test'
import assert from 'node:assert/strict'
const canvas=()=>{const c=new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient$/.test(k)?()=>({addColorStop(){}}):(...a)=>{for(const v of a)if(typeof v==='number')assert(Number.isFinite(v),k)
 if(k==='drawImage'){assert(a[0],'missing picture');if(a[0].serpent&&a.length===9&&a[0].serpent)assert(a[1]>=0&&a[2]>=0&&a[1]+a[3]<=2464&&a[2]+a[4]<=1088.01,'outside the atlas')}}})
 return {width:1,height:1,getContext:()=>c}}
globalThis.document={createElement:canvas};globalThis.Path2D=class{}
globalThis.Image=class{decode(){this.serpent=/serpent/.test(this.src);this.width=2464;this.height=1088;return Promise.resolve()}}
const {LanternScene}=await import('../dist/ferry/lantern-scene.js')
const {ground,inView,sweep,clearance}=await import('../dist/ferry/leviathan.js')
const DT=1/30,noon=500000.5*3600000
const make=async(seed,lively=true)=>{const s=new LanternScene(canvas(),canvas(),{seed,lively});await s.loading;s.fit(390,844,2);s.settle(noon);s.step(0,noon);s.go=()=>s.advance(s.serpent.hunt?.stage==='strike'&&!s.serpent.prey?1/60:DT/.74);return s}
// Run until the condition holds, or fail with what he was doing.
const until=(s,ok,limit=90)=>{const end=s.t+limit;while(s.t<end){if(ok())return true;s.go()}return false}
// Isolate one requested hunt from the faster ambient scheduler.
const ask=(s,kind)=>{s.serpent.next=Infinity;return until(s,()=>s.serpent.hunt?.kind===kind||s.serpent.begin(kind,s),240)}

test('the jaws close exactly on the chosen boat, in clear water, and only that boat goes',async()=>{
 for(let seed=1;seed<=10;seed++){const s=await make(seed*31),p=s.serpent
  assert(ask(s,'boat'));if(!until(s,()=>p.prey||!p.hunt)||!p.prey)continue
  const {at,target}=p.hunt,[x,y]=p.head().mouth;assert(Math.hypot(x-at.x,y-at.y)<1e-6)
  assert(inView(at.x,at.ground),'bite hidden behind the King');assert(target.gone);assert.equal(s.boats.filter(b=>b.gone).length,1)
  s.draw();assert(until(s,()=>!p.hunt,8));assert.equal(p.prey,null);assert.equal(p.meals,1);s.draw()
  assert(until(s,()=>!s.boats.includes(target),12),'its wake fades');assert(until(s,()=>s.boats.some(b=>!b.gone),20),'another boat comes')}
})
test('the victim is not fixed: boats, lanes and sides all vary',async()=>{
 const kinds=new Set(),lanes=new Set(),sides=new Set()
 for(let seed=1;seed<=24;seed++){const s=await make(seed*7919);if(!ask(s,'boat')||!until(s,()=>s.serpent.prey||!s.serpent.hunt)||!s.serpent.prey)continue
  const {b}=s.serpent.prey;kinds.add(b.kind);lanes.add(b.lane);sides.add(s.serpent.hunt.at.x<426)}
 assert.equal(kinds.size,3);assert(lanes.size>=2);assert.equal(sides.size,2)
})
test('a walker is lifted from the bridge, the rest hurry, and the bridge fills again',async()=>{
 const who=new Set();for(let seed=1;seed<=8;seed++){const s=await make(seed*101),p=s.serpent
  assert(ask(s,'bridge'));if(!until(s,()=>p.prey||!p.hunt)||!p.prey)continue
  const {at,target}=p.hunt,[x,y]=p.head().mouth;who.add(target.who);assert(Math.hypot(x-at.x,y-at.y)<1e-6);assert(at.y<440&&at.x>290&&at.x<580)
  assert(!s.walkers.includes(target));assert(s.walkers.every(m=>m.hurry>0));s.draw();assert(until(s,()=>!p.hunt,8));assert.equal(p.sinceBridge,0);assert(until(s,()=>s.walkers.length>0,12))}
 assert(who.size>=3)
})
test('busy harbor keeps two to five boats in view and triples the former encounter rate',async()=>{
 let boat=0,bridge=0,tips=0,visible=0,samples=0
 const seconds=360,visits=8
 for(let seed=1;seed<=visits;seed++){
  const s=await make(seed*613);let had
  for(let i=0;i<seconds*30;i++){
   s.advance(1/30);const p=s.serpent.prey
   if(p&&p!==had)p.kind==='boat'?boat++:bridge++
   had=p
   if(i%30)continue
   const fleet=s.boats.filter(b=>!b.gone)
   assert(fleet.length<=5)
   assert.equal(new Set(fleet.map(b=>b.route)).size,fleet.length)
   const n=fleet.filter(b=>{const q=s.place(b);return q.x>-65*q.s&&q.x<852+65*q.s}).length
   samples++;if(n>=2)visible++
  }
  tips+=s.serpent.crossings
 }
 // Prior build measured 69 total encounters over 96 wall-clock minutes.
 const perMinute=60*(boat+bridge+tips)/(visits*seconds)
 assert(perMinute>1.6&&perMinute<2.8,'encounters per minute '+perMinute)
 assert(bridge>0&&bridge*2.5<boat&&tips>0,JSON.stringify({boat,bridge,tips}))
 assert(visible/samples>.99,'two or more hulls visible '+visible+'/'+samples)
})
test('he roams the reach and both sides, stays in the water, and never jumps',async()=>{
 let back=0,left=0,right=0,n=0;for(let seed=1;seed<=5;seed++){const s=await make(seed*271),p=s.serpent;let last
  for(let i=0;i<7000;i++){s.go();const g=ground(p.X,p.D),H=p.head();n++;if(g.y<592)back++;else if(g.x<250)left++;else if(g.x>600)right++
   assert(g.y>545&&g.y<800&&g.x>-90&&g.x<942,`${g.x},${g.y}`);if(last)assert(Math.hypot(H.x-last.x,H.y-last.y)<30);last=H}}
 assert(back/n>.2);assert(left/n>.05);assert(right/n>.05)
})
// ---- Hulls ------------------------------------------------------------------------
test('the swept test catches a round that jumps clean over a hull, and lets a near miss go',()=>{
 const h={X:0,D:1000,half:100,beam:20},at=(X,D)=>({X,D})
 assert(sweep(h,h,at(0,600),at(0,1400),30),'tunnelled through');assert(sweep(h,h,at(-900,1000),at(900,1000),30))
 assert(!sweep(h,h,at(-400,1051),at(400,1051),30),'near miss counted');assert(sweep(h,h,at(-400,1049),at(400,1049),30))
 assert(!sweep(h,h,at(151,600),at(151,1400),30));assert(sweep({...h,D:600},{...h,D:1400},at(0,1000),at(0,1000),5),'a fast hull counts too')
 assert(!sweep(h,{...h,X:900},at(200,1000),at(1100,1000),30),'moving together never closes')
})
test('incidental collisions tip sailing boats even outside a scripted crossing',async()=>{
 let incidental=0
 for(let seed=1;seed<=4;seed++){
  const s=await make(seed*7919),p=s.serpent,up=s.upset.bind(s)
  s.upset=(b,d)=>{
   if(p.hunt?.stage!=='cross'||p.hunt.target!==b)incidental++
   assert(!b.gone&&!b.tip);return up(b,d)
  }
  for(let i=0;i<3500;i++){
   s.go();if(i%3)continue
   const solid=p.rounds(p.now,[])
   for(const o of p.hulls){
    if(o.b.gone||o.b.tip||(p.hunt?.stage==='strike'&&p.hunt.target===o.b))continue
    for(const q of solid){
     const d=q.top+6
     if(d<=0)continue
     const r=d>=q.r?q.r:Math.sqrt(d*(2*q.r-d))
     assert(clearance(o,q.X,q.D,r)>=-1e-5,'unanswered '+q.part+' contact')
    }
   }
  }
 }
 assert(incidental>0)
})
test('head, body and tail each tip a boat they strike, once, and a miss tips nothing',async()=>{
 for(const part of ['head','body','tail'])for(const miss of [false,true]){const s=await make(77),p=s.serpent;let n=0;s.upset=b=>{b.tipped=true;n++;return true}
  const b=s.boats[0],hull=D=>({X:0,D,half:100,beam:20,on:1,b}),R=(D,top=30)=>[{part,X:miss?160:0,D,r:30,top}]
  p.hunt=null;p.rounds=()=>R(1400);p.hulls=[hull(1000)];p.felt={now:R(600),hulls:[hull(1000)]};p.touchHulls(s);assert.equal(n,miss?0:1,part)
  p.rounds=()=>R(1000);p.touchHulls(s);assert.equal(n,miss?0:1,'hit twice')}
})
test('a crossing lifts, rolls and settles or sinks the boat, which never vanishes early',async()=>{
 const fates=new Set();let seen=0
 for(let seed=1;seed<=14&&(seen<4||fates.size<2);seed++){const s=await make(seed*97),p=s.serpent;if(!ask(s,'cross')||!until(s,()=>p.hunt?.stage!=='stalk',40)||p.hunt?.stage!=='cross')continue
  const b=p.hunt.target,sinks=b.tip.sinks;let top=0,last=null,over=0;seen++;fates.add(sinks);assert.equal(s.upset(b),false,'tipped twice')
  for(let i=0;i<400&&b.tip;i++){const l=s.lie(b),q=s.seat(b);assert(s.boats.includes(b)&&!b.gone,'missing while tipping');top=Math.max(top,l.up);if(Math.cos(l.roll)<-.9)over++
   if(last){assert(Math.abs(l.up-last.up)<9&&Math.abs(l.roll-last.roll)<.2&&Math.hypot(q.x-last.x,q.y-last.y)<6,'a jolt')}last={...l,x:q.x,y:q.y};s.draw();s.go()}
  assert(top>70,'lifted');assert(over>30,'keel up');assert.equal(b.gone,sinks||undefined)
  if(sinks){assert(last.down>.95,'under before it goes');assert(until(s,()=>s.boats.some(o=>o!==b&&!o.gone),20),'another boat comes')}
  else{assert(Math.abs(Math.cos(last.roll)-1)<.02,'upright again');const x=s.place(b).x;for(let i=0;i<60;i++)s.go();assert(Math.abs(s.place(b).x-x)>1||b.gone,'under way again')}
  assert(until(s,()=>!p.hunt,12));assert.equal(p.prey,null)}
 assert(seen>=4);assert.equal(fates.size,2)
})
test('every boat is painted on exactly one layer at every refresh',async()=>{
 const s=await make(613),count=new Map(),paint=s.boat.bind(s);s.boat=(c,b,...a)=>{count.set(b,(count.get(b)||0)+1);paint(c,b,...a)}
 const far=new Set(),known=new Set();const back=s.backdrop.bind(s);s.backdrop=()=>{count.clear();back();far.clear();for(const b of count.keys())far.add(b)}
 for(let i=0;i<2500;i++){for(const b of [...count.keys()])if(!far.has(b))count.delete(b);s.frame(1/60,noon);for(const b of s.boats){if(!known.has(b)&&!count.has(b)){known.add(b);continue}known.add(b);assert.equal(count.get(b),1,'frame '+i)}}
})
test('reduced motion holds one pose and starts nothing',async()=>{
 const s=await make(5,false),before=JSON.stringify(s.resting.head());s.step(0,noon);s.settle(noon);s.step(0,noon)
 assert.equal(JSON.stringify(s.resting.head()),before);assert.equal(s.serpent.hunt,null);assert.equal(s.serpent.meals,0)
})
test('interrupted anywhere, a new visit owes nothing to the last',async()=>{
 const s=await make(9);ask(s,'boat');until(s,()=>s.serpent.prey||!s.serpent.hunt)
 const next=await make(9);assert.equal(next.serpent.hunt,null);assert(next.boats.every(b=>!b.gone));assert(next.walkers.every(m=>!m.wary))
})
test('a bitten boat stays in his jaws, breaks twice where it was held, and every piece lands, floats and sinks',async()=>{
 let seen=0
 for(let seed=1;seed<=30&&seen<3;seed++){const s=await make(seed*31),p=s.serpent;if(!ask(s,'boat')||!until(s,()=>p.hunt?.stage!=='stalk'))continue;s.draw();if(!until(s,()=>p.prey||!p.hunt)||!p.prey)continue
  seen++;p.hunt.target.tinted=null
  const prey=p.prey,started=s.t;let grip=null,most=0,shown=0;const carry=p.carry.bind(p);p.carry=(...a)=>{shown++;carry(...a)}
  for(let i=0;i<280;i++){if(p.prey!==prey)break;const cuts=prey.cut.length,G=p.head(),g=p.grip(G,p.hunt.t);if(grip)assert(Math.hypot(g.x-grip.x,g.y-grip.y)<34,'a jolt in the jaws')
   grip=g;shown=0;s.draw(1);assert.equal(shown,1,'missing from the jaws');s.advance(1/45)
   if(prey.cut.length>cuts){const o=p.bits.find(b=>!b.crop&&b.t===prey.cut.at(-1)),at=p.adrift(o,0);assert(Math.hypot(at.x-g.x,at.y-g.y)<=126*g.k+34,'broke off somewhere else');assert(o.t<=p.now.t&&p.now.t-o.t<.06);assert(Math.abs(at.a-g.lean)<.2)}
   most=Math.max(most,p.bits.length)}
  assert.equal(prey.cut.length,2);assert(most>=6);assert(s.t-started>2.5,'swallowed at once');assert.equal(p.prey,null)
  for(const o of p.bits){let last=p.adrift(o,0);for(let q=.01;q<o.land+o.stay+3;q+=.01){const a=p.adrift(o,q);assert(Math.hypot(a.x-last.x,a.y-last.y)<9&&Math.abs(a.a-last.a)<.2,'a piece jumped');last=a}
   assert(last.sink>.99);if(!o.crop)assert(last.y-o.w>60*o.k,'gone before it was under')}
  assert(until(s,()=>!p.bits.length,16),'the water clears');s.draw()}
 assert.equal(seen,3)
})

test('outer-lane bites lift the hull into view before both pieces fall freely',async()=>{
 for(const seed of [4,40,42,45,48]){
  const s=new LanternScene(canvas(),canvas(),{front:canvas(),seed:seed*7919})
  await s.loading;s.fit(390,844,2);const time=500000*3600000;s.settle(time);s.step(0,time)
  const p=s.serpent
  for(let i=0;i<60*150&&!p.prey;i++){if(!p.hunt)p.begin('boat',s);s.advance(1/60)}
  assert.equal(p.prey?.kind,'boat');s.draw()
  const pieces=new Set();let prev=p.head().mouth
  while(p.prey){
   s.advance(1/60)
   const now=p.head().mouth
   assert(Math.hypot(now[0]-prev[0],now[1]-prev[1])<25,'jaw jumped')
   prev=now
   for(const o of p.bits)if(!o.crop)pieces.add(o)
  }
  assert.equal(pieces.size,2)
  for(const o of pieces){
   for(let t=0;t<o.land+o.stay+3;t+=1/60){
    const at=p.adrift(o,t)
    assert(at.x>30&&at.x<822,'timber left the picture')
    if(t<o.land)assert.equal(at.x,o.x+o.vx*t,'edge bounce')
   }
   assert(p.adrift(o,o.land+o.stay+3).sink>.99)
  }
 }
})
