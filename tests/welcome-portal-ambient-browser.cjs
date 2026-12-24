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
    const cv=document.querySelector('.portal-ambient'),art=document.querySelector('.portal-art'),off=art.naturalHeight===1206?96:0,ct=cv.getContext('2d'),rects={teal:[106,423,153,190],gold:[351,485,136,148],leaves:[30,65,99,62],foreground:[0,775,105,56],rightLeaves:[490,219,66,101],water:[342,382,127,69],bug:[106,719,350,80],title:[100,168,360,108],leftRope:[143,125,20,20],rightRope:[408,126,20,20],fixedBranch:[170,107,35,32],ribbon:[95,301,380,58],leftLabel:[88,517,180,67],rightLabel:[352,537,135,97]};
    return Object.fromEntries(Object.entries(rects).map(([k,[x,y,w,h]])=>{const data=ct.getImageData(x,y+off,w,h).data;let hash=2166136261,alpha=0;for(let i=0;i<data.length;i++){hash=Math.imul(hash^data[i],16777619)>>>0;if(i%4===3&&data[i])alpha++;}return [k,{hash,alpha}]}));
   });
   await p.waitForSelector('.portal-ambient',{state:'attached'});
   let signProof=[],objectProof=null;const a0=await sampleAmbient();await p.waitForTimeout(860);const a1=await sampleAmbient();
   if(motion){for(const k of ['teal','gold','leaves','foreground','rightLeaves','water','bug','title','leftRope','rightRope'])assert(a0[k].alpha>0&&a1[k].alpha>0&&a0[k].hash!==a1[k].hash,JSON.stringify({k,a0,a1}));}else for(const k of Object.keys(a0))assert.equal(a0[k].alpha,0,k);
   assert.equal(a0.fixedBranch.alpha+a1.fixedBranch.alpha,0,'fixed branch must remain outside moving object masks');
   if(motion){
    objectProof=await p.evaluate(async()=>{
     const art=document.querySelector('.portal-art'),off=art.naturalHeight===1206?96:0,W=557,H=art.naturalHeight;
     const {createPortalLight,portalLightMaskSpecs}=await import('/welcome-portal-light.js');
     const {createPortalLeaves,portalLeafMaskSpecs}=await import('/welcome-portal-leaves.js');
     const make=()=>{const e=document.createElement('canvas');e.width=W;e.height=H;return e.getContext('2d',{willReadFrequently:true});};
     const draw=(fn,t)=>{const c=make();c.translate(0,off);fn(c,t,art,off);return c.getImageData(0,0,W,H).data;};
     const allowed=(specs,t,originalOnly=false)=>{
      const c=make();c.translate(0,off);c.fillStyle='#fff';const list=specs.filter(k=>!k.only||k.only===(off?'tall':'base')).filter(k=>{const [x,y,w,h]=k.box;return x+w<=W&&(y+(k.tall?0:off))>=0&&y+(k.tall?0:off)+h<=H;});
      const gust=.35*Math.sin(t*.77)+.18*Math.sin(t*1.48+.3);
      for(let i=0;i<list.length;i++){const k=list[i],dy=k.tall?-off:0,piv=[k.pivot[0],k.pivot[1]+dy];c.save();c.translate(0,dy);c.fill(new Path2D(k.p));c.restore();if(originalOnly)continue;
       const phase=i*1.813,a=k.a*(gust+.60*Math.sin(t*(1.45+i%4*.14)+phase)+.20*Math.sin(t*2.83+phase*1.4));
       c.save();c.translate(...piv);c.rotate(a);c.translate(-piv[0],-piv[1]);c.translate(0,dy);c.fill(new Path2D(k.p));c.restore();
      }return c.getImageData(0,0,W,H).data;
     };
     const safety=(pixels,mask)=>{let outside=0,covered=0;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=(y*W+x)*4+3;if(!pixels[i])continue;covered++;if(mask[i])continue;let near=false;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(mask[((y+dy)*W+x+dx)*4+3])near=true;if(!near)outside++;}return {outside,covered};};
     const changes=(a,b,region)=>{const [x0,y0,w,h]=region;let count=0,strong=0;for(let y=y0+off;y<y0+off+h;y++)for(let x=x0;x<x0+w;x++){const z=(y*W+x)*4;if(a[z]!==b[z]||a[z+1]!==b[z+1]||a[z+2]!==b[z+2]||a[z+3]!==b[z+3])count++;if(Math.abs(a[z+3]-b[z+3])>20)strong++;}return {count,strong};};
     const leaf=createPortalLeaves(),light=createPortalLight(),times=[.37,1.89,3.27],leafPixels=times.map(t=>draw(leaf,t)),lightPixels=times.map(t=>draw(light,t)),lm=portalLightMaskSpecs(),leafSpecs=portalLeafMaskSpecs();
     const c=make();c.translate(0,off);c.fillStyle='#fff';for(const d of lm)c.fill(new Path2D(d.clip));const lightMask=c.getImageData(0,0,W,H).data;
     const lightSafety=lightPixels.map(q=>safety(q,lightMask)),leafSafety=leafPixels.map((q,i)=>safety(q,allowed(leafSpecs,times[i]))),leafOriginal=allowed(leafSpecs,times[0],true);
     const independentLeafMovement=leafPixels.map(q=>{let newEdge=0;for(let i=3;i<q.length;i+=4)if(q[i]>24&&!leafOriginal[i])newEdge++;return newEdge;});
     const lightMotion=[changes(lightPixels[0],lightPixels[1],[106,423,153,190]),changes(lightPixels[0],lightPixels[1],[351,485,136,148])],foliageMotion=[changes(leafPixels[0],leafPixels[1],[30,65,105,88]),changes(leafPixels[0],leafPixels[1],[0,775,115,65]),changes(leafPixels[0],leafPixels[1],[490,219,66,101])];
     // Verify real original cream and brown letter cores are untouched across
     // all sampled moving textures, while the surrounding interior moves.
     const base=make();base.drawImage(art,0,0);const src=base.getImageData(0,0,W,H).data;
     const inkCheck=(rect,kind)=>{let count=0,over=0;const [x0,y0,w,h]=rect;
      for(let y=y0+off;y<y0+off+h;y++)for(let x=x0;x<x0+w;x++){const z=(y*W+x)*4,r=src[z],g=src[z+1],b=src[z+2];const isCore=kind===0?r>190&&g>185&&r>g*.8&&b>100:r<112&&r>g*1.1&&g<83;if(!isCore)continue;count++;if(lightPixels.some(q=>q[z+3]>0))over++;}
      return {count,over};};
     return {lightSafety,leafSafety,independentLeafMovement,lightMotion,foliageMotion,ink:[inkCheck([94,520,174,64],0),inkCheck([354,538,129,92],1)]};
    });
    assert(objectProof.lightSafety.every(q=>q.outside===0&&q.covered>10000),JSON.stringify(objectProof));assert(objectProof.leafSafety.every(q=>q.outside===0&&q.covered>1000),JSON.stringify(objectProof));
    assert(objectProof.independentLeafMovement.every(x=>x>100)&&objectProof.foliageMotion.every(q=>q.count>200),JSON.stringify(objectProof));assert(objectProof.lightMotion.every(q=>q.count>5000&&q.strong>700),JSON.stringify(objectProof));
    assert(objectProof.ink.every(q=>q.count>250&&q.over===0),JSON.stringify(objectProof));
    signProof=await p.evaluate(async()=>{
     const art=document.querySelector('.portal-art'),off=art.naturalHeight===1206?96:0,W=557,H=art.naturalHeight,{createPortalSign,portalSignPose,SIGN_ASSET_BOUNDS}=await import('/welcome-portal-sign.js');
     const sign=createPortalSign();if(!await sign.ready)throw Error('isolated sign sprites did not decode');
     const make=()=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;return cv.getContext('2d',{willReadFrequently:true});};
     const source=make();source.drawImage(art,0,0);const orig=source.getImageData(0,0,W,H).data;
     const poses=[0,.62,1.06,2.66,3.05],render=(t,mask=false)=>{const c=make();c.translate(0,off);if(mask)sign.drawMotionMask(c,t);else sign.draw(c,t);return c.getImageData(0,0,W,H).data;};
     const pictures=poses.map(t=>render(t)),masks=poses.map(t=>render(t,true));const displacements=[];
     for(let j=1;j<poses.length;j++){let changed=0,outside=0;for(let i=0;i<pictures[j].length;i+=4){
       const a=pictures[0],b=pictures[j];if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3])continue;changed++;
       if(!masks[0][i+3]&&!masks[j][i+3])outside++;
      }displacements.push({pose:portalSignPose(poses[j]),changed,outside});
     }
     // The clean plate and occluders are static. Check the intact visible
     // ribbon lettering itself against the real base (after alpha composition).
     let ribbonDiff=0,branchDiff=0;for(const q of pictures)for(const [rect,k] of [[[97,313,376,40],'ribbon'],[[170,107,35,32],'branch']]){
      for(let y=rect[1]+off;y<rect[1]+off+rect[3];y++)for(let x=rect[0];x<rect[0]+rect[2];x++){const i=(y*W+x)*4,a=q[i+3]/255;for(let p=0;p<3;p++){const d=Math.abs(Math.round(q[i+p]*a+orig[i+p]*(1-a))-orig[i+p]);if(k==='ribbon')ribbonDiff+=d;else branchDiff+=d;}}
     }
     return {displacements,ribbonDiff,branchDiff,assets:SIGN_ASSET_BOUNDS};
    });
    assert(signProof.displacements.every(q=>q.changed>1000&&q.outside===0),JSON.stringify(signProof));assert(signProof.ribbonDiff===0&&signProof.branchDiff===0,JSON.stringify(signProof));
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
    const framesDir=path.join(out,'frames');fs.mkdirSync(framesDir,{recursive:true});const cdp=await ctx.newCDPSession(p),times=[];let i=0;
    cdp.on('Page.screencastFrame',event=>{times.push(event.metadata.timestamp);fs.writeFileSync(path.join(framesDir,String(i++).padStart(4,'0')+'.jpg'),Buffer.from(event.data,'base64'));void cdp.send('Page.screencastFrameAck',{sessionId:event.sessionId});});
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});await p.waitForTimeout(7000);await cdp.send('Page.stopScreencast');await cdp.detach();fs.writeFileSync(path.join(out,'compositor-timestamps.json'),JSON.stringify(times));
    assert(times.length>=100,JSON.stringify({frames:times.length})); // actual motion at roughly >=15fps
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
   proof.push({w,h,url,choice,motion,keyboard,geometry:r,ambient:{a0,a1,signProof,objectProof},frames});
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
