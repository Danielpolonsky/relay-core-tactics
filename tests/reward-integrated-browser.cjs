const {chromium}=require('playwright'),{spawn}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.REWARD_QA_OUT||'/workspace/shared/relay-rewards-private-integration-proof',lost=process.argv.includes('--lose-open'),prefix=lost?'lost':'normal';
const server=spawn(process.execPath,['tests/reward-integrated-qa-server.mjs',...(lost?['--lose-open']:[])],{cwd:process.cwd(),stdio:['ignore','pipe','inherit']});
(async()=>{let browser;try{
 const base=await new Promise((ok,bad)=>{let s='';server.stdout.on('data',v=>{s+=v;try{ok(JSON.parse(s.trim()).url)}catch{}});server.once('exit',()=>bad(Error('Private QA server stopped')));setTimeout(()=>bad(Error('Server startup timed out')),30000).unref();});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});const page=await ctx.newPage(),errors=[],openStatuses=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().endsWith('/api/chests')&&r.request().method()==='POST'){try{if(r.request().postDataJSON().op==='open')openStatuses.push(r.status());}catch{}}});
 const ss=async n=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(out,prefix+'-'+n+'.png')});};
 const wait=sel=>page.waitForSelector(sel,{timeout:40000});
 const login=async user=>{await page.goto(base+'/__private/rewards');await wait('input[name=username]');await page.fill('input[name=username]',user);await page.fill('input[name=password]','local-synthetic-test-default');await page.click('button');await wait('[data-q=research]');assert.equal(await page.evaluate(()=>qa.owner()),user);};
 const snapshot=()=>page.evaluate(()=>qa.state()),refresh=()=>page.evaluate(()=>qa.inventory());
 const stateProof=()=>page.evaluate(()=>qa.getProof());
 const btn=(s)=>page.locator(s);
 // The account snapshot updates before the subsequent inventory refresh
 // repaints the button. Wait for both phases before inspecting or leaving.
 const waitTracked=id=>page.waitForFunction(id=>qa.state().tracked===id&&
   document.querySelector('[data-cp-action=track]:enabled'),id,{timeout:10000});
 await login('alice');let p=await snapshot();assert.equal(p.items.wisp.copies,6);assert.equal(p.generals.mechanarch.xp,0);assert.equal(p.tracked,'wisp');
 assert.equal((await refresh()).chests.length,0);
 await page.click('[data-q=research]');await wait('[data-cp-tab=research]');assert.equal(await btn('.rp-point-label').innerText(),'1/3 Research Points');
 await ss('01-pinned');await page.click('[data-cp-action=track]');await waitTracked(null);assert.equal(await btn('[data-cp-action=track]').innerText(),'Pin Wisp');
 await page.click('[data-cp-action=track]');await waitTracked('wisp');assert.equal((await snapshot()).stamps,1);
 await page.click('.gallery-back');await wait('[data-q=patch]');await page.click('[data-q=patch]');await wait('[data-cp-action=track]');assert.equal(await btn('[data-cp-action=track]').innerText(),'Switch to Patch');
 await page.click('[data-cp-action=track]');await waitTracked('patch');await page.click('.gallery-back');await wait('[data-q=research]');await page.click('[data-q=research]');await wait('[data-cp-action=track]');await page.click('[data-cp-action=track]');await waitTracked('wisp');await page.click('.gallery-back');await wait('[data-q=battle]');
 await page.click('[data-q=battle]');await page.waitForSelector('[data-chest-view=victory]',{timeout:120000});
 p=await snapshot();const r=await refresh(),proof=await stateProof(),chest=r.chests[0];assert.equal(proof.canonicalCommands,165);assert.equal(r.chests.length,1);assert.equal(chest.status,'unopened');assert(!('sealedDrops'in chest)&&!('reveal'in chest));assert.equal(p.generals.mechanarch.xp,12);assert.equal(p.items.wisp.level,5);assert.equal(p.items.wisp.copies,12);assert.equal(p.stamps,0);
 const matchKey=chest.sourceMatchId,rev=p.revision;
 await ss('02-victory');
 const retry=await page.evaluate(id=>qa.recover(id),matchKey);assert.equal(retry.receipt.chestId,chest.id);assert.equal((await snapshot()).revision,rev);
 await page.click('[data-ch-action=later]');await wait('[data-chest-view=gallery]');assert.equal((await snapshot()).revision,rev);await ss('03-gallery');
 const beforeOpen=await snapshot();await page.evaluate(()=>{const b=document.querySelector('[data-ch-action=open]');b.click();b.click();});
 await wait('[data-chest-view=reveal]');await ss('04-reveal');const opened=(await refresh()).chests[0];assert.equal(opened.status,'opened');assert.equal((await stateProof()).openRequests,1);assert.equal(opened.reveal.cards.length,3);
 p=await snapshot();assert.equal(p.generals.mechanarch.xp,12);assert.deepEqual(openStatuses,[lost?503:200]);for(const card of opened.reveal.cards){const old=beforeOpen.items[card.id],next=p.items[card.id];assert(next);assert.equal(next.copies-(old?.copies??0),card.copiesAdded);assert.equal(!old,card.recruited);assert.equal(card.count,card.copiesAdded+(card.recruited?1:0));}const openedRev=p.revision;
 await page.click('[data-ch-action=continue]');await wait('[data-chest-view=recap]');await ss('05-recap');assert.match(await btn('.ch-xp-region').innerText(),/12 General XP/);
 await page.click('[data-ch-action=done]');await wait('.rp-complete-overlay');await ss('06-research-complete');assert.match(await btn('.rp-complete-frame').innerText(),/6 Wisp copies added/);
 await page.click('[data-rp-close]');await wait('.rp-receipt');assert.equal(await btn('.cp-balance b').getAttribute('aria-label'),'Copies: 12/6');await ss('07-research-receipt');
 await page.click('[data-cp-action=research-continue]');await wait('.rp-point-label');assert.equal(await btn('.rp-point-label').innerText(),'0/3 Research Points');assert.equal((await snapshot()).revision,openedRev);
 // Reload from the same actual login; reopened receipt must not pay again.
 await page.reload();await wait('[data-q=chests]');assert.equal((await snapshot()).revision,openedRev);
 const replay=await page.evaluate(id=>qa.request('/api/chests',{op:'open',chestId:id}),chest.id);
 assert.deepEqual(replay.receipt,opened.reveal);await refresh();assert.equal((await snapshot()).revision,openedRev);
 await page.click('[data-q=arena]');await wait('.ar-unavailable-note');assert.match(await btn('.ar-unavailable-note').innerText(),/not been approved/);assert.equal(await btn('[data-arena-enter]').count(),0);assert.equal(await btn('[data-arena-milestone]').count(),0);assert.equal(await btn('[data-arena-practice]').count(),1);await ss('08-arena-unavailable');
 await page.click('[data-arena-practice]');await page.waitForURL('**/__private/practice');await page.waitForSelector('.arena-page',{timeout:60000});assert(await page.evaluate(()=>window.RELAY_STANDALONE===true));await ss('09-real-fixed-stat-arena');
 // Test actual second account cannot read or claim Alice's sealed/earned chest.
 await page.goto(base+'/__private/rewards');await wait('[data-q=logout]');await page.click('[data-q=logout]');await wait('input[name=username]');await page.fill('input[name=username]','bobby');await page.fill('input[name=password]','local-synthetic-test-default');await page.click('button');await wait('[data-q=research]');assert.equal(await page.evaluate(()=>qa.owner()),'bobby');assert.equal((await refresh()).chests.length,0);
 const deny=await page.evaluate(async id=>{try{await qa.request('/api/chests',{op:'open',chestId:id});return false;}catch{return true;}},chest.id);assert(deny);
 const forged=await page.evaluate(async id=>{try{await qa.request('/api/chests',{op:'settle',matchId:id,winner:'S',copies:99});return false;}catch{return true;}},matchKey);assert(forged);
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,prefix+'-browser-receipt.json'),JSON.stringify({mode:prefix,commands:proof.canonicalCommands,matchKey,settlement:retry.receipt,opened:opened.reveal,finalRev:openedRev,openStatuses,tests:['actual sign in','real crew pin switch/unpin/pin','canonical battle auto-settlement','verified recovery','later no mutation','double-click one open','actual reveal and recap','research overlay and receipt 12/6','continue no mutation','reload/reopen identical reward','arena no authority','real fixed-stat Arena fallback','cross-account denied','forged result rejected'],errors},null,2));
 console.log('PASS',prefix,'14 end-to-end checks',proof.canonicalCommands,'accepted commands',openedRev,'revision');
 await ctx.close();
 }finally{await browser?.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
