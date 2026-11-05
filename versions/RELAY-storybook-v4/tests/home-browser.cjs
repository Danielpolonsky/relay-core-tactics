// Home screen: tabs, Battle with the chosen deck, deck management, modes, factions, and accounts with deck sync.
// Needs `npm start` (the accounts API runs on the local server).
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 const fresh=async(width=390,height=844)=>{const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,serviceWorkers:'block'});await ctx.addInitScript(()=>{if(!localStorage.getItem('relay.settings.v1'))localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));});const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.goto(url);await page.locator('.modal.home').waitFor();return {ctx,page};};
 const tab=(page,name)=>page.locator(`[data-home-tab="${name}"]`).click();
 const decks=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.decks.v3')||'[]'));
 try{
  for(const width of [390,1280]){
   let {ctx,page}=await fresh(width,width<700?844:800);
   // Battle tab: logo, chosen deck, big Battle button, everything on one screen on phones
   assert.ok(await page.locator('.home-logo').isVisible(),'The logo heads the Battle tab');
   assert.match(await page.locator('#change-deck').innerText(),/FORWARD FOUNDRY/i);
   const fit=await page.evaluate(()=>{const v=document.querySelector('.home-view');return v.scrollHeight-v.clientHeight;});if(width<700)assert.ok(fit<=1,'Battle tab fits without scrolling: '+fit);
   for(const t of ['decks','factions','learn','battle']){await tab(page,t);assert.equal(await page.locator(`[data-home-tab="${t}"]`).getAttribute('aria-current'),'page');}
   // Core Heist switch changes the Battle subtitle and the deck size
   await page.locator('[data-objective="heist"]').click();assert.match(await page.locator('#battle').innerText(),/Core Heist/);await page.locator('[data-objective="assault"]').click();
   // Decks: copy a starter, rename, save → it becomes the deck in use and survives a reload
   await tab(page,'decks');await page.locator('[data-copy-deck="assault_bloom_colony"]').click();await page.locator('#deck-name').fill('Night Bloom');await page.locator('#save-crew').click();
   await page.locator('.modal.home .home-decks').waitFor();let mine=await decks(page);assert.equal(mine.length,1);assert.equal(mine[0].name,'Night Bloom');
   assert.match(await page.locator('.deck-card.in-use').first().innerText(),/Night Bloom/);
   await tab(page,'battle');assert.match(await page.locator('#change-deck').innerText(),/Night Bloom/);
   await page.reload();await page.locator('.modal.home').waitFor();assert.match(await page.locator('#change-deck').innerText(),/Night Bloom/,'chosen deck remembered');
   // Use a starter instead, then explicitly confirm deletion of the custom deck
   await tab(page,'decks');await page.locator('[data-use-deck="assault_bramble_paths"]').click();assert.match(await page.locator('.deck-card.in-use').innerText(),/Hidden Paths/);
   const id=mine[0].id;await page.locator(`[data-delete-deck="${id}"]`).click();await page.locator(`[data-cancel-delete]`).waitFor();assert.match(await page.locator('.deck-delete-confirm').innerText(),/Night Bloom/);await page.locator(`[data-confirm-delete="${id}"]`).click();assert.equal((await decks(page)).length,0);
   // Factions: open one and inspect a crew member, then come back
   await tab(page,'factions');await page.locator('[data-open-faction="frost"]').click();assert.ok(await page.locator('.crew-tile').count()>=12);await page.locator('.crew-tile').first().click();await page.locator('#back-factions').click();await page.locator('.home-factions').waitFor();
   // Custom match setup closes back to the home screen
   await tab(page,'battle');await page.locator('#quick-play').click();await page.locator('#start-match').waitFor();
   // Custom match: segmented choices drive the real selects; Swap trades decks; choices survive a mode switch
   const val=id=>page.locator('#'+id).inputValue();
   await page.locator('[data-seg="mode-select"] [data-val="local"]').click();assert.equal(await val('mode-select'),'local');assert.ok(await page.locator('#difficulty-select').isDisabled());
   await page.locator('[data-seg="map-select"] [data-val="depot"]').click();assert.match(await page.locator('#start-sub').innerText(),/Pass & play · Depot/);
   const [a1,b1]=[await val('squad-select'),await val('rival-select')];await page.locator('#swap-decks').click();assert.deepEqual([await val('squad-select'),await val('rival-select')],[b1,a1]);
   await page.locator('[data-seg="objective-select"] [data-val="heist"]').click();assert.equal(await val('objective-select'),'heist');assert.equal(await val('mode-select'),'local');assert.equal(await val('map-select'),'depot');
   await page.locator('[data-seg="objective-select"] [data-val="assault"]').click();if(width<700){const fit=await page.evaluate(()=>{const v=document.querySelector('.setup-view');return v.scrollHeight-v.clientHeight;});assert.ok(fit<=1,'Custom match fits a phone screen: '+fit);}
   await page.screenshot({path:path.join(artifacts,'custom-match-'+width+'.png')});
   await page.locator('[data-close]').click();await page.locator('.modal.home').waitFor();
   // Battle starts a real match with the chosen deck, and the in-game menu returns home
   await page.locator('#battle').click();await page.locator('.modal.home').waitFor({state:'detached'});
   const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);assert.ok(state.units['S:waykeeper'],'Hidden Paths crew is on the board');assert.equal(state.mode,'solo');
   await page.locator('#menu').click();await page.locator('#main-menu').click();await page.locator('.modal.home').waitFor();assert.ok(await page.locator('#resume').isVisible(),'unfinished match can be resumed');
   await page.locator('#battle').click();await page.locator('#go-battle').waitFor();await page.locator('#keep-saved').click();await page.locator('.modal.home').waitFor();
   await page.screenshot({path:path.join(artifacts,'home-'+width+'.png')});
   await ctx.close();
  }
  // Accounts: create, decks upload, sign out, wrong password, sign in on a second device and see the deck
  const name='t'+Date.now().toString(36).slice(-8),password='garden-night-42';
  let {ctx,page}=await fresh();
  await tab(page,'decks');await page.locator('[data-copy-deck="assault_rime_control"]').click();await page.locator('#deck-name').fill('Cloud Frost');await page.locator('#save-crew').click();await page.locator('.home-decks').waitFor();
  await page.locator('#profile').click();await page.locator('[data-account-mode="create"]').click();
  await page.locator('#acct-user').fill('x');await page.locator('#acct-pass').fill(password);await page.locator('#account-submit').click();assert.match(await page.locator('#acct-user-err').innerText(),/3–20/);assert.equal(await page.locator('#acct-user').getAttribute('aria-invalid'),'true');
  await page.locator('#acct-user').fill(name);await page.locator('#acct-display').fill('Garden Boss');await page.locator('#account-submit').click();
  await page.locator('.home-decks').waitFor();assert.match(await page.locator('#profile').innerText(),/Garden Boss/);
  await page.locator('#profile').click();await page.locator('#sign-out').click();await page.locator('#account-form').waitFor();assert.match(await page.locator('#profile').innerText(),/Guest/);
  await page.locator('#acct-user').fill(name);await page.locator('#acct-pass').fill('wrong-password');await page.locator('#account-submit').click();await page.locator('#account-error:not([hidden])').waitFor();assert.match(await page.locator('#account-error').innerText(),/Wrong username or password/);
  await ctx.close();
  ({ctx,page}=await fresh(1280,800));assert.equal((await decks(page)).length,0,'second device starts empty');
  await page.locator('#profile').click();await page.locator('#acct-user').fill(name);await page.locator('#acct-pass').fill(password);await page.locator('#account-submit').click();
  await page.locator('.home-decks').waitFor();const synced=await decks(page);assert.deepEqual(synced.map(d=>d.name),['Cloud Frost'],'deck arrived from the account');
  await tab(page,'battle');assert.match(await page.locator('#change-deck').innerText(),/Cloud Frost/,'deck in use synced too');
  // A reload keeps the session and pulls the account again
  await page.reload();await page.locator('.modal.home').waitFor();await page.waitForTimeout(400);assert.match(await page.locator('#profile').innerText(),/Garden Boss/);assert.match(await page.locator('#profile').innerText(),/synced/i);
  await ctx.close();
  assert.deepEqual(errors,[]);console.log('Home screen: tabs, Battle, decks, modes, factions, custom match, main menu and account sync passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
