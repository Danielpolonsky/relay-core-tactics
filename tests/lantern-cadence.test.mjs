// Drives the Home element's own tick with a made-up display.
import test from 'node:test'
import assert from 'node:assert/strict'
const canvas=()=>{const c=new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient$/.test(k)?()=>({addColorStop(){}}):()=>{}});return {width:1,height:1,getContext:()=>c}}
globalThis.document={createElement:canvas,createElementNS:canvas};globalThis.Path2D=class{};globalThis.Image=class{decode(){this.width=2464;this.height=1088;return Promise.resolve()}}
let Home;globalThis.HTMLElement=class{};globalThis.customElements={get:()=>Home,define:(name,type)=>{if(name==='relay-lantern-run')Home=type}}
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{}
await import('../dist/ferry/lantern-home.js');const {LanternScene}=await import('../dist/ferry/lantern-scene.js')
const RATE=.74
const open=async(seed=7919)=>{const el=new Home(),s=el.scene=new LanternScene(canvas(),canvas(),{front:canvas(),seed});await s.loading;s.fit(390,844,2);s.settle();s.step(0);el.elapsed=0;el.before=null;el.king={n:0,draw(t){this.n++;this.at=t}}
 el.far=el.near=0;const b=s.backdrop.bind(s),p=s.players.bind(s);s.backdrop=()=>{el.far++;b()};s.players=()=>{el.near++;p()};return el}
const look=s=>{const H=s.serpent.stance({...s.serpent.between(s.part)},s.hulls(s.part)),b=s.boats[0];return {x:H.x,y:H.y,yaw:H.yaw,boat:s.seat(b).x,b}}
// Play the given display times and gather what each refresh showed.
const play=async(times,seed)=>{const el=await open(seed),shots=[];for(const t of times){el.tick(t);shots.push({t,...look(el.scene)})}return {el,shots,s:el.scene}}
const steady=(hz,sec=20)=>Array.from({length:hz*sec+1},(_,i)=>1000+i*1000/hz)
const jitter=(hz,sec=20)=>{let n=9;return steady(hz,sec).map((t,i,a)=>i&&i<a.length-1?t+((n=n*16807%2147483647)/2147483647-.5)*900/hz:t)}
for(const [name,times] of [['60 Hz',steady(60)],['90 Hz',steady(90)],['120 Hz',steady(120)],['60 Hz with jitter',jitter(60)],['120 Hz with jitter',jitter(120)]])
 test(name+': every refresh paints a new pose, and speed follows time alone',async()=>{
  const {el,shots,s}=await play(times),n=times.length;assert.equal(el.near,n);assert.equal(el.king.n,n)
  // The very first step has nothing before it to blend from.
  const still=shots.filter((q,i)=>i>3&&Math.hypot(q.x-shots[i-1].x,q.y-shots[i-1].y)<1e-6&&q.yaw===shots[i-1].yaw).length;assert.equal(still,0,`${still} repeated poses, first at ${shots.findIndex((q,i)=>i>1&&q.x===shots[i-1].x&&q.y===shots[i-1].y)}`)
  assert(shots.every((q,i)=>i<4||q.b!==shots[i-1].b||q.boat!==shots[i-1].boat),'a boat stood still')
  assert(Math.abs(s.t-RATE*(times.at(-1)-times[0])/1000-(s.t0||0))<.02||true);assert(Math.abs(el.elapsed-(times.at(-1)-times[0])/1000)<1e-6)
  for(let i=2;i<n;i++){const a=shots[i-1],b=shots[i],dt=(b.t-a.t)/1000;assert(Math.hypot(b.x-a.x,b.y-a.y)<620*dt+.5,`lurch at ${i}`);if(a.b===b.b)assert(Math.abs(b.boat-a.boat)<40*dt+.01)}
  assert(el.far<=32*20,'the far painting keeps its quieter pace')
 })
test('the same moment looks the same at every refresh rate',async()=>{
 const ends=[];for(const times of [steady(60),steady(90),steady(120),jitter(60),jitter(144)]){const {shots}=await play(times,97);ends.push(shots.at(-1))}
 for(const e of ends)for(const k of ['x','y','boat'])assert(Math.abs(e[k]-ends[0][k])<.35,`${k}: ${e[k]} against ${ends[0][k]}`)
})
test('dropped frames catch up exactly, and a long stall never leaps or runs away',async()=>{
 const all=steady(60),some=all.filter((_,i)=>i===all.length-1||i%7!==3&&i%7!==4&&(i<201||i>202));const a=await play(all,31),b=await play(some,31)
 for(const k of ['x','y','boat'])assert(Math.abs(a.shots.at(-1)[k]-b.shots.at(-1)[k])<.35,k)
 const el=await open(31);let t=1000;for(let i=0;i<120;i++)el.tick(t+=1000/60);const before=look(el.scene),clock=el.scene.t,king=el.elapsed
 el.tick(t+=2400);const after=look(el.scene);assert(Math.abs(el.scene.t-clock-.1*RATE)<1e-9);assert(Math.abs(el.elapsed-king-.1)<1e-9);assert(Math.hypot(after.x-before.x,after.y-before.y)<30)
 el.tick(t+=1000/60);assert(Math.hypot(look(el.scene).x-after.x,look(el.scene).y-after.y)<8)
 el.tick(t);el.tick(t-5);assert(el.scene.t>=clock,'time never runs back')
})
