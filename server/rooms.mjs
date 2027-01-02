import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {compatibleRoom,requireCurrentClient} from '../dist/family/online-rules.js';
import * as E from '../dist/engine.js';
import {validateBattleCommand,recordBytes,RECORD_BYTE_BUDGET} from './battle-command-schema.mjs';
import {privateDrawPreview} from './private-draw-preview.mjs';
import content from '../dist/content.json' with {type:'json'};
E.configure(content);
export const PROTOCOL=1;
const TTL=7*24*60*60*1000;
const hash=value=>createHash('sha256').update(value).digest('hex');
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const requireThat=(ok,status,message)=>{if(!ok)fail(status,message);};
const cleanName=value=>String(value||'Player').trim().slice(0,24)||'Player';
const roomKey=id=>'rooms/'+id;
const tokenValid=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token);
function seatFor(room,token){const digest=hash(token);return ['S','N'].find(t=>room.players[t]&&timingSafeEqual(Buffer.from(digest),Buffer.from(room.players[t].tokenHash)));}
// withLegacy switches the engine's synchronous view. Never hold it over I/O.
const underRules=(room,run)=>E.withMatchRules(room,run);
function deckFor(value,room){
 requireThat(value&&Array.isArray(value.characters)&&Array.isArray(value.commonCards)&&
  [...value.characters,...value.commonCards].every(id=>typeof id==='string'),400,'Choose a valid deck.');
 const deck={name:String(value.name||'My crew').slice(0,50),characters:value.characters,commonCards:value.commonCards};
 try{underRules(room,()=>{
  E.validateDeck(deck,{size:room.objective==='assault'?4:3});
  if(room.familyVersion===1){
   const faction=E.factionOf(deck);
   requireThat(value.faction===undefined||value.faction===faction,400,'Choose one faction.');
   requireThat(value.generalId===undefined||value.generalId===E.C.generals.find(g=>g.faction===faction)?.id,400,'Choose your faction’s General.');
  }
 });}catch(error){fail(400,error.message);}
 return deck;
}
function checkRoom(room){
 requireThat(compatibleRoom(room),409,'This room needs another game version. Refresh to reconnect.');
}
// New receipts bind each seat's request ID to a validated action. Older rooms
// have bare ID strings, which remain acknowledgements of past deliveries.
function commandReceipt(seat,id,command){
 const fingerprint=hash(JSON.stringify(command,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
  ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v));
 return {id:seat+':'+id,fingerprint};
}
function acknowledged(room,receipt){
 const prior=room.receipts.find(x=>x===receipt.id||x.id===receipt.id);
 if(!prior)return false;
 requireThat(typeof prior==='string'||prior.fingerprint===receipt.fingerprint,409,'Request ID already used for a different move.');
 return true;
}
// Neither hand identities, future draw order, RNG nor unrevealed deck lists leave the server.
export function playerView(room,seat){
 return underRules(room.state||room,()=>projectRoom(room,seat));
}
function projectRoom(room,seat){
 const out={id:room.id,revision:room.revision,phase:room.phase,objective:room.objective,mapId:room.mapId,expiresAt:room.expiresAt,contentHash:room.contentHash,you:seat,players:{},state:null};
 if((room.state||room).familyVersion===1)out.familyVersion=1;
 if(room.progression)out.progression={kind:room.progression.kind};
 for(const t of ['S','N']){const p=room.players[t];out.players[t]=p?{name:p.name,ready:!!p.deck,...(t===seat?{deck:p.deck}:{} )}:null;}
 if(!room.state)return out;
 const drawPreview=privateDrawPreview(room.state,seat,E.legalActions);if(drawPreview)out.drawPreview=drawPreview;
 const s=structuredClone(room.state),known=new Set();s.history=[];s.rngByTeam={S:1,N:1};
 // Whiteout's explicitly equipped second evolution is the *only* Rime spell that
 // inspects its own top two. No extra opponent, inactive-seat, or reserve information.
 let whiteoutPeek=[];if(s.collectionRules&&s.phase==='actions'&&s.activeTeam===seat&&s.players[seat]?.drawPile.length>=2){
 const u=s.units[seat+':whiteout'];if(u?.position&&!E.frozen(s,u))for(const id of s.players[seat].hand){const ci=s.cardInstances[id];if(ci?.definitionId!=='sig_whiteout_deepfreeze'||ci.owner!==seat||!ci.training?.evolutions?.includes('sig_whiteout_deepfreeze.2.b'))continue;
 if(E.legalActions(room.state,{actorId:u.id,cardId:id}).some(c=>c.rimeSignature?.id==='sig_whiteout_deepfreeze.2.b')){whiteoutPeek=s.players[seat].drawPile.slice(0,2);break;}}
 }

 for(const t of ['S','N']){
  const p=s.players[t];p.discardPile.forEach(id=>known.add(id));
  if(t===seat)p.hand.forEach(id=>known.add(id));else p.hand=p.hand.map((_,i)=>`${t}:hidden-hand:${i}`);
  p.drawPile=p.drawPile.map((id,i)=>t===seat&&i<whiteoutPeek.length&&whiteoutPeek[i]===id?(known.add(id),id):`${t}:hidden-draw:${i}`);
 }
 // Opponents see the same board, paid reservations and status effects, not the
 // internal prerequisites tracked for someone's unrevealed spell choices. The
 // owner retains these bookkeeping receipts for their legal next action.
 for(const u of Object.values(s.units))if(u.team!==seat){
  delete u.bownTracked;
  if(u.bown){for(const key of ['runner','armor','follow','patient','lastPack'])delete u.bown[key];if(!Object.keys(u.bown).length)delete u.bown;}
  if(u.cfo){for(const key of ['share','attacker','counter','armor','departure','runner','cap','rally'])delete u.cfo[key];if(!Object.keys(u.cfo).length)delete u.cfo;}
 }
 // Older private saves may contain the originally revealed instance. Expose only its historical face, never the hidden card handle.
 for(const u of Object.values(s.units)){const v=u.bown?.shownTop;if(v&&Object.hasOwn(v,'id')){const face=s.cardInstances[v.id]?.definitionId;delete v.id;if(face)v.definitionIdAtReveal=face;}}
 E.structures(s).forEach(b=>b.cardId&&known.add(b.cardId));
 s.cardInstances=Object.fromEntries(Object.entries(s.cardInstances).filter(([id])=>known.has(id)));
 out.state=s;return out;
}
export function createRoomsHandler(store,{now=()=>Date.now(),random=randomBytes,collectionService=null}={}){
 const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
 return async request=>{
  try{
   const url=new URL(request.url);
   if(request.method==='GET'&&url.searchParams.has('health'))return response({ok:true,protocol:PROTOCOL,contentHash:E.CONTENT_HASH});
   requireThat(['GET','POST'].includes(request.method),405,'Use GET or POST.');
   requireThat(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'Use the game on the same site as this room.');
   const token=request.headers.get('authorization')?.replace(/^Bearer /,'');requireThat(tokenValid(token),401,'Rejoin using the browser that created your player seat.');
   let body={};if(request.method==='POST'){const raw=await request.text();requireThat(raw.length<=32768,413,'Request is too large.');try{body=JSON.parse(raw);}catch{fail(400,'Invalid request.');}requireThat(body&&typeof body==='object'&&!Array.isArray(body),400,'Invalid request.');}
   requireCurrentClient(request);
   const op=request.method==='GET'?'get':body.op;
   if(op==='create'){
    const id=hash(token).slice(0,16).toUpperCase(),key=roomKey(id),existing=await store.getWithMetadata(key,{type:'json'});
    function resumeHost(saved){
     requireThat(saved&&seatFor(saved,token)==='S',409,'Room creation is already in progress. Try again.');
     requireThat(saved.expiresAt>now(),410,'This room expired. Create a new player seat.');
     checkRoom(saved);return response(playerView(saved,'S'));
    }
    if(existing?.data)return resumeHost(existing.data);
    requireThat(body.contentHash===E.CONTENT_HASH,409,'The game was updated. Refresh before creating a room.');
    const objective=body.objective||'assault';requireThat(['assault','heist'].includes(objective),400,'Unknown game mode.');requireThat(content.maps.some(m=>m.id===body.mapId),400,'Unknown arena.');
    const rules={objective,...(objective==='assault'&&E.C.familyVersion===1?{familyVersion:1}:{})};
    const room={id,revision:0,phase:'lobby',...rules,mapId:body.mapId,createdAt:now(),expiresAt:now()+TTL,contentHash:underRules(rules,()=>E.CONTENT_HASH),players:{S:{name:cleanName(body.name),tokenHash:hash(token),deck:deckFor(body.deck,rules)},N:null},state:null,receipts:[]};
    if(body.collectionFormat&&body.collectionFormat!=='baseline'){
     requireThat(collectionService,400,'Collection matches are not available on this server.');try{room.progression=collectionService.policy(body.collectionFormat);Object.assign(room.players.S,await collectionService.seat(request,room.progression.kind,body.selectedBranches));}catch(err){fail(err.status>=500?err.status:400,err.message);}}
    const result=await store.set(key,JSON.stringify(room),{onlyIfNew:true});
    if(!result.modified)return resumeHost((await store.getWithMetadata(key,{type:'json'}))?.data);
    return response(playerView(room,'S'),201);
   }
   const id=String(body.roomId||url.searchParams.get('room')||'').replaceAll('-','').toUpperCase();requireThat(/^[A-F0-9]{16}$/.test(id),400,'Enter a valid room code.');
   const key=roomKey(id),entry=await store.getWithMetadata(key,{type:'json'});requireThat(entry?.data,404,'Room not found. Check the invite link or code.');
   const room=entry.data;requireThat(room.expiresAt>now(),410,'This room has expired. Create a new one.');checkRoom(room);
   let seat=seatFor(room,token);
   if(op==='join'&&seat)return response(playerView(room,seat));
   if(op==='join'&&!seat){requireThat(room.phase==='lobby'&&!room.players.N,409,'Both player seats are taken.');room.players.N={name:cleanName(body.name),tokenHash:hash(token),deck:null};if(room.progression){requireThat(collectionService,409,'Collection service unavailable.');if(body.collectionFormat!==room.progression.kind)return response({error:'Confirm this room’s collection format first.',requiredCollectionFormat:room.progression.kind},409);try{Object.assign(room.players.N,await collectionService.seat(request,room.progression.kind,body.selectedBranches));}catch(err){fail(err.status>=500?err.status:400,err.message);}}seat='N';}
   else requireThat(seat,403,'This browser does not own a player seat in that room.');
   if(op==='get')return response(playerView(room,seat));
   let command,receipt;
   if(op==='command'){
    requireThat(typeof body.requestId==='string'&&/^[\w-]{16,80}$/.test(body.requestId),400,'Invalid move request.');
    command=validateBattleCommand(body.command);
    receipt=commandReceipt(seat,body.requestId,command);
    if(acknowledged(room,receipt))return response(playerView(room,seat));
   }
   // Conceding your own seat does not depend on a board position or whose turn it is.
   const conceding=op==='command'&&body.command?.type==='concede';
   if(op!=='join')requireThat(Number.isInteger(body.revision)&&(body.revision===room.revision||conceding),409,'The room changed. Syncing the latest position.');
   if(op==='deck'){
    requireThat(room.phase==='lobby',409,'The match already started.');room.players[seat].deck=deckFor(body.deck,room);room.players[seat].name=cleanName(body.name||room.players[seat].name);
    if(room.progression?.kind==='friend-equalized'&&body.selectedBranches){requireThat(collectionService,409,'Collection service unavailable.');try{Object.assign(room.players[seat],await collectionService.seat(request,'friend-equalized',body.selectedBranches));}catch(err){fail(err.status>=500?err.status:400,err.message);}}
   }else if(op==='start'){
    requireThat(seat==='S',403,'Only the host can start the match.');requireThat(room.phase==='lobby'&&room.players.S.deck&&room.players.N?.deck,409,'Both players must choose a deck first.');
    // Revalidate both persisted recipes before createMatch can complete any cards.
    for(const team of ['S','N'])deckFor(room.players[team].deck,room);
    let progression=null;if(room.progression){requireThat(collectionService,409,'Collection service unavailable.');try{progression=await collectionService.resolve(room);}catch(err){fail(err.status>=500?err.status:409,err.message);}}
    room.state=underRules(room,()=>E.createMatch({familyVersion:room.familyVersion??0,progression,deploymentMode:'paid',south:room.players.S.deck,north:room.players.N.deck,objective:room.objective,mapId:room.mapId,mode:'online',seed:random(4).readUInt32LE(),firstTeam:random(1)[0]%2?'S':'N'}));room.contentHash=room.state.contentHash;room.phase='playing';E.invariants(room.state);
   }else if(op==='command'){
    requireThat(room.phase==='playing'&&room.state?.phase==='actions',409,'This match is not active.');
    requireThat(command&&['basic','play','ultimateSignal','general','structure','travel','thaw','cycle','end','concede','deploy','construct'].includes(command.type)||command&&(room.state.collectionRules||room.state.mantle&&command.type==='mantleOrder')&&['mantleOrder','passiveOrder','bloomOrder','nominateMender','brambleRelease','packTransfer','ownedBrambleMove'].includes(command.type),400,'Unknown game action.');
    requireThat(command.type==='concede'||room.state.activeTeam===seat,403,'It is your friend’s turn.');
    if(command.type==='concede'){requireThat(!command.team||command.team===seat,403,'May only concede your own seat.');command={...command,team:seat};}
    requireThat(room.state.history.length<1024||command.type==='concede',409,'Match history limit reached. Start a new room.');
    // A concession names its owner in history. Preserve the turn so replay ends on the same seat.
    try{room.state=E.apply(room.state,command);E.invariants(room.state);}catch(error){fail(400,error.message);}
    room.phase=room.state.phase==='ended'?'ended':'playing';room.receipts.push(receipt);
   }else requireThat(op==='join',400,'Unknown room action.');
   checkRoom(room);
   room.revision++;room.expiresAt=now()+TTL;
   const encoded=JSON.stringify(room);requireThat(recordBytes(encoded)<=RECORD_BYTE_BUDGET,409,'Room storage limit reached. Start a new room.');
   const result=await store.set(key,encoded,{onlyIfMatch:entry.etag});
   // A concurrent retry may already have claimed this seat or applied this move.
   if(!result.modified&&(op==='join'||receipt)){
    const latest=(await store.getWithMetadata(key,{type:'json'}))?.data;
    if(latest&&latest.expiresAt>now()&&seatFor(latest,token)===seat&&(op==='join'||acknowledged(latest,receipt))){
     checkRoom(latest);
     return response(playerView(latest,seat));
    }
   }
   requireThat(result.modified,409,'Another request updated the room. Syncing the latest position.');return response(playerView(room,seat));
  }catch(error){if(!error.status)console.error('Room service:',error);return response({error:error.status?error.message:'Room service is unavailable. Please retry.'},error.status||503);}
 };
}
