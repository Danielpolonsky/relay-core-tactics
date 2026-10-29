// RELAY offline support. Serves the game from the phone's cache (works with no signal) and
// refreshes the cache in the background; when a newer version has downloaded, the page offers a reload.
// Bump VERSION only when the ASSETS list changes. Content updates are picked up automatically.
const VERSION='relay-v2-controls';
const ASSETS=['./','index.html','style.css','app.js','engine.js','art.js','bot.js','bot-worker.js','lessons.js','tutorial.js','spotlight.js','keywords.js','content.json','lessons.json','manifest.webmanifest','icon.svg','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','fonts/dm-sans-400.ttf','fonts/dm-sans-500.ttf','fonts/dm-sans-600.ttf','fonts/dm-sans-700.ttf','fonts/relay-display.ttf'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ASSETS.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const stamp=r=>r&&(r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length'));
let updated=false;
const tell=async()=>{for(const c of await self.clients.matchAll({type:'window'}))c.postMessage({type:'relay-update'});};
self.addEventListener('message',e=>{if(e.data?.type==='relay-check'&&updated)e.source?.postMessage({type:'relay-update'});});
async function refresh(request,cached){try{const fresh=await fetch(request,{cache:'no-cache'});if(!fresh.ok||fresh.type!=='basic')return fresh;const cache=await caches.open(VERSION);await cache.put(request,fresh.clone());if(cached&&stamp(cached)!==stamp(fresh)){updated=true;tell();}return fresh;}catch{return null;}}
self.addEventListener('fetch',e=>{const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==location.origin)return;
 const key=req.mode==='navigate'?new Request('index.html'):req;
 e.respondWith(caches.match(key,{ignoreSearch:true}).then(cached=>{const update=refresh(key,cached);if(cached){e.waitUntil(update);return cached;}return update.then(r=>r||new Response('Offline',{status:503}));}));});
