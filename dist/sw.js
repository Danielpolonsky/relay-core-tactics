// Cache a complete release together so old controls never load new rules or styles.
// Bump VERSION for every published runtime change, including CSS and content.
const VERSION='relay-v12-19-crew';
const ASSETS=['crew-motion.js','court.js','lagoon/court-8-0.bin','lagoon/quiet-pad.webp','lagoon/royal-32.webp','lagoon/royal-33.webp','living-garden.js','living-garden.css','garden/guide-titles.webp','garden/walnut.webp','garden/scroll.webp','garden/maple.webp','garden/jade.webp','garden/lessons.webp','garden/gear.webp','garden/leaves.webp','garden/badges.webp','garden/page.webp','garden/folio.webp','garden/frames.webp','garden/realms.webp','garden/garden.css','garden/factions.webp','garden/learn.webp','garden/dock.webp','garden/new-battle.webp','garden/deck-kit.webp','garden/boards.webp','lagoon/home-canopy.webp','lagoon/factions-canopy.webp','lagoon/decks-canopy.webp','deck-catalog.js','deck-catalog.css','painted-popup.js','painted-popup.css','painted-wave.js','secondary/painted-secondary.js','secondary/painted-secondary.css','painted-popup-assets/approved-popup.webp','deck-catalog-assets/cmd_bolt.webp','deck-catalog-assets/cmd_cleanse.webp','deck-catalog-assets/cmd_dash.webp','deck-catalog-assets/cmd_guard.webp','deck-catalog-assets/cmd_jam.webp','deck-catalog-assets/cmd_mark.webp','deck-catalog-assets/cmd_repair.webp','deck-catalog-assets/cmd_shove.webp','deck-catalog-assets/cmd_strike.webp','deck-catalog-assets/cmd_swap.webp','deck-catalog-assets/decks-approved.webp','deck-catalog-assets/grandstander-bold.ttf','deck-catalog-assets/sig_eclipse_nova.webp','deck-catalog-assets/sig_patch_up.webp','deck-catalog-assets/sig_rimeguard_shell.webp','deck-catalog-assets/sig_willow_trail.webp','painted-spells/sig_patch_up.webp','painted-spells/sig_slipstream.webp','painted-spells/sig_grapple.webp','painted-spells/sig_brace.webp','painted-spells/sig_eclipse_nova.webp','painted-spells/sig_oracle_vision.webp','painted-spells/sig_thorn_snare.webp','painted-spells/sig_wisp_rift.webp','painted-spells/sig_willow_trail.webp','painted-spells/sig_tuck_rob.webp','painted-spells/sig_burrow_tunnel.webp','painted-spells/sig_maple_trade.webp','painted-spells/sig_rimeguard_shell.webp','painted-spells/sig_flurry_pounce.webp','painted-spells/sig_snowcap_cocoa.webp','painted-spells/sig_drift_skate.webp','neutral-art/cmd_dash.webp','neutral-art/cmd_strike.webp','neutral-art/cmd_shove.webp','neutral-art/cmd_swap.webp','neutral-art/cmd_guard.webp','neutral-art/cmd_mark.webp','neutral-art/cmd_bolt.webp','neutral-art/cmd_repair.webp','neutral-art/cmd_cleanse.webp','neutral-art/cmd_jam.webp','lagoon/home-approved.webp','lagoon/home-wide.webp','home-illustration.css','lagoon/home-garden.webp','lagoon/home-wordmark.svg','rarity.js','rarity-ui.css','battle-art.js','lagoon/brook.webp','lagoon/carving.webp',"lagoon/foil.webp","lagoon/garden.webp","lagoon/icons.webp","lagoon/kit.webp","lagoon/shore.webp","lagoon/trim.webp","lagoon/vista.webp","lagoon/wide.webp",'lagoon.css','lagoon/bloom.webp','lagoon/bramble.webp','lagoon/cards.webp','lagoon/circuit.webp','lagoon/frost.webp','lagoon/pond.webp','lagoon/relay.webp','./','index.html','style.css','match-style.css','match-sheets.css','ui-layout.css','storybook.css','extras.css','storybook.js','garden.js','extras.js','app.js','online.js','engine.js','art.js','card-art.js','bot.js','bot-worker.js','lessons.js','tutorial.js','spotlight.js','keywords.js','account.js','arena.js','arena-style.js','arena-ui.js','content.json','lessons.json','manifest.webmanifest','icon.svg','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','fonts/dm-sans-400.ttf','fonts/dm-sans-500.ttf','fonts/dm-sans-600.ttf','fonts/dm-sans-700.ttf','fonts/relay-display.ttf','fonts/grandstander-bold.ttf','fonts/grandstander-black.ttf','fonts/grandstander-LICENSE.txt'];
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
 // Stream optional animation pages on demand. They cannot delay game
 // startup, and a full pass leaves the entire performance available offline.
 if(/\/lagoon\/(?:royal-\d+\.webp|court-\d+-[01]\.bin)$/.test(url.pathname)){
  const page=caches.open(VERSION).then(async cache=>{
   const stored=await cache.match(req);
   if(stored)return {response:stored};
   const response=await fetch(req);
   const write=response.ok?cache.put(req,response.clone()).catch(()=>{}):null;
   return {response,write}
  });
  e.waitUntil(page.then(p=>p.write).catch(()=>{}));
  e.respondWith(page.then(p=>p.response).catch(()=>new Response('Offline',{status:503})));
  return
 }
 const key=req.mode==='navigate'?new Request('./'):req;
 e.respondWith(caches.open(VERSION).then(cache=>cache.match(key,{ignoreSearch:true})).then(cached=>cached||fetch(req).catch(()=>new Response('Offline',{status:503}))));});
