// Cache a complete release together so old controls never load new rules or styles.
// Bump VERSION for every published runtime change, including CSS and content.
const VERSION='relay-v8-pool-lily-deploy-fix-1';
const ASSETS=['battle-art.js','lagoon/brook.webp','lagoon/carving.webp',"lagoon/foil.webp","lagoon/garden.webp","lagoon/icons.webp","lagoon/kit.webp","lagoon/shore.webp","lagoon/trim.webp","lagoon/vista.webp","lagoon/wide.webp",'lagoon.css','lagoon/bloom.webp','lagoon/bramble.webp','lagoon/cards.webp','lagoon/circuit.webp','lagoon/frost.webp','lagoon/pond.webp','lagoon/relay.webp','./','index.html','style.css','match-style.css','match-sheets.css','ui-layout.css','storybook.css','extras.css','storybook.js','garden.js','extras.js','app.js','online.js','engine.js','art.js','card-art.js','bot.js','bot-worker.js','lessons.js','tutorial.js','spotlight.js','keywords.js','account.js','arena.js','arena-style.js','arena-ui.js','content.json','lessons.json','manifest.webmanifest','icon.svg','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','fonts/dm-sans-400.ttf','fonts/dm-sans-500.ttf','fonts/dm-sans-600.ttf','fonts/dm-sans-700.ttf','fonts/relay-display.ttf','fonts/grandstander-bold.ttf','fonts/grandstander-black.ttf','fonts/grandstander-LICENSE.txt'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ASSETS.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>k.startsWith('relay-')&&k!==VERSION);
 await Promise.all(old.map(k=>caches.delete(k)));await self.clients.claim();
 // Older installed pages listen for this message rather than controllerchange.
 if(old.length)for(const client of await self.clients.matchAll({type:'window'}))client.postMessage({type:'relay-update'});
})());});
self.addEventListener('fetch',e=>{const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/.netlify/functions/')||url.pathname.startsWith('/api/'))return;
 // The root response is not redirected. Cloudflare redirects index.html to ./,
 // and browsers reject that redirected cached response during navigation.
 const key=req.mode==='navigate'?new Request('./'):req;
 e.respondWith(caches.open(VERSION).then(cache=>cache.match(key,{ignoreSearch:true})).then(cached=>cached||fetch(req).catch(()=>new Response('Offline',{status:503}))));});
