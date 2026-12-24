// Actual browser + actual production route handlers + isolated local SQLite/D1 API adapter.
// The only request interception substitutes the transport boundary (loopback sockets can be
// blocked in cloud runners); no API response or account/match outcome is fabricated.
const {chromium}=require('playwright'),{DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/account-release');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const [E,{createProgressionAuthority},{createAccountsHandler},{cloudflareStore},{createRoomsHandler},{stagingProgressionCatalog,releaseProgressionCatalog},{LIVE_REWARD_POLICY}]=await Promise.all([import('../dist/engine.js'),import('../server/progression-authority.mjs'),import('../server/accounts.mjs'),import('../server/cloudflare-store.mjs'),import('../server/rooms.mjs'),import('../server/progression-catalog.mjs'),import('../server/release-economy.mjs')]);
 const release=true,c=release?releaseProgressionCatalog():stagingProgressionCatalog(),sqlite=new DatabaseSync(':memory:');
 sqlite.exec(fs.readFileSync(path.join(__dirname,'../migrations/0001_relay_records.sql'),'utf8'));
 const db={withSession(){return this;},prepare(sql){return{bind(...args){return{async first(){return sqlite.prepare(sql).get(...args)||null;}}}}}};
 let at=Date.parse('2026-12-23T16:00:00Z'),nonce=0;
 const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>at,signupLimit:100});
 const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:c,policy:release?LIVE_REWARD_POLICY:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:!release,now:()=>at,rng:max=>0,journalOptions:{seedFor:s=>seed(s.stageId||'squirrels-stash-keepers'),firstFor:()=> 'S'},matchmakerOptions:{idFor:()=>('browser-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
 const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
 const {createGoogleAuthHandler,googleOAuthConfig}=await import('../server/google-auth.mjs');const google=createGoogleAuthHandler({accountStore:cloudflareStore(db,'accounts'),providerStore:cloudflareStore(db,'google-auth'),config:googleOAuthConfig({})});
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
 const dist=path.resolve(__dirname,'../dist'),errors=[],failed=[],sent=[],evidence=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 const open=async(w=390,height=844)=>{const ctx=await browser.newContext({viewport:{width:w,height},deviceScaleFactor:1,hasTouch:w<900,isMobile:w<900,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));});const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url());});
  await p.route(origin+'/**',async route=>{const rq=route.request(),u=new URL(rq.url()),hnd=u.pathname.startsWith('/api/auth/google/')?google:handlers[u.pathname];
   if(hnd){try{at+=1600;const b=rq.postDataBuffer(),req=new Request(rq.url(),{method:rq.method(),headers:rq.headers(),...(b?{body:b}:{})});const resp=await hnd(req);let bytes=Buffer.from(await resp.arrayBuffer());const body=b?JSON.parse(b):null;
    sent.push({path:u.pathname,op:body?.op??'GET',status:resp.status,command:body?.command?.type??null});await route.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:bytes});}catch(e){errors.push('handler:'+e.message);await route.fulfill({status:500,body:'error'});}return;}
   try{const f=path.resolve(dist,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));if(!f.startsWith(dist+path.sep))throw Error('invalid');await route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});}catch(e){failed.push(u.pathname);await route.fulfill({status:404,body:'Not found'});}
  });return {ctx,p};
 };
 const SS=(p,name)=>p.screenshot({path:path.join(out,name+'.png')});
 const token=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.account.v1')).token);
 const api=(p,path,body)=>p.evaluate(async({path,body})=>{const token=JSON.parse(localStorage.getItem('relay.account.v1')).token;const r=await fetch(path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {code:r.status,...await r.json()};},{path,body});
 const profile=p=>api(p,'/api/progression');
 const go=async(p,url='/')=>{await p.goto(origin+url,{waitUntil:'domcontentloaded'});await p.waitForSelector('#battle',{timeout:60000});};
 const create=async(p,name,starter,direct=false)=>{if(direct){await p.goto(origin+'/?play=ranked');await p.waitForSelector('#play-create');}else{await go(p);await p.click('#battle');}await p.click('#play-create');await p.fill('#acct-user',name);await p.fill('#acct-pass','origin-fixture-password');await p.locator('#account-submit').focus();await p.keyboard.press('Enter');await p.waitForURL(u=>u.pathname.endsWith('/campaign/')&&(!direct||u.searchParams.get('play')==='ranked'),{timeout:90000});await p.waitForSelector('[data-pick="'+starter+'"]',{timeout:60000});assert((await profile(p)).campaign.needsStarter);await SS(p,name+'-starter');await p.click('[data-pick="'+starter+'"]');await p.click('[data-confirm]');if(direct){await p.waitForURL(u=>u.pathname==='/'&&u.searchParams.get('play')==='ranked');await p.waitForSelector('#ranked-start');await SS(p,name+'-direct-ranked');}else{await p.waitForSelector('[data-rival]');await SS(p,name+'-trail');}assert.equal((await profile(p)).campaign.needsStarter,false);};

 const proof=[];
 async function click(p,s){await p.locator(s).first().click({noWaitAfter:true});}
 async function stable(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
 const box=(p,s)=>p.locator(s).boundingBox();
 function intersects(a,b){return Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));}
 async function findMenu(p){if(!await p.locator('#menu').isVisible())throw Error('No battle menu');await click(p,'#menu');}
 const dimensions=[[390,844],[320,568],[844,390],...(process.env.RELAY_B_VIEWPORT?.split(',').includes('568')?[[568,320]]:[])].filter(([w])=>!process.env.RELAY_B_VIEWPORT||process.env.RELAY_B_VIEWPORT.split(",").includes(String(w)));
 try{
 for(const [w,hgt] of dimensions){
 const {ctx,p}=await open(w,hgt);try{
 await go(p);
 if(w>hgt&&w<900){await p.waitForFunction(()=>getComputedStyle(document.querySelector('#rotate-hint')).display!=='none'||document.documentElement.classList.contains('landscape-ok'));if(await p.locator('#rotate-continue').isVisible())await click(p,'#rotate-continue');await p.waitForSelector('#rotate-hint',{state:'hidden'});}
 // Tutorial card, precise isolation and touch target; keyboard geometry.
 await click(p,'#learn-tutorial');await p.waitForSelector('#tutorial-guide[data-phase=intro]');await SS(p,w+'-tutorial-intro');
 await click(p,'#tutorial-next');await p.waitForSelector('#tutorial-guide[data-phase=actor]');await stable(p);await SS(p,w+'-tutorial-actor');
 let a=await box(p,'#spotlight-action'),card=await box(p,'.spotlight-card');assert(a.width>=44&&a.height>=44);assert(intersects(a,card)<1);
 assert.equal(await p.locator('.spotlight-isolated>g').count(),1);assert.equal(await p.locator('.spotlight-ring').getAttribute('opacity'),'0');
 await click(p,'#spotlight-action');await p.waitForSelector('#tutorial-guide[data-phase=target]');await stable(p);await SS(p,w+'-tutorial-target');
 assert.equal(await p.locator('.spotlight-isolated>g').count(),1);assert.equal(await p.locator('.spotlight-ring').getAttribute('opacity'),'0');
 await click(p,'#spotlight-action');await p.waitForSelector('#tutorial-guide[data-phase=confirm]');await stable(p);await SS(p,w+'-tutorial-confirm');await p.locator('#tutorial-guide').evaluate(e=>e.style.visibility='hidden');await SS(p,w+'-tutorial-confirm-base');await p.locator('#tutorial-guide').evaluate(e=>e.style.visibility='');await click(p,'#spotlight-action');await p.waitForSelector('#tutorial-guide[data-phase=result]');await click(p,'#tutorial-pause');await click(p,'#exit-tutorial');await p.waitForSelector('#battle',{state:'visible'});
 // Resume actual stored guided tutorial and follow every remaining lesson
 // through via real overlay click, including paid deploy and final assault.
 await click(p,'#learn-tutorial');await click(p,'#continue-tutorial');
 const seen=[];for(let j=0;j<90;j++){
  if(await p.locator('#tutorial-done').isVisible())break;
  await p.waitForSelector('#tutorial-guide:not([hidden])',{timeout:10000});await stable(p);
  const d=await p.locator('#tutorial-guide').evaluate(e=>({phase:e.dataset.phase,step:e.dataset.step}));seen.push(d);
  assert(await p.locator('body.illustrated').count(),'tutorial should use current illustrated HUD');
  if(w<=700&&w<hgt){
    assert.equal(await p.locator('#turn-pill').isVisible(),false);assert(await p.locator('#art-north').isVisible());assert(await p.locator('#art-south').isVisible());
  }
  if(d.phase==='confirm'||d.phase==='card'||d.phase==='end'||d.phase==='order') await SS(p,w+'-tutorial-step-'+d.step+'-'+d.phase);
  let sel=['result','intro'].includes(d.phase)?'#tutorial-next':'#spotlight-action';
  const r=await box(p,sel);assert(r.width>=44&&r.height>=44,JSON.stringify({d,r}));
  if(d.phase==='confirm'||d.phase==='end'||d.phase==='order'){
   const target=d.phase==='confirm'?'#confirm':d.phase==='end'?'#end-turn':d.step==='1'||d.step==='6'||d.step==='8'?'[data-basic="jab"]':null;
   if(target){const b=await box(p,target);assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=hgt+1,JSON.stringify({d,target,b}));assert(Math.abs(b.x+b.width/2-(r.x+r.width/2))<=8&&Math.abs(b.y+b.height/2-(r.y+r.height/2))<=8,JSON.stringify({d,target,b,r}));if(w>hgt&&w<900)assert(b.y>=77&&b.y+b.height<=hgt-30,JSON.stringify({d,target,b}));}
  }
  const hit=await p.locator(sel).evaluate(el=>{const a=el.getBoundingClientRect(),t=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return el===t||el.contains(t)});assert(hit,JSON.stringify({d,sel,r}));
  await click(p,sel);await p.waitForTimeout(90);
 }
 assert(await p.locator('#tutorial-done').isVisible(),JSON.stringify(seen));assert.equal(new Set(seen.map(q=>q.step)).size,10);
 await SS(p,w+'-tutorial-complete');await click(p,'#tutorial-done');await p.waitForSelector('#battle',{state:'visible'});
 console.log('actual guided tutorial completed',w,seen.length);
 // Real custom rules radio and keyboard. Guest has only practice: other
 // choices stay disabled, arrow keys keep the one eligible choice.
 await click(p,'#quick-play');await p.waitForSelector('.rules-choice');
 const rules=p.locator('.rules-choice [role=radio]');assert.equal(await rules.count(),3);assert.equal(await rules.nth(1).getAttribute('aria-checked'),'true');assert(await rules.nth(0).isDisabled());assert(await rules.nth(2).isDisabled());
 await rules.nth(1).focus();await p.keyboard.press('ArrowRight');assert.equal(await rules.nth(1).getAttribute('aria-checked'),'true');
 await SS(p,w+'-setup');await click(p,'#start-match');await p.waitForSelector('#battle-entry',{state:'hidden',timeout:30000});await p.waitForSelector('#match-turn-note',{state:'hidden',timeout:30000});
 if(!await p.locator('[data-deploy-pick]:visible').count())await click(p,'#hand-view-toggle');
 await click(p,'[data-deploy-pick].ready:visible');await click(p,'[data-hex].available');await p.waitForSelector('#confirm',{state:'visible'});await SS(p,w+'-confirm');await click(p,'#confirm');await p.waitForFunction(()=>Object.keys(localStorage).filter(k=>k.includes('match.v7')).some(k=>JSON.parse(localStorage[k]).state.history.length===1));await SS(p,w+'-battle');
 if(w>hgt&&w<900){
  const g=await p.evaluate(()=>{const q=s=>document.querySelector(s),r=s=>q(s).getBoundingClientRect().toJSON(),hit=s=>{const e=q(s),a=e.getBoundingClientRect(),t=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return {rect:a.toJSON(),hit:t===e||e.contains(t),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}};return {field:r('.arena'),wrap:r('.board-wrap'),board:r('#board'),rail:r('.command-panel'),turn:r('#turn-pill'),round:r('#round-label'),controls:Object.fromEntries(['#undo','#menu','#help','#sound','#threat-toggle','#board-zoom'].map(s=>[s,hit(s)]))}});
  assert(g.field.width>0&&g.wrap.width<=g.field.width+1&&g.board.right<=g.rail.left+1,JSON.stringify(g));assert(g.round.left>=g.turn.left-1&&g.round.right<=g.turn.right+1&&g.round.top>=g.turn.top-1&&g.round.bottom<=g.turn.bottom+1,'round label '+JSON.stringify(g));for(const [id,c] of Object.entries(g.controls))assert(c.hit&&c.rect.x>=-1&&c.rect.right<=w+1&&c.rect.y>=-1&&c.rect.bottom<=hgt+1&&c.scrollWidth<=c.clientWidth+2,id+JSON.stringify(c));const cc=Object.values(g.controls);for(let i=0;i<cc.length;i++)for(let j=i+1;j<cc.length;j++)assert(intersects(cc[i].rect,cc[j].rect)<1,'overlap '+JSON.stringify(g.controls));
  fs.writeFileSync(path.join(out,'landscape-hud-geometry.json'),JSON.stringify(g,null,2));
 }
 // Pause heading and close remain fixed, scroll confined inside frame.
 await findMenu(p);await p.waitForSelector('.pause-sheet.has-inner-paper');await SS(p,w+'-pause-closed');
 const head0=await box(p,'.battle-pause-heading'),close0=await box(p,'.pause-sheet>.close-modal');await click(p,'.pause-options summary');await p.locator('.inner-paper-scroll').evaluate(e=>e.scrollTop=e.scrollHeight);await stable(p);await SS(p,w+'-pause-open');
 const head1=await box(p,'.battle-pause-heading'),close1=await box(p,'.pause-sheet>.close-modal'),inner=await box(p,'.pause-sheet>.inner-paper-scroll');
 assert(Math.abs(head0.y-head1.y)<60||hgt>700,'sheet may recenter but heading remains above fixed scroll container');assert(head1.y+head1.height<=inner.y+3);assert(intersects(close1,inner)<1,'close overlaps no scrollable control');
 await p.locator('.inner-paper-scroll').evaluate(e=>e.scrollTop=0);await click(p,'#review');await p.waitForSelector('#rb-next',{state:'visible'});await SS(p,w+'-replay-0');
 for(const s of ['#rb-prev','#rb-next','#rb-leave']){const r=await box(p,s);assert(r.width>=44&&r.height>=44,s+' below minimum: '+JSON.stringify(r));}
 await click(p,'#rb-next');assert.match(await p.locator('.rb-text').innerText(),/Command 1 of 1/);await SS(p,w+'-replay-1');await click(p,'#rb-leave');await findMenu(p);await click(p,'#concede');await click(p,'#confirm-concede');await p.waitForSelector('.result.outcome-loss',{timeout:30000});await SS(p,w+'-defeat');assert.match(await p.locator('.result').innerText(),/Defeat|Match conceded/);assert(await p.locator('.podium[data-podium-faction]').count());assert(await p.locator('#watch').isEnabled());assert(await p.locator('#rematch').isEnabled());assert(await p.locator('#result-home').isEnabled());await click(p,'#result-home');
 proof.push({w,hgt,spotlight:'isolated selected art',actualDeployment:true,pause:{head0,close0,head1,close1,inner},replay:'1 accepted command and 44px controls',defeat:'real concession'});
 console.log('passed viewport',w,hgt);
 }catch(e){await SS(p,w+'-error').catch(()=>{});console.log('failed viewport',w,hgt,e.message);proof.push({w,hgt,error:e.message});}finally{await ctx.close();}
 }
 assert.equal(proof.length,dimensions.length);assert(proof.every(x=>!x.error),JSON.stringify(proof.filter(x=>x.error)));assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 }finally{fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({proof,errors,failed,sent},null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
