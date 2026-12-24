// Private isolated origin; exercises actual browser IDB and module-worker turns, not a substitute for shipping UI QA.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const server=require('node:http').createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;
 if(name==='/'){res.setHeader('Content-Type','text/html');return res.end('<title>Campaign QA</title>');}
 if(!/^\/(progression\/)?[a-z0-9-]+\.(js|json)$/.test(name)){res.statusCode=404;return res.end();}
 const file=path.join(__dirname,'../dist',name);if(!fs.existsSync(file)){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':'application/json');res.end(fs.readFileSync(file));});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;try{
 browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:390,height:844}}),open=async()=>{const page=await ctx.newPage();await page.goto('http://127.0.0.1:'+server.address().port);await page.evaluate(async()=>{
 const E=await import('/engine.js'),{createCabinet}=await import('/progression/client.js'),{compileCatalog}=await import('/progression/catalog.js'),{STAGING_RULES}=await import('/progression/tuning.js'),{getRarity}=await import('/rarity.js'),content=await(await fetch('/content.json')).json();E.configure(content);
 const rows=[['crew',content.characters],['general',content.generals],['spell',content.cards]].flatMap(([kind,defs])=>defs.map(d=>{const ownerId=kind==='spell'&&d.kind==='signature'?d.actor:null;return {id:d.id,kind,ownerId,faction:d.faction||E.CH[ownerId]?.faction||'neutral',rarity:getRarity(kind==='spell'?'card':'unit',d.id)};}));
 window.app=await createCabinet({content,engine:E,stagingCatalog:compileCatalog({content,rows,rules:STAGING_RULES})});});return page;};
 const p=await open(),q=await open();assert.ok(await p.evaluate(()=>app.campaign().needsStarter));await p.evaluate(()=>app.chooseCampaignStarter('robots'));
 assert.deepEqual(await q.evaluate(async()=>{await app.refresh();return app.campaign().tracks.filter(t=>t.owned).map(t=>t.faction);}),['robots']);
 const run=await p.evaluate(async()=>(await app.startCampaign('aliens-spore-nursery')).runId);await p.evaluate(id=>app.campaignTurn(id,{type:'end'}),run);
 await p.close();await q.close();const r=await open();assert.deepEqual(await r.evaluate(()=>{const x=app.resumeCampaign();return [x.state.activeTeam,x.state.nextCommandSequence];}),['N',1]);
 const nw=r.waitForEvent('worker');const stepped=await r.evaluate(async id=>{const x=await app.campaignTurn(id);return [x.state.nextCommandSequence,x.state.history[1].type];},run);await nw;assert.equal(stepped[0],2);assert.ok(stepped[1]);
 await r.evaluate(id=>app.abandonCampaign(id),run);assert.equal(await r.evaluate(()=>app.resumeCampaign()),null);assert.equal(await r.evaluate(()=>app.snapshot().verifiedWins),0);
 console.log('PASS: Chromium real cross-tab IndexedDB, persisted resume after all tabs closed, real northern module worker, abandonment without rewards.');}
 finally{await browser?.close();await new Promise(ok=>server.close(ok));}})().catch(e=>{console.error(e);process.exitCode=1;});
