// Google OIDC authorization code flow, with PKCE and one-time server receipts.
// No provider credential or user identity supplied by browser JSON is trusted.
// Google reference: https://developers.google.com/identity/openid-connect/reference
// and https://developers.google.com/identity/protocols/oauth2/web-server
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {validUsername} from './accounts.mjs';
const AUTHORIZE='https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN='https://oauth2.googleapis.com/token';
const JWKS='https://www.googleapis.com/oauth2/v3/certs';
const PREFIX='/api/auth/google';
const CALLBACK=PREFIX+'/callback';
const TX_TTL=10*60_000,FINISH_TTL=10*60_000,WORK_LEASE=30_000;
const SESSION_TTL=180*24*60*60*1000,MAX_SESSIONS=10;
const randomToken=(random=randomBytes)=>random(32).toString('base64url');
const hash=value=>createHash('sha256').update(value).digest('hex');
const digest64=value=>createHash('sha256').update(value).digest('base64url');
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const validHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const need=(v,status,m)=>{if(!v)fail(status,m);};
const nowSeconds=ms=>Math.floor(ms/1000);
const knownOrigin=raw=>{
 try{const u=new URL(raw);return raw===u.origin&&(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))?u.origin:null;}catch{return null;}
};
export function googleOAuthConfig(env={}){
 const clientId=env.GOOGLE_OAUTH_CLIENT_ID,clientSecret=env.GOOGLE_OAUTH_CLIENT_SECRET,origin=knownOrigin(env.GOOGLE_OAUTH_ORIGIN);
 if(typeof clientId!=='string'||! /^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId)||typeof clientSecret!=='string'||!clientSecret.length||!origin)return null;
 return Object.freeze({clientId,clientSecret,origin,redirectUri:origin+CALLBACK,secure:origin.startsWith('https://')});
}
const cookieNames=secure=>secure?['__Host-RelayGoogleStart','__Host-RelayGoogleFinish']:['RelayGoogleStartDev','RelayGoogleFinishDev'];
const cookie=(name,value,secure,maxAge)=>name+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(secure?'; Secure':'');
function readCookie(request,name){
 const values=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(v=>v.startsWith(name+'=')).map(v=>v.slice(name.length+1));
 return values.length===1?values[0]:null;
}
const secureHeaders=()=>new Headers({'Cache-Control':'no-store, private','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'});
function response(body,status=200,cookies=[]){const h=secureHeaders();h.set('Content-Type','application/json');for(const c of cookies)h.append('Set-Cookie',c);return new Response(JSON.stringify(body),{status,headers:h});}
function redirect(path,cookies=[]){const h=secureHeaders();h.set('Location',path);for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:303,headers:h});}
const load=(store,key)=>store.getWithMetadata(key,{type:'json'});
const write=(store,key,value,etag)=>store.set(key,JSON.stringify(value),etag===null?{onlyIfNew:true}:{onlyIfMatch:etag});
const entryOf=value=>['ranked','campaign'].includes(value)?value:'default';
function requireOrigin(req,config){
 need(req.headers.get('origin')===config.origin,403,'Open Relay on its own website and retry.');
 const site=req.headers.get('sec-fetch-site');need(!site||site==='same-origin',403,'Open Relay on its own website and retry.');
}
async function jsonBody(req){
 need(/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''),415,'JSON required.');
 const raw=await req.text();need(raw.length<=2048,413,'Request too large.');
 let parsed;try{parsed=JSON.parse(raw);}catch{fail(400,'Invalid request.');}need(plain(parsed),400,'Invalid request.');return parsed;
}
function decodePart(part){
 need(typeof part==='string'&&part.length>0&&/^[A-Za-z0-9_-]+$/.test(part),401,'Invalid Google identity.');
 const buf=Buffer.from(part,'base64url');need(buf.toString('base64url')===part,401,'Invalid Google identity.');return buf;
}
function parsePart(part){try{const obj=JSON.parse(decodePart(part).toString('utf8'));need(plain(obj),401,'Invalid Google identity.');return obj;}catch{fail(401,'Invalid Google identity.');}}
function tokenClaimHash(value){return createHash('sha256').update(value).digest().subarray(0,16).toString('base64url');}
// The provider and JWKS URL are hard-coded, not derived from untrusted token
// header jku/x5u/issuer. Google publicly advertises RS256 and S256 PKCE.
const jwksCache=new WeakMap();
async function googleKeys(fetcher,clock,force=false){
 const old=jwksCache.get(fetcher);if(!force&&old&&old.expiresAt>clock())return old.keys;
 // Cloudflare's fetch_redirect_error compatibility flag is not enabled on every deployment.
 // Manual redirects plus the explicit status check below fail closed without following a Location.
 const r=await fetcher(JWKS,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(10_000),headers:{Accept:'application/json'}});
 need(r.ok&&!r.redirected,503,'Google sign-in temporarily unavailable.');
 const j=await r.json();need(plain(j)&&Array.isArray(j.keys)&&j.keys.length>0&&j.keys.length<=30,503,'Google sign-in temporarily unavailable.');
 const seconds=Math.min(86400,Math.max(0,Number(/(?:^|,|\s)max-age=(\d+)/i.exec(r.headers.get('cache-control')||'')?.[1]||0)));
 if(seconds)jwksCache.set(fetcher,{keys:j.keys,expiresAt:clock()+seconds*1000});return j.keys;
}
export async function verifyGoogleIdToken(idToken,{clientId,nonce,startedAt,accessToken,authorizationCode,fetcher=fetch,clock=()=>Date.now()}){
 need(typeof idToken==='string'&&idToken.length<=20_000,401,'Invalid Google identity.');
 const parts=idToken.split('.');need(parts.length===3,401,'Invalid Google identity.');
 const header=parsePart(parts[0]),body=parsePart(parts[1]);
 need(header.alg==='RS256'&&typeof header.kid==='string'&&header.kid.length<=128&&!Object.hasOwn(header,'jku')&&!Object.hasOwn(header,'x5u')&&!Object.hasOwn(header,'crit'),401,'Invalid Google identity.');
 const select=keys=>keys.find(k=>plain(k)&&k.kid===header.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
 let key=select(await googleKeys(fetcher,clock));if(!key)key=select(await googleKeys(fetcher,clock,true));
 need(key,401,'Invalid Google identity.');
 let ok=false;try{const imported=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',imported,decodePart(parts[2]),Buffer.from(parts[0]+'.'+parts[1]));}catch{}
 need(ok,401,'Invalid Google identity.');
 const sec=nowSeconds(clock()),aud=Array.isArray(body.aud)?body.aud:[body.aud];
 need(['https://accounts.google.com','accounts.google.com'].includes(body.iss)&&aud.includes(clientId)&&aud.every(x=>typeof x==='string')&&(aud.length===1||body.azp===clientId)&&(!body.azp||body.azp===clientId),401,'Invalid Google identity.');
 need(Number.isSafeInteger(body.exp)&&body.exp>sec&&Number.isSafeInteger(body.iat)&&body.iat<=sec+60&&body.iat>=nowSeconds(startedAt)-60&&body.exp>body.iat,401,'Expired or invalid Google identity.');
 if(body.nbf!==undefined)need(Number.isSafeInteger(body.nbf)&&body.nbf<=sec+60,401,'Invalid Google identity.');
 need(equal(body.nonce,nonce)&&typeof body.sub==='string'&&/^[\x21-\x7e]{1,255}$/.test(body.sub),401,'Invalid Google identity.');
 if(body.at_hash!==undefined)need(typeof accessToken==='string'&&equal(body.at_hash,tokenClaimHash(accessToken)),401,'Invalid Google identity.');
 if(body.c_hash!==undefined)need(typeof authorizationCode==='string'&&equal(body.c_hash,tokenClaimHash(authorizationCode)),401,'Invalid Google identity.');
 // The login only uses the immutable subject. Email/profile/access/refresh tokens
 // are never saved or used to locate/link a Relay account.
 return Object.freeze({subjectHash:hash('google:accounts.google.com:'+body.sub)});
}
async function exchange(config,tx,code,fetcher,clock){
 const body=new URLSearchParams({code,client_id:config.clientId,client_secret:config.clientSecret,redirect_uri:config.redirectUri,grant_type:'authorization_code',code_verifier:tx.verifier});
 const r=await fetcher(TOKEN,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(10_000),headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},body});
 need(r.ok&&!r.redirected,401,'Google sign-in could not be verified. Try again.');
 const j=await r.json();need(plain(j)&&typeof j.id_token==='string',401,'Google sign-in could not be verified. Try again.');
 return verifyGoogleIdToken(j.id_token,{clientId:config.clientId,nonce:tx.nonce,startedAt:tx.createdAt,accessToken:j.access_token,authorizationCode:code,fetcher,clock});
}
// Account subject mapping and username records use independent CAS keys. A
// reserved subject row can be safely resumed after a crash; it never points to
// an existing password account and is only finalized after marker verification.
const userKey=u=>'users/'+u.toLowerCase();
const subjectKey=s=>'subjects/'+s;
const profileOf=u=>({username:u.username,displayName:u.displayName,decks:u.profile.decks,activeDeck:u.profile.activeDeck,revision:u.revision,createdAt:u.createdAt,googleOnly:true});
export function createGoogleAccountStore(accountStore,providerStore,{clock=()=>Date.now(),random=randomBytes}={}){
 const getUser=u=>load(accountStore,userKey(u));
 async function mapping(subjectHash){
  need(validHash(subjectHash),401,'Invalid Google identity.');
  for(let i=0;i<8;i++){
   const e=await load(providerStore,subjectKey(subjectHash));if(!e||e.data.phase==='available')return null;
   const m=e.data;need(plain(m)&&['reserved','ready'].includes(m.phase)&&validUsername(m.username),503,'Google account mapping unavailable.');
   const found=await getUser(m.username);
   if(found?.data.googleSubjectHash===subjectHash)return {map:e,user:found,username:m.username};
   if(m.phase==='ready')fail(503,'Google account mapping unavailable. Contact Relay support.');
   if(found){ // A password/new other-provider signup won the username CAS, never adopt it.
    if((await write(providerStore,subjectKey(subjectHash),{phase:'available'},e.etag)).modified)continue;
   }else return {map:e,user:null,username:m.username};
  }
  fail(409,'Account changes are busy. Retry.');
 }
 async function status(subjectHash){const m=await mapping(subjectHash);return {needsUsername:!m,username:m?.username??null};}
 async function reserve(subjectHash,requested){
  for(let i=0;i<12;i++){
   let m=await mapping(subjectHash);
   if(!m){
    need(validUsername(requested),400,'Choose a username: 3–20 letters, numbers, - or _.');
    need(!(await getUser(requested)),409,'That username is taken. Try another.');
    const prior=await load(providerStore,subjectKey(subjectHash));
    if(prior&&prior.data.phase!=='available')continue;
    const row={phase:'reserved',username:requested,createdAt:clock()};
    if(!(await write(providerStore,subjectKey(subjectHash),row,prior?.etag??null)).modified)continue;
    m=await mapping(subjectHash);if(!m)continue;
   }
   if(!m.user){
    const t=clock(),u={username:m.username,displayName:m.username,googleSubjectHash:subjectHash,createdAt:t,failed:{count:0,until:0},sessions:[],revision:1,profile:{decks:[],activeDeck:{assault:null,heist:null},updatedAt:t}};
    // Account marker must be created with onlyIfNew. Existing usernames are
    // NEVER linked by email, requested username, or any provider display field.
    await write(accountStore,userKey(m.username),u,null);m=await mapping(subjectHash);
    if(!m||!m.user)continue;
   }
   if(m.map.data.phase==='reserved'){
    const done=await write(providerStore,subjectKey(subjectHash),{phase:'ready',username:m.username,createdAt:m.map.data.createdAt},m.map.etag);
    if(!done.modified)continue;
   }
   return m.username;
  }
  fail(409,'Account changes are busy. Retry.');
 }
 async function login(subjectHash,requested){
  const username=await reserve(subjectHash,requested);
  for(let i=0;i<10;i++){
   const e=await getUser(username);need(e?.data.googleSubjectHash===subjectHash,503,'Google account mapping unavailable.');
   const u=e.data,t=clock(),secret=random(32).toString('hex');
   u.sessions=[...(u.sessions||[]).filter(s=>s.expiresAt>t),{hash:hash(secret),createdAt:t,expiresAt:t+SESSION_TTL}].slice(-MAX_SESSIONS);
   if((await write(accountStore,userKey(username),u,e.etag)).modified)return {token:username.toLowerCase()+'.'+secret,profile:profileOf(u)};
  }
  fail(409,'Account changes are busy. Retry.');
 }
 return Object.freeze({status,login});
}
async function throttle(store,request,clock){
 const hour=Math.floor(clock()/3600000),ip=request.headers.get('x-nf-client-connection-ip')||'unknown',k='rates/'+hash(ip+':'+hour);
 for(let i=0;i<5;i++){
  const old=await load(store,k),n=old?.data?.count||0;need(n<30,429,'Too many Google sign-in attempts. Try again later.');
  if((await write(store,k,{count:n+1,expiresAt:(hour+2)*3600000},old?.etag??null)).modified)return;
 }
 fail(429,'Too many sign-in attempts. Try again.');
}
export function createGoogleAuthHandler({accountStore,providerStore,config,clock=()=>Date.now(),random=randomBytes,fetcher=fetch,reportCallbackFailure=null}){
 const accounts=createGoogleAccountStore(accountStore,providerStore,{clock,random});
 const names=cookieNames(config?.secure??true),clearStart=()=>cookie(names[0],'',config?.secure??true,0),clearFinish=()=>cookie(names[1],'',config?.secure??true,0);
 const safePage=result=>'/google-auth/'+(result?'?result='+result:'');
 async function callback(req,url){
  let matched=false,stage='state-cookie';
  try{
   const state=url.searchParams.get('state'),c=readCookie(req,names[0]),pair=c?.split('.')||[];
   need(url.searchParams.getAll('state').length===1&&tokenPattern.test(state||'')&&pair.length===2&&equal(pair[0],state)&&tokenPattern.test(pair[1]),400,'Invalid or expired Google sign-in.');
   stage='tx-lookup';const key='transactions/'+hash(state),e=await load(providerStore,key),tx=e?.data;
   need(tx?.phase==='pending'&&tx.expiresAt>clock()&&equal(tx.browserHash,hash(pair[1])),400,'Invalid or expired Google sign-in.');
   stage='transaction-claim'; // Consume before exchange. No duplicate callback can reuse the code/verifier.
   need((await write(providerStore,key,{phase:'used',expiresAt:tx.expiresAt},e.etag)).modified,400,'Invalid or expired Google sign-in.');matched=true;
   if(url.searchParams.has('error'))return redirect(safePage('cancelled'),[clearStart(),clearFinish()]);
   stage='callback-code';const code=url.searchParams.get('code'),iss=url.searchParams.get('iss');
   need(url.searchParams.getAll('code').length===1&&typeof code==='string'&&code.length>0&&code.length<=2048&&(!iss||iss==='https://accounts.google.com'),400,'Invalid Google sign-in.');
   stage='provider-exchange';const identity=await exchange(config,tx,code,fetcher,clock),finish=randomToken(random),t=clock();
   stage='completion-write';need((await write(providerStore,'completions/'+hash(finish),{phase:'pending',subjectHash:identity.subjectHash,entry:tx.entry,expiresAt:t+FINISH_TTL},null)).modified,503,'Could not finish Google sign-in.');
   return redirect(safePage(),[clearStart(),cookie(names[1],finish,config.secure,FINISH_TTL/1000)]);
  }catch{try{reportCallbackFailure?.(stage);}catch{}return redirect(safePage('failed'),matched?[clearStart(),clearFinish()]:[]);}
 }
 async function finish(req){
  const raw=readCookie(req,names[1]);
  need(tokenPattern.test(raw||''),401,'Start Google sign-in again.');
  const key='completions/'+hash(raw),e=await load(providerStore,key),v=e?.data;
  need(v&&v.expiresAt>clock()&&validHash(v.subjectHash)&&['pending','working'].includes(v.phase),401,'Start Google sign-in again.');
  if(req.method==='GET'){
   need(v.phase==='pending'||v.leaseExpiresAt<=clock(),409,'Your sign-in is completing. Retry.');
   const s=await accounts.status(v.subjectHash);return response({needsUsername:s.needsUsername,entry:entryOf(v.entry)});
  }
  requireOrigin(req,config);const body=await jsonBody(req);need(Object.keys(body).every(k=>k==='username'),400,'Invalid request.');
  if(body.username!==undefined)need(validUsername(body.username),400,'Choose a username: 3–20 letters, numbers, - or _.');
  const attempt=randomToken(random),working={...v,phase:'working',attempt,leaseExpiresAt:clock()+WORK_LEASE};
  need(v.phase==='pending'||v.leaseExpiresAt<=clock(),409,'Your sign-in is completing. Retry.');
  const claim=await write(providerStore,key,working,e.etag);need(claim.modified,409,'Your sign-in is completing. Retry.');
  try{
   const status=await accounts.status(v.subjectHash);
   if(status.needsUsername)need(validUsername(body.username),400,'Choose a Relay username.');
   const result=await accounts.login(v.subjectHash,status.needsUsername?body.username:status.username);
   const current=await load(providerStore,key);need(current?.data.attempt===attempt,409,'Google sign-in was interrupted. Start again.');
   need((await write(providerStore,key,{phase:'used',expiresAt:v.expiresAt},current.etag)).modified,409,'Google sign-in was interrupted. Start again.');
   // The Relay session token is delivered only in this no-store JSON response,
   // never in a URL, provider callback, log, or redirect.
   return response({...result,entry:entryOf(v.entry)},200,[clearFinish()]);
  }catch(err){
   const current=await load(providerStore,key);
   if(current?.data.attempt===attempt)await write(providerStore,key,{phase:'pending',subjectHash:v.subjectHash,entry:v.entry,expiresAt:v.expiresAt},current.etag);
   throw err;
  }
 }
 return async request=>{
  const url=new URL(request.url),path=url.pathname;
  if(path===PREFIX+'/status'&&request.method==='GET')return response({available:!!config&&url.origin===config.origin});
  if(!config||url.origin!==config.origin)return response({error:'Google sign-in is not configured on this site.'},503);
  if(path===CALLBACK&&request.method==='GET')return callback(request,url);
  try{
   if(path===PREFIX+'/start'&&request.method==='POST'){
    requireOrigin(request,config);const body=await jsonBody(request);need(Object.keys(body).every(k=>k==='entry'),400,'Invalid request.');await throttle(providerStore,request,clock);
    const state=randomToken(random),browser=randomToken(random),verifier=randomToken(random),nonce=randomToken(random),t=clock();
    need((await write(providerStore,'transactions/'+hash(state),{phase:'pending',browserHash:hash(browser),verifier,nonce,createdAt:t,expiresAt:t+TX_TTL,entry:entryOf(body.entry)},null)).modified,503,'Could not start Google sign-in.');
    const u=new URL(AUTHORIZE);u.search=new URLSearchParams({client_id:config.clientId,redirect_uri:config.redirectUri,response_type:'code',scope:'openid email',state,nonce,code_challenge:digest64(verifier),code_challenge_method:'S256',access_type:'online',prompt:'select_account'}).toString();
    return response({url:u.href},200,[cookie(names[0],state+'.'+browser,config.secure,TX_TTL/1000),clearFinish()]);
   }
   if(path===PREFIX+'/complete'&&['GET','POST'].includes(request.method))return await finish(request);
   return response({error:'Not found.'},404);
  }catch(error){return response({error:error.status?error.message:'Google sign-in temporarily unavailable. Try again.'},error.status||503);}
 };
}

