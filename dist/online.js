export const ROOM_API='/.netlify/functions/relay-rooms';
const STORAGE='relay.online.v1';
export const roomToken=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(n=>n.toString(16).padStart(2,'0')).join('');
export class FriendRoom{
 constructor({changed=()=>{},connection=()=>{},accountSession=()=>null}={}){this.changed=changed;this.connection=connection;this.accountSession=accountSession;this.room=null;this.session=null;this.timer=null;this.running=false;this.sending=false;this.serial=0;}
 saved(){try{return JSON.parse(localStorage.getItem(STORAGE)||'null');}catch{return null;}}
 persist(){localStorage.setItem(STORAGE,JSON.stringify(this.session));}
 async request(body=null){
  if(location.protocol==='file:')throw new Error('Friend matches: open hosted game. Offline: solo/pass-and-play.');
  const session=this.session,controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch(ROOM_API+(body?'':'?room='+this.session.roomId),{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+this.session.token,...(body&&['create','join','deck','start'].includes(body.op)&&this.accountSession()?{'X-Relay-Account-Session':this.accountSession()}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify({...body,roomId:this.session.roomId}):undefined,signal:controller.signal});
   let data;try{data=await response.json();}catch{throw new Error('Rooms need the hosted game’s server. Open the website.');}
   if(!response.ok)throw Object.assign(new Error(data.error||'Room sync failed.'),{status:response.status,requiredCollectionFormat:data.requiredCollectionFormat});if(session!==this.session)throw new Error('Room session changed.');return data;
  }finally{clearTimeout(timeout);}
 }
 accept(room){if(this.room&&room.revision<this.room.revision)return;this.room=room;this.session.team=room.you;this.session.roomId=room.id;this.persist();this.connection('connected');this.changed(room);}
 async create(options){this.stop();this.session={token:roomToken(),roomId:null,team:'S',creating:options,pending:null};this.persist();return this.resume();}
 async join(roomId,name,collectionFormat='baseline'){this.stop();const old=this.saved();this.session=old?.roomId===roomId?old:{token:roomToken(),roomId,team:'N',joining:{name,collectionFormat},pending:null};if(this.session.joining)this.session.joining={name,collectionFormat};this.persist();return this.resume();}
 async resume(){
  this.session??=this.saved();if(!this.session)throw new Error('No saved online room.');
  let room;if(this.session.creating){room=await this.request({op:'create',...this.session.creating});delete this.session.creating;}
  else if(this.session.joining){room=await this.request({op:'join',...this.session.joining});delete this.session.joining;}
  else room=await this.request();
  this.accept(room);this.running=true;this.queue();return room;
 }
 async update(op,values={}){const room=await this.request({op,revision:this.room.revision,...values});this.accept(room);return room;}
 async command(command){
  if(this.session.pending||this.sending)throw new Error('Your last move is still syncing.');
  this.session.pending={op:'command',requestId:crypto.randomUUID(),revision:this.room.revision,command};this.persist();await this.flush();
 }
 async flush(){
  if(!this.session?.pending||this.sending)return;this.sending=true;this.connection('sending');
  try{const room=await this.request(this.session.pending);this.session.pending=null;this.persist();this.accept(room);}
  catch(error){if(error.status&&error.status<500){this.session.pending=null;this.persist();const room=await this.request();this.accept(room);throw error;}this.connection('reconnecting');throw new Error('Connection lost. Move saved; retrying.');}
  finally{this.sending=false;this.connection(this.session?.pending?'reconnecting':'connected');}
 }
 queue(){clearTimeout(this.timer);if(!this.running)return;this.timer=setTimeout(()=>this.poll(),document.hidden?8000:1500);}
 async poll(){
  if(!this.running)return;
  try{if(this.session.pending)await this.flush();else if(!this.sending){const room=await this.request();if(!this.room||room.revision>this.room.revision)this.accept(room);else this.connection('connected');}}
  catch(error){this.connection(error.status===410?'expired':'reconnecting');if([401,403,404,410].includes(error.status))this.stop();}
  this.queue();
 }
 stop(){this.running=false;clearTimeout(this.timer);this.serial++;this.room=null;}
 leave(){this.stop();this.session=null;localStorage.removeItem(STORAGE);}
}
