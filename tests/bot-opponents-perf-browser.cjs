// Hosted browser worker timing, not a claim about a physical phone.
// Run on the candidate using the existing static route harness if needed.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const options=browserLaunchOptions(),bin=process.env.CHROMIUM_PATH||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':null);if(bin){delete options.channel;options.executablePath=bin;options.args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'];}const browser=await playwright.chromium.launch(options);
try{const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});const page=await context.newPage();await page.goto(process.env.RELAY_TEST_URL||'http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});
await page.locator('#first-tutorial-skip').click({timeout:45000});
await page.locator('#quick-play').waitFor({timeout:45000});
const cdp=await context.newCDPSession(page);
for(const rate of [1,4]){
 await cdp.send('Emulation.setCPUThrottlingRate',{rate});
 const times=await page.evaluate(async()=>{
  const E=await import('./engine.js'),B=await import('./bot-opponents.js'),C=await fetch('content.json').then(r=>r.json());E.configure(C);
  const data=[],worker=new Worker('bot-worker.js',{type:'module'});
  try{
   for(const id of ['patch-pilot','copper-rush','spark-line','relay-smith','white-howl']){
    const p=B.botProfile(id),south=C.assaultPresets.find(d=>d.faction==='robots'&&d.recommended),north=B.opponentDeck(p,'assault');
    // Real legal board with crew already present, substantial action combinations.
    const s=E.createMatch({south,north,objective:'assault',deploymentMode:'classic',seed:7762,firstTeam:'N',difficulty:p.difficulty});
    B.attachPracticeBot(s,p.id);
    const npos=[[0,-1],[1,-1],[1,-2],[2,-2]],spos=[[0,1],[-1,1],[-1,2],[-2,2]];
    for(let i=0;i<4;i++){s.units['N:'+s.players.N.characterIds[i]].position={q:npos[i][0],r:npos[i][1]};s.units['S:'+s.players.S.characterIds[i]].position={q:spos[i][0],r:spos[i][1]};}
    s.players.N.energy=4;E.invariants(s);
    const ticket=data.length+1,start=performance.now(),r=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Worker exceeded 120 s')),120000);const listener=e=>{if(e.data.ticket===ticket&&!e.data.provisional){clearTimeout(timer);worker.removeEventListener('message',listener);resolve(e.data);}};worker.addEventListener('message',listener);worker.postMessage({content:C,state:s,ticket});});
    if(r.error)throw Error(r.error);E.invariants(E.apply(s,r.action));
    data.push({id,difficulty:p.difficulty,ms:Math.round(performance.now()-start),action:r.action.type});
   }
   return data;
  }finally{worker.terminate();}
 });
 console.log('Chromium 390×844, renderer emulated CPU ×'+rate+': '+JSON.stringify(times));assert.equal(times.length,5);assert.ok(times.every(x=>x.ms>=0&&x.ms<120000));
}
await context.close();}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
