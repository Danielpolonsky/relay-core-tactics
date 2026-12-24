// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {chromium}=require('playwright'),{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/account-release');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const [E,{createProgressionAuthority},{createAccountsHandler},{cloudflareStore},{createRoomsHandler},{stagingProgressionCatalog,releaseProgressionCatalog},{LIVE_REWARD_POLICY}]=await Promise.all([import('../dist/engine.js'),import('../server/progression-authority.mjs'),import('../server/accounts.mjs'),import('../server/cloudflare-store.mjs'),import('../server/rooms.mjs'),import('../server/progression-catalog.mjs'),import('../server/release-economy.mjs')]);
 const release=process.env.RELAY_TEST_RELEASE==='1',c=release?releaseProgressionCatalog():stagingProgressionCatalog(),sqlite=new DatabaseSync(':memory:');
 sqlite.exec(fs.readFileSync(path.join(__dirname,'../migrations/0001_relay_records.sql'),'utf8'));
 const db={withSession(){return this;},prepare(sql){return{bind(...args){return{async first(){return sqlite.prepare(sql).get(...args)||null;}}}}}};
 let at=Date.parse('2026-12-23T16:00:00Z'),nonce=0;
 const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>at,signupLimit:100});
 const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:c,policy:release?LIVE_REWARD_POLICY:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:!release,now:()=>at,rng:max=>0,journalOptions:{seedFor:s=>seed(s.stageId||'squirrels-stash-keepers'),firstFor:()=> 'S'},matchmakerOptions:{idFor:()=>('browser-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
 const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844,fresh=false,motion=false)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700||height<520,isMobile:w<700||height<520,reducedMotion:motion?'no-preference':'reduce',serviceWorkers:'block'});if(!fresh)await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();p.setDefaultTimeout(90000);p.setDefaultNavigationTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url());});
  await p.route(origin+'/**',async route=>{const rq=route.request(),u=new URL(rq.url()),hnd=handlers[u.pathname];
   if(hnd){try{at+=1600;const b=rq.postDataBuffer(),req=new Request(rq.url(),{method:rq.method(),headers:rq.headers(),...(b?{body:b}:{})});const resp=await hnd(req);let bytes=Buffer.from(await resp.arrayBuffer());const body=b?JSON.parse(b):null;
    sent.push({path:u.pathname,op:body?.op??'GET',status:resp.status,command:body?.command?.type??null});await route.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:bytes});}catch(e){errors.push('handler:'+e.message);await route.fulfill({status:500,body:'error'});}return;}
   try{const f=path.resolve(dist,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));if(!f.startsWith(dist+path.sep))throw Error('invalid');await route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});}catch(e){failed.push(u.pathname);await route.fulfill({status:404,body:'Not found'});}
  });return {ctx,p};
 };
 const SS=(p,name)=>p.screenshot({path:path.join(out,name+'.png')});
 const token=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.account.v1')).token);
 const api=(p,path,body)=>p.evaluate(async({path,body})=>{const token=JSON.parse(localStorage.getItem('relay.account.v1')).token;const r=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {code:r.status,...await r.json()};},{path,body});
 const profile=p=>api(p,'/api/progression');
 const go=async(p,url='/')=>{await p.goto(origin+url);await p.waitForSelector('#battle',{timeout:60000});};

 try {
  let p,ctx;
  const proof=[];
  const visit=async({w,h,url,choice,motion=true,keyboard=false})=>{
   if(process.env.RELAY_PORTAL_CASE&&process.env.RELAY_PORTAL_CASE!==String(w))return;
   ({p,ctx}=await open(w,h,true,motion));
   await p.goto(origin+url);if(w>h&&h<520){await p.waitForSelector('#rotate-continue');await p.click('#rotate-continue');}await p.waitForSelector('#first-tutorial-start');await p.waitForSelector('.portal-art');
   await p.evaluate(()=>document.querySelector('.portal-art').decode());
   const id=choice==='tutorial'?'#first-tutorial-start':'#first-tutorial-skip',r=await p.evaluate(()=>{
    const box=x=>{const b=document.querySelector(x).getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
    return {viewport:[innerWidth,innerHeight],dialog:box('.welcome-portal-sheet'),art:box('.portal-art'),left:box('#first-tutorial-start'),right:box('#first-tutorial-skip'),source:document.querySelector('.portal-art').currentSrc,focus:document.activeElement?.className,border:getComputedStyle(document.querySelector('.welcome-portal-sheet')).borderWidth,radius:getComputedStyle(document.querySelector('.welcome-portal-sheet')).borderRadius};
   });
   assert.deepEqual(r.dialog,[0,0,w,h]);assert.equal(r.border,'0px');assert.equal(r.radius,'0px');for(const b of [r.left,r.right]){assert(b[2]>=44&&b[3]>=44);assert(b[0]>=-1&&b[1]>=-1&&b[0]+b[2]<=w+1&&b[1]+b[3]<=h+1,JSON.stringify(r));}assert(r.left[0]+r.left[2]<=r.right[0]+1);
   assert.equal(await p.evaluate(()=>localStorage.getItem('relay.first-visit-tutorial.v1')),'pending');
   await SS(p,`welcome-${w}x${h}-${choice}`);
   const sampleAmbient=()=>p.evaluate(()=>{
    const cv=document.querySelector('.portal-ambient'),art=document.querySelector('.portal-art'),off=art.naturalHeight===1206?96:0,ct=cv.getContext('2d'),rects={teal:[62,393,229,240],gold:[325,469,186,180],leaves:[30,65,99,62],foreground:[0,787,557,88],water:[342,382,127,69],bug:[106,719,350,80],title:[100,168,360,108],leftRope:[143,125,20,20],rightRope:[408,126,20,20],ribbon:[95,301,380,58],leftLabel:[88,517,180,67],rightLabel:[352,537,135,97]};
    return Object.fromEntries(Object.entries(rects).map(([k,[x,y,w,h]])=>{const data=ct.getImageData(x,y+off,w,h).data;let hash=2166136261,alpha=0;for(let i=0;i<data.length;i++){hash=Math.imul(hash^data[i],16777619)>>>0;if(i%4===3&&data[i])alpha++;}return [k,{hash,alpha}]}));
   });
   await p.waitForSelector('.portal-ambient',{state:'attached'});
   let signProof=[];const a0=await sampleAmbient();await p.waitForTimeout(860);const a1=await sampleAmbient();
   if(motion){for(const k of ['teal','gold','leaves','foreground','water','bug','title','leftRope','rightRope'])assert(a0[k].alpha>0&&a1[k].alpha>0&&a0[k].hash!==a1[k].hash,JSON.stringify({k,a0,a1}));}else for(const k of Object.keys(a0))assert.equal(a0[k].alpha,0,k);
   for(const k of ['ribbon','leftLabel','rightLabel'])assert.equal(a0[k].alpha+a1[k].alpha,0,k+' must not be overpainted');
   if(motion){
    const signFit=()=>p.evaluate(()=>{
     const cv=document.querySelector('.portal-ambient'),img=document.querySelector('.portal-art'),off=img.naturalHeight===1206?96:0;
     const base=document.createElement('canvas');base.width=557;base.height=881;const ctx=base.getContext('2d');ctx.drawImage(img,0,-off,557,img.naturalHeight);
     const source=ctx.getImageData(0,0,557,881).data,paint=cv.getContext('2d').getImageData(0,off,557,881).data;
     const ix=(x,y)=>(y*557+x)*4;let best={d:0,mae:Infinity};
     for(let d=-5;d<=5.01;d+=.1){let diff=0,n=0;for(let y=168;y<=275;y+=3)for(let x=104;x<=456;x+=3){const v=x-d,j=Math.floor(v),mix=v-j,a=ix(j,y),b=a+4,o=ix(x,y);for(let k=0;k<3;k++){diff+=Math.abs(paint[o+k]-source[a+k]-(source[b+k]-source[a+k])*mix);n++;}}if(diff/n<best.mae)best={d,mae:diff/n};}
     let fixed=0;for(const [x0,y0,w,h] of [[145,86,14,5],[410,93,15,5]])for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const o=ix(x,y);for(let k=0;k<3;k++)fixed+=Math.abs(paint[o+k]-source[o+k]);}
     return {...best,fixed};
    });
    for(let k=0;k<4;k++){if(k)await p.waitForTimeout(680);signProof.push(await signFit());}
    assert(signProof.every(q=>q.mae<1.5&&q.fixed===0)&&Math.max(...signProof.map(q=>q.d))-Math.min(...signProof.map(q=>q.d))>.3,JSON.stringify(signProof));
    // Test actual accessibility media preference switch and reactivation.
    await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(100);const static0=await sampleAmbient();assert(Object.values(static0).every(x=>x.alpha===0));
    await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForTimeout(400);const active=await sampleAmbient();assert(active.teal.alpha>0&&active.bug.alpha>0,JSON.stringify({active,flags:await p.evaluate(()=>({hidden:document.hidden,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,paused:document.body.classList.contains('reduced-motion')}))}));
   }
   if(motion&&w===390&&h===759){
    // A deterministic visibilitychange simulation exercises the actual listener
    // without relying on headless Chromium's inconsistent tab occlusion state.
    await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
    const h0=await sampleAmbient();await p.waitForTimeout(350);assert.deepEqual(await sampleAmbient(),h0);
    await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
    await p.waitForTimeout(350);const h1=await sampleAmbient();assert(h1.teal.hash!==h0.teal.hash&&h1.bug.hash!==h0.bug.hash);
   }
   if(motion&&w===390&&h===759&&process.env.RELAY_PORTAL_CAPTURE){
    const framesDir=path.join(out,'frames');fs.mkdirSync(framesDir,{recursive:true});
    for(let f=0;f<38;f++){await p.screenshot({path:path.join(framesDir,String(f).padStart(3,'0')+'.png')});await p.waitForTimeout(90);}
   }
   await SS(p,`ambient-${w}x${h}-${choice}`);
   await p.evaluate(()=>{window.portalFrames=[];const started=performance.now();function sample(){const cam=document.querySelector('.portal-camera'),veil=document.querySelector('.welcome-portal-veil'),modal=document.querySelector('#modal-root .modal');window.portalFrames.push({t:performance.now()-started,cam:cam?getComputedStyle(cam).transform:null,veil:veil?Number(getComputedStyle(veil).opacity):null,dialog:modal?.className||'',tutorial:document.body.classList.contains('tutorial-active')});if(performance.now()-started<2200)requestAnimationFrame(sample);}requestAnimationFrame(sample);});
   if(keyboard){await p.keyboard.press('Tab');if(choice==='skip')await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),id.slice(1));await p.keyboard.press('Enter');}
   else await p.locator(id).click();
   if(motion){
    await p.waitForSelector('.welcome-portal-sheet[data-entering]');
    assert.equal(await p.locator('#first-tutorial-start').isDisabled(),true);assert.equal(await p.locator('#first-tutorial-skip').isDisabled(),true);
    await p.evaluate(()=>document.querySelector('#first-tutorial-skip').click()); // deliberate duplicate cannot win
    const frozen=await sampleAmbient();await p.waitForTimeout(300);assert.deepEqual(await sampleAmbient(),frozen,'ambient must freeze during camera entry');await SS(p,`enter-${w}x${h}-${choice}`);
   }
   if(choice==='tutorial')await p.waitForSelector('body.tutorial-active');
   else if(url.includes('#room='))await p.waitForSelector('#online-code');
   else if(url.includes('ranked')||url.includes('campaign'))await p.waitForSelector('#play-create');
   else await p.waitForSelector('#battle');
   await p.waitForSelector('.welcome-portal-veil',{state:'detached'});
   assert.equal(await p.evaluate(()=>localStorage.getItem('relay.first-visit-tutorial.v1')),choice);
   assert.equal(await p.locator('.welcome-portal-sheet').count(),0);assert.equal(await p.locator('.portal-ambient').count(),0);
   await SS(p,`destination-${w}x${h}-${choice}`);
   const frames=await p.evaluate(()=>window.portalFrames);if(motion){assert(frames.some(f=>f.cam&&f.cam!=='none'&&f.cam!=='matrix(1, 0, 0, 1, 0, 0)'),JSON.stringify(frames.slice(-4)));const firstDest=frames.find(f=>!f.cam);assert(firstDest&&firstDest.veil>=.98,JSON.stringify(firstDest));}
   if(choice==='tutorial'&&url.includes('ranked')){await p.click('#tutorial-pause');await p.click('#exit-tutorial');await p.waitForSelector('#play-create');}
   proof.push({w,h,url,choice,motion,keyboard,geometry:r,ambient:{a0,a1,signProof},frames});
   if(choice==='skip'){await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector(url.includes('#room=')?'#online-code':url.includes('ranked')||url.includes('campaign')?'#play-create':'#battle');assert.equal(await p.locator('#first-tutorial-start').count(),0);}
   await ctx.close();
  };
  await visit({w:390,h:759,url:'/',choice:'tutorial',keyboard:true});
  await visit({w:390,h:844,url:'/?play=ranked',choice:'skip'});
  await visit({w:320,h:568,url:'/',choice:'skip',keyboard:true});
  await visit({w:844,h:390,url:'/#room=abcdef123456',choice:'skip'});
  await visit({w:1280,h:800,url:'/?play=ranked',choice:'tutorial'});
  await visit({w:390,h:844,url:'/campaign/',choice:'skip',motion:false});
  fs.writeFileSync(path.join(out,'portal-proof.json'),JSON.stringify(proof,null,2));
  assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(failed.length,0,JSON.stringify(failed));console.log(JSON.stringify({viewports:new Set(proof.map(x=>x.w+'x'+x.h)).size,routes:proof.map(({w,h,url,choice,motion,keyboard})=>({w,h,url,choice,motion,keyboard})),errors,failed},null,2));
 } finally {await browser.close();}
})();
