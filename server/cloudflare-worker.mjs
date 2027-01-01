import {inbox} from './report-inbox.mjs';
import {saveBugReport} from './bug-reports.mjs';
import {createRoomsHandler} from './rooms.mjs';
import {createAccountsHandler} from './accounts.mjs';
import {createGoogleAuthHandler,googleOAuthConfig} from './google-auth.mjs';
import {cloudflareStore} from './cloudflare-store.mjs';
import {releaseProgressionCatalog} from './progression-catalog.mjs';
import {createProgressionAuthority} from './progression-authority.mjs';

const offline=()=>Response.json({error:'Account-backed progression is not released on this server yet. Fixed-stat practice and existing friend games remain available.'},{status:503,headers:{'Cache-Control':'no-store, private'}});
export default {
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  // The completion page is security-sensitive and never a cached game shell.
  if(path==='/google-auth/'||path==='/google-auth/index.html'){
   const asset=await env.ASSETS.fetch(request),headers=new Headers(asset.headers);
   headers.set('Cache-Control','no-store, private');headers.set('Referrer-Policy','no-referrer');headers.set('X-Frame-Options','DENY');
   headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
   return new Response(asset.body,{status:asset.status,statusText:asset.statusText,headers});
  }
  if(path==='/api/studio/reports')return inbox(request,env.RELAY_DB);
  if(path==='/api/bug-reports')return saveBugReport(request,cloudflareStore(env.RELAY_DB,'bug-reports'),request.headers.get('cf-connecting-ip')||'unknown');
  const room=path==='/api/rooms'||path==='/.netlify/functions/relay-rooms';
  const account=path==='/api/accounts'||path==='/.netlify/functions/relay-accounts';
  const google=path.startsWith('/api/auth/google/');
  const progression=['/api/progression','/api/ranked','/api/chests'].includes(path);
  if(!room&&!account&&!progression&&!google) {
   if(path.startsWith('/api/')||path.startsWith('/.netlify/functions/'))return Response.json({error:'Not found.'},{status:404});
   return env.ASSETS.fetch(request);
  }
  // Only trust the client address Cloudflare sets, not browser forwarding headers.
  const headers=new Headers(request.headers);
  headers.delete('x-forwarded-for');headers.delete('x-nf-client-connection-ip');
  headers.set('x-nf-client-connection-ip',headers.get('cf-connecting-ip')||'unknown');
  const incoming=new Request(request,{headers});
  const accountStore=cloudflareStore(env.RELAY_DB,'accounts');
  if(google)return createGoogleAuthHandler({accountStore,providerStore:cloudflareStore(env.RELAY_DB,'google-auth'),config:googleOAuthConfig(env),reportCallbackFailure:stage=>console.warn('Relay Google callback failed:',stage)})(incoming);
  const accounts=createAccountsHandler(accountStore);
  if(account)return accounts(incoming);
  // Rollback flag affects new progression routes only; old account and baseline
  // room records keep the identical namespace, CAS semantics and storage.
  let authority=null;
  if(env.RELAY_PROGRESSION_ENABLED==='1'){
   try{authority=createProgressionAuthority({store:cloudflareStore(env.RELAY_DB,'progression'),accountsHandler:accounts,catalog:releaseProgressionCatalog(),journalOptions:{replayChunkSize:12}});}
   catch(e){console.error('Progression release gate:',e.message);if(progression)return offline();}
  }
  if(progression)return authority?authority.handler(incoming):offline();
  return createRoomsHandler(cloudflareStore(env.RELAY_DB,'rooms'),{collectionService:authority?.collectionRoomService})(incoming);
 }
};
