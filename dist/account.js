// Player accounts: sign up / sign in, and keep saved decks + active deck in sync across devices.
// The game always works signed out; decks stay on the device and upload when you sign in.
import {localSaveId} from './local-save-id.js';
export const ACCOUNT_API='/.netlify/functions/relay-accounts';
const STORAGE='relay.account.v1';
// Pending edits survive logout in the same owner scope as the local deck list.
// Copy only merge inputs. Never put credentials in the recovery marker.
const pendingKey=name=>'relay.decks.pending.v1:acct:'+name.toLowerCase();
function pendingEdit({revision,deckBase,activeBase,pendingActive,restored}){
 return {revision,deckBase,activeBase,pendingActive,restored};
}
export class Account{
 constructor({changed=()=>{}}={}){this.changed=changed;this.session=this.read();this.busy=false;this.status=this.session?'signed-in':'guest';}
 read(){try{const s=JSON.parse(localStorage.getItem(STORAGE)||'null');return s&&typeof s.token==='string'?s:null;}catch{return null;}}
 persist(expected=this.session?.token){try{
  const prior=this.read();
  if(expected!==null&&prior?.token!==expected)return;
  if(this.session){
   localStorage.setItem(STORAGE,JSON.stringify(this.session));
   if(!this.session.dirty)localStorage.removeItem(pendingKey(this.session.username));
  }else localStorage.removeItem(STORAGE);
  if(prior?.dirty&&prior.token!==this.session?.token)
   localStorage.setItem(pendingKey(prior.username),JSON.stringify(pendingEdit(prior)));
 }catch{}}
 // The token alone cannot distinguish two edits made under the same login.
 // A save ID is shared across tabs and survives reload, even if the save fails.
 isCurrent(snapshot=this.session){
  const matches=s=>s&&s.token===snapshot.token&&s.revision===snapshot.revision&&
   s.saveId===snapshot.saveId&&!!s.dirty===!!snapshot.dirty;
  return !!(snapshot&&matches(this.session)&&matches(this.read()));
 }
 acceptProfile(profile,snapshot){
  if(!this.isCurrent(snapshot))return null;
  if(profile?.username?.toLowerCase()!==snapshot.username.toLowerCase()||
     !Number.isInteger(profile.revision)||profile.revision<snapshot.revision||!Array.isArray(profile.decks))
   throw new Error('Invalid account update. Reload and retry.');
  this.session={...this.session,displayName:profile.username,revision:profile.revision,
   deckBase:profile.decks.map(deckRecipe),activeBase:profile.activeDeck,pendingActive:undefined,restored:undefined,
   recoveryEnabled:!!profile.recoveryEnabled,googleOnly:!!profile.googleOnly,dirty:false};
  this.persist();
  return profile;
 }
 get signedIn(){return !!this.session;}
 get name(){return this.session?.username||'';}
 online(){return location.protocol!=='file:';}
 async request(body=null,{auth=true}={}){
  if(!this.online())throw new Error('Accounts need the online game. Offline decks stay here.');
  const token=this.session?.token;
  if(this.read()?.token!==token)throw new Error('Account changed. Please reload.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch(ACCOUNT_API,{method:body?'POST':'GET',cache:'no-store',signal:controller.signal,headers:{...(auth&&this.session?{Authorization:'Bearer '+this.session.token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
   let data={};try{data=await r.json();}catch{throw new Error(r.status===404?'Accounts unavailable in this copy.':'Account service unreachable. Retry.');}
   if(this.session?.token!==token||this.read()?.token!==token)throw new Error('Account changed. Please retry.');
   if(r.status===401&&auth&&this.session){this.session=null;this.persist(token);this.status='guest';this.changed('expired');}
   if(!r.ok&&r.status!==409){
    const error=Object.assign(new Error(data.error||'Request failed. Retry.'),{status:r.status});
    if(body?.op==='save'&&r.status===400&&Number.isSafeInteger(data.deckLimit)&&data.deckLimit>0)error.deckLimit=data.deckLimit;
    throw error;
   }
   return {status:r.status,data};
  }catch(e){if(e.name==='AbortError')throw new Error('No connection. Decks saved here.');throw e;}finally{clearTimeout(timer);}
 }
 adopt(token,profile,dirty=false){
  if(typeof token!=='string'||!profile||typeof profile.username!=='string')throw new Error('Account service returned an incomplete sign-in. Try again.');
  const previous=this.read();
  let edit;
  if(previous?.dirty&&previous.username.toLowerCase()===profile.username.toLowerCase())edit=pendingEdit(previous);
  else try{
   const value=JSON.parse(localStorage.getItem(pendingKey(profile.username)));
   // Older versions kept only the revision.
   if(value)edit=typeof value==='number'?{revision:value}:pendingEdit(value);
  }catch{}
  const resume=Number.isSafeInteger(edit?.revision)&&edit.revision>0&&edit.revision<=profile.revision;
  const base=resume?edit:{revision:profile.revision,activeBase:profile.activeDeck,deckBase:profile.decks?.map(deckRecipe)};
  this.session={token,username:profile.username,displayName:profile.username,...base,
   recoveryEnabled:!!profile.recoveryEnabled,googleOnly:!!profile.googleOnly,dirty:dirty||resume};
  this.persist(null);this.status='signed-in';
 }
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
  if(this.isCurrent()){this.session={...this.session,recoveryEnabled:true};this.persist();}
  if(typeof data.recoveryKey!=='string')throw new Error('Recovery key could not be created. Try again.');
  return data.recoveryKey; // deliberately never persisted
 }
 async recoverPassword({username,recoveryKey,password}){
  const {status,data}=await this.request({op:'recoverPassword',username,recoveryKey,password},{auth:false});
  if(status!==200)throw new Error(data.error||'Recovery could not be completed. Please try again.');
  this.adopt(data.token,data.profile);this.changed('signed-in');return data.profile;
 }
 async signOut({retry}={}){
  const token=this.session?.token;
  this.session=null;this.persist(token);this.status='guest';this.changed('signed-out');
  if(!token)return {confirmed:true};
  // Keep the original authorization only in this operation. A user-requested
  // retry must never read a replacement session or write a background queue.
  const revoke=async()=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
   try{
    const response=await fetch(ACCOUNT_API,{method:'POST',cache:'no-store',redirect:'error',keepalive:true,
     signal:controller.signal,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
     body:JSON.stringify({op:'logout'})});
    // A gateway can reject the request or strip Authorization before the
    // account handler sees it. Only that handler can acknowledge revocation.
    if(response.status!==200)return false;
    const data=await response.json();
    return data?.ok===true&&data.loggedOut===true;
   }catch{return false;}finally{clearTimeout(timer);}
  };
  if(await revoke())return {confirmed:true};
  if(retry&&await retry()===true)return {confirmed:await revoke()};
  return {confirmed:false};
 }
 // Pull the account on start. If this device has unsynced edits, push them first.
 async refresh(local){
  if(!this.session||!this.online())return null;
  if(this.session.dirty)return this.push(local);
  const snapshot=this.session;
  const {data}=await this.request();
  return this.acceptProfile(data,snapshot);
 }
 // Reserve a durable edit before changing local recipes. A failed write must
 // not leave a clean session that silently replaces the new list on reload.
 stageDeckEdit(activeDeck,restoreId){
  const prior=this.session;
  const restored=restoreId?[...new Set([...(prior.restored||[]),restoreId])]:prior.restored;
  const snapshot=this.session={...prior,dirty:true,saveId:localSaveId(),pendingActive:activeDeck,restored};
  this.persist();
  if(this.isCurrent(snapshot))return snapshot;
  this.session=prior;
  return null;
 }
 storeLocalEdit(activeDeck,restoreId,write){
  const prior=this.session;
  if(!prior)return write();
  if(!this.isCurrent()||!this.stageDeckEdit(activeDeck,restoreId))return false;
  if(write()){
   this.prepared=this.session;
   return true;
  }
  if(this.isCurrent()){this.session=prior;this.persist();}
  return false;
 }
 // Send the full deck list (the account mirrors this device). Conflicts merge then retry once.
 async push(update){
  if(!this.session)return null;
  const stored=this.read();
  if(stored?.token!==this.session.token||stored.revision!==this.session.revision)
   throw new Error('Account changed. Please reload.');
  const prepared=this.prepared;
  this.prepared=null;
  const snapshot=prepared===this.session&&this.isCurrent()?prepared:this.stageDeckEdit(update.activeDeck);
  if(!snapshot)throw new Error('Pending sync could not be saved on this device.');
  const save=(revision,decks,activeDeck=update.activeDeck)=>this.request({op:'save',revision,decks,activeDeck});
  try{
   let {status,data}=await save(snapshot.revision,update.decks);
   if(!this.isCurrent(snapshot))return null;
   if(status===409&&data.conflict){
    const decks=update.decks?mergeChanges(data.profile.decks,update.decks,snapshot):undefined;
    const active=mergeChoices(update,data.profile,decks,snapshot);
    ({status,data}=await save(data.profile.revision,decks,active));
    if(!this.isCurrent(snapshot))return null;
   }
   if(status!==200)throw new Error('Could not sync. Your decks are safe on this device.');
   const profile=this.acceptProfile(data.profile,snapshot);
   if(profile)this.changed('synced');
   return profile;
  }catch(e){
   if(!this.isCurrent(snapshot))return null;
   this.changed(e.deckLimit?'limit':'offline');throw e;
  }
 }
}
const withoutNull=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>v));
export function mergeDecks(a=[],b=[]){const map=new Map();for(const d of [...a,...b]){const old=map.get(d.id);if(!old||(d.updatedAt||0)>(old.updatedAt||0))map.set(d.id,d);}return [...map.values()];}

