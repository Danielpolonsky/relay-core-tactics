const {chromium}=require('playwright'),{spawn}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:4291/',out=process.env.RP_QA_OUT||'/workspace/shared/relay-research-proof';
const fixturePath=process.env.RP_VERIFIED||path.join(out,'verified-receipt.json');
const proof=JSON.parse(fs.readFileSync(fixturePath)),server=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),env:{...process.env,PORT:'4291'}});
const results=[]; server.stdout.on("data",x=>process.stdout.write(x));server.stderr.on("data",x=>process.stderr.write(x));
(async()=>{let browser;try{
 for(let i=0;i<100;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,150))}
 console.log("launch");browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [name,width,height] of [['phone',390,844],['ref',390,698],['compact',320,568],['large',430,932],['desktop',1280,850]].filter(x=>!process.env.RP_ONLY||x[0]===process.env.RP_ONLY)){
  console.log('context',name);const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:name!=='desktop',isMobile:name!=='desktop',reducedMotion:'reduce',serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const open=async()=>{console.log('open');await p.goto(base+'?tab=factions',{waitUntil:'domcontentloaded'});console.log("loaded");await p.waitForFunction(()=>!document.querySelector('#relay-boot')&&document.querySelector('.modal.home'),{timeout:30000});};
  const seed=async(s)=>{await p.evaluate(async s=>{const ui=await(await import('/progression/ui-session.js')).openCollectionUI();const {validateCollection}=await import('/progression/collection.js');validateCollection(s,ui.catalog);await new Promise((ok,bad)=>{const req=indexedDB.open('relay-card-collection',1);req.onerror=()=>bad(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put(s,'v1:guest');tx.oncomplete=()=>{db.close();ok()};tx.onerror=()=>bad(tx.error);}});},s);};
  const select=async(f,id)=>{await open();await p.locator('[data-open-faction="'+f+'"]').click();await p.locator('[data-unit-info="'+id+'"]').first().click();console.log('selected',id);await p.waitForSelector('[data-crew-view="'+id+'"]');await p.locator('[data-cp-tab="research"]').click();await p.evaluate(()=>document.fonts.ready);};
  const snap=()=>p.evaluate(async()=> (await(await import('/progression/ui-session.js')).openCollectionUI()).snapshot());
  const bounds=async(sel)=>{const b=await p.locator(sel).boundingBox(),d=await p.locator('.garden-dock').boundingBox();assert(b&&d&&b.y+b.height<=d.y+2);assert(b.width>=44&&b.height>=32);return b;};
  await open();console.log('seed');await seed(proof.before);await select('aliens','wisp');
  assert.equal(await p.locator('.rp-point-label').innerText(),proof.rb.points+'/'+proof.rb.goal+' Research Points');
  assert.equal(await p.locator('[data-cp-action=track]').innerText(),'Unpin Wisp');assert.equal(await p.locator('[data-cp-action=track]').count(),1);
  await p.screenshot({path:path.join(out,name+'-pinned.png')});
  const pinBounds=await bounds('[data-cp-action=track]');
  await p.locator('[data-cp-action=track]').click();await p.waitForFunction(async()=> (await(await import('/progression/ui-session.js')).openCollectionUI()).snapshot().tracked===null);
  assert.equal(await p.locator('[data-cp-action=track]').innerText(),'Pin Wisp');
  await p.locator('[data-cp-action=track]').click();await p.waitForFunction(async()=> (await(await import('/progression/ui-session.js')).openCollectionUI()).snapshot().tracked==='wisp');
  if(name==='phone'){
   await select('robots','patch');assert((await p.locator('.cp-research-meter>b').innerText()).includes('Pinned: Wisp'));
   assert.equal(await p.locator('[data-cp-action=track]').innerText(),'Switch to Patch');await p.locator('[data-cp-action=track]').click();
   await p.waitForFunction(async()=> (await(await import('/progression/ui-session.js')).openCollectionUI()).snapshot().tracked==='patch');
  }
  await open();await seed(proof.after);await select('aliens','wisp');
  assert.equal(await p.locator('.rp-receipt-plate h3').innerText(),'6 Wisp copies added');
  assert.equal(await p.locator('.cp-balance b').getAttribute('aria-label'),'Copies: 12/6');
  assert.equal(await p.locator('[data-cp-action=track]').innerText(),'Unpin Wisp');assert.equal(await p.locator('[data-cp-action=track]').count(),1);
  const receiptBounds=await bounds('[data-cp-action=research-continue]');
  await p.screenshot({path:path.join(out,name+'-receipt.png')});
  const opened=await p.evaluate(async receipt=>{const {presentResearchCompletion}=await import('/progression/research-view.js'),ui=await(await import('/progression/ui-session.js')).openCollectionUI();return presentResearchCompletion(ui,receipt);},proof.receipt);
  assert(opened);assert.equal(await p.locator('.rp-earned').innerText(),'+'+proof.receipt.pointsEarned+' Points');assert.equal(await p.locator('.rp-threshold').innerText(),proof.receipt.goal+'/'+proof.receipt.goal+' Research Points');
  assert.equal(await p.locator('.rp-complete-frame').evaluate(e=>getComputedStyle(e).animationName),'none');
  const overlayBounds=await p.locator('.rp-complete-frame').boundingBox();assert(overlayBounds.y>=0&&overlayBounds.y+overlayBounds.height<=height+1);
  await p.screenshot({path:path.join(out,name+'-complete.png')});
  await p.locator('[data-rp-close]').click();assert.equal(await p.locator('.rp-complete-overlay').count(),0);
  assert.equal(await p.evaluate(async receipt=>{const {presentResearchCompletion}=await import('/progression/research-view.js'),ui=await(await import('/progression/ui-session.js')).openCollectionUI();return presentResearchCompletion(ui,receipt);},proof.receipt),false);
  const beforeDismiss=await snap();await p.locator('[data-cp-action=research-continue]').click();
  assert.equal(await p.locator('.rp-point-label').innerText(),'0/'+proof.ra.goal+' Research Points');assert.deepEqual(await snap(),beforeDismiss);
  assert.equal(await p.locator('.rp-receipt').count(),0);
  assert.deepEqual(errors,[]);results.push({name,width,height,pinBounds,receiptBounds,overlayBounds,actualServerMatch:proof.receipt.matchId,errors});
  console.log('PASS',name,width,height,'actual pin, receipt, exact 12/6, overlay and no duplicate grant');
  await ctx.close();
 }
 fs.writeFileSync(path.join(out,process.env.RP_ONLY?'browser-qa-'+process.env.RP_ONLY+'.json':'browser-qa.json'),JSON.stringify(results,null,2));}finally{await browser?.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
