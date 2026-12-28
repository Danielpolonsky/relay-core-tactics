// RELAY sound sample. Original score and effects, generated at runtime with Web Audio. No recordings, no files.
// Everything grows from one four-note "ferry" motif: root, fifth, fourth, sixth (D A G B).
export function RelaySound(ctx,out){
 const sr=ctx.sampleRate,hz=m=>440*2**((m-69)/12);
 let seed=7;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296),near=(v,k)=>v*(1+(rnd()-.5)*k);
 const groups=new Set();

 // ---- shared material, made once ----
 const buffers={};
 function noiseBuffer(){if(!buffers.noise){const b=buffers.noise=ctx.createBuffer(1,sr*2,sr),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;}return buffers.noise;}
 // Plucked string (Karplus-Strong), one per three semitones; playbackRate corrects the tuning exactly.
 function string(m){const base=Math.round(m/3)*3,k='s'+base;if(!buffers[k]){
  const f=hz(base),N=Math.max(2,Math.round(sr/f+.5)),len=Math.floor(sr*(base>70?1.6:2.4)),b=ctx.createBuffer(1,len,sr),d=b.getChannelData(0),x=new Float32Array(N),pick=Math.max(1,Math.floor(N*.18));
  let lp=0;const soft=base>66?.62:.42;for(let i=0;i<N;i++){lp+=soft*((rnd()*2-1)-lp);x[i]=lp;}
  const y=x.slice();for(let i=0;i<N;i++)y[i]=x[i]-.8*x[(i-pick+N)%N];
  let mean=0;for(const v of y)mean+=v/N;for(let i=0;i<N;i++)y[i]-=mean;
  const keep=Math.min(.9985,.9992-.0022*(base/84)**3);
  let p=0,peak=0;for(let i=0;i<len;i++){const j=(p+1)%N,v=y[p];d[i]=v;y[p]=keep*.5*(v+y[j]);p=j;peak=Math.max(peak,Math.abs(v));}
  for(let i=0;i<len;i++)d[i]=d[i]/peak*Math.min(1,i/24)*Math.min(1,(len-i)/2400);
  b.rate=(N-.5)/sr;buffers[k]=b;}return buffers[k];}
 // A small wooden-boathouse room.
 let room,wet;
 function buildRoom(){if(!buffers.room){const len=Math.floor(sr*1.5),b=buffers.room=ctx.createBuffer(2,len,sr);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<len;i++){const u=i/len,cut=.55*(1-u)**2+.05;l+=cut*((rnd()*2-1)-l);d[i]=l*(1-u)**3.2*(i<sr*.011?0:1);}}}
  room=ctx.createConvolver();room.buffer=buffers.room;wet=ctx.createGain();wet.gain.value=.9;room.connect(wet).connect(out);}
 buildRoom();

 // A group is one sound or one song: it can be faded and fully silenced as a unit.
 function group(level=1,send=.18){const g=ctx.createGain(),s=ctx.createGain();g.gain.value=level;s.gain.value=send;g.connect(out);g.connect(s).connect(room);
  const G={in:g,send:s,sources:new Set(),dead:false,add(n){this.sources.add(n);n.onended=()=>{this.sources.delete(n);if(this.done&&!this.sources.size)this.drop();};},
   drop(){groups.delete(this);setTimeout(()=>{g.disconnect();s.disconnect();},60);},
   stop(fade=.06){if(this.dead)return;this.dead=this.done=true;const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+fade);for(const n of this.sources)try{n.stop(t+fade+.02);}catch{}if(!this.sources.size)this.drop();}};
  groups.add(G);return G;}

 // ---- voices ----
 const amp=(G,t,a,v,d,pan=0)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(G.in);}else g.connect(G.in);return g;};
 function tone(G,t,f,d,v,{to=f,type='sine',a=.005,pan=0,cut=0}={}){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+d);const g=amp(G,t,a,v,d,pan);if(cut){const l=ctx.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;o.connect(l).connect(g);}else o.connect(g);o.start(t);o.stop(t+a+d+.02);G.add(o);}
 function hiss(G,t,d,v,{f=1500,to=f,q=1,type='bandpass',a=.003,pan=0}={}){const s=ctx.createBufferSource(),b=ctx.createBiquadFilter();s.buffer=noiseBuffer();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to!==f)b.frequency.exponentialRampToValueAtTime(to,t+d);s.connect(b).connect(amp(G,t,a,v,d,pan));s.start(t,rnd()*1.2);s.stop(t+a+d+.02);G.add(s);}
 function lyre(G,t,m,v,{d=1.5,cut=4200,pan=0}={}){const b=string(m),s=ctx.createBufferSource(),l=ctx.createBiquadFilter();s.buffer=b;s.playbackRate.value=hz(m)*b.rate;l.type='lowpass';l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(Math.max(500,cut*.35),t+d);s.connect(l).connect(amp(G,t,.002,v,d,pan));s.start(t);s.stop(t+d+.05);G.add(s);}
 function mallet(G,t,m,v,{d=.5,pan=0,hard=.3}={}){const f=hz(m);tone(G,t,f,d,v,{a:.003,pan});tone(G,t,f*3.93,d*.22,v*hard,{a:.001,pan});tone(G,t,f*9.4,.03,v*hard*.5,{a:.001,pan});}
 function knock(G,t,f,v,d=.07){tone(G,t,f*1.25,d,v,{to:f,a:.001});tone(G,t,f*2.71,d*.45,v*.45,{a:.001});hiss(G,t,.018,v*.5,{f:f*5,q:.8,a:.001});}
 function bell(G,t,m,v,{d=2,pan=0}={}){const f=hz(m);[[.5,.35,1],[1,1,.8],[1.19,.4,.6],[1.5,.25,.5],[2,.55,.5],[2.74,.3,.3],[3.76,.16,.18]].forEach(([r,k,l])=>tone(G,t,f*r,d*l,v*k*.5,{a:.002,pan}));}
 function glass(G,t,m,v,{d=.9,pan=0}={}){const f=hz(m);[[1,1,1],[2.76,.32,.45],[5.4,.13,.2]].forEach(([r,k,l])=>f*r<sr*.45&&tone(G,t,f*r,d*l,v*k,{a:.002,pan}));}
 function reed(G,t,m,d,v,{cut=1500,a=.12,r=.25,pan=0,from=m,vib=4}={}){const g=ctx.createGain(),l=ctx.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(cut*.5,t);l.frequency.linearRampToValueAtTime(cut,t+a);l.Q.value=.6;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,Math.max(t+a,t+d-r));g.gain.linearRampToValueAtTime(0,t+d);l.connect(g);const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=4.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(vib,t+Math.min(d,.6));lfo.connect(lg);lfo.start(t);lfo.stop(t+d+.02);G.add(lfo);
  if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(G.in);}else g.connect(G.in);
  for(const c of [-6,5]){const o=ctx.createOscillator();o.type='sawtooth';o.detune.value=c;lg.connect(o.detune);o.frequency.setValueAtTime(hz(from),t);if(from!==m)o.frequency.exponentialRampToValueAtTime(hz(m),t+Math.min(d*.6,.16));o.connect(l);o.start(t);o.stop(t+d+.02);G.add(o);}}
 function drum(G,t,v,{f=92,d=.28,tap=1}={}){tone(G,t,f*1.9,d,v,{to:f*.62,a:.002});tone(G,t,f*3.3,d*.35,v*.35,{to:f*2.2,a:.001});hiss(G,t,.05,v*.5*tap,{f:950,q:.7,a:.001});}
 function tine(G,t,m,v,d=.35){const f=hz(m),c=ctx.createOscillator(),o=ctx.createOscillator(),i=ctx.createGain();c.frequency.value=f;o.frequency.value=f*3.5;i.gain.setValueAtTime(f*2.4,t);i.gain.exponentialRampToValueAtTime(f*.02,t+d*.6);o.connect(i).connect(c.frequency);c.connect(amp(G,t,.002,v,d));c.start(t);o.start(t);c.stop(t+d+.03);o.stop(t+d+.03);G.add(c);G.add(o);}
 const horn=(G,t,m,d,v)=>reed(G,t,m,d,v,{cut:1900,a:.045,r:d*.55,vib:2});

 // ---- effects: name -> [seconds, room, draw(G,t,options)] ----
 const FX={
  step:[.2,.08,(G,t,o)=>{const up=(o.i||0)%2;knock(G,t,near(up?430:380,.05),.26,.055);hiss(G,t,.06,.07,{f:1700,q:.6});}],
  deploy:[1.1,.25,(G,t)=>{hiss(G,t,.2,.11,{f:620,to:2100,q:1.6,a:.07});knock(G,t+.22,240,.28,.12);knock(G,t+.222,560,.26,.07);drum(G,t+.22,.17,{f:100,d:.18});hiss(G,t+.225,.07,.22,{f:1100});knock(G,t+.33,430,.16,.06);bell(G,t+.38,86,.05,{d:.7});}],
  hit:[.35,.1,(G,t)=>{hiss(G,t,.022,.3,{f:3100,type:'highpass',q:.5,a:.001});hiss(G,t+.004,.085,.42,{f:1250,q:.9,a:.001});tone(G,t,290,.14,.3,{to:95,a:.002});knock(G,t+.004,620,.3,.06);}],
  heavy:[.65,.2,(G,t)=>{hiss(G,t,.03,.32,{f:2700,type:'highpass',q:.5,a:.001});hiss(G,t+.004,.14,.46,{f:980,q:.8,a:.001});tone(G,t,230,.26,.33,{to:62,a:.002});knock(G,t+.004,470,.36,.09);hiss(G,t+.075,.1,.14,{f:1900});knock(G,t+.095,350,.22,.07);}],
  shot:[.35,.1,(G,t)=>{lyre(G,t,74,.3,{d:.12,cut:3000});hiss(G,t+.015,.17,.15,{f:2600,to:800,q:1.8,a:.02});}],
  shield:[.8,.22,(G,t)=>{hiss(G,t,.1,.06,{f:1400,to:3600,q:1.5,a:.05});[[1,.2,.6],[1.5,.13,.45],[2.31,.08,.28],[3.42,.04,.16]].forEach(([r,v,d])=>tone(G,t+.05,587*r,d,v,{a:.009}));lyre(G,t+.05,62,.18,{d:.4,cut:1800});}],
  block:[.35,.14,(G,t)=>{hiss(G,t,.02,.24,{f:3800,type:'highpass',a:.001});[[1,.26,.17],[1.47,.2,.13],[2.09,.13,.09],[2.56,.1,.07]].forEach(([r,v,d])=>tone(G,t,415*r,d,v,{a:.001}));knock(G,t,180,.22,.09);}],
  chill:[.45,.25,(G,t)=>{glass(G,t,93,.1,{d:.22});glass(G,t+.085,88,.11,{d:.3});hiss(G,t,.24,.05,{f:5200,to:2600,q:1.2,a:.05});}],
  freeze:[1.15,.3,(G,t)=>{for(let i=0;i<11;i++){const u=(i/11)**.7*.32;hiss(G,t+u,.016,.08+i*.013,{f:near(4300,.5),q:3,a:.001,pan:(rnd()-.5)*.7});}[74,81,86,88].forEach((m,i)=>glass(G,t+i*.075,m,.1,{d:.35+i*.06,pan:(i-1.5)*.2}));knock(G,t+.36,265,.34,.1);hiss(G,t+.36,.05,.24,{f:3000,q:.7,a:.001});[79,86,91].forEach(m=>glass(G,t+.365,m,.095,{d:.75}));}],
  thaw:[.7,.22,(G,t)=>{[[0,900],[.1,1150],[.17,1420]].forEach(([a,f])=>tone(G,t+a,f,.05,.13,{to:f*1.9,a:.002}));lyre(G,t+.22,69,.2,{d:.45});lyre(G,t+.29,74,.18,{d:.4});}],
  shatter:[.85,.25,(G,t)=>{hiss(G,t,.16,.36,{f:3600,to:1900,q:.6,a:.001});knock(G,t,300,.26,.08);for(let i=0;i<9;i++)glass(G,t+.02+i*.038+rnd()*.02,98-i*2+Math.floor(rnd()*3),.09*(1-i/13),{d:.2,pan:(rnd()-.5)*1.1});}],
  heal:[1.05,.3,(G,t)=>{[62,69,74,78].forEach((m,i)=>lyre(G,t+i*.085,m,.24-.02*i,{d:.7}));reed(G,t+.05,62,.7,.022,{cut:900});}],
  spell:[1.05,.28,(G,t,o)=>{const f=o.faction;hiss(G,t,.27,.13,{f:480,to:2700,q:2,a:.2});lyre(G,t+.02,62,.13,{d:.25});lyre(G,t+.12,69,.15,{d:.25});const c=t+.28;drum(G,c,.22,{f:108,d:.18,tap:1.5});
   if(f==='frost'){glass(G,c,86,.13,{d:.6});glass(G,c+.03,93,.09,{d:.5});}else if(f==='robots'){tine(G,c,81,.13,.35);tine(G,c+.06,86,.12,.4);}else if(f==='aliens'){reed(G,c,70,.42,.05,{from:63,a:.03,cut:1700,vib:26});}else if(f==='squirrels'){knock(G,c+.05,520,.2);lyre(G,c,81,.26,{d:.3});}else{lyre(G,c,74,.3,{d:.7});lyre(G,c+.012,79,.24,{d:.7});}}],
  general:[1.7,.32,(G,t)=>{drum(G,t,.24,{f:110,tap:1.8});drum(G,t+.13,.28,{f:98,tap:1.8});horn(G,t+.13,50,.95,.09);horn(G,t+.13,57,.95,.075);horn(G,t+.3,62,.85,.085);horn(G,t+.46,69,.8,.075);horn(G,t+.46,74,.8,.045);bell(G,t+.46,74,.14,{d:1.3});}],
  ko:[1.05,.25,(G,t)=>{tone(G,t,220,.3,.28,{to:60,a:.002});hiss(G,t,.12,.34,{f:1100,q:.7,a:.001});[0,.13,.235,.32].forEach((a,i)=>knock(G,t+.1+a,680-i*90,.26-i*.045,.07));reed(G,t+.08,50,.6,.05,{from:62,a:.03,cut:900,vib:2});}],
  turn:[1.4,.3,(G,t)=>{bell(G,t,81,.18,{d:.9});bell(G,t+.17,86,.17,{d:1.15});}],
  rival:[.7,.2,(G,t)=>{mallet(G,t,69,.2,{d:.3,hard:.4});mallet(G,t+.17,65,.2,{d:.45,hard:.4});mallet(G,t+.17,53,.1,{d:.4});}],
  victory:[5.4,.32,(G,t)=>{const b=.17;[0,1,2].forEach(i=>drum(G,t+i*b*.67,.2+i*.09,{f:96}));const s=t+.38;
   [[62,0],[69,2],[67,3],[71,4],[69,6],[74,8]].forEach(([m,k],i)=>{lyre(G,s+k*b,m+12,.27,{d:1.1,cut:6000});horn(G,s+k*b,m,i===5?1.9:b*2.1,.075);});
   [[50,0],[55,4],[57,6],[50,8]].forEach(([m,k])=>{lyre(G,s+k*b,m,.36,{d:1.4});drum(G,s+k*b,.2,{f:104,tap:1.6});});
   [62,66,69].forEach(m=>horn(G,s+8*b,m,2.1,.042));[74,78,81,86,90].forEach((m,i)=>lyre(G,s+(8+i*.55)*b,m,.2,{d:1.7,cut:6000,pan:(i-2)*.2}));
   bell(G,s+8*b,86,.17,{d:2.4});bell(G,s+13*b,81,.1,{d:1.8});}],
  defeat:[5.2,.36,(G,t)=>{[[62,0],[69,.55],[67,1.05],[65,1.55],[64,2.2],[62,2.9]].forEach(([m,a],i)=>{lyre(G,t+a,m,.3-.02*i,{d:1.6,cut:2600});});
   [[50,57,0],[46,58,1.05],[45,57,2.2]].forEach(([x,y,a])=>{reed(G,t+a,x,1.35,.045,{cut:850,a:.25,r:.6});reed(G,t+a,y,1.35,.032,{cut:850,a:.25,r:.6});});reed(G,t+2.95,50,1.9,.05,{cut:800,a:.2,r:1.2});reed(G,t+2.95,57,1.9,.032,{cut:800,a:.2,r:1.2});bell(G,t+2.95,62,.1,{d:2});}],
  draw:[.22,.06,(G,t)=>{hiss(G,t,.1,.17,{f:2300,to:5400,q:1.1,a:.03});hiss(G,t+.1,.025,.14,{f:4200,q:.8,a:.001});}],
  pick:[.18,.08,(G,t)=>{hiss(G,t,.035,.1,{f:3600,q:.9});lyre(G,t,81,.18,{d:.14,cut:3800});}],
  play:[.4,.12,(G,t)=>{hiss(G,t,.11,.17,{f:4200,to:1500,q:1,a:.03});knock(G,t+.12,420,.3,.06);hiss(G,t+.12,.04,.2,{f:2200,q:.7,a:.001});}],
  cycle:[.42,.08,(G,t)=>{hiss(G,t,.1,.15,{f:4600,to:1900,q:1.1,a:.03});hiss(G,t+.17,.1,.15,{f:2100,to:5000,q:1.1,a:.03});hiss(G,t+.28,.02,.12,{f:4200,a:.001});}],
  latch:[.35,.16,(G,t)=>{[0,.11].forEach((a,i)=>{knock(G,t+a,i?250:330,.28,.07);tone(G,t+a,i?1320:1760,.08,.07,{a:.001});hiss(G,t+a,.02,.16,{f:3400,a:.001});});}],
  chest:[2.5,.34,(G,t)=>{for(let i=0;i<13;i++){const u=i/13,a=u*.42*(1-.25*u);knock(G,t+a,near(520+260*u,.12),.05+.05*u,.022);}hiss(G,t,.4,.05,{f:420,to:900,q:3,a:.2});
   const c=t+.44;drum(G,c,.24,{f:100});knock(G,c,300,.3,.1);knock(G,c,640,.16,.06);hiss(G,c,.5,.1,{f:1600,to:5200,q:.8,a:.12});
   [62,69,74,78,81,86].forEach((m,i)=>{lyre(G,c+.06+i*.068,m,.24,{d:1.1,cut:6000,pan:(i-2.5)*.16});if(i>1)glass(G,c+.08+i*.068,m+12,.04,{d:.7,pan:(2.5-i)*.2});});bell(G,c+.5,86,.13,{d:1.5});}],
  common:[.7,.2,(G,t)=>{hiss(G,t,.08,.15,{f:2400,to:5000,q:1.1,a:.025});knock(G,t+.09,260,.16);lyre(G,t+.1,74,.3,{d:.55});}],
  rare:[1,.26,(G,t)=>{hiss(G,t,.08,.15,{f:2400,to:5000,q:1.1,a:.025});knock(G,t+.09,260,.18);[74,81].forEach((m,i)=>{lyre(G,t+.1+i*.09,m,.3,{d:.8,cut:6000});glass(G,t+.1+i*.09,m+12,.06,{d:.5});});}],
  epic:[1.7,.32,(G,t)=>{hiss(G,t,.2,.13,{f:900,to:5200,q:1.3,a:.14});const c=t+.22;drum(G,c,.2,{f:104});[62,69,67,71,74].forEach((m,i)=>{lyre(G,c+i*.085,m+12,.27,{d:1,cut:6500,pan:(i-2)*.2});glass(G,c+i*.085,m+24,.045,{d:.6});});horn(G,c+.34,62,.8,.05);horn(G,c+.34,66,.8,.036);bell(G,c+.34,86,.13,{d:1.1});}],
  robots:[2.1,.2,(G,t)=>{const b=.125;for(let i=0;i<13;i++)hiss(G,t+i*b,.012,i%4?.07:.13,{f:i%2?3900:2900,q:4,a:.001,pan:i%2?.3:-.3});[[0,0],[7,2],[5,3],[9,5],[12,8]].forEach(([n,k])=>{tine(G,t+k*b,74+n,.17,k===8?.8:.2);knock(G,t+k*b,330,.08);});reed(G,t+8*b,50,.8,.055,{from:38,a:.12,cut:1300,vib:0});reed(G,t+8*b,57,.8,.035,{from:45,a:.12,cut:1300,vib:0});}],
  aliens:[2.6,.36,(G,t)=>{let last=57;[[62,0,.42],[55,.4,.36],[57,.74,.4],[53,1.12,1.1]].forEach(([m,a,d])=>{reed(G,t+a,m+12,d,.06,{from:last+12,a:.06,cut:1500,vib:34,r:.2});last=m;});reed(G,t+1.12,54,1.1,.035,{cut:700,a:.3,vib:18});for(let i=0;i<10;i++){const f=260+rnd()*620;tone(G,t+.12+i*.17+rnd()*.08,f,.055,.11,{to:f*2.3,a:.004,pan:(rnd()-.5)*1.1});}hiss(G,t+1.1,1,.07,{f:700,to:260,q:1.4,a:.3});}],
  squirrels:[1.7,.16,(G,t)=>{[[62,0],[64,.1],[69,.155],[67,.35],[69,.46],[71,.515],[74,.74],[69,.88],[74,.98]].forEach(([m,a],i)=>lyre(G,t+a,m+7,i===8?.36:.28,{d:i===8?.6:.13,cut:5200,pan:i%2?.15:-.15}));[0,.155,.35,.515,.74].forEach((a,i)=>knock(G,t+a,i%2?640:470,.17,.045));knock(G,t+1.16,470,.24,.05);knock(G,t+1.26,640,.26,.05);drum(G,t,.22);drum(G,t+.74,.22);}],
  frost:[3,.42,(G,t)=>{hiss(G,t,1.5,.07,{f:900,to:3400,q:2.4,a:.7});[[62,0],[69,.3],[67,.6],[71,.98]].forEach(([m,a],i)=>{glass(G,t+a,m+24,.13,{d:1.2,pan:(i-1.5)*.25});glass(G,t+a+.012,m+12,.1,{d:1.4});});glass(G,t+1.4,81,.1,{d:1.4});glass(G,t+1.4,88,.07,{d:1.3});for(let i=0;i<5;i++)hiss(G,t+1.36+i*.028,.014,.13,{f:near(4200,.4),q:3,a:.001});}]
 };
 function fx(name,{at=ctx.currentTime+.012,level=1,...o}={}){const [d,send,draw]=FX[name],G=group(level*.74,send);G.name=name;draw(G,at,o);G.done=true;return {group:G,seconds:d,at};}

 // ---- music ----
 const Dm=[50,57,62,65],Gj=[55,59,62,67],Am=[52,57,60,64],F=[53,57,60,65],Cj=[52,55,60,64],Bb=[53,58,62,65],As=[52,57,62,64];
 const lay=lines=>{const out=[];let k=0;for(const [m,n] of lines){if(m)out.push([k,m,n]);k+=n;}return new Map(out.map(x=>[x[0],x]));};
 // Menu, "Harbour at Dusk": 6/8, rocking like a moored boat. 24 bars, A B A.
 const A=[[62,2],[69,1],[67,1],[71,2], [69,3],[67,2],[64,1], [65,2],[64,1],[62,3], [64,5],[0,1], [65,2],[69,1],[72,2],[71,1], [71,3],[67,2],[69,1], [67,1],[64,1],[60,1],[64,3], [62,5],[0,1]];
 const B=[[72,3],[69,3], [67,2],[69,1],[72,3], [74,3],[71,2],[67,1], [69,5],[0,1], [70,2],[69,1],[65,3], [67,2],[64,1],[67,3], [71,2],[69,1],[67,2],[64,1], [69,3],[64,2],[0,1]];
 const menu={level:.95,bars:24,perBar:6,beat:60/54/3,mel:lay([...A,...B,...A]),
  chords:[Dm,Gj,Dm,Am,F,Gj,Cj,Dm, F,Cj,Gj,Dm,Bb,Cj,Gj,As, Dm,Gj,Dm,Am,F,Gj,Cj,Dm],bass:[38,43,38,45,41,43,36,38, 41,48,43,50,46,48,47,45, 38,43,38,45,41,43,36,38],
  play(G,k,t){const bar=Math.floor(k/6),s=k%6,c=this.chords[bar],b=this.beat,part=Math.floor(bar/8),j=(rnd()-.5)*.012;
   lyre(G,t+Math.max(0,j),c[[0,1,2,3,2,1][s]],(s?.1:.13)*near(1,.2),{d:1.3,cut:2200,pan:[-.35,-.15,.1,.35,.1,-.15][s]});
   if(s===0){lyre(G,t,this.bass[bar],.26,{d:2,cut:1500});reed(G,t,c[1],b*6.3,.0125,{cut:800,a:.6,r:.7,pan:-.3});reed(G,t,c[2],b*6.3,.0105,{cut:800,a:.6,r:.7,pan:.3});}
   if(s===3)lyre(G,t,this.bass[bar]+(bar%2?12:7),.12,{d:1,cut:1300});
   if(k%12===0)hiss(G,t,b*5,.02,{f:420,to:950,q:.8,a:b*4});
   if(k%48===0)bell(G,t,81,.035,{d:2.6,pan:.45});
   const n=this.mel.get(k);if(n){const [,m,len]=n;if(part===1)reed(G,t,m,b*len*.98,.038,{cut:1700,a:.09,r:.14,vib:7});else lyre(G,t,m+12,.21,{d:Math.max(.9,b*len*1.4),cut:5200});if(part===2)reed(G,t,m-(m%12===2?5:[4,9,11].includes(m%12)?4:3),b*len*.96,.02,{cut:1200,a:.1,r:.16});}}};
 // Battle, "The Crossing": the same motif over a steady oar stroke. 16 bars, quiet; a pressure layer can join.
 const at=(bar,s,m,n)=>[bar*16+s,[bar*16+s,m,n]];
 const battle={level:1.25,bars:16,perBar:16,beat:60/96/4,pressure:false,
  mel:new Map([at(0,0,62,6),at(0,6,69,10),at(1,0,67,4),at(1,4,71,12),at(4,0,69,6),at(4,6,67,4),at(4,10,64,6),at(5,0,62,14),at(8,0,72,6),at(8,6,71,4),at(8,10,69,6),at(9,0,65,14),at(10,8,67,4),at(10,12,69,4),at(11,0,71,14),at(12,0,70,6),at(12,6,69,4),at(12,10,65,6),at(13,0,67,8),at(13,8,64,8),at(14,0,62,14)]),
  chords:[Dm,Dm,Gj,Gj,Dm,Dm,Cj,Cj,F,F,Gj,Gj,Bb,Cj,Dm,Dm],bass:[38,38,43,43,38,38,36,36,41,41,43,43,46,48,38,38],
  play(G,k,t){const bar=Math.floor(k/16),s=k%16,c=this.chords[bar],r=this.bass[bar],b=this.beat,p=this.pressure;
   const o=[0,3,6,8,11,14].indexOf(s);if(o>=0)lyre(G,t,r+12+[0,0,7,0,12,7][o],(o%3?.15:.22)*near(1,.18),{d:.26,cut:1700,pan:o%2?.2:-.2});
   if(s===0){lyre(G,t,r,.24,{d:1.8,cut:1300});drum(G,t,.13,{tap:.6});if(bar%2===0){reed(G,t,c[1],b*31,.011,{cut:700,a:.9,r:1,pan:-.3});reed(G,t,c[2],b*31,.009,{cut:700,a:.9,r:1,pan:.3});}}
   if(s===10&&bar%2)drum(G,t,.08,{f:104,d:.18});if(s===4||s===12)hiss(G,t,.05,.022,{f:5200,q:.8,a:.012,pan:.25});
   const n=this.mel.get(k);if(n){mallet(G,t,n[1]+12,.095,{d:.75,hard:.22,pan:-.1});lyre(G,t,n[1],.12,{d:1.2,cut:2600,pan:.1});}
   if(p){if(o>=0)drum(G,t,o%3?.08:.13,{f:o%3?122:98,d:.16,tap:1.8});if(s%2===0)lyre(G,t,c[(s/2)%4]+12,.085,{d:.2,cut:3600,pan:s%4?.35:-.35});if(s===0||s===8)reed(G,t,r+12,b*5,.03,{cut:900,a:.03,r:.3,vib:0});if(s===14)hiss(G,t,.12,.035,{f:3000,to:6000,a:.06});}}};
 const SONGS={menu,battle};
 let playing=null;
 function startMusic(id,{level=1,at=ctx.currentTime+.06}={}){stopMusic(.25);const song=SONGS[id],G=group(level*song.level,.3),P={id,G,song,k:0,next:at,t0:at,total:song.bars*song.perBar};
  // Skip steps we could not schedule in time (a busy phone) instead of piling them up.
  P.tick=()=>{const now=ctx.currentTime;while(P.next<now-.05){P.k++;P.next+=song.beat;}while(P.next<now+.45){song.play(G,P.k%P.total,Math.max(now,P.next));P.k++;P.next+=song.beat;}};
  P.tick();P.timer=setInterval(P.tick,120);playing=P;return P;}
 function stopMusic(fade=.06){if(!playing)return;clearInterval(playing.timer);playing.G.stop(fade);playing=null;}
 function duck(depth=.45,hold=1){if(!playing)return;const g=playing.G.in.gain,t=ctx.currentTime,L=playing.song.level;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(depth*L,t+.06);g.setValueAtTime(depth*L,t+.06+hold);g.linearRampToValueAtTime(L,t+.7+hold);}
 // Used only by the offline checks: writes a whole pass of a song in one go.
 function printMusic(id,at=0,steps){const song=SONGS[id],G=group(song.level,.3);for(let k=0;k<(steps||song.bars*song.perBar);k++)song.play(G,k%(song.bars*song.perBar),at+k*song.beat);return (steps||song.bars*song.perBar)*song.beat;}
 function stopAll(fade=.06){stopMusic(fade);for(const G of [...groups])G.stop(fade);const w=wet,r=room,t=ctx.currentTime;w.gain.setValueAtTime(w.gain.value,t);w.gain.linearRampToValueAtTime(0,t+fade);setTimeout(()=>{r.disconnect();w.disconnect();},fade*1000+80);buildRoom();}
 return {stopEffects(){for(const g of groups)if(g.name)g.stop();},FX,SONGS,fx,startMusic,stopMusic,stopAll,duck,printMusic,setPressure(v){battle.pressure=v;},get playing(){return playing;},get active(){let n=0;for(const G of groups)n+=G.sources.size;return n;},string,hz};
}
