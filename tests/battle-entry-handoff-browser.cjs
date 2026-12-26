const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const PW=process.env.RELAY_PLAYWRIGHT?require(process.env.RELAY_PLAYWRIGHT):require('./browser-runtime.cjs').playwright;
const out=process.env.RELAY_HANDOFF_PROOF,engine=process.env.RELAY_BROWSER||'chromium',size=process.env.RELAY_SIZE||'phone';
const cfg={phone:[390,698,2,false],desktop:[1280,850,1,false],compact:[320,568,2,true]}[size];
const dist=path.join(__dirname,'../dist');
const types={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',webp:'image/webp',bin:'application/octet-stream',svg:'image/svg+xml',png:'image/png',ttf:'font/ttf'};
const srv=http.createServer((req,res)=>{const u=new URL(req.url,'http://x'),p=path.join(dist,u.pathname==='/'?'index.html':u.pathname);fs.readFile(p,(e,b)=>{res.writeHead(e?404:200,{'content-type':types[p.split('.').at(-1)]||'application/octet-stream'});res.end(b);});});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));let b;
try{
 const exe=process.env[engine==='webkit'?'RELAY_TEST_WEBKIT':'RELAY_TEST_CHROMIUM'];b=await PW[engine].launch({executablePath:exe||undefined,...(engine==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 const [width,height,dpr,red]=cfg,ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:(engine==='webkit'?1:dpr),isMobile:width<600,hasTouch:width<600,reducedMotion:red?'reduce':'no-preference',serviceWorkers:'block'}),p=await ctx.newPage();
 const err=[];p.on('pageerror',e=>{err.push(e.message);console.error('PAGE ERROR',e.message)});const url='http://127.0.0.1:'+srv.address().port;
 // Start through the real guest path. After a match exists the main Battle
 // button resumes it, so use Custom to start the second versus sequence.
 await p.goto(url,{waitUntil:'domcontentloaded'});
 await p.locator('#first-tutorial-skip').click();
 await p.locator('#battle').click();
 await p.locator('#play-practice').click();
 await p.locator('#start-match').click();
 await p.locator('#battle-entry').waitFor();
 await p.waitForFunction(()=>!document.querySelector('#battle-entry'));
 await p.locator('#menu').click();
 await p.locator('#main-menu').click();
 await p.locator('#quick-play').click();
 await p.locator('#start-match').waitFor();
 await p.evaluate(()=>{
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>Math.round(x*100)/100);};
  const log=window.matchProof={start:0,end:0,noteStart:0,noteEnd:0,rows:[]};let oldStage=false,oldNote=false;
  new MutationObserver(()=>{const stage=!!$('#battle-entry'),note=!!$('#match-turn-note'),t=performance.now();if(stage&&!oldStage)log.start=t;if(!stage&&oldStage)log.end=t;if(note&&!oldNote&&!log.noteStart)log.noteStart=t;if(!note&&oldNote&&!log.noteEnd)log.noteEnd=t;oldStage=stage;oldNote=note;}).observe(document,{childList:true,subtree:true});
  function tick(){if(log.start){
   const st=$('#battle-entry'),note=$('#match-turn-note'),card=note?.firstElementChild,targets=$$('#app [data-entry-team]').map(n=>{const host=n.tagName.toLowerCase()==='rect'?n.parentElement:n;return {ink:[...host.children].filter(x=>x!==n).length,park:host.hasAttribute('data-entry-parked'),g:rect(n)};});
   if(st?.dataset.paintStarted)log.paintStarted=Number(st.dataset.paintStarted);const r={t:Math.round(performance.now()-log.start),stage:!!st,targets,flies:st?[...st.querySelectorAll('.ve-fly')].map(x=>({g:rect(x),ink:x.childElementCount})):[],note:!!note,root:note?.parentNode===document.body,opaque:card?+getComputedStyle(card).opacity:null};
   if(card){r.g=[...card.children].map(rect);r.label=card.querySelector('strong').textContent;r.pointer=getComputedStyle(note).pointerEvents;r.vp=[innerWidth,innerHeight];}
   log.rows.push(r);
  }if(!log.noteEnd)requestAnimationFrame(tick);}requestAnimationFrame(tick);
 });
 let shots=[];let cdp;
 if(out){fs.mkdirSync(out,{recursive:true});if(engine==='chromium'){cdp=await ctx.newCDPSession(p);cdp.on('Page.screencastFrame',e=>{cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});shots.push({ts:e.metadata.timestamp,file:e.data});});await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:width,maxHeight:height,everyNthFrame:1});}}
 await p.locator('#start-match').click();await p.waitForFunction(()=>window.matchProof.start>0);
 if(out&&engine==='webkit'&&process.env.RELAY_WEBKIT_STILLS)for(const [tag,t] of [['matchup',620],['flight',2270],['approach',2580],['landing',2800],['turn',3450],['hold',4700],['done',5650]]){await p.waitForFunction(ms=>performance.now()-window.matchProof.start>=ms,t);await p.screenshot({path:path.join(out,engine+'-'+size+'-'+tag+'.jpg'),type:'jpeg',quality:89,scale:'css'});}
 await p.waitForFunction(()=>window.matchProof.noteEnd>0,null,{timeout:12000});if(cdp)await cdp.send('Page.stopScreencast');
 const log=await p.evaluate(()=>({...window.matchProof,timeOrigin:performance.timeOrigin})),rows=log.rows,flight=rows.filter(r=>r.stage),note=rows.filter(r=>r.note),hold=note.filter(r=>r.opaque>=.9999),before=rows.filter(r=>!r.stage&&!r.note&&r.t<log.noteStart-log.start);
 const entire=log.end-log.start,gap=log.noteStart-log.end,solid=hold.at(-1)?.t-hold[0]?.t;
 if(out){const fn=engine+'-'+size;fs.writeFileSync(path.join(out,fn+'-trace.json'),JSON.stringify(log));if(shots.length){const epoch=(log.start+log.timeOrigin)/1000,near=(x)=>shots.reduce((a,b)=>Math.abs(b.ts-epoch-x/1000)<Math.abs(a.ts-epoch-x/1000)?b:a);for(const [tag,ms] of Object.entries({matchup:650,flight:2350,approach:2580,landing:2830,turn:entire+gap+300,hold:entire+gap+1550,done:entire+gap+2400})){const fr=near(ms);fs.writeFileSync(path.join(out,fn+'-'+tag+'.jpg'),Buffer.from(fr.file,'base64'));}console.log('Captured',shots.length,'compositor frames');}}
 assert(flight.length>3&&note.length>2,JSON.stringify({flight:flight.length,note:note.length}));
 for(const r of flight){assert(!r.note,'overlapped vs/turn');assert.equal(r.flies.length,2);assert(r.flies.every(f=>f.ink>0),'unpainted flight');assert(r.targets.length>=2);assert(r.targets.every(q=>q.park&&q.ink===0),'duplicate/park failure at '+r.t);}
 assert(rows.filter(r=>!r.stage).every(r=>r.targets.length>=2&&r.targets.every(q=>!q.park&&q.ink>0)),'no missing destination after landing');
 const visible=log.end-log.paintStarted;assert(visible>=2850&&visible<4000,'3s intro from visible frame: '+visible);
 assert(gap>=0&&before.length>0,'no visible HUD frame before turn '+gap+'ms');
 assert(solid>=250&&solid<=600,'full opacity hold of the 600ms ribbon '+solid);
 assert(note.every(r=>r.label==='Your Turn'&&r.root&&r.pointer==='none'&&r.g.every(([x,y,w,h])=>w>0&&h>0&&x>=0&&y>=0&&x+w<=r.vp[0]+1&&y+h<=r.vp[1]+1)),'unclipped text/crown/subtitle reachability');
 // Exercise a subsequent turn and physical play controls.
 const startHistory=await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history.length);await p.locator('#end-turn').click();await p.waitForFunction(n=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history.length>n,startHistory);await p.locator('#match-turn-note strong').filter({hasText:'Rival Turn'}).waitFor({timeout:5000});await p.locator('#menu').click();assert.equal(await p.locator('#match-turn-note').count(),0);assert.deepEqual(err,[]);
 console.log(engine,size,{entryMs:Math.round(entire),handoffMs:Math.round(gap),fullyReadableMs:solid,entryFrames:flight.length,noticeFrames:note.length,restoredBeforeNotice:before.length},'all assertions passed');
}finally{if(b)await b.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
