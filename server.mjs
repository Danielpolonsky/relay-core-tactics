import {saveBugReport} from './server/bug-reports.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRoomsHandler} from './server/rooms.mjs';
import {createAccountsHandler} from './server/accounts.mjs';
import {createGoogleAuthHandler,googleOAuthConfig} from './server/google-auth.mjs';
import {localStore} from './server/local-store.mjs';
import {createProgressionAuthority} from './server/progression-authority.mjs';
import {releaseProgressionCatalog,stagingProgressionCatalog} from './server/progression-catalog.mjs';
import {LIVE_REWARD_POLICY} from './server/release-economy.mjs';
const root=path.resolve(import.meta.dirname,'dist');
const dataDir=process.env.RELAY_LOCAL_DATA_DIR?path.resolve(process.env.RELAY_LOCAL_DATA_DIR):path.join(import.meta.dirname,'.relay-online');
const accountStore=localStore(path.join(dataDir,'accounts'));
const accounts=createAccountsHandler(accountStore,{signupLimit:1000});
const google=createGoogleAuthHandler({accountStore,providerStore:localStore(path.join(dataDir,'google-auth')),config:googleOAuthConfig(process.env)});
let authority=null;const enabled=process.env.RELAY_LOCAL_PROGRESSION;
if(enabled==='staging'){
 if(!process.env.RELAY_LOCAL_DATA_DIR)throw Error('Staging progression requires an explicitly isolated RELAY_LOCAL_DATA_DIR');
 authority=createProgressionAuthority({store:localStore(path.join(dataDir,'progression')),accountsHandler:accounts,catalog:stagingProgressionCatalog(),policy:{...LIVE_REWARD_POLICY,status:'private-test'},allowPrivateTest:true});
}else if(enabled==='release')authority=createProgressionAuthority({store:localStore(path.join(dataDir,'progression')),accountsHandler:accounts,catalog:releaseProgressionCatalog()});
const rooms=createRoomsHandler(localStore(dataDir),{collectionService:authority?.collectionRoomService});
const unavailable=()=>Response.json({error:'Progression is not enabled on this local server.'},{status:503});
const reports=localStore(path.join(dataDir,'bug-reports'));
const api={'/api/bug-reports':request=>saveBugReport(request,reports,'local'),'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,
 '/api/ranked':authority?.handler||unavailable,'/api/progression':authority?.handler||unavailable,'/api/chests':authority?.handler||unavailable};
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf'};
const localServer=http.createServer(async(req,res)=>{
 const pathname=req.url.split('?')[0],handler=pathname.startsWith('/api/auth/google/')?google:api[pathname];if(handler){
  try{const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>65536){res.writeHead(413).end();return;}chunks.push(chunk);}const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});const result=await handler(request);const headers=Object.fromEntries(result.headers);const cookies=result.headers.getSetCookie?.();if(cookies?.length)headers['set-cookie']=cookies;res.writeHead(result.status,headers);res.end(await result.text());}catch{res.writeHead(500).end();}return;
 }
 let p,route;try{route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);p=path.resolve(root,'.'+route);}catch{res.writeHead(400).end();return;}if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403).end();return;}if(p===root||route.endsWith('/'))p=path.join(p,'index.html');fs.readFile(p,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(e?'Not found':b);});
});localServer.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('RELAY ready: http://127.0.0.1:'+localServer.address().port));
