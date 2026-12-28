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
const make=async(seed,lively=true)=>{const s=new LanternScene(canvas(),canvas(),{seed,lively});await s.loading;s.fit(390,844,2);s.settle(noon);s.grade(noon);s.go=()=>s.advance(s.serpent.hunt?.stage==='strike'&&!s.serpent.prey?1/60:DT/.74);return s}
// Run until the condition holds, or fail with what he was doing.
const until=(s,ok,limit=90)=>{const end=s.t+limit;while(s.t<end){if(ok())return true;s.go()}return false}
const ask=(s,kind)=>until(s,()=>s.serpent.hunt?.kind===kind||s.serpent.begin(kind,s),240)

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
test('left alone he eats now and then, and takes from the bridge more rarely',async()=>{
 let boat=0,bridge=0;const harbor=6*60,visits=8
 for(let seed=1;seed<=visits;seed++){const s=await make(seed*613);let had;const end=s.t+harbor;while(s.t<end){s.go();const p=s.serpent.prey;if(p&&p!==had){p.kind==='boat'?boat++:bridge++}had=p}}
 const every=visits*harbor/boat;assert(every>45&&every<130,'a boat every '+every);assert(bridge>0&&bridge*2.5<boat,`${bridge} against ${boat}`)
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
test('nothing of his that shows ever lies inside a boat, and no boat tips by accident',async()=>{
 let near=0;for(let seed=1;seed<=4;seed++){const s=await make(seed*7919),p=s.serpent,up=s.upset.bind(s)
  s.upset=(b,d)=>{assert(p.hunt?.stage==='cross'&&p.hunt.target===b,'accidental capsize');return up(b,d)}
  for(let i=0;i<6000;i++){s.go();if(i%3)continue;const hulls=s.hulls(),solid=p.rounds(p.now,hulls)
   for(const o of hulls){if(o.on<1||o.b.gone||o.b.tip||(p.hunt?.stage==='strike'&&p.hunt.target===o.b))continue
    for(const q of solid){const gap=clearance(o,q.X,q.D,q.r);if(gap<40)near++;assert(gap>=0||q.top<=-6,`${q.part} ${gap}`)}}}}
 assert(near>20,'he never even came close, so this proved nothing')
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
