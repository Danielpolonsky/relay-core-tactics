import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRoomsHandler} from './server/rooms.mjs';
import {localStore} from './server/local-store.mjs';
const root=path.resolve(import.meta.dirname,'dist');
const rooms=createRoomsHandler(localStore(path.join(import.meta.dirname,'.relay-online')));
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf'};
http.createServer(async(req,res)=>{
 if(req.url.split('?')[0]==='/.netlify/functions/relay-rooms'){
  try{const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>32768){res.writeHead(413).end();return;}chunks.push(chunk);}const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});const result=await rooms(request);res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());}catch{res.writeHead(500).end();}return;
 }
 let p;try{p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}catch{res.writeHead(400).end();return;}if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403).end();return;}if(p===root||p.endsWith(path.sep))p=path.join(p,'index.html');fs.readFile(p,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(e?'Not found':b);});
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('RELAY ready: http://127.0.0.1:'+(process.env.PORT||4173)));