// Compare exactly the stored recipe fields at the session's last accepted
// revision. A missing ID means deletion only if the other copy is unchanged.
// With no baseline (legacy sessions), keep both lists.
const deckRecipe=d=>JSON.stringify([d.id,d.name,d.characters,d.commonCards,d.updatedAt]);
export function sameDeckRecipes(a,b){
 return a.length===b.length&&a.every((d,i)=>deckRecipe(d)===deckRecipe(b[i]));
}
function mergeChanges(remote,local,{deckBase,restored}){
 if(!Array.isArray(deckBase)||!deckBase.length)return mergeDecks(remote,local);
 const known=new Set(deckBase),here=new Map(local.map(d=>[d.id,d])),there=new Map(remote.map(d=>[d.id,d]));
 const undo=new Set(Array.isArray(restored)?restored:[]);
 const merged=[];
 for(const id of new Set([...there.keys(),...here.keys()])){
  const a=there.get(id),b=here.get(id);
  if(!a||!b){
   // An explicit Undo can race the acknowledgement of our own deletion.
   if((b&&undo.has(id))||!known.has(deckRecipe(a||b)))merged.push(a||b);
   continue;
  }
  // Device clocks are only a tie-breaker when both recipes changed.
  if(known.has(deckRecipe(a)))merged.push(b);
  else if(known.has(deckRecipe(b)))merged.push(a);
  else merged.push((b.updatedAt||0)>(a.updatedAt||0)?b:a);
 }
 return merged;
}

function mergeChoices(update,remote,decks,{activeBase,restored}){
 if(!update.activeDeck)return;
 const active={...update.activeDeck};
 for(const mode of ['assault','heist']){
  const id=active[mode],other=remote.activeDeck?.[mode];
  const removed=value=>decks&&!decks.some(d=>d.id===value)&&
   (update.decks.some(d=>d.id===value)||remote.decks.some(d=>d.id===value));
  if(removed(id)||(activeBase&&id===activeBase[mode]&&!restored?.includes(id)))
   active[mode]=removed(other)?null:other??null;
 }
 return active;
}
