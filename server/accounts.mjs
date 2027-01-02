// RELAY player accounts: username + password, synced decks and profile.
// Same Request/Response shape as rooms.mjs so it runs in a Netlify Function or the local dev server.
import {randomBytes,createHash,scrypt as scryptCb,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
E.configure(content);
const scrypt=promisify(scryptCb);
export const ACCOUNT_PROTOCOL=1;
const SCRYPT={N:16384,r:8,p:1,maxmem:64*1024*1024},KEYLEN=64;
const SESSION_TTL=180*24*60*60*1000,MAX_SESSIONS=10,MAX_DECKS=40;
const LOCK_AFTER=8,LOCK_FOR=15*60*1000,SIGNUPS_PER_HOUR=8;
const sha=value=>createHash('sha256').update(value).digest('hex');
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const requireThat=(ok,status,message)=>{if(!ok)fail(status,message);};
const userKey=name=>'users/'+name.toLowerCase();
export const validUsername=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{3,20}$/.test(v);
const validPassword=v=>typeof v==='string'&&v.length>=8&&v.length<=128;
const RECOVERY_LIMIT=8,RECOVERY_GEN_LIMIT=5;
const normalizeRecovery=v=>typeof v==='string'&&v.length<=96?v.replace(/[\s-]/g,'').toLowerCase():'';
const recoveryDigest=key=>sha('relay-recovery-v1:'+key);
const validRecovery=key=>/^[a-f0-9]{64}$/.test(key);
const recoveryDisplay=key=>key.match(/.{8}/g).join('-');
const cleanDisplay=(v,fallback)=>String(v??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24)||fallback;
// token = "<username lower>.<64 hex>" so a session finds its account without a separate index
const parseToken=t=>{const m=typeof t==='string'&&/^([a-z0-9_-]{3,20})\.([a-f0-9]{64})$/.exec(t);return m?{user:m[1],secret:m[2]}:null;};
async function passwordHash(password,salt){return (await scrypt(password,Buffer.from(salt,'hex'),KEYLEN,SCRYPT)).toString('hex');}
function same(a,b){const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&timingSafeEqual(x,y);}
// Only well-formed, legal decks are stored; unknown fields are dropped.
export function cleanDecks(list){
 requireThat(Array.isArray(list),400,'Decks must be a list.');if(list.length>MAX_DECKS)throw Object.assign(new Error('You can save up to '+MAX_DECKS+' decks.'),{status:400,deckLimit:MAX_DECKS});
 const out=[],seen=new Set();
 for(const d of list){
  if(!d||typeof d!=='object'||typeof d.id!=='string'||!/^[\w-]{1,60}$/.test(d.id)||seen.has(d.id))continue;
  if(!Array.isArray(d.characters)||!Array.isArray(d.commonCards))continue;
  const deck={id:d.id,name:String(d.name||'My deck').slice(0,32),characters:d.characters.map(String),commonCards:d.commonCards.map(String),updatedAt:Number.isFinite(d.updatedAt)?d.updatedAt:0};
  try{E.validateDeck(deck,{size:deck.characters.length===3?3:4});}catch{continue;}
  seen.add(d.id);out.push(deck);
 }
 return out;
}
const cleanActive=a=>({assault:typeof a?.assault==='string'?a.assault.slice(0,60):null,heist:typeof a?.heist==='string'?a.heist.slice(0,60):null});
const profileOf=u=>({username:u.username,displayName:u.username,decks:u.profile.decks,activeDeck:u.profile.activeDeck,revision:u.revision,createdAt:u.createdAt,recoveryEnabled:!!u.recovery?.hash,googleOnly:!!u.googleSubjectHash});

// Older builds discard the attempt counter when they write a checkpoint.
// Restore it only for a strict continuation, never for an offline branch
// that happens to carry a newer wall clock. A clear is a hard boundary.
function reconcileTraining(previous,next){
 if(!previous)return next
 for(const [id,current] of Object.entries(previous.runs||{})){
  const incoming=next.runs[id]
  // Older clients may omit a script they cannot resume. A deliberate
  // clear sends a run with null data, even on the first attempt.
  if(!incoming){next.runs[id]=current;continue}
  if(!current.round||(incoming.round??0)>current.round)continue
  // Restart and completion both advance the counter. A clear at the
  // same round ended the preceding attempt, even with a later clock.
  // Older clients send no seed or orders at all on a win. Keep the mark
  // independently below, without inferring which attempt they finished.
  if(incoming.round===current.round&&(!current.data||incoming.data))continue
  next.runs[id]=current
  if(!current.data||!incoming.data||incoming.round!==undefined||incoming.at<=current.at)continue
  const before=current.data,after=incoming.data
  if(before.v===after.v&&before.seed===after.seed&&before.events.length>0&&after.events.length>before.events.length&&
   JSON.stringify(after.events.slice(0,before.events.length))===JSON.stringify(before.events)){
   next.runs[id]={...incoming,round:current.round}
  }
 }
 // A stale tab cannot erase completion marks. Tip resets remain independent.
 for(const key of previous.seen||[])if((key==='training:ready'||key.startsWith('path:')||/^battle:[1-4]$/.test(key))&&!next.seen.includes(key))next.seen.push(key)
 requireThat(next.seen.length<=1024,400,'Invalid training record.')
 return next
}

export function createAccountsHandler(store,{now=()=>Date.now(),random=randomBytes,signupLimit=SIGNUPS_PER_HOUR}={}){
 const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
 const load=async name=>{const e=await store.getWithMetadata(userKey(name),{type:'json'});return e?.data?{user:e.data,etag:e.etag}:null;};
 const write=async(user,etag)=>{const r=await store.set(userKey(user.username),JSON.stringify(user),etag===null?{onlyIfNew:true}:{onlyIfMatch:etag});return r.modified;};
 // CAS-limited attempts per network; entries contain only hashed scope and count.
 async function consumeRecoveryRate(request,scope,limit,accountScope=false){
  const ip=request.headers.get('x-nf-client-connection-ip')||request.headers.get('x-forwarded-for')?.split(',')[0].trim()||'local';
  const hour=Math.floor(now()/3600000),key='recovery-rate/'+sha(scope+':'+(accountScope?'account':ip)+':'+hour).slice(0,40);
  for(let i=0;i<8;i++){
   const old=await store.getWithMetadata(key,{type:'json'}),count=old?.data?.count||0;
   requireThat(count<limit,429,'Too many recovery attempts. Please try again later.');
   const result=await store.set(key,JSON.stringify({count:count+1,hour}),old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
   if(result.modified)return;
  }
  fail(503,'Recovery service is busy. Please try again.');
 }
 const newSession=user=>{const secret=random(32).toString('hex'),t=now();user.sessions=[...(user.sessions||[]).filter(s=>s.expiresAt>t),{hash:sha(secret),createdAt:t,expiresAt:t+SESSION_TTL}].slice(-MAX_SESSIONS);return user.username.toLowerCase()+'.'+secret;};
 function sessionToken(request){
  const parsed=parseToken(request.headers.get('authorization')?.replace(/^Bearer /,''));requireThat(parsed,401,'Please sign in again.');
  return parsed;
 }
 async function authed(request){
  const parsed=sessionToken(request);
  const entry=await load(parsed.user);requireThat(entry,401,'Please sign in again.');
  const digest=sha(parsed.secret),session=(entry.user.sessions||[]).find(s=>s.expiresAt>now()&&same(s.hash,digest));requireThat(session,401,'Your sign-in expired. Please sign in again.');
  return entry;
 }
 return async request=>{
  try{
   const url=new URL(request.url);
   if(request.method==='GET'&&url.searchParams.has('health'))return response({ok:true,protocol:ACCOUNT_PROTOCOL});
   requireThat(['GET','POST'].includes(request.method),405,'Use GET or POST.');
   requireThat(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'Use the game on its own site to sign in.');
   if(request.method==='GET'){const {user}=await authed(request);return response(profileOf(user));}
   const raw=await request.text();requireThat(raw.length<=65536,413,'Request is too large.');
   let body;try{body=JSON.parse(raw);}catch{fail(400,'Invalid request.');}requireThat(body&&typeof body==='object'&&!Array.isArray(body),400,'Invalid request.');
   if(body.op==='signup'){
    requireThat(validUsername(body.username),400,'Usernames are 3–20 letters, numbers, - or _.');
    requireThat(validPassword(body.password),400,'Passwords need at least 8 characters.');
    const ip=request.headers.get('x-nf-client-connection-ip')||request.headers.get('x-forwarded-for')?.split(',')[0].trim()||'local',hour=Math.floor(now()/3600000),rateKey='signups/'+sha(ip+':'+hour).slice(0,32);
    const rate=await store.getWithMetadata(rateKey,{type:'json'}),count=rate?.data?.count||0;requireThat(count<signupLimit,429,'Too many new accounts from this network. Try again later.');
    await store.set(rateKey,JSON.stringify({count:count+1,hour}));
    requireThat(!(await load(body.username)),409,'That username is taken. Try another.');
    const salt=random(16).toString('hex'),t=now();
    const user={username:body.username,displayName:body.username,salt,hash:await passwordHash(body.password,salt),createdAt:t,failed:{count:0,until:0},sessions:[],revision:1,profile:{decks:cleanDecks(body.decks||[]),activeDeck:cleanActive(body.activeDeck),updatedAt:t}};
    const token=newSession(user);requireThat(await write(user,null),409,'That username is taken. Try another.');
    return response({token,profile:profileOf(user)},201);
   }
   if(body.op==='login'){
    requireThat(validUsername(body.username)&&typeof body.password==='string'&&body.password.length<=128,401,'Wrong username or password.');
    const entry=await load(body.username);
    if(!entry){await passwordHash(String(body.password),'00'.repeat(16));fail(401,'Wrong username or password.');} // similar timing for unknown names
    const {user,etag}=entry;if(user.googleSubjectHash){await passwordHash(String(body.password),'00'.repeat(16));fail(401,'Wrong username or password.');}requireThat(!(user.failed?.until>now()),429,'Too many wrong passwords. Try again in 15 minutes.');
    if(!same(await passwordHash(body.password,user.salt),user.hash)){
     const count=(user.failed?.count||0)+1;user.failed=count>=LOCK_AFTER?{count:0,until:now()+LOCK_FOR}:{count,until:0};await write(user,etag);
     fail(401,'Wrong username or password.');
    }
    user.failed={count:0,until:0};const token=newSession(user);requireThat(await write(user,etag),409,'Sign-in collided with another change. Try again.');
    return response({token,profile:profileOf(user)});
   }
   if(body.op==='recoverPassword'){
    // No email/address or existence disclosure. The key is a single-use 256-bit secret.
    await consumeRecoveryRate(request,'reset',RECOVERY_LIMIT);
    const code=normalizeRecovery(body.recoveryKey),goodName=validUsername(body.username);
    requireThat(validPassword(body.password),400,'New passwords need at least 8 characters.');
    const entry=goodName?await load(body.username):null;
    const supplied=recoveryDigest(code),stored=entry?.user?.recovery?.hash||'0'.repeat(64);
    requireThat(validRecovery(code)&&!entry?.user?.googleSubjectHash&&entry?.user?.recovery?.hash&&same(supplied,stored),401,'Username or recovery key is incorrect, or the key was already used.');
    const {user,etag}=entry;
    const salt=random(16).toString('hex');user.salt=salt;user.hash=await passwordHash(body.password,salt);
    delete user.recovery;user.failed={count:0,until:0};user.sessions=[];
    const token=newSession(user);
    requireThat(await write(user,etag),409,'Recovery collided with another change. Please sign in or try again.');
    return response({token,profile:profileOf(user)});
   }
   if(body.op==='logout'){
    // Require a well-formed token even for an idempotent logout. Return the
    // same acknowledgement after removal or if that session is already gone.
    const parsed=sessionToken(request),digest=sha(parsed.secret);
    const acknowledged=()=>response({ok:true,loggedOut:true});
    for(let attempt=0;attempt<4;attempt++){
     // Reload on each conflict to preserve concurrent saves and other logins.
     const entry=await load(parsed.user);
     if(!entry)return acknowledged();
     const {user,etag}=entry,sessions=user.sessions||[];
     const remaining=sessions.filter(s=>!same(s.hash,digest));
     if(remaining.length===sessions.length||await write({...user,sessions:remaining},etag))return acknowledged();
    }
    return response({error:'Account changed. Please try signing out again.'},409);
   }
   const {user,etag}=await authed(request);
   if(body.op==='generateRecovery'){
    // A stolen signed-in session alone is insufficient to replace a recovery key.
    requireThat(!user.googleSubjectHash,403,'This account uses Google sign-in. Manage recovery through Google.');
    await consumeRecoveryRate(request,'generate:'+user.username.toLowerCase(),RECOVERY_GEN_LIMIT,true);
    requireThat(typeof body.password==='string'&&body.password.length<=128&&same(await passwordHash(body.password,user.salt),user.hash),403,'Enter the current account password.');
    const key=random(32).toString('hex');user.recovery={hash:recoveryDigest(key),createdAt:now()};
    requireThat(await write(user,etag),409,'Account changed. Please try again.');
    return response({recoveryKey:recoveryDisplay(key),profile:profileOf(user)});
   }
   if(body.op==='training'){
    const version=user.trainingVersion||0;
    if(body.training===undefined)return response({version,training:user.training||{}});
    if(body.version!==version)return response({conflict:true},409);
    const {seen,runs,enabled,resetAt,preferenceAt}=body.training||{};
    requireThat(Array.isArray(seen)&&seen.length<=1024&&seen.every(k=>typeof k==='string'&&k.length<=120)&&
     typeof enabled==='boolean'&&Number.isSafeInteger(resetAt)&&Number.isSafeInteger(preferenceAt)&&
     runs&&typeof runs==='object'&&!Array.isArray(runs)&&Object.entries(runs).every(([id,r])=>
      /^[1-4]$/.test(id)&&Number.isSafeInteger(r?.at)&&
      (r.round===undefined||Number.isSafeInteger(r.round)&&r.round>=0)&&
      (r.viewAt===undefined||Number.isSafeInteger(r.viewAt)&&r.viewAt>=0)&&(r.data===null||r.data?.n===+id&&[1,2,3,4].includes(r.data.v)&&
      Number.isInteger(r.data.seed)&&Array.isArray(r.data.events)&&r.data.events.length<=600&&
      r.data.events.every(e=>e&&typeof e.type==='string'&&e.type.length<=24))),400,'Invalid training record.');
    const training=reconcileTraining(user.training,{seen,runs,enabled,resetAt,preferenceAt})
    if(JSON.stringify(training)===JSON.stringify(user.training))return response({version})
    user.training=training;user.trainingVersion=version+1;
    if(!await write(user,etag))return response({conflict:true},409);
    return response({version:user.trainingVersion});
   }
   if(body.op==='save'){
    requireThat(Number.isInteger(body.revision),400,'Invalid request.');
    if(body.revision!==user.revision&&body.force!==true)return response({conflict:true,profile:profileOf(user)},409);
    // Legacy clients may send a display name; actual public identity is always the stored username.
    user.displayName=user.username;
    if(body.decks!==undefined)user.profile.decks=cleanDecks(body.decks);
    if(body.activeDeck!==undefined)user.profile.activeDeck=cleanActive(body.activeDeck);
    user.profile.updatedAt=now();user.revision+=1;
    if(!(await write(user,etag))){const fresh=await load(user.username);return response({conflict:true,profile:profileOf(fresh.user)},409);}
    return response({profile:profileOf(user)});
   }
   fail(400,'Unknown request.');
  }catch(error){return response({error:error.status?error.message:'Something went wrong. Try again.',deckLimit:error.deckLimit},error.status||500);}
 };
}
