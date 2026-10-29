const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const root=path.resolve(__dirname,'..'),E=await import(pathToFileURL(path.join(root,'dist/engine.js')));E.configure(JSON.parse(fs.readFileSync(path.join(root,'dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 const hostContext=await browser.newContext({viewport:{width:1365,height:950}}),guestContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 const host=await hostContext.newPage(),guest=await guestContext.newPage();
 for(const p of [host,guest]){p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({coach:5,motion:false})));}
 const snapshot=page=>page.evaluate(async()=>{const s=JSON.parse(localStorage.getItem('relay.online.v1'));return (await fetch('/.netlify/functions/relay-rooms?room='+s.roomId,{headers:{Authorization:'Bearer '+s.token}})).json();});
 await host.goto(url);await host.locator('#play-friend').click();await host.locator('#online-name').fill('Host player');await host.locator('#online-create').click();await host.locator('#online-invite').waitFor();const link=await host.locator('#online-invite').inputValue();assert.match(link,/#room=[A-F0-9]{16}$/);
 await guest.goto(link);await guest.locator('#online-name').fill('Friend player');await guest.locator('#online-join').click();await guest.locator('#online-lobby-deck').selectOption({index:12});await guest.locator('#online-ready').click();await host.locator('#online-start').waitFor({state:'visible'});await host.waitForFunction(()=>!document.querySelector('#online-start').disabled);await host.locator('#online-start').click();
 await host.locator('#online-bar').waitFor({state:'visible'});await guest.locator('#online-bar').waitFor({state:'visible'});
 const northPlaque=await guest.locator('[data-plaque][aria-label^="Your"]').boundingBox(),southPlaque=await guest.locator('[data-plaque][aria-label^="Rival"]').boundingBox();assert.ok(northPlaque.y<southPlaque.y,'North guest’s general plaque stays at the north home zone');
 let h=await snapshot(host),g=await snapshot(guest);assert.equal(h.you,'S');assert.equal(g.you,'N');assert.equal(h.phase,'playing');assert.deepEqual(h.state.units,g.state.units);assert.equal(await host.locator('.command-card').count(),5);assert.equal(await guest.locator('.command-card').count(),5);assert.equal(await guest.locator('[data-crew^="N:"]').count(),5);assert.equal(h.players.N.deck,undefined);assert.equal(g.players.S.deck,undefined);assert(h.state.players.N.hand.every(id=>id.includes('hidden')));
 const active=h.state.activeTeam==='S'?host:guest,waiting=active===host?guest:host;
 assert.equal(await active.locator('#end-turn').isEnabled(),true);assert.equal(await waiting.locator('#end-turn').isEnabled(),false);
 const activeSnapshot=await snapshot(active),move=Object.values(activeSnapshot.state.units).filter(u=>u.team===activeSnapshot.you&&!u.isGeneral).flatMap(u=>E.legalActions(activeSnapshot.state,{mode:'step',actorId:u.id}))[0];assert(move);
 const destination=move.path.at(-1),beforeTransform=await waiting.locator('[id="unit-'+move.actorId+'"]').evaluate(el=>el.style.transform);
 await active.locator('[data-basic="step"]').click();await active.locator('[data-actor="'+move.actorId+'"]').click();await active.locator('[data-hex="'+destination.q+','+destination.r+'"]').click();await active.locator('#confirm').click();
 try{await waiting.waitForFunction(({id,before})=>document.getElementById('unit-'+id).style.transform!==before,{id:move.actorId,before:beforeTransform});}
 catch(error){await active.screenshot({path:path.join(artifacts,'online-move-failure.png'),fullPage:true});console.error({move,serverPosition:(await snapshot(active)).state.units[move.actorId].position,instruction:await active.locator('#instruction').innerText(),toast:await active.locator('#toast').innerText(),modal:await active.locator('#modal-root').innerText(),errors});throw error;}
 h=await snapshot(host);g=await snapshot(guest);assert.deepEqual(h.state.units[move.actorId].position,destination);assert.deepEqual(h.state.units,g.state.units);
 const before=h.revision;await active.locator('#end-turn').click();await waiting.waitForFunction(()=>!document.querySelector('#end-turn').disabled);h=await snapshot(host);g=await snapshot(guest);assert.equal(h.revision,before+1);assert.equal(g.revision,h.revision);assert.deepEqual(h.state.units,g.state.units);
 await guest.reload();await guest.locator('#online-resume').click();await guest.locator('#online-bar').waitFor({state:'visible'});assert.equal((await snapshot(guest)).you,'N');
 // A dropped POST response is retried with the same request ID after reconnect.
 const current=(await snapshot(host)).state.activeTeam==='S'?host:guest,ctx=current===host?hostContext:guestContext;
 await ctx.setOffline(true);await current.locator('#end-turn').click();await current.waitForFunction(()=>!!JSON.parse(localStorage.getItem('relay.online.v1')).pending);await ctx.setOffline(false);await current.waitForFunction(()=>!JSON.parse(localStorage.getItem('relay.online.v1')).pending,null,{timeout:20000});
 assert.equal((await snapshot(host)).revision,before+2);
 await host.screenshot({path:path.join(artifacts,'online-host.png'),fullPage:true});await guest.screenshot({path:path.join(artifacts,'online-guest-phone.png'),fullPage:true});
 // Either seat may concede, including while waiting, and both see the result.
 await guest.locator('#menu').click();await guest.locator('#online-concede').click();await host.locator('.result').waitFor();await guest.locator('.result').waitFor();assert.equal((await snapshot(host)).state.winner,'S');assert.match(await host.locator('.result').innerText(),/You win/);assert.match(await guest.locator('.result').innerText(),/friend wins/);
 assert.deepEqual(errors,[]);await browser.close();console.log('Two independent browsers: invite, private decks/hands, start, turn sync, North controls, refresh, offline retry and concession passed.');
})().catch(error=>{console.error(error);process.exit(1);});
