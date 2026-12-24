// Player accounts: sign up / sign in, and keep saved decks + active deck in sync across devices.
// The game always works signed out; decks stay on the device and upload when you sign in.
export const ACCOUNT_API='/.netlify/functions/relay-accounts';
const STORAGE='relay.account.v1';
export class Account{
 constructor({changed=()=>{}}={}){this.changed=changed;this.session=this.read();this.busy=false;this.status=this.session?'signed-in':'guest';}
 read(){try{const s=JSON.parse(localStorage.getItem(STORAGE)||'null');return s&&typeof s.token==='string'?s:null;}catch{return null;}}
 persist(){try{this.session?localStorage.setItem(STORAGE,JSON.stringify(this.session)):localStorage.removeItem(STORAGE);}catch{}}
 get signedIn(){return !!this.session;}
 get name(){return this.session?.username||'';}
 online(){return location.protocol!=='file:';}
 async request(body=null,{auth=true}={}){
  if(!this.online())throw new Error('Accounts need the online game. Offline decks stay here.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch(ACCOUNT_API,{method:body?'POST':'GET',cache:'no-store',signal:controller.signal,headers:{...(auth&&this.session?{Authorization:'Bearer '+this.session.token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
   let data={};try{data=await r.json();}catch{throw new Error(r.status===404?'Accounts unavailable in this copy.':'Account service unreachable. Retry.');}
   if(r.status===401&&auth&&this.session){this.session=null;this.persist();this.status='guest';this.changed('expired');}
   if(!r.ok&&r.status!==409)throw Object.assign(new Error(data.error||'Request failed. Retry.'),{status:r.status});
   return {status:r.status,data};
  }catch(e){if(e.name==='AbortError')throw new Error('No connection. Decks saved here.');throw e;}finally{clearTimeout(timer);}
 }
 adopt(token,profile,dirty=false){if(typeof token!=='string'||!profile||typeof profile.username!=='string')throw new Error('Account service returned an incomplete sign-in. Try again.');this.session={token,username:profile.username,displayName:profile.username,revision:profile.revision,recoveryEnabled:!!profile.recoveryEnabled,googleOnly:!!profile.googleOnly,dirty};this.persist();this.status='signed-in';}
 // local: {decks, activeDeck}. Returns the merged profile the game should use.
 async signUp({username,password},local){const {status,data}=await this.request({op:'signup',username,password,decks:local.decks,activeDeck:local.activeDeck},{auth:false});if(status!==201)throw new Error(data.error||'Unable to create account. Try again.');this.adopt(data.token,data.profile);this.changed('signed-in');return data.profile;}
 async signIn({username,password},local){
  const {status,data}=await this.request({op:'login',username,password},{auth:false});if(status!==200)throw new Error(data.error||'Unable to sign in. Try again.');this.adopt(data.token,data.profile);
  // Decks made while signed out are added to the account (matching ids keep the newer copy).
  const merged=mergeDecks(data.profile.decks,local.decks);let profile=data.profile;
  if(merged.length!==data.profile.decks.length||merged.some((d,i)=>d!==data.profile.decks[i]))profile=await this.push({decks:merged,activeDeck:{...local.activeDeck,...withoutNull(data.profile.activeDeck)}})||{...data.profile,decks:merged};
  this.changed('signed-in');return profile;
 }
 async generateRecovery(password){
  const {status,data}=await this.request({op:'generateRecovery',password});
  if(status!==200)throw new Error(data.error||'Account changed. Please try again.');
  this.session={...this.session,recoveryEnabled:true};this.persist();
  if(typeof data.recoveryKey!=='string')throw new Error('Recovery key could not be created. Try again.');
  return data.recoveryKey; // deliberately never persisted
 }
 async recoverPassword({username,recoveryKey,password}){
  const {status,data}=await this.request({op:'recoverPassword',username,recoveryKey,password},{auth:false});
  if(status!==200)throw new Error(data.error||'Recovery could not be completed. Please try again.');
  this.adopt(data.token,data.profile);this.changed('signed-in');return data.profile;
 }
 async signOut(){const s=this.session;this.session=null;this.persist();this.status='guest';this.changed('signed-out');if(s)try{await fetch(ACCOUNT_API,{method:'POST',headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},body:JSON.stringify({op:'logout'})});}catch{}}
 // Pull the account on start. If this device has unsynced edits, push them first.
 async refresh(local){
  if(!this.session||!this.online())return null;
  if(this.session.dirty)return this.push(local);
  const {data}=await this.request();this.session={...this.session,displayName:data.username,revision:data.revision,recoveryEnabled:!!data.recoveryEnabled,googleOnly:!!data.googleOnly};this.persist();return data;
 }
 // Send the full deck list (the account mirrors this device). Conflicts merge then retry once.
 async push(update){
  if(!this.session)return null;this.session.dirty=true;this.persist();
  try{
   let {status,data}=await this.request({op:'save',revision:this.session.revision,...update});
   if(status===409&&data.conflict){const decks=update.decks?mergeDecks(data.profile.decks,update.decks):undefined;({status,data}=await this.request({op:'save',revision:data.profile.revision,...update,...(decks?{decks}:{})}));}
   if(status!==200)throw new Error('Could not sync. Your decks are safe on this device.');
   this.session={...this.session,displayName:data.profile.username,revision:data.profile.revision,recoveryEnabled:!!data.profile.recoveryEnabled,googleOnly:!!data.profile.googleOnly,dirty:false};this.persist();this.changed('synced');return data.profile;
  }catch(e){this.changed('offline');throw e;}
 }
}
const withoutNull=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v));
export function mergeDecks(a=[],b=[]){const map=new Map();for(const d of [...a,...b]){const old=map.get(d.id);if(!old||(d.updatedAt||0)>(old.updatedAt||0))map.set(d.id,d);}return [...map.values()];}
