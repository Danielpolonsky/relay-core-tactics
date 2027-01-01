// Authoritative account-match transport. Uses a single account token and sends
// only a narrow legal command; snapshots, turns and reward receipts are server owned.
import * as E from './engine.js';
import {rulesHeaders,checkSnapshot,refreshMessage} from './family/online-rules.js';
import {Account} from './account.js';
import {claimOrder} from './extras.js';
import {localSaveId} from './local-save-id.js';
export class RankedRoom{
 constructor({account=new Account(),changed=()=>{},connection=()=>{},request=null,deferAI=()=>false}={}){
  this.account=account;this.owner=account.session?.username?.toLowerCase();this.token=account.session?.token;
  this.changed=changed;this.connection=connection;this.deferAI=deferAI;this.connectionState=null;this.inject=request;
  this.session={pending:null};this.room=null;this.latest={status:'idle'};this.running=false;this.sending=false;this.timer=null;this.epoch=0;this.failures=0;this.key='relay.canonical.pending:'+this.owner;
  this.resolved=null;
  try{this.session.pending=this.savedOrder();}catch{}
 }
 setConnection(status){if(this.connectionState!==status){this.connectionState=status;this.connection(status);}}
 check(){if(!this.token||this.account.read()?.token!==this.token)throw Object.assign(Error('Your account changed. Sign in before resuming.'),{status:401});}
 // One pending slot per account, shared by ranked, arena and campaign.
 // Older responses may only retire their own match and request.
 savedOrder(){
  if(this.inject&&!globalThis.localStorage)return this.session.pending;
  const raw=localStorage.getItem(this.key);
  let old;try{old=JSON.parse(raw);}catch{return null;}
  return old?.owner===this.owner&&old.pending?.requestId?old.pending:null;
 }
 sameOrder(a,b){return !!a&&!!b&&a.matchId===b.matchId&&a.requestId===b.requestId;}
 saveOrder(pending){
  if(this.inject&&!globalThis.localStorage)return;
  try{localStorage.setItem(this.key,JSON.stringify({owner:this.owner,pending}));}
  catch{throw Error('Move not sent. Free browser storage and try again.');}
 }
 cleanResolved(){
  if(!this.resolved)return;
  try{
   if(this.sameOrder(this.resolved,this.savedOrder()))localStorage.removeItem(this.key);
   this.resolved=null;
  }catch{/* Only the saved copy needs cleanup. Never replay the response. */}
 }
 settle(pending){
  if(!pending||this.session.pending!==pending)return;
  this.session.pending=null;this.resolved=pending;this.cleanResolved();
 }
 async request(body=null){
  const epoch=this.epoch;
  try{
   const v=await this.fetchMatch(body);
   if(epoch!==this.epoch)throw Error('Match view closed.');
   if(E.C&&v?.room)checkSnapshot(v.room,this.room);
   this.stale=false;
   return v;
  }catch(e){
   if(epoch===this.epoch&&e.status===412){
    this.running=false;clearTimeout(this.timer);this.stale=true;this.setConnection('stale');
   }
   throw e;
  }
 }
 async fetchMatch(body=null){
  this.check();const epoch=this.epoch;
  if(this.inject){const x=await this.inject(body);this.check();if(epoch!==this.epoch)throw Error('Match view closed.');return x;}
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),15000);
  try{
   const r=await fetch(body?'/api/ranked':'/api/ranked?snapshot=1',{method:body?'POST':'GET',cache:'no-store',headers:{...rulesHeaders(),Authorization:'Bearer '+this.token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:ctrl.signal});
   const v=await r.json().catch(()=>null);this.check();if(epoch!==this.epoch)throw Error('Match view closed.');
   if(!r.ok||!v)throw Object.assign(Error(v?.error||'Match service unavailable. Retry.'),{status:r.status});
   return v;
  }finally{clearTimeout(timeout);}
 }
 accept(v,started=false){
  if(!v||!['idle','queued','matched','abandoned'].includes(v.status)||v.status==='matched'&&!v.room?.state)throw Error('Invalid match authority response.');
  if(v.owner&&v.owner!==this.owner)throw Error('Wrong account match.');
  if(v.room&&this.room&&v.room.id===this.room.id){
   if(v.room.revision<this.room.revision)return this.latest;
   // Settlement can advance without another move. A delayed pending poll
   // must not erase the receipt already shown for this final position.
   if(v.room.revision===this.room.revision&&this.room.phase==='ended'&&
     this.latest.rewardPending===false&&this.latest.reward&&v.rewardPending)return this.latest;
  }
  const fresh=!!(v.room?.phase==='playing'&&v.room.revision===0&&(started||this.latest.status==='queued'));
  this.latest=v;this.room=v.room||null;this.failures=0;
  this.changed(v,fresh);
  // A resumed move has no originating button handler to redraw the controls.
  // Let flush announce completion only once the input lock is released.
  if(!this.sending)this.setConnection('connected');
  return v;
 }
 async status(){return this.accept(await this.request());}
 // Read the slot before requesting the assignment. A reply can retire
 // this exact order, never a newer one written while the request ran.
 async enter(body=null){
  const epoch=this.epoch;
  this.running=true;
  try{
   this.cleanResolved();
   const pending=this.resolved?null:this.savedOrder();
   const v=await this.request(body);
   if(!this.sending){
    this.session.pending=pending;
    if(pending&&(!v.owner||v.owner===this.owner)&&(
     ['idle','queued','abandoned'].includes(v.status)||
     (v.status==='matched'&&v.room?.state&&(v.room.id!==pending.matchId||v.room.phase==='ended'))
    ))this.settle(pending);
   }
   this.accept(v,!!body);
   if(this.running&&this.session.pending&&!this.sending){
    try{await this.flush();}catch{/* A failed delivery remains eligible for polling. */}
   }
   this.pollLater();return this.latest;
  }catch(e){if(epoch!==this.epoch||e.status===412)throw e;this.failures++;this.setConnection('reconnecting');this.pollLater();throw e;}
 }
 resume(){return this.enter();}
 queue(deckId){return this.enter({op:'queue',...(deckId?{deckId}:{})});}
 start({mode,deckId,stageId}={}){return this.enter({op:'start',mode,...(deckId?{deckId}:{}),...(stageId?{stageId}:{})});}
 async cancel(){const v=this.accept(await this.request({op:'cancel'}));if(v.status==='idle')this.stop();else this.pollLater();return v;}
 async leave(){
  const id=this.room?.id??this.latest.matchId,pending=this.savedOrder();
  const v=this.accept(await this.request({op:'leave'}));
  this.stop();
  if(v.status==='idle'&&id&&pending?.matchId===id){
   this.resolved=pending;this.cleanResolved();
  }
  this.session.pending=null;
  return v;
 }
 async command(command){
  if(this.stale)throw Error(refreshMessage);
  // A rival move can already be committed on the server while its reply is
  // in flight. Wait only for an explicit concession, never retarget a move.
  if(command.type==='concede'&&this.advancing){
   const epoch=this.epoch,id=this.room?.id;
   try{await this.advancing;}catch{
    // A lost response can hide a committed rival order. Read the server
    // first. Never apply the concession to a new game or a finished one.
    if(epoch!==this.epoch)throw Error('Match changed.');
    try{await this.status();}catch{throw Error('Rival move not confirmed. Reconnect and try conceding again.');}
   }
   if(epoch!==this.epoch||this.room?.id!==id)throw Error('Match changed.');
   if(this.room.phase==='ended')return this.latest;
  }
  if(this.session.pending||this.sending)throw Error('Your last move is still syncing.');
  if(!this.room?.id||this.latest.status!=='matched')throw Error('No authenticated match.');
  const epoch=this.epoch;
  const pending={op:'command',matchId:this.room.id,revision:this.room.revision,requestId:localSaveId(),command:structuredClone(command)};
  const claim=claimOrder(this.key,()=>{
   this.check();this.cleanResolved();
   if(epoch!==this.epoch||pending.matchId!==this.room?.id||pending.revision!==this.room.revision)throw Error('Match changed. Check your move.');
   if(this.session.pending||this.sending||this.savedOrder())throw Error('A saved move is still syncing. Reconnect to resume it.');
   this.saveOrder(pending);
   return true;
  },()=>this.sameOrder(pending,this.savedOrder()));
  if(claim)await claim;
  if(epoch!==this.epoch)return;
  this.session.pending=pending;return this.flush();
 }
 async submitPending(){
  const pending=this.session.pending,epoch=this.epoch;
  try{return await this.request(pending);}catch(error){
   if(error.status!==409||pending.command.type!=='concede'||epoch!==this.epoch)throw error;
   // A human opponent may have moved before the next poll. Only a confirmed
   // concession is independent of the board position. Preserve its request ID.
   const current=await this.status();
   if(this.epoch!==epoch||this.session.pending!==pending||current.room?.id!==pending.matchId)throw error;
   if(current.room.phase==='ended')return current;
   if(current.room.phase!=='playing'||current.room.revision<=pending.revision)throw error;
   if(!this.sameOrder(pending,this.savedOrder()))throw error;
   this.saveOrder({...pending,revision:current.room.revision});
   pending.revision=current.room.revision;
   return this.request(pending);
  }
 }
 async flush(retry=false){
  if(!this.session.pending||this.sending)return;
  const pending=this.session.pending,epoch=this.epoch;
  this.check();
  if(!this.sameOrder(pending,this.savedOrder())){
   this.session.pending=null;
   return this.status();
  }
  this.sending=true;this.setConnection('sending');
  try{
   const v=await this.submitPending();
   this.settle(pending);return this.accept(v);
  }catch(e){
   if(epoch!==this.epoch||e.status===412)throw e;
   this.check();
   // An interrupted 2xx body is an uncertain acknowledgement. Keep its retry ID.
   if(e.status>=400&&e.status<500){
    this.settle(pending);
    // A different tab may have left the previous match. A successful
    // authenticated snapshot of the new assignment keeps its poll alive.
    let current;
    try{current=await this.status();}catch{/* Preserve the command error. */}
    if(retry&&e.status===403&&current&&current.room?.id!==pending.matchId)return current;
    throw e;
   }
   this.failures++;this.setConnection('reconnecting');throw Error('Connection lost. Move kept for retry.');
  }finally{this.sending=false;if(epoch===this.epoch&&!this.stale){this.setConnection(this.session.pending?'reconnecting':'connected');this.pollLater();}}
 }
 pollLater(){
  clearTimeout(this.timer);
  if(!this.running||this.latest.status==='abandoned'||this.latest.status==='idle'&&!this.failures||this.room?.phase==='ended'&&!this.latest.rewardPending)return;
  const base=typeof document!=='undefined'&&document.hidden?5000:900;
  const delay=this.failures?Math.min(12000,Math.max(base,900*2**Math.min(4,this.failures)))+Math.floor(Math.random()*250):base;
  this.timer=setTimeout(()=>this.poll(),delay);
 }
 async poll(){
  if(!this.running||this.advancing)return;
  const epoch=this.epoch;
  this.cleanResolved();
  try{
   if(this.session.pending)await this.flush(true);
   else if(!this.sending){
    const room=this.room;
    // On a failed step, recover by a read-only fresh snapshot first. A lost
    // response may already have committed that revision. Never submit a stale
    // step blindly or hide a recoverable server error behind an automatic loss.
    if(!this.failures&&room?.aiAdvance&&room.phase==='playing'&&room.state.activeTeam!==room.you){
     // Only defer issuing a new AI command. Human snapshots, reconnects,
     // pending writes and settlement must still progress during animation.
     if(this.deferAI(room))return;
     const step=this.request({op:'advance',matchId:room.id,revision:room.revision}).then(v=>this.accept(v));
     this.advancing=step;
     try{await step;}finally{if(this.advancing===step)this.advancing=null;}
    }else await this.status();
   }
  }catch(e){if(epoch!==this.epoch||e.status===412)return;if([401,403,410].includes(e.status)){this.setConnection('expired');this.stop();}else{this.failures++;this.setConnection('reconnecting');}}
  finally{if(epoch===this.epoch)this.pollLater();}
 }
 stop(){this.running=false;this.advancing=null;clearTimeout(this.timer);this.epoch++;this.connectionState=null;}
}
