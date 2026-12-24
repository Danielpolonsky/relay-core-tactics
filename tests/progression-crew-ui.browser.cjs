// Local visual and interaction QA only. Fixture profiles are validated real
// collection snapshots, never loaded in the application or into a user's account.
const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const dir=process.env.CREW_QA_DIR||'/workspace/shared/relay-ui-final/crew-proof';
const base=process.env.CREW_SERVER||'http://127.0.0.1:4184';
fs.mkdirSync(dir,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});const proof=[];
for(const [name,width,height] of [['phone',390,844],['compact',320,568],['desktop',1280,850]]){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block',hasTouch:name!=='desktop',reducedMotion:'reduce'});const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/?tab=factions',{waitUntil:'domcontentloaded'});
 await p.locator('[data-open-faction="aliens"]').first().waitFor({timeout:30000});await p.locator('[data-open-faction="aliens"]').first().click();
 await p.locator('.gallery [data-unit-info="wisp"]').waitFor();await p.locator('.gallery [data-unit-info="wisp"]').click();await p.waitForSelector('.gallery-stage h2');
 await p.evaluate(async()=>{
  const content=await (await fetch('content.json')).json(),design=await (await fetch('campaign/catalog.private.json')).json();
  const [{compileStagingCatalog},C,E,Campaign,{mountCrew}]=await Promise.all([import('/progression/release.js'),import('/progression/collection.js'),import('/engine.js'),import('/progression/campaign.js'),import('/progression/crew-view.js')]);
  E.configure(content);const catalog=compileStagingCatalog({content,rows:design.rows,rules:design.rules,acceptedChoices:design.acceptedChoices});
  const profile=C.newCollection(catalog,{starters:['wisp']});profile.items.wisp.level=5;profile.items.wisp.copies=6;profile.items.sig_wisp_rift.level=4;profile.stamps=2;C.validateCollection(profile,catalog);
  let current=Campaign.initializeCampaign({c:catalog,content,engine:E},profile),called=[];
  const camp=Campaign.campaignAdapter({c:catalog,content,engine:E},{snapshot:()=>current,save:async fn=>current=fn(current)});await camp.chooseCampaignStarter('aliens');camp.closeCampaign();
  const apply=a=>{current=C.applyCommand(catalog,current,a);called.push(a);return Promise.resolve(current);};
  const api={catalog,content,snapshot:()=>current,view:id=>C.viewItem(catalog,current,id),campaign:()=>Campaign.campaignView({c:catalog,content,engine:E},current),refresh:async()=>current,upgrade:(id,wildcards)=>apply({type:'upgrade',id,wildcards}),evolve:(id,evolutionId)=>apply({type:'evolve',id,evolutionId}),track:id=>apply({type:'track',id}),claim:(grantId,choiceId)=>apply({type:'claim',grantId,choiceId}),toCampaign:()=>called.push('campaign')};
  window.__crewFixture={api,called,read:()=>current};const link=document.createElement('link');link.rel='stylesheet';link.href='progression-crew.css';await new Promise((ok,no)=>{link.onload=ok;link.onerror=no;document.head.append(link);});
  const host=document.querySelector('.gallery-copy');host.replaceChildren();mountCrew(host,api,{crewId:'wisp',onCard:(id,rest)=>called.push({card:id,rest})});await document.fonts.ready;
 });
 await p.locator('[data-crew-view="wisp"]').waitFor();await p.waitForTimeout(250);
 for(const tab of ['upgrade','evolution','research']){
   await p.locator('[data-cp-tab="'+tab+'"]').click();if(tab==='evolution')await p.locator('[data-cp-choice="wisp.1.a"]').click();await p.waitForTimeout(150);
   const rects=await p.evaluate(()=>{const get=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}};const panel=document.querySelector('.cp-panel'),list=document.querySelector('.gallery-list');return {stage:get('.gallery-stage'),panel:get('.cp-panel'),dock:get('.garden-dock'),tabs:get('.cp-tabs'),action:get('.cp-button'),panelOver:panel.scrollHeight-panel.clientHeight,listOverflow:list.scrollHeight-list.clientHeight,bodyWidth:document.documentElement.scrollWidth,screen:innerWidth};});
   proof.push({viewport:name,tab,...rects});fs.writeFileSync(path.join(dir,'geometry.json'),JSON.stringify(proof,null,2));await p.screenshot({path:path.join(dir,name+'-'+tab+'.png')});
   assert(rects.tabs.bottom<rects.dock.y,'tabs hidden by dock');assert(rects.action.bottom<=rects.dock.y+2,'action hidden by dock');assert.equal(rects.bodyWidth,rects.screen,'horizontal page overflow');
 }
 if(name==='phone'){
  await p.locator('[data-cp-action=track]').click();await p.waitForFunction(()=>window.__crewFixture.read().tracked==='wisp');
  assert.equal(await p.locator('[data-cp-action=track]').innerText(),'Unpin Wisp');
  await p.locator('[data-cp-tab=evolution]').click();await p.locator('[data-cp-choice="wisp.1.a"]').click();await p.locator('[data-cp-action=evolve]').click();await p.waitForFunction(()=>window.__crewFixture.read().items.wisp.unlockedEvolutions.includes('wisp.1.a'));
  await p.locator('[data-cp-tab=upgrade]').click();await p.locator('[data-cp-action=upgrade]').click();await p.waitForFunction(()=>window.__crewFixture.read().items.wisp.level===6);
  const after=await p.evaluate(()=>window.__crewFixture.read());assert.equal(after.items.wisp.copies,0);assert.equal(after.items.sig_wisp_rift.level,4);assert.equal(after.stamps,2);
  await p.locator('[data-cp-card="sig_wisp_rift"]').click();assert(await p.evaluate(()=>window.__crewFixture.called.some(x=>x.card==='sig_wisp_rift'&&x.rest.initialTab==='upgrade')));
 }
 assert.deepEqual(errors,[]);await ctx.close();
}
fs.writeFileSync(path.join(dir,'geometry.json'),JSON.stringify(proof,null,2));await browser.close();console.log('PASS: approved crew panels and real shared collection commands on phone, compact & desktop.');
})().catch(e=>{console.error(e);process.exit(1)});
