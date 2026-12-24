// End-to-end local browser transaction with a controlled, signed OIDC fixture;
// actual app account screen, callback page, cookie round-trip, account records,
// account-progression routes and campaign. Never points at a real Google account.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const out=path.resolve(process.env.GOOGLE_QA_OUT||'../google-auth-evidence');fs.mkdirSync(out,{recursive:true});
const root=process.cwd(),dist=path.join(root,'dist');
const clientId='local-browser-fixture.apps.googleusercontent.com',clientSecret='fixture-only';
const issuer='https://accounts.google.com',codes=new Map(),key=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
const publicJwk={...key.publicKey.export({format:'jwk'}),kid:'browser-fixture',alg:'RS256',use:'sig'};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const signed=claims=>{const data=enc({alg:'RS256',kid:publicJwk.kid})+'.'+enc(claims);return data+'.'+crypto.sign('RSA-SHA256',Buffer.from(data),key.privateKey).toString('base64url');};
const store=()=>{const rows=new Map();return {rows,async getWithMetadata(k){const r=rows.get(k);return r?{data:structuredClone(r.data),etag:String(r.version)}:null;},async set(k,value,opts={}){const old=rows.get(k);if(opts.onlyIfNew&&old||opts.onlyIfMatch!==undefined&&String(old?.version)!==opts.onlyIfMatch)return {modified:false};const version=(old?.version||0)+1;rows.set(k,{data:JSON.parse(value),version});return {modified:true,etag:String(version)};}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.bin':'application/octet-stream'};
(async()=>{
 const [{createGoogleAuthHandler,googleOAuthConfig},{createAccountsHandler},{createProgressionAuthority},{releaseProgressionCatalog}]=await Promise.all([import(path.join(root,'server/google-auth.mjs')),import(path.join(root,'server/accounts.mjs')),import(path.join(root,'server/progression-authority.mjs')),import(path.join(root,'server/progression-catalog.mjs'))]);
 const accountStore=store(),providerStore=store(),progressionStore=store(),accounts=createAccountsHandler(accountStore,{signupLimit:1000});
 const authority=createProgressionAuthority({store:progressionStore,accountsHandler:accounts,catalog:releaseProgressionCatalog()});
 let google,base,available=true,exchangeCalls=0;
 const fetcher=async(url,opts)=>{
   if(url==='https://www.googleapis.com/oauth2/v3/certs')return Response.json({keys:[publicJwk]},{headers:{'Cache-Control':'public, max-age=120'}});
   assert.equal(url,'https://oauth2.googleapis.com/token');const f=opts.body,c=codes.get(f.get('code'));assert(c&&!c.used);c.used=true;exchangeCalls++;
   assert.equal(f.get('client_id'),clientId);assert.equal(f.get('client_secret'),clientSecret);assert.equal(f.get('redirect_uri'),base+'/api/auth/google/callback');
   assert.equal(crypto.createHash('sha256').update(f.get('code_verifier')).digest('base64url'),c.challenge);
   return Response.json({id_token:signed({iss:issuer,aud:clientId,sub:c.subject,nonce:c.nonce,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+300,email:'fixture@example.test',email_verified:true}),access_token:'fixture-discard'});
 };
 // Read exact public baseline app, apply only the intended overlapping UI hook
 // in this local harness if the integration agent's hook is not yet present.
 let app=fs.readFileSync(path.join(dist,'app.js'),'utf8');
 if(!app.includes('wireGoogleAccount(')){
   app="import {wireGoogleAccount} from './google-account.js';\n"+app;
   const anchor='<button id="account-submit" class="primary" type="submit">\${create?\'Create account\':\'Sign in\'}</button></form>';
   assert(app.includes(anchor));app=app.replace('<form id="account-form" class="account-form" novalidate>', '<button type="button" id="acct-google" hidden>Continue with Google</button><form id="account-form" class="account-form" novalidate>');
   app=app.replace('function wireAccount(){',"function wireAccount(){\n wireGoogleAccount($('#acct-google'),{entry:new URLSearchParams(location.search).get('play')==='ranked'?'ranked':new URLSearchParams(location.search).get('entry')==='campaign'?'campaign':'default',onError:m=>{const e=$('#account-error');if(e){e.textContent=m;e.hidden=false;}}});");
 }
 const server=http.createServer(async(req,res)=>{try{
   const u=new URL(req.url,base),p=u.pathname;let handler=p.startsWith('/api/auth/google/')?google:p==='/api/accounts'||p==='/.netlify/functions/relay-accounts'?accounts:['/api/progression','/api/chests','/api/ranked'].includes(p)?authority.handler:null;
   if(handler){let chunks=[];for await(const c of req)chunks.push(c);const request=new Request(base+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});const result=p==='/api/auth/google/status'&&!available?Response.json({available:false}):await handler(request);const headers=Object.fromEntries(result.headers);const cookies=result.headers.getSetCookie();if(cookies.length)headers['set-cookie']=cookies;res.writeHead(result.status,headers);res.end(await result.text());return;}
   let file=path.join(dist,p.endsWith('/')?p+'index.html':p);if(!file.startsWith(dist))throw Error('bad file');const bytes=p==='/app.js'?Buffer.from(app):fs.readFileSync(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);
 }catch(e){res.writeHead(404).end();}});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));base='http://127.0.0.1:'+server.address().port;
 google=createGoogleAuthHandler({accountStore,providerStore,fetcher,config:googleOAuthConfig({GOOGLE_OAUTH_ORIGIN:base,GOOGLE_OAUTH_CLIENT_ID:clientId,GOOGLE_OAUTH_CLIENT_SECRET:clientSecret})});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});let errors=[],proof=[];
 const gone=async(w,h,subject,mode='new',playerName='BrowserPlayer')=>{
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://accounts.google.com/o/oauth2/v2/auth?**',async r=>{
   const u=new URL(r.request().url()),s=u.searchParams;assert.equal(s.get('client_id'),clientId);assert.equal(s.get('scope'),'openid email');assert.equal(s.get('code_challenge_method'),'S256');
   const code='local-code-'+crypto.randomUUID();codes.set(code,{challenge:s.get('code_challenge'),nonce:s.get('nonce'),subject});const callback=s.get('redirect_uri')+'?state='+encodeURIComponent(s.get('state'))+'&code='+encodeURIComponent(code)+'&iss='+encodeURIComponent(issuer);
   await r.fulfill({contentType:'text/html',body:'<h1>Controlled test provider (not real Google)</h1><a id="choose" href="'+esc(callback)+'">Choose test identity</a>'});
  });
  const shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(out,mode+'-'+w+'x'+h+'-'+name+'.png')});};
  await p.goto(base+'/?tab=account');await p.waitForSelector('#first-tutorial-skip,#acct-google');if(await p.locator('#first-tutorial-skip').isVisible())await p.click('#first-tutorial-skip');await p.waitForSelector('#acct-google');await p.waitForFunction(()=>document.querySelector('#acct-google')?.textContent.includes('Continue with Google'));
  await shot('account');
  await p.click('#acct-google');await p.waitForURL('https://accounts.google.com/**');await p.click('#choose');
  if(mode==='new'){
   await p.waitForURL('**/google-auth/');await p.waitForSelector('[data-google-form]:visible');await shot('username');assert.equal(await p.locator('#google-username').inputValue(),'');assert.equal(await p.locator('input').count(),1);
   await p.fill('#google-username',playerName);await p.click('[data-google-submit]');
   await p.waitForURL(u=>u.pathname.endsWith('/campaign/'),{timeout:60000});await p.waitForSelector('[data-pick]');
   const profile=await p.evaluate(async()=>{const s=JSON.parse(localStorage.getItem('relay.account.v1'));return await(await fetch('/api/accounts',{headers:{Authorization:'Bearer '+s.token}})).json();});assert.equal(profile.username,playerName);await shot('campaign');
   await p.click('[data-pick="0"]');await p.click('[data-confirm]');await p.waitForSelector('[data-rival]');await shot('starter-selected');
   const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.account.v1')));proof.push({mode,w,h,username:s.username,bearerInExistingAccountService:true,starterSelected:true});
  }else{
   await p.waitForURL(u=>!u.pathname.endsWith('/google-auth/')&&u.origin===base,{timeout:60000});await p.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.account.v1')||'null')?.username==='BrowserPlayer');await p.goto(base+'/?tab=account');await p.waitForSelector('#sign-out');await shot('returning');proof.push({mode,w,h,username:'BrowserPlayer',existingAccount:true});
  }
  assert.equal((await ctx.cookies()).filter(c=>c.name.includes('RelayGoogle')).length,0);
  await ctx.close();
 };
 try{
  const c=await browser.newContext({viewport:{width:320,height:568},serviceWorkers:'block'}),p=await c.newPage();available=false;p.on('pageerror',e=>console.error('unconfigured pageerror',e.message));p.on('response',r=>{if(r.status()>=400)console.error('unconfigured bad',r.status(),r.url());});await p.goto(base+'/?tab=account');await p.waitForSelector('#first-tutorial-skip,#acct-google');if(await p.locator('#first-tutorial-skip').isVisible())await p.click('#first-tutorial-skip');try{await p.waitForFunction(()=>document.querySelector('#acct-google')?.textContent.includes('unavailable'),{},{timeout:20000});}catch(e){console.error('actual DOM',await p.locator('body').innerText());await p.screenshot({path:path.join(out,'debug-account.png')});throw e;}assert(await p.locator('#acct-google').isDisabled());await p.screenshot({path:path.join(out,'unconfigured.png')});await c.close();available=true;
  await gone(390,844,'fixed-browser-subject');await gone(320,568,'fixed-browser-subject','returning');await gone(320,568,'compact-browser-subject','new','CompactPlayer');
  assert.deepEqual(errors,[]);assert.equal(exchangeCalls,3);assert.equal([...accountStore.rows.keys()].filter(k=>k.startsWith('users/')).length,2);
  fs.writeFileSync(path.join(out,'browser-proof.json'),JSON.stringify({proof,errors,exchangeCalls,fixture:'controlled signed provider, not live Google'},null,2));console.log('PASS controlled Google redirect/signup/returning account browser and real Campaign integration',proof);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
