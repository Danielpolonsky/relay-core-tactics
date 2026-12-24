const {chromium}=require('playwright'),{spawn}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:4293/',out='/workspace/shared/relay-research-proof',fixtures=JSON.parse(fs.readFileSync(path.join(out,'edge-receipts.json'))),own=JSON.parse(fs.readFileSync(path.join(out,'verified-receipt.json'))),server=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,PORT:'4293'}});
server.stdout.on('data',d=>process.stdout.write(d));server.stderr.on('data',d=>process.stderr.write(d));
(async()=>{let b;const all=[];try{
 for(let i=0;i<100;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const open=async()=>{await p.goto(base+'?tab=factions');await p.waitForFunction(()=>!document.querySelector('#relay-boot')&&document.querySelector('.modal.home'))};
 const seed=async(s)=>p.evaluate(async s=>{const ui=await(await import('/progression/ui-session.js')).openCollectionUI();(await import('/progression/collection.js')).validateCollection(s,ui.catalog);await new Promise((ok,bad)=>{const req=indexedDB.open('relay-card-collection',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put(s,'v1:guest');tx.oncomplete=()=>{db.close();ok()};tx.onerror=()=>bad(tx.error);}});},s);
 const select=async(f,id)=>{await open();await p.locator('[data-open-faction="'+f+'"]').click();await p.locator('[data-unit-info="'+id+'"]').first().click();await p.waitForSelector('[data-crew-view="'+id+'"]');await p.locator('[data-cp-tab="research"]').click();await p.evaluate(()=>document.fonts.ready);};
 const snap=()=>p.evaluate(async()=> (await(await import('/progression/ui-session.js')).openCollectionUI()).snapshot());
 for(const [name,x] of Object.entries(fixtures)){
  const r=x.receipt.rewards[0];
  await open();await seed(x.after);await select(r.faction,r.id);
  assert((await p.locator('.rp-receipt-plate h3').innerText()).includes(r.recruited?r.name+' unlocked':r.wildcardsAdded+' faction wildcards added'));
  const detail=await p.locator('.rp-receipt-detail').innerText();assert(detail.includes(r.recruited?r.copiesAdded+' '+r.name+' copies added':r.wildcardsAdded+' faction wildcards'));
  await p.screenshot({path:path.join(out,name+'-receipt.png')});
  assert(await p.evaluate(async receipt=>{const ui=await(await import('/progression/ui-session.js')).openCollectionUI();return (await import('/progression/research-view.js')).presentResearchCompletion(ui,receipt);},x.receipt));
  const earned=await p.locator('.rp-earned').boundingBox(),threshold=await p.locator('.rp-threshold').boundingBox(),msg=await p.locator('.rp-reward-message').boundingBox();
  assert(earned.y+earned.height<=threshold.y+1&&threshold.y+threshold.height<=msg.y+1);
  await p.screenshot({path:path.join(out,name+'-complete.png')});
  await p.keyboard.press('Escape');assert.equal(await p.locator('.rp-complete-overlay').count(),0);
  await p.locator('[data-cp-action=research-continue]').click();assert.equal(await p.locator('.rp-receipt').count(),0);
  await select(r.faction,r.id);assert.equal(await p.locator('.rp-receipt').count(),0,'same session keeps genuine receipt acknowledged');
  assert.equal(await p.evaluate(async receipt=>{const ui=await(await import('/progression/ui-session.js')).openCollectionUI();return (await import('/progression/research-view.js')).presentResearchCompletion(ui,receipt);},x.receipt),false);
  all.push({name,actual:r,earned,threshold,msg});
 }
 const prior=structuredClone(own.before);
 prior.pending['research:prior-proof']={grantId:'research:prior-proof',choices:[{id:'wisp',count:2}]};prior.revision++;
 await open();await seed(prior);await select('aliens','wisp');assert.equal(await p.locator('[data-cp-action=claim]').innerText(),'Claim 2 prior copies');
 const a=await snap();await p.locator('[data-cp-action=claim]').click();
 await p.waitForFunction(async()=>!(await(await import('/progression/ui-session.js')).openCollectionUI()).snapshot().pending['research:prior-proof']);
 assert.equal((await snap()).items.wisp.copies,a.items.wisp.copies+2);
 // Receipt with no actual award cannot trigger a completion.
 assert.equal(await p.evaluate(async()=>{const ui=await(await import('/progression/ui-session.js')).openCollectionUI();return (await import('/progression/research-view.js')).presentResearchCompletion(ui,{alreadyAwarded:true,goal:3,rewards:[],matchId:'no-award'});}),false);
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'edge-browser-qa.json'),JSON.stringify({scenarios:all,legacyClaim:true,noAwardNoPopup:true,errors},null,2));console.log('PASS actual recruitment, wildcard, session idempotence, legacy claim and no-award no-popup');
 await ctx.close();
 }finally{await b?.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
