// Authoritative account-match transport. Uses a single account token and sends
// only a narrow legal command; snapshots, turns and reward receipts are server owned.
import {Account} from './account.js';
export class RankedRoom{
 constructor({account=new Account(),changed=()=>{},connection=()=>{},request=null,deferAI=()=>false}={}){
  this.account=account;this.owner=account.session?.username?.toLowerCase();this.token=account.session?.token;
  this.changed=changed;this.connection=connection;this.deferAI=deferAI;this.connectionState=null;this.inject=request;
  this.session={pending:null};this.room=null;this.latest={status:'idle'};this.running=false;this.sending=false;this.timer=null;this.epoch=0;this.failures=0;this.key='relay.canonical.pending:'+this.owner;
  try{const old=JSON.parse(localStorage.getItem(this.key)||'null');if(old?.owner===this.owner)this.session.pending=old.pending;}catch{}
 }
 setConnection(status){if(this.connectionState!==status){this.connectionState=status;this.connection(status);}}
 check(){if(!this.token||this.account.read()?.token!==this.token)throw Object.assign(Error('Your account changed. Sign in before resuming.'),{status:401});}
 persist(){try{if(this.session.pending)localStorage.setItem(this.key,JSON.stringify({owner:this.owner,pending:this.session.pending}));else localStorage.removeItem(this.key);}catch{}}
 async request(body=null){
  this.check();const epoch=this.epoch;
  if(this.inject){const x=await this.inject(body);this.check();if(epoch!==this.epoch)throw Error('Match view closed.');return x;}
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),15000);
  try{
   const r=await fetch(body?'/api/ranked':'/api/ranked?snapshot=1',{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+this.token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:ctrl.signal});
   const v=await r.json().catch(()=>null);this.check();if(epoch!==this.epoch)throw Error('Match view closed.');
   if(!r.ok||!v)throw Object.assign(Error(v?.error||'Match service unavailable. Retry.'),{status:r.status});
   return v;
  }finally{clearTimeout(timeout);}
 }
 accept(v,started=false){
  if(!v||!['idle','queued','matched','abandoned'].includes(v.status)||v.status==='matched'&&!v.room?.state)throw Error('Invalid match authority response.');
  if(v.owner&&v.owner!==this.owner)throw Error('Wrong account match.');
  if(v.room&&this.room&&v.room.id===this.room.id&&v.room.revision<this.room.revision)return this.latest;
  const fresh=!!(v.room?.phase==='playing'&&v.room.revision===0&&(started||this.latest.status==='queued'));
  this.latest=v;this.room=v.room||null;this.failures=0;
  this.changed(v,fresh);this.setConnection('connected');return v;
 }
 async status(){return this.accept(await this.request());}
 async resume(){this.running=true;try{if(this.session.pending){try{await this.flush();}catch{}}
  const v=await this.status();this.pollLater();return v;}catch(e){this.failures++;this.setConnection('reconnecting');this.pollLater();throw e;}}
 async queue(deckId){return this.begin({op:'queue',...(deckId?{deckId}:{})});}
 async start({mode,deckId,stageId}={}){return this.begin({op:'start',mode,...(deckId?{deckId}:{}),...(stageId?{stageId}:{})});}
 async begin(body){
  this.running=true;try{const v=this.accept(await this.request(body),true);this.pollLater();return v;}catch(e){this.failures++;this.setConnection('reconnecting');this.pollLater();throw e;}
 }
 async cancel(){const v=this.accept(await this.request({op:'cancel'}));if(v.status==='idle')this.stop();else this.pollLater();return v;}
 async leave(){const v=this.accept(await this.request({op:'leave'}));this.stop();this.session.pending=null;this.persist();return v;}
 async command(command){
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
  this.session.pending={op:'command',matchId:this.room.id,revision:this.room.revision,requestId:globalThis.crypto.randomUUID(),command:structuredClone(command)};
  this.persist();return this.flush();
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
   pending.revision=current.room.revision;this.persist();
   return this.request(pending);
  }
 }
 async flush(){
  if(!this.session.pending||this.sending)return;
  this.sending=true;this.setConnection('sending');
  try{
   const v=await this.submitPending();
   this.session.pending=null;this.persist();return this.accept(v);
  }catch(e){
   if(e.status&&e.status<500){this.session.pending=null;this.persist();try{await this.status();}catch{}throw e;}
   this.failures++;this.setConnection('reconnecting');throw Error('Connection lost. Move kept for retry.');
  }finally{this.sending=false;this.setConnection(this.session.pending?'reconnecting':'connected');this.pollLater();}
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
  try{
   if(this.session.pending)await this.flush();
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
  }catch(e){if([401,403,410].includes(e.status)){this.setConnection('expired');this.stop();}else{this.failures++;this.setConnection('reconnecting');}}
  finally{this.pollLater();}
 }
 stop(){this.running=false;this.advancing=null;clearTimeout(this.timer);this.epoch++;this.connectionState=null;}
}
