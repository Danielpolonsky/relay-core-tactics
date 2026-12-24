// Controlled local OIDC protocol fixture. It intercepts Google's exact endpoints
// only inside these tests; production always uses Google's real HTTPS endpoints.
import test from 'node:test';import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {createGoogleAuthHandler,createGoogleAccountStore,googleOAuthConfig,verifyGoogleIdToken} from '../server/google-auth.mjs';
import {createAccountsHandler} from '../server/accounts.mjs';
const origin='https://relay-fixture.test',clientId='controlled-fixture.apps.googleusercontent.com',clientSecret='test-only-local-secret';
const config=googleOAuthConfig({GOOGLE_OAUTH_ORIGIN:origin,GOOGLE_OAUTH_CLIENT_ID:clientId,GOOGLE_OAUTH_CLIENT_SECRET:clientSecret});
const prefix='/api/auth/google',issuer='https://accounts.google.com';
function store(){const rows=new Map();return {rows,async getWithMetadata(k){const r=rows.get(k);return r?{data:structuredClone(r.data),etag:String(r.version)}:null;},async set(k,value,opts={}){const old=rows.get(k);if(opts.onlyIfNew&&old||opts.onlyIfMatch!==undefined&&String(old?.version)!==opts.onlyIfMatch)return {modified:false};const version=(old?.version||0)+1;rows.set(k,{data:JSON.parse(value),version});return {modified:true,etag:String(version)};}};}
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const wrongKey=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey;
const jwk={...publicKey.export({format:'jwk'}),kid:'fixture-rsa',alg:'RS256',use:'sig'};
const jwt=(body,header={alg:'RS256',kid:jwk.kid},key=privateKey)=>{const data=enc(header)+'.'+enc(body);return data+'.'+sign('RSA-SHA256',Buffer.from(data),key).toString('base64url');};
const cookieMap=r=>Object.fromEntries(r.headers.getSetCookie().map(x=>{const p=x.split(';')[0],i=p.indexOf('=');return [p.slice(0,i),p.slice(i+1)];}));
const cookieHeader=o=>Object.entries(o).map(([k,v])=>k+'='+v).join('; ');
const startName='__Host-RelayGoogleStart',finishName='__Host-RelayGoogleFinish';
function harness(){
 let now=Date.parse('2026-12-24T00:00:00Z'),serial=0,fetchCalls=0;
 const accountStore=store(),providerStore=store(),codes=new Map(),clock=()=>now,sec=()=>Math.floor(now/1000);
 const oauth=async(url,opts)=>{
  fetchCalls++;
  if(url==='https://www.googleapis.com/oauth2/v3/certs'){assert.equal(opts.redirect,'manual');return Response.json({keys:[jwk]},{headers:{'Cache-Control':'public, max-age=180'}});}
  assert.equal(url,'https://oauth2.googleapis.com/token');assert.equal(opts.method,'POST');assert.equal(opts.redirect,'manual');
  const form=opts.body;const c=codes.get(form.get('code'));if(!c||c.used)return Response.json({error:'invalid_grant'},{status:400});
  assert.equal(form.get('grant_type'),'authorization_code');assert.equal(form.get('client_id'),clientId);assert.equal(form.get('client_secret'),clientSecret);assert.equal(form.get('redirect_uri'),config.redirectUri);
  assert.equal(createHash('sha256').update(form.get('code_verifier')).digest('base64url'),c.challenge);c.used=true;
  const accessToken='fixture-only-access-token';
  const cbody={iss:issuer,aud:clientId,sub:c.sub,nonce:c.nonce,iat:sec(),exp:sec()+300,email:'same-user@example.test',email_verified:true,at_hash:createHash('sha256').update(accessToken).digest().subarray(0,16).toString('base64url'),...c.claims};
  return Response.json({access_token:accessToken,refresh_token:'fixture-only-never-persist',id_token:jwt(cbody,c.header||{alg:'RS256',kid:jwk.kid},c.key||privateKey)});
 };
 const handler=createGoogleAuthHandler({accountStore,providerStore,config,clock,fetcher:oauth});
 const account=createAccountsHandler(accountStore,{now:clock,signupLimit:100});
 const req=(path,{method='GET',cookies={},body,requestOrigin=origin}={})=>handler(new Request(origin+prefix+path,{method,headers:{...(method==='POST'?{Origin:requestOrigin,'Content-Type':'application/json'}:{}),Cookie:cookieHeader(cookies)},...(method==='POST'?{body:JSON.stringify(body??{})}:{})}));
 const begin=async({entry='campaign'}={})=>{const r=await req('/start',{method:'POST',body:{entry}});assert.equal(r.status,200);const u=new URL((await r.json()).url),cookies=cookieMap(r),s=u.searchParams;assert.equal(u.origin,issuer);assert.equal(s.get('response_type'),'code');assert.equal(s.get('scope'),'openid email');assert.equal(s.get('code_challenge_method'),'S256');assert.equal(s.get('access_type'),'online');assert.equal(s.get('redirect_uri'),config.redirectUri);assert(s.get('state').length===43&&s.get('nonce').length===43);assert(r.headers.getSetCookie().every(x=>x.includes('HttpOnly')&&x.includes('Secure')&&x.includes('SameSite=Lax')&&x.includes('Path=/')));return {s,cookies};};
 const code=(b,sub='fixture-subject-1',claims={},header,key)=>{const c='fixture-code-'+(++serial);codes.set(c,{sub,claims,header,key,nonce:b.s.get('nonce'),challenge:b.s.get('code_challenge')});return c;};
 const callback=(b,c,{cookies=b.cookies,state=b.s.get('state'),params=''}={})=>req('/callback?state='+encodeURIComponent(state)+'&code='+encodeURIComponent(c)+'&iss='+encodeURIComponent(issuer)+params,{cookies});
 const verified=async(sub='fixture-subject-1',options={})=>{const b=await begin({entry:options.entry}),c=code(b,sub,options.claims||{},options.header,options.key),r=await callback(b,c);assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/google-auth/');assert(!r.headers.get('location').includes(c));assert.equal(r.headers.get('cache-control'),'no-store, private');const cookies=cookieMap(r);assert(cookies[finishName]);return {cookies,r,b,c};};
 const signup=async username=>account(new Request(origin+'/api/accounts',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({op:'signup',username,password:'test-only-password'})}));
 const complete=(v,username,requestOrigin=origin)=>req('/complete',{method:'POST',cookies:v.cookies,body:username===undefined?{}:{username},requestOrigin});
 return {clock,advance:ms=>now+=ms,accountStore,providerStore,req,begin,code,callback,verified,complete,signup,account,fetchCalls:()=>fetchCalls,oauth};
}
test('configuration fail closed; no secrets returned and exact configured origin',async()=>{
 assert.equal(googleOAuthConfig({}),null);assert.equal(googleOAuthConfig({GOOGLE_OAUTH_ORIGIN:'https://foo/path',GOOGLE_OAUTH_CLIENT_ID:clientId,GOOGLE_OAUTH_CLIENT_SECRET:clientSecret}),null);
 const h=harness(),r=await h.req('/status');assert.deepEqual(await r.json(),{available:true});
 const disabled=createGoogleAuthHandler({accountStore:store(),providerStore:store(),config:null});assert.deepEqual(await(await disabled(new Request(origin+prefix+'/status'))).json(),{available:false});
 assert.equal((await disabled(new Request(origin+prefix+'/start',{method:'POST'}))).status,503);
 assert.equal((await h.req('/start',{method:'POST',body:{},requestOrigin:'https://attacker.test'})).status,403);
});
test('good OIDC completion creates one username, existing Relay auth/save/logout work, no email/access/refresh stored',async()=>{
 const h=harness(),v=await h.verified('subject-one',{entry:'ranked'});
 const s=await h.req('/complete',{cookies:v.cookies});assert.deepEqual(await s.json(),{needsUsername:true,entry:'ranked'});
 const r=await h.complete(v,'PlayerOne');assert.equal(r.status,200);const j=await r.json();assert.equal(j.profile.username,'PlayerOne');assert.equal(j.profile.displayName,'PlayerOne');assert.equal(j.profile.googleOnly,true);assert.match(j.token,/^playerone\.[a-f0-9]{64}$/);assert.equal(j.entry,'ranked');
 assert(!JSON.stringify([...h.providerStore.rows,...h.accountStore.rows]).includes('same-user@example.test'));assert(!JSON.stringify([...h.providerStore.rows,...h.accountStore.rows]).includes('fixture-only-access-token'));assert(!JSON.stringify([...h.providerStore.rows,...h.accountStore.rows]).includes('fixture-only-never-persist'));assert(!JSON.stringify([...h.providerStore.rows,...h.accountStore.rows]).includes(j.token));
 const profile=await h.account(new Request(origin+'/api/accounts',{headers:{Authorization:'Bearer '+j.token}}));assert.equal(profile.status,200);assert.equal((await profile.json()).username,'PlayerOne');
 const save=await h.account(new Request(origin+'/api/accounts',{method:'POST',headers:{Authorization:'Bearer '+j.token,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({op:'save',revision:1,displayName:'Changed locally'})}));assert.equal(save.status,200);
 assert.equal((await h.complete(v,'OtherName')).status,401); // completion one-use
 const again=await h.verified('subject-one'),existing=await h.req('/complete',{cookies:again.cookies});assert.equal((await existing.json()).needsUsername,false);
 const signed=await(await h.complete(again,undefined)).json();assert.equal(signed.profile.username,'PlayerOne');assert.equal(signed.profile.revision,2);assert.notEqual(signed.token,j.token);
 const logout=await h.account(new Request(origin+'/api/accounts',{method:'POST',headers:{Authorization:'Bearer '+signed.token,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({op:'logout'})}));assert.equal(logout.status,200);
 assert.equal((await h.account(new Request(origin+'/api/accounts',{headers:{Authorization:'Bearer '+signed.token}}))).status,401);
});
test('existing password username never auto-linked; two different Google subjects may have the same email',async()=>{
 const h=harness();assert.equal((await h.signup('Taken')).status,201);
 const v=await h.verified('subject-a');assert.equal((await h.complete(v,'taken')).status,409);
 const newA=await h.complete(v,'Alpha');assert.equal(newA.status,200);assert.equal((await newA.json()).profile.username,'Alpha');
 const second=await h.verified('subject-b');assert.equal((await h.complete(second,'Alpha')).status,409);
 const newB=await h.complete(second,'Beta');assert.equal(newB.status,200);assert.equal((await newB.json()).profile.username,'Beta');
 assert(!h.accountStore.rows.get('users/taken').data.googleSubjectHash);
 assert.notEqual(h.accountStore.rows.get('users/alpha').data.googleSubjectHash,h.accountStore.rows.get('users/beta').data.googleSubjectHash);
});
test('browser state binding blocks wrong state, absent/wrong/duplicate cookie, replay, callback expiration, cross-origin completion',async()=>{
 const h=harness(),b=await h.begin(),c=h.code(b);
 for(const opt of [{state:'x'.repeat(43)},{cookies:{}},{cookies:{[startName]:b.cookies[startName].split('.')[0]+'.'+'x'.repeat(43)}}]){
  const r=await h.callback(b,c,opt);assert.equal(r.headers.get('location'),'/google-auth/?result=failed');assert(!cookieMap(r)[finishName]);
 }
 const before=h.fetchCalls(),r=await h.callback(b,c);assert.equal(r.headers.get('location'),'/google-auth/');assert(h.fetchCalls()>before);
 const replay=await h.callback(b,c);assert.equal(replay.headers.get('location'),'/google-auth/?result=failed');
 assert.equal((await h.complete({cookies:cookieMap(r)},'NewPlayer','https://attacker.test')).status,403);
 assert.equal(h.accountStore.rows.size,0);
 const expired=await h.begin(),expiredCode=h.code(expired);h.advance(11*60_000);
 assert.equal((await h.callback(expired,expiredCode)).headers.get('location'),'/google-auth/?result=failed');
});
test('wrong signed nonce/audience/issuer/expiry/iat/azp, tampered signature and unsafe JWT headers fail closed',async()=>{
 const h=harness();
 const cases=[
  {claims:{nonce:'other'}},{claims:{aud:'other.apps.googleusercontent.com'}},{claims:{iss:'https://attacker.test'}},{claims:{exp:0}},{claims:{iat:0}},
  {claims:{aud:[clientId,'other'],azp:'other'}},{claims:{aud:[clientId,'other']}},{claims:{at_hash:'wrong'}},{claims:{sub:''}},
  {key:wrongKey},{header:{alg:'HS256',kid:jwk.kid}},{header:{alg:'RS256',kid:jwk.kid,jku:'https://attacker.test/jwks'}},{header:{alg:'RS256',kid:'unknown'}}
 ];
 for(const [i,x] of cases.entries()){
  const b=await h.begin(),code=h.code(b,'subject-'+i,x.claims||{},x.header,x.key),r=await h.callback(b,code);
  assert.equal(r.headers.get('location'),'/google-auth/?result=failed');assert(!cookieMap(r)[finishName],String(i));
 }
 assert.equal(h.accountStore.rows.size,0);
});
test('concurrent same subject resolves one Relay username; same completion cannot issue two sessions',async()=>{
 const h=harness(),a=await h.verified('same-sub'),b=await h.verified('same-sub');
 const result=await Promise.all([h.complete(a,'ConcurrentOne'),h.complete(b,'ConcurrentTwo')]);
 const profiles=await Promise.all(result.filter(x=>x.status===200).map(x=>x.json()));assert(profiles.length>=1);
 assert.equal(new Set(profiles.map(x=>x.profile.username.toLowerCase())).size,1);
 assert.equal([...h.accountStore.rows.keys()].filter(k=>k.startsWith('users/')).length,1);
 const c=await h.verified('third-sub'),race=await Promise.all([h.complete(c,'ThirdUser'),h.complete(c,'ThirdUser')]);
 assert.equal(race.filter(x=>x.status===200).length,1);
});
test('subject reservation collision or interrupted provisioning is recoverable without ever linking a password account',async()=>{
 const h=harness(),s='a'.repeat(64),mapping=createGoogleAccountStore(h.accountStore,h.providerStore,{clock:h.clock});
 await h.signup('TakenAfterReserve');await h.providerStore.set('subjects/'+s,JSON.stringify({phase:'reserved',username:'TakenAfterReserve',createdAt:h.clock()}),{onlyIfNew:true});
 assert.deepEqual(await mapping.status(s),{needsUsername:true,username:null});
 const created=await mapping.login(s,'FreshName');assert.equal(created.profile.username,'FreshName');assert(!h.accountStore.rows.get('users/takenafterreserve').data.googleSubjectHash);
 const other='b'.repeat(64);
 await h.providerStore.set('subjects/'+other,JSON.stringify({phase:'reserved',username:'Interrupted',createdAt:h.clock()}),{onlyIfNew:true});
 const status=await mapping.status(other);assert.equal(status.username,'Interrupted');assert.equal(status.needsUsername,false);
 const recovered=await mapping.login(other,status.username);assert.equal(recovered.profile.username,'Interrupted');
 assert.equal(h.providerStore.rows.get('subjects/'+other).data.phase,'ready');
});
test('cancelled Google OAuth redirects to safe status and never exchanges code; arbitrary return URLs are not accepted',async()=>{
 const h=harness(),b=await h.begin(),before=h.fetchCalls();
 const r=await h.req('/callback?state='+b.s.get('state')+'&error=access_denied&error_description=untrusted',{cookies:b.cookies});
 assert.equal(r.headers.get('location'),'/google-auth/?result=cancelled');assert.equal(h.fetchCalls(),before);
 assert.equal((await h.req('/start',{method:'POST',body:{returnUrl:'https://evil.test'}})).status,400);
 const bad=await h.req('/start',{method:'POST',body:{entry:'https://evil.test'}}),u=new URL((await bad.json()).url);assert.equal(u.searchParams.get('redirect_uri'),config.redirectUri);
});
test('real Cloudflare route reports unconfigured and serves the completion page no-store with frame protection',async()=>{
 const {default:worker}=await import('../server/cloudflare-worker.mjs');
 const env={RELAY_DB:{withSession:()=>({})},ASSETS:{fetch:async()=>new Response('<html>completion</html>',{headers:{'Content-Type':'text/html','Cache-Control':'public,max-age=3600'}})}};
 const status=await worker.fetch(new Request(origin+prefix+'/status'),env);assert.deepEqual(await status.json(),{available:false});
 const page=await worker.fetch(new Request(origin+'/google-auth/?result=cancelled'),env);assert.equal(page.headers.get('cache-control'),'no-store, private');assert.equal(page.headers.get('x-frame-options'),'DENY');assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
 assert.equal((await worker.fetch(new Request(origin+prefix+'/start',{method:'POST'}),env)).status,503);
});
test('expired completion and excessive sign-in starts fail closed; no stale provider state can create an account',async()=>{
 const h=harness(),v=await h.verified('expiry-sub');h.advance(11*60_000);
 assert.equal((await h.complete(v,'ExpiredUser')).status,401);
 for(let i=1;i<30;i++){const r=await h.req('/start',{method:'POST',body:{}});assert.equal(r.status,200);}
 assert.equal((await h.req('/start',{method:'POST',body:{}})).status,429);assert.equal(h.accountStore.rows.size,0);
});
