import {rulesHeaders,checkSnapshot,refreshMessage} from './family/online-rules.js';
import * as E from './engine.js';
import {claimOrder} from './extras.js';
import {localSaveId} from './local-save-id.js';
export const ROOM_API='/.netlify/functions/relay-rooms';
const STORAGE='relay.online.v1';
export const roomToken=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(n=>n.toString(16).padStart(2,'0')).join('');
export class FriendRoom{
 constructor({changed=()=>{},connection=()=>{},accountSession=()=>null}={}){this.changed=changed;this.connection=connection;this.accountSession=accountSession;this.room=null;this.session=null;this.timer=null;this.running=false;this.sending=false;this.serial=0;this.resolved=null;}
 read(){
  const raw=localStorage.getItem(STORAGE);
  try{return JSON.parse(raw||'null');}catch{return null;}
 }
 saved(){try{return this.read();}catch{return null;}}
 persist(next=this.session){localStorage.setItem(STORAGE,JSON.stringify(next));}
 owns(saved){return !!this.session&&!!saved&&saved.token===this.session.token&&saved.roomId===this.session.roomId;}
 // Only the request being resolved may remove its durable retry. Another
 // tab can already have moved on to a different order or even another room.
 settle(pending){
  this.session.pending=null;
  this.resolved=pending.requestId;
  this.cleanResolved();
 }
 cleanResolved(){
  if(!this.resolved)return;
  try{
   const saved=this.read();
   if(this.owns(saved)&&saved.pending?.requestId===this.resolved)this.persist({...saved,pending:null});
   this.resolved=null;
  }catch{/* Retry only storage cleanup on the next poll, never the resolved move. */}
 }
 async request(body=null){
  const serial=this.serial;
  try{
   const room=await this.fetchRoom(body);
   if(serial!==this.serial)throw Error('Room session changed.');
   if(E.C){
    checkSnapshot(room,this.room);
    if(this.session.roomId&&this.session.roomId!==room.id||!this.session.joining&&this.session.team!==room.you)
     throw Object.assign(Error(refreshMessage),{status:412});
   }
   return room;
  }catch(error){
   if(serial===this.serial&&error.status===412){
    this.running=false;clearTimeout(this.timer);this.stale=true;this.connection('stale');
   }
   throw error;
  }
 }
 async fetchRoom(body=null){
  if(location.protocol==='file:')throw new Error('Friend matches: open hosted game. Offline: solo/pass-and-play.');
  const session=this.session,controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch(ROOM_API+(body?'':'?room='+this.session.roomId),{method:body?'POST':'GET',cache:'no-store',headers:{...rulesHeaders(),Authorization:'Bearer '+this.session.token,...(body&&['create','join','deck','start'].includes(body.op)&&this.accountSession()?{'X-Relay-Account-Session':this.accountSession()}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify({...body,roomId:this.session.roomId}):undefined,signal:controller.signal});
   let data;try{data=await response.json();}catch{throw new Error('Rooms need the hosted game’s server. Open the website.');}
   if(!response.ok)throw Object.assign(new Error(data.error||'Room sync failed.'),{status:response.status,requiredCollectionFormat:data.requiredCollectionFormat});if(session!==this.session)throw new Error('Room session changed.');return data;
  }finally{clearTimeout(timeout);}
 }
 accept(room){
  if(this.room&&room.revision<this.room.revision)return;
  // The initial create/join replaces a provisional seat. Ordinary room
  // reads only refresh the board. Never write an older tab's retry state.
  const session=this.session;
  if(session.creating||session.joining){
   const saved=this.saved();
   const next={roomId:room.id,team:room.you,token:session.token,pending:session.pending};
   if(this.owns(saved?.attempt)||(this.owns(saved)&&(saved.creating||saved.joining)))this.persist(next);
   else if(!this.owns(saved)||saved.roomId!==room.id)throw new Error('The saved room changed. Reconnect to continue.');
   Object.assign(session,next);delete session.creating;delete session.joining;
  }
  this.stale=false;this.room=room;this.connection('connected');this.changed(room);
 }
 // Preserve a working seat until the new room confirms entry. Retain
 // the new token too, so a lost join reply can be retried with the same seat.
 enter(session,old){
  this.stop();this.session=session;
  this.persist(old&&!old.creating&&!old.joining?{...old,attempt:session}:session);
  return this.resume();
 }
 async create(options){
  return this.enter({token:roomToken(),roomId:null,team:'S',creating:options,pending:null},this.read());
 }
 // Invite the other seat to a fresh room. The terminal board, receipts
 // and tokens remain isolated, even after a lost create acknowledgement.
 async rematch(){
  const room=this.room,old=this.read();
  if(!room||room.phase!=='ended'||room.you!=='S'||!this.owns(old)||old.pending)throw Error('Reconnect to the finished room first.');
  const prior=old.attempt?.creating&&old.attempt.rematchOf===room.id?old.attempt:null;
  const {deck,name}=room.players.S;
  E.validateDeck(deck,{size:room.objective==='assault'?4:3});
  const creating={deck,name,objective:room.objective,mapId:room.mapId,contentHash:E.CONTENT_HASH,collectionFormat:room.progression?.kind??'baseline'};
  const next=prior||{token:roomToken(),roomId:null,team:'S',creating,pending:null,rematchOf:room.id};
  try{return await this.enter(next,old);}
  catch(error){
   if(this.session===next&&!this.room){this.session=old;this.room=room;}
   throw error;
  }
 }
 async join(roomId,name,collectionFormat='baseline'){
  const old=this.read();
  if(old?.roomId===roomId&&!old.joining){this.stop();this.session=old;return this.resume();}
  const prior=old?.roomId===roomId?old:old?.attempt;
  const token=prior?.roomId===roomId?prior.token:roomToken();
  return this.enter({token,roomId,team:'N',joining:{name,collectionFormat},pending:null},old);
 }
 async resume(){
  this.session??=this.saved();if(!this.session)throw new Error('No saved online room.');
  const session=this.session,serial=this.serial;
  let room;
  try{room=await this.request(session.creating?{op:'create',...session.creating}:session.joining?{op:'join',...session.joining}:null);}
  catch(error){
   if(serial!==this.serial||session!==this.session)return;
   if(error.status&&error.status<500&&error.status!==412&&(session.joining||session.creating)){
    const saved=this.saved();
    if(this.owns(saved?.attempt)){
     delete saved.attempt;
     try{this.persist(saved);}catch{/* The original seat remains usable. */}
    }
   }
   throw error;
  }
  if(serial!==this.serial||session!==this.session)return;
  this.accept(room);this.running=true;this.queue();return room;
 }
 async update(op,values={}){
  const serial=this.serial,session=this.session;
  let room;
  try{room=await this.request({op,revision:this.room.revision,...values});}
  catch(error){if(serial!==this.serial||session!==this.session)return;throw error;}
  if(serial!==this.serial||session!==this.session)return;
  this.accept(room);return room;
 }
 async command(command){
  if(this.stale)throw Error(refreshMessage);
  const serial=this.serial,session=this.session;
  const pending={op:'command',requestId:localSaveId(),revision:this.room.revision,command:structuredClone(command)};
  const claim=claimOrder(STORAGE,()=>{
   if(serial!==this.serial||session!==this.session||pending.revision!==this.room?.revision)throw Error('The room changed. Check your move.');
   this.cleanResolved();
   const saved=this.saved();
   if(!this.owns(saved))throw Error('The saved room changed. Reconnect before moving.');
   if(session.pending||this.sending||saved.pending)throw Error('A move is still syncing. Reconnect to resume it.');
   try{this.persist({...saved,pending});}catch{throw Error('Move not sent. Free browser storage and try again.');}
   return true;
  },()=>this.saved()?.pending?.requestId===pending.requestId);
  if(claim)await claim;
  if(serial!==this.serial||session!==this.session)return;
  this.session.pending=pending;
  await this.flush(pending);
 }
 async flush(initial){
  if(!this.session?.pending||this.sending)return;
  const serial=this.serial,session=this.session,pending=session.pending;
  const current=()=>serial===this.serial&&session===this.session;
  // Only the confirming tap can submit an irreversible concession. After
  // a lost response or restart, read the server instead of conceding again.
  const concede=pending.command.type==='concede';
  if(initial!==pending){
   const saved=this.read();
   if(!this.owns(saved)||saved.pending?.requestId!==pending.requestId||concede){
    this.settle(pending);
    const room=await this.request();
    if(current())this.accept(room);
    return;
   }
  }
  let disconnected=false;
  this.sending=true;this.connection('sending');
  try{
   let response;
   try{response=await this.request(pending);}
   catch(error){
    if(!current())return;
    if(error.status===412)throw error;
    if(error.status&&error.status<500){
     this.settle(pending);
     const room=await this.request();
     if(current())this.accept(room);
     throw error;
    }
    disconnected=true;
    if(concede){
     this.settle(pending);
     throw new Error('Concession unconfirmed. Reconnect to check the match.');
    }
    throw new Error('Connection lost. Move saved; retrying.');
   }
   if(!current())return;
   this.settle(pending);this.accept(response);
  }finally{
   if(current()){this.sending=false;if(!this.stale)this.connection(disconnected||session.pending?'reconnecting':'connected');}
  }
 }
 queue(){clearTimeout(this.timer);if(!this.running)return;this.timer=setTimeout(()=>this.poll(),document.hidden?8000:1500);}
 async poll(){
  if(!this.running)return;
  this.cleanResolved();
  const serial=this.serial;
  try{
   if(this.session.pending)await this.flush();
   else if(!this.sending){
    const room=await this.request();
    if(serial!==this.serial)return;
    if(!this.room||room.revision>this.room.revision)this.accept(room);
    else this.connection('connected');
   }
  }catch(error){
   if(serial!==this.serial)return;
   if(error.status===412)return;
   const terminal=[401,403,404,410].includes(error.status);
   this.connection(terminal?'expired':'reconnecting');
   if(terminal)this.stop();
  }
  if(serial===this.serial)this.queue();
 }
 stop(){this.running=false;this.sending=false;clearTimeout(this.timer);this.serial++;this.room=null;}
 leave(){this.stop();if(this.owns(this.saved()))localStorage.removeItem(STORAGE);this.session=null;}
}
