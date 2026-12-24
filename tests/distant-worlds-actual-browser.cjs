// Real application catalog and hand DOM. All cards are drawn through valid
// fixed-stat isolated deck fixtures; no account profile, server progression,
// fake card instances, or production data are created.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dist=path.resolve(__dirname,'../dist'),origin='https://relay-art-audit.test',out=process.env.RELAY_ART_QA_OUT||'/tmp/relay-distant-worlds-actual';fs.mkdirSync(out,{recursive:true});
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),content=JSON.parse(fs.readFileSync(path.join(dist,'content.json'))),manifest=JSON.parse(fs.readFileSync(path.join(dist,'foliage-atmosphere/manifest.json'))),ids=content.cards.map(c=>c.id),expected=Object.fromEntries(ids.map(id=>[id,sha(fs.readFileSync(path.join(dist,'foliage-atmosphere',id+'.svg')))]));
const mime={'.svg':'image/svg+xml','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.html':'text/html','.bin':'application/octet-stream','.webmanifest':'application/manifest+json'};
(async()=>{
const E=await import('../dist/engine.js');E.configure(content);
const actors=Object.fromEntries(content.characters.map(c=>[c.id,c])),factions=['robots','aliens','squirrels','frost'];const fixtures=[];
for(const faction of factions){
 const crew=content.characters.filter(c=>c.faction===faction&&!c.isBuilding&&!c.isGeneral).map(c=>c.id);
 const sig=content.cards.filter(c=>c.kind==='signature'&&actors[c.actor]?.faction===faction);
 const commons=content.cards.filter(c=>c.kind==='common'&&(c.faction===faction||(!c.faction&&faction==='robots')));
 let remaining=[...sig,...commons];
 while(remaining.length){
  const want=[],owners=new Set(),freeCommon=[];
  for(const c of remaining){if(want.length===5)break;if(c.kind==='signature'&&!owners.has(c.actor)&&owners.size===4)continue;want.push(c);if(c.kind==='signature')owners.add(c.actor);else freeCommon.push(c.id);}
  const characters=[...owners,...crew.filter(id=>!owners.has(id))].slice(0,4),deck=E.completeDeck({id:'art-fixture-'+fixtures.length, name:'Isolated art fixture',characters,commonCards:freeCommon});
  E.validateDeck(deck,{size:4});assert(freeCommon.every(id=>deck.commonCards.includes(id)));
  const s=E.createMatch({objective:'assault',mode:'solo',south:deck,north:deck,seed:123456+fixtures.length,firstTeam:'S',deploymentMode:'paid'});
  const all=[...s.players.S.hand,...s.players.S.drawPile],wanted=want.map(c=>all.find(k=>s.cardInstances[k].definitionId===c.id));assert(wanted.every(Boolean),JSON.stringify(want));
  s.players.S.hand=[...wanted,...all.filter(k=>!wanted.includes(k))].slice(0,5);s.players.S.drawPile=all.filter(k=>!s.players.S.hand.includes(k));E.invariants(s);
  const cards=s.players.S.hand.map(k=>s.cardInstances[k].definitionId);assert(want.every(c=>cards.includes(c.id)));assert.equal(s.players.S.hand.length,5);
  fixtures.push({faction,wanted:want.map(c=>c.id),cards,save:{version:1,state:s,initial:s,log:[]}});
  const done=new Set(want.map(c=>c.id));remaining=remaining.filter(c=>!done.has(c.id));
 }
}
assert.deepEqual([...new Set(fixtures.flatMap(x=>x.wanted))].sort(),[...ids].sort());
if(process.env.RELAY_ART_FIXTURES_ONLY){console.log(JSON.stringify(fixtures.map(x=>({faction:x.faction,wanted:x.wanted,cards:x.cards})),null,2));return;}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const widthFilter=process.env.RELAY_ART_WIDTH?Number(process.env.RELAY_ART_WIDTH):null;
const proof=[];
try{
 for(const [width,height] of [[390,844],[320,568],[1280,800]].filter(x=>!widthFilter||x[0]===widthFilter)){
  const errors=[],failed=[],ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url())});
  await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));const fixture=localStorage.getItem('relay.qa.next-match');if(fixture){localStorage.setItem('relay.match.v7',fixture);localStorage.removeItem('relay.qa.next-match');}});
  await page.route(origin+'/**',async route=>{const u=new URL(route.request().url());if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/.netlify/'))return route.fulfill({status:404,body:'Not required for local practice'});const f=path.resolve(dist,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));try{assert(f.startsWith(dist+path.sep));return route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})}catch{failed.push(u.pathname);return route.fulfill({status:404,body:'Not found'});}});
  const go=async()=>{await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.waitForSelector('#battle',{timeout:60000});};
  const hashImage=el=>el.evaluate(async im=>{await im.decode();const r=await fetch(im.src);const bytes=await r.arrayBuffer();const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');const b=im.getBoundingClientRect();return {hash:sha,width:b.width,height:b.height,naturalWidth:im.naturalWidth,naturalHeight:im.naturalHeight,full:im.dataset.fullFace||null};});
  await go();await page.click('[data-home-tab=decks]');await page.click('[data-catalog-tab=catalog]');await page.locator('.dc-select select').selectOption('all');const all=page.locator('.dc-catalog-pane .dc-grid [data-def-info]');assert.equal(await all.count(),143);
  const catalog=[];
  for(const id of (process.env.RELAY_ART_PREFLIGHT?ids.slice(0,2):ids)){
   const row=page.locator('.dc-catalog-pane .dc-grid [data-def-info="'+id+'"]'),im=row.locator('img.dc-painted-card');await row.scrollIntoViewIfNeeded();
   await page.waitForFunction(id=>{const x=document.querySelector('.dc-catalog-pane .dc-grid [data-def-info="'+id+'"] img.dc-painted-card');return x?.complete&&x.naturalWidth===330&&!x.dataset.fullFace;},id);
   const q=await hashImage(im);assert.equal(q.hash,expected[id],id+' actual catalog');assert(q.width>=30&&q.height>q.width&&q.naturalWidth===330&&q.naturalHeight===490,JSON.stringify(q));catalog.push({id,...q});
  }
  for(const f of ['neutral','robots','aliens','squirrels','frost','all']){await page.locator('.dc-select select').selectOption(f);await page.locator('.dc-catalog-pane .dc-grid .dc-card:visible').first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'catalog-'+width+'-'+f+'.png')});}
  console.log('catalog actual full source proof',width,catalog.length);const hands=[],covered=new Set();
  for(let i=0;i<(process.env.RELAY_ART_PREFLIGHT?1:fixtures.length);i++){
   const fixture=fixtures[i];
   // Only test-local browser save, generated by the actual engine; card
   // instances remain in the valid deck and are partitioned into the original
   // 14 cards, with the hand order rearranged to ensure every art is rendered.
   await page.evaluate(save=>localStorage.setItem('relay.qa.next-match',JSON.stringify(save)),fixture.save);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#battle',{timeout:60000});
   const resume=page.locator('#resume');await resume.waitFor({state:'attached'});if(!await resume.isVisible())await page.locator('.art-settings summary').click();await resume.click();
   await page.waitForSelector('#hand .command-card',{state:'attached'});await page.waitForSelector('#battle-entry',{state:'hidden',timeout:30000});
   if(!await page.locator('#hand .command-card').first().isVisible()&&await page.locator('#hand-view-toggle').isVisible())await page.locator('#hand-view-toggle').click();assert(await page.locator('#hand .command-card').first().isVisible());
   const current=await page.locator('#hand .command-card').evaluateAll(es=>es.map(e=>e.dataset.design));assert.deepEqual(current,fixture.cards,JSON.stringify({i,current,expected:fixture.cards}));
   for(const id of fixture.wanted){const card=page.locator('#hand .command-card[data-design="'+id+'"]').first();const q=await hashImage(card.locator('img.painted-neutral-image'));assert.equal(q.hash,expected[id],id+' actual hand');assert(q.width>0&&q.height>0&&q.naturalWidth===330&&q.naturalHeight===490,JSON.stringify(q));covered.add(id);hands.push({id,fixture:i,faction:fixture.faction,...q});}
   await page.waitForSelector('#match-turn-note',{state:'hidden',timeout:10000}).catch(()=>{});await page.screenshot({path:path.join(out,'hand-'+width+'-'+String(i).padStart(2,'0')+'-'+fixture.faction+'.png')});if(i%5===4)console.log('hand real fixture progress',width,i+1,covered.size);
  }
  if(!process.env.RELAY_ART_PREFLIGHT)assert.equal(covered.size,143);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);proof.push({viewport:[width,height],catalogCount:catalog.length,handCount:covered.size,fixtureCount:fixtures.length,catalog,hands,errors,failed});
  console.log('PASS',width,height,catalog.length+' catalog + '+covered.size+' actual valid-deck hand renders; fixtures',process.env.RELAY_ART_PREFLIGHT?1:fixtures.length);await ctx.close();fs.writeFileSync(path.join(out,'actual-'+(widthFilter||'all')+'.json'),JSON.stringify(proof,null,2));
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
