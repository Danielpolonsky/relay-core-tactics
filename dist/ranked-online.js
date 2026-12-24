// Authoritative account-match transport. Uses a single account token and sends
// only a narrow legal command; snapshots, turns and reward receipts are server owned.
import {Account} from './account.js';
export class RankedRoom{
 constructor({account=new Account(),changed=()=>{},connection=()=>{},request=null}={}){
  this.account=account;this.owner=account.session?.username?.toLowerCase();this.token=account.session?.token;
  this.changed=changed;this.connection=connection;this.connectionState=null;this.inject=request;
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
 accept(v){
  if(!v||!['idle','queued','matched','abandoned'].includes(v.status)||v.status==='matched'&&!v.room?.state)throw Error('Invalid match authority response.');
  if(v.owner&&v.owner!==this.owner)throw Error('Wrong account match.');
  if(v.room&&this.room&&v.room.id===this.room.id&&v.room.revision<this.room.revision)return this.latest;
  this.latest=v;this.room=v.room||null;this.failures=0;
  this.changed(v);this.setConnection('connected');return v;
 }
 async status(){return this.accept(await this.request());}
 async resume(){this.running=true;try{if(this.session.pending){try{await this.flush();}catch{}}
  const v=await this.status();this.pollLater();return v;}catch(e){this.failures++;this.setConnection('reconnecting');this.pollLater();throw e;}}
 async queue(deckId){return this.begin({op:'queue',...(deckId?{deckId}:{})});}
 async start({mode,deckId,stageId}={}){return this.begin({op:'start',mode,...(deckId?{deckId}:{}),...(stageId?{stageId}:{})});}
 async begin(body){
  this.running=true;try{const v=this.accept(await this.request(body));this.pollLater();return v;}catch(e){this.failures++;this.setConnection('reconnecting');this.pollLater();throw e;}
 }
 async cancel(){const v=this.accept(await this.request({op:'cancel'}));if(v.status==='idle')this.stop();else this.pollLater();return v;}
 async leave(){const v=this.accept(await this.request({op:'leave'}));this.stop();this.session.pending=null;this.persist();return v;}
 async command(command){
  if(this.session.pending||this.sending)throw Error('Your last move is still syncing.');
  if(!this.room?.id||this.latest.status!=='matched')throw Error('No authenticated match.');
  this.session.pending={op:'command',matchId:this.room.id,revision:this.room.revision,requestId:globalThis.crypto.randomUUID(),command:structuredClone(command)};
  this.persist();return this.flush();
 }
 async flush(){
  if(!this.session.pending||this.sending)return;
  this.sending=true;this.setConnection('sending');
  try{
   const v=await this.request(this.session.pending);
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
  if(!this.running)return;
  try{
   if(this.session.pending)await this.flush();
   else if(!this.sending){
    const room=this.room;
    // On a failed step, recover by a read-only fresh snapshot first. A lost
    // response may already have committed that revision. Never submit a stale
    // step blindly or hide a recoverable server error behind an automatic loss.
    if(!this.failures&&room?.aiAdvance&&room.phase==='playing'&&room.state.activeTeam!==room.you){
     this.accept(await this.request({op:'advance',matchId:room.id,revision:room.revision}));
    }else await this.status();
   }
  }catch(e){if([401,403,410].includes(e.status)){this.setConnection('expired');this.stop();}else{this.failures++;this.setConnection('reconnecting');}}
  finally{this.pollLater();}
 }
 stop(){this.running=false;clearTimeout(this.timer);this.epoch++;this.connectionState=null;}
}
