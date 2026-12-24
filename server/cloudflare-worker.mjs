import {createRoomsHandler} from './rooms.mjs';
import {createAccountsHandler} from './accounts.mjs';
import {cloudflareStore} from './cloudflare-store.mjs';
import {releaseProgressionCatalog} from './progression-catalog.mjs';
import {createProgressionAuthority} from './progression-authority.mjs';

const offline=()=>Response.json({error:'Account-backed progression is not released on this server yet. Fixed-stat practice and existing friend games remain available.'},{status:503,headers:{'Cache-Control':'no-store, private'}});
export default {
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  const room=path==='/api/rooms'||path==='/.netlify/functions/relay-rooms';
  const account=path==='/api/accounts'||path==='/.netlify/functions/relay-accounts';
  const progression=['/api/progression','/api/ranked','/api/chests'].includes(path);
  if(!room&&!account&&!progression) {
   if(path.startsWith('/api/')||path.startsWith('/.netlify/functions/'))return Response.json({error:'Not found.'},{status:404});
   return env.ASSETS.fetch(request);
  }
  // Only trust the client address Cloudflare sets, not browser forwarding headers.
  const headers=new Headers(request.headers);
  headers.delete('x-forwarded-for');headers.delete('x-nf-client-connection-ip');
  headers.set('x-nf-client-connection-ip',headers.get('cf-connecting-ip')||'unknown');
  const incoming=new Request(request,{headers});
  const accounts=createAccountsHandler(cloudflareStore(env.RELAY_DB,'accounts'));
  if(account)return accounts(incoming);
  // Rollback flag affects new progression routes only; old account and baseline
  // room records keep the identical namespace, CAS semantics and storage.
  let authority=null;
  if(env.RELAY_PROGRESSION_ENABLED==='1'){
   try{authority=createProgressionAuthority({store:cloudflareStore(env.RELAY_DB,'progression'),accountsHandler:accounts,catalog:releaseProgressionCatalog()});}
   catch(e){console.error('Progression release gate:',e.message);if(progression)return offline();}
  }
  if(progression)return authority?authority.handler(incoming):offline();
  return createRoomsHandler(cloudflareStore(env.RELAY_DB,'rooms'),{collectionService:authority?.collectionRoomService})(incoming);
 }
};
