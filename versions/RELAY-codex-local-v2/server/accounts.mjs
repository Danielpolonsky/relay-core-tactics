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
const cleanDisplay=(v,fallback)=>String(v??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24)||fallback;
// token = "<username lower>.<64 hex>" so a session finds its account without a separate index
const parseToken=t=>{const m=typeof t==='string'&&/^([a-z0-9_-]{3,20})\.([a-f0-9]{64})$/.exec(t);return m?{user:m[1],secret:m[2]}:null;};
async function passwordHash(password,salt){return (await scrypt(password,Buffer.from(salt,'hex'),KEYLEN,SCRYPT)).toString('hex');}
function same(a,b){const x=Buffer.from(a,'hex'),y=Buffer.from(b,'hex');return x.length===y.length&&timingSafeEqual(x,y);}
// Only well-formed, legal decks are stored; unknown fields are dropped.
export function cleanDecks(list){
 requireThat(Array.isArray(list),400,'Decks must be a list.');requireThat(list.length<=MAX_DECKS,400,'You can save up to '+MAX_DECKS+' decks.');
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
const profileOf=u=>({username:u.username,displayName:u.displayName,decks:u.profile.decks,activeDeck:u.profile.activeDeck,revision:u.revision,createdAt:u.createdAt});

export function createAccountsHandler(store,{now=()=>Date.now(),random=randomBytes,signupLimit=SIGNUPS_PER_HOUR}={}){
 const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
 const load=async name=>{const e=await store.getWithMetadata(userKey(name),{type:'json'});return e?.data?{user:e.data,etag:e.etag}:null;};
 const write=async(user,etag)=>{const r=await store.set(userKey(user.username),JSON.stringify(user),etag===null?{onlyIfNew:true}:{onlyIfMatch:etag});return r.modified;};
 const newSession=user=>{const secret=random(32).toString('hex'),t=now();user.sessions=[...(user.sessions||[]).filter(s=>s.expiresAt>t),{hash:sha(secret),createdAt:t,expiresAt:t+SESSION_TTL}].slice(-MAX_SESSIONS);return user.username.toLowerCase()+'.'+secret;};
 async function authed(request){
  const parsed=parseToken(request.headers.get('authorization')?.replace(/^Bearer /,''));requireThat(parsed,401,'Please sign in again.');
  const entry=await load(parsed.user);requireThat(entry,401,'Please sign in again.');
  const digest=sha(parsed.secret),session=(entry.user.sessions||[]).find(s=>s.expiresAt>now()&&same(s.hash,digest));requireThat(session,401,'Your sign-in expired. Please sign in again.');
  return {...entry,session,digest};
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
    const user={username:body.username,displayName:cleanDisplay(body.displayName,body.username),salt,hash:await passwordHash(body.password,salt),createdAt:t,failed:{count:0,until:0},sessions:[],revision:1,profile:{decks:cleanDecks(body.decks||[]),activeDeck:cleanActive(body.activeDeck),updatedAt:t}};
    const token=newSession(user);requireThat(await write(user,null),409,'That username is taken. Try another.');
    return response({token,profile:profileOf(user)},201);
   }
   if(body.op==='login'){
    requireThat(validUsername(body.username)&&typeof body.password==='string'&&body.password.length<=128,401,'Wrong username or password.');
    const entry=await load(body.username);
    if(!entry){await passwordHash(String(body.password),'00'.repeat(16));fail(401,'Wrong username or password.');} // similar timing for unknown names
    const {user,etag}=entry;requireThat(!(user.failed?.until>now()),429,'Too many wrong passwords. Try again in 15 minutes.');
    if(!same(await passwordHash(body.password,user.salt),user.hash)){
     const count=(user.failed?.count||0)+1;user.failed=count>=LOCK_AFTER?{count:0,until:now()+LOCK_FOR}:{count,until:0};await write(user,etag);
     fail(401,'Wrong username or password.');
    }
    user.failed={count:0,until:0};const token=newSession(user);requireThat(await write(user,etag),409,'Sign-in collided with another change. Try again.');
    return response({token,profile:profileOf(user)});
   }
   const {user,etag,digest}=await authed(request);
   if(body.op==='logout'){user.sessions=user.sessions.filter(s=>!same(s.hash,digest));await write(user,etag);return response({ok:true});}
   if(body.op==='save'){
    requireThat(Number.isInteger(body.revision),400,'Invalid request.');
    if(body.revision!==user.revision&&!body.force)return response({conflict:true,profile:profileOf(user)},409);
    if(body.displayName!==undefined)user.displayName=cleanDisplay(body.displayName,user.username);
    if(body.decks!==undefined)user.profile.decks=cleanDecks(body.decks);
    if(body.activeDeck!==undefined)user.profile.activeDeck=cleanActive(body.activeDeck);
    user.profile.updatedAt=now();user.revision+=1;
    if(!(await write(user,etag))){const fresh=await load(user.username);return response({conflict:true,profile:profileOf(fresh.user)},409);}
    return response({profile:profileOf(user)});
   }
   fail(400,'Unknown request.');
  }catch(error){return response({error:error.status?error.message:'Something went wrong. Try again.'},error.status||500);}
 };
}
