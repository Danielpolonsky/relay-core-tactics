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
 const {createGoogleAuthHandler}=await import('../server/google-auth.mjs');
 const google=createGoogleAuthHandler({accountStore:cloudflareStore(db,'accounts'),providerStore:cloudflareStore(db,'google'),config:null});
 const handlers={'/api/auth/google/status':google,'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844,fresh=false)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<700,isMobile:w<700,reducedMotion:'reduce',serviceWorkers:'block'});if(!fresh)await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();p.setDefaultTimeout(90000);p.setDefaultNavigationTimeout(90000);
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
  for(const [w,height] of [[320,568],[390,844],[430,932],[1280,800]]) {
   const {p,ctx}=await open(w,height,true),id=w+'x'+height,progress=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.tutorial.v2')));
   await p.goto(origin+'/');await p.locator('#first-tutorial-start').click();await p.waitForSelector('#tutorial-guide');
   await SS(p,id+'-intro');
   async function lesson(track){
    let taps=0,tray=false,formation=false,crossfire=false;
    for(let n=0;n<125;n++){
     if(await p.locator('#tutorial-play').isVisible())break;
     const phase=await p.locator('#tutorial-guide').getAttribute('data-phase'),saved=await progress(),prompt=await p.locator('#spotlight-prompt').innerText();
     const geometry=await p.evaluate(()=>{const a=document.querySelector('#spotlight-action'),c=document.querySelector('.spotlight-card').getBoundingClientRect(),r=a.getBoundingClientRect();return {cardFits:c.top>=-1&&c.bottom<=innerHeight+1&&c.left>=-1&&c.right<=innerWidth+1,overlap:a.hidden?0:Math.max(0,Math.min(c.right,r.right)-Math.max(c.left,r.left))*Math.max(0,Math.min(c.bottom,r.bottom)-Math.max(c.top,r.top))};});
     assert.ok(geometry.cardFits,JSON.stringify({id,phase,prompt,geometry}));assert.ok(geometry.overlap<1,JSON.stringify({id,phase,prompt,geometry}));
     if(prompt.includes('crew tray')&&phase==='order'&&!tray){tray=true;await SS(p,id+'-deploy-tray');}
     if(!formation&&prompt.includes('Formation')&&prompt.includes('shield')){formation=true;await SS(p,id+'-formation');}
     if(!crossfire&&prompt.includes('Crossfire')&&prompt.includes('beside')){crossfire=true;await SS(p,id+'-crossfire');}
     const action=p.locator(phase==='intro'||phase==='result'?'#tutorial-next':'#spotlight-action');await action.click();taps++;
     await p.waitForTimeout(50);
    }
    assert(await p.locator('#tutorial-play').isVisible(),id+' lesson did not complete: '+track);assert(taps>10);if(track==='core')assert(tray&&formation&&crossfire,JSON.stringify({tray,formation,crossfire}));
    await SS(p,id+'-'+track+'-complete');
    const fit=await p.locator('.training-finish .reward-title').evaluate(el=>{const r=el.getBoundingClientRect(),v=document.createRange();v.selectNodeContents(el);const t=v.getBoundingClientRect();return t.top>=r.top&&t.bottom<=r.bottom&&t.left>=r.left&&t.right<=r.right;});assert(fit,id+' title clipped');
    console.log(id,track,taps);
   }
   await lesson('core');await p.locator('#tutorial-buildings').click();await lesson('buildings');await p.locator('#tutorial-done').click();await p.waitForSelector('#battle');await SS(p,id+'-home-post-tutorial');
   assert(await p.locator('.home-command-menu[data-menu-painted]').count()>0||await p.locator('.home-command-menu .menu-fallback').first().isVisible());
   await p.locator('#battle').click();await p.waitForSelector('#play-create');await SS(p,id+'-guest-entry');
   const opaque=await p.locator('.overlay:has(.first-chapter-sheet)').evaluate(el=>getComputedStyle(el).backgroundColor);assert.notEqual(opaque,'rgba(0, 0, 0, 0)');
   await p.locator('#play-create').click();await p.fill('#acct-user','onboard'+w);await p.fill('#acct-pass','onboarding-fixture-password');await p.click('#account-submit');await p.waitForURL(u=>u.pathname==='/campaign/');await p.waitForSelector('[data-pick="0"]');
   const boxes=await p.locator('[data-pick]').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect(),l=n.querySelector('.flabel').getBoundingClientRect(),r=document.createRange();r.selectNodeContents(n.querySelector('.flabel span'));const t=r.getBoundingClientRect();return{label:n.innerText,offset:Math.abs((t.y+t.height/2-b.y)/b.height-.867),fit:t.width<=l.width+1&&t.height<=l.height+1};}));assert(boxes.every(b=>b.offset<.035&&b.fit),JSON.stringify({id,boxes}));
   await SS(p,id+'-starter-unselected');
   const before=sent.length;
   for(let i=0;i<4;i++){await p.locator('[data-pick="'+i+'"]').click();assert.equal(await p.locator('[data-pick="'+i+'"]').getAttribute('aria-pressed'),'true');if(await p.locator('.codex-preview summary').count()){await p.locator('.codex-preview summary').click();assert((await p.locator('.codex-preview-panel').innerText()).includes('Your crew:'));await p.locator('.codex-preview summary').click();}else assert((await p.locator('.starter-brief').innerText()).includes('Your crew:'));}
   assert(!sent.slice(before).some(x=>x.op!=='GET'),'Preview must not spend or lock starter');
   assert((await profile(p)).campaign.needsStarter);await SS(p,id+'-starter-selected');
   await p.locator('[data-confirm]').click();await p.waitForFunction(()=>document.querySelector('#app').dataset.view==='campaign');assert(!(await profile(p)).campaign.needsStarter);
   await ctx.close();
  }
  assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(failed.length,0,JSON.stringify(failed));
  console.log('First-player real tutorial, account and starter flow: all four viewports passed.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});