import {createRoomsHandler} from './rooms.mjs';
import {createAccountsHandler} from './accounts.mjs';
import {cloudflareStore} from './cloudflare-store.mjs';

export default {
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  const room=path==='/api/rooms'||path==='/.netlify/functions/relay-rooms';
  const account=path==='/api/accounts'||path==='/.netlify/functions/relay-accounts';
  if(!room&&!account) {
   if(path.startsWith('/api/')||path.startsWith('/.netlify/functions/'))return Response.json({error:'Not found.'},{status:404});
   return env.ASSETS.fetch(request);
  }
  // Only trust the client address Cloudflare sets, not browser forwarding headers.
  const headers=new Headers(request.headers);
  headers.delete('x-forwarded-for');
  headers.set('x-nf-client-connection-ip',headers.get('cf-connecting-ip')||'unknown');
  const incoming=new Request(request,{headers});
  const store=cloudflareStore(env.RELAY_DB,room?'rooms':'accounts');
  return (room?createRoomsHandler(store):createAccountsHandler(store))(incoming);
 }
};
