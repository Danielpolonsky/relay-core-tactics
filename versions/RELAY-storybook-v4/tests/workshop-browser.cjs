// Deck workshop: Clash Royale-style deck on top, collection grid below, clear personal vs shared spells.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const C=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json')));
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height] of [[390,844],[1280,800]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,serviceWorkers:'block'});
  await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.goto(url);await page.locator('.modal.home').waitFor();
  await page.locator('[data-home-tab="decks"]').click();await page.locator('#new-deck').click();await page.locator('.wb-view').waitFor();
  // Start fresh with the Bloom: four empty crew slots, the general fixed, fourteen empty deck slots
  await page.locator('[data-faction="aliens"]').click();
  assert.equal(await page.locator('.wb-crew-slot.empty').count(),4);assert.match(await page.locator('.general-preview').innerText(),/Matriarch/);
  assert.equal(await page.locator('.wb-slot.empty').count(),14);assert.equal(await page.locator('#save-crew').isEnabled(),false);
  // Picking crew drops their personal spells into the deck as gold, unremovable cards
  const crew=['grafter','stalker','carapace','oracle'];for(const id of crew)await page.locator(`[data-robot="${id}"]`).click();
  const personal=crew.flatMap(id=>C.characters.find(c=>c.id===id).signatureCardIds);
  assert.equal(await page.locator('.wb-slot.personal').count(),personal.length);assert.equal(await page.locator('.wb-slot.personal[data-slot]').count(),0,'personal spells are not removable slots');
  assert.match(await page.locator('.wb-crew-row').innerText(),/Grafter[\s\S]*Stalker[\s\S]*Carapace[\s\S]*Oracle/);
  // The sheet says plainly whose spell it is
  await page.locator('.wb-slot.personal').first().click();assert.match(await page.locator('.wb-sheet-card .kind').innerText(),/PERSONAL SPELL · GRAFTER ONLY/);assert.equal(await page.locator('[data-sheet-plus]').count(),0);await page.locator('.wb-sheet-close').click();
  // Shared cards: read one, add it from the sheet (copies shown as pips), then fill with +
  const shared=C.cards.filter(c=>c.kind==='common'&&c.faction==='aliens').sort((a,b)=>a.energy-b.energy||a.name.localeCompare(b.name));
  await page.locator(`[data-card-info="${shared[0].id}"]`).click();assert.match(await page.locator('.wb-sheet-card .kind').innerText(),/ALIENS (SPELL|BUILDING)/);assert.match(await page.locator('.wb-sheet-card').innerText(),/any of your crew/);
  await page.locator('[data-sheet-plus]').click();await page.locator('.wb-sheet-card').waitFor();assert.equal(await page.locator('.wb-sheet-card .pips i.on').count(),1,'sheet stays open with the new count');await page.locator('[data-sheet-plus]').click();
  assert.ok(await page.locator('[data-sheet-plus]').isDisabled(),'two copies is the cap');await page.locator('.wb-sheet-close').click();
  let i=1;while(await page.locator('.wb-slot.empty').count()){const id=shared[i%shared.length].id;if(await page.locator(`[data-plus="${id}"]:not([aria-disabled])`).count())await page.locator(`[data-plus="${id}"]`).click();i++;if(i>40)break;}
  assert.equal(await page.locator('.wb-slot:not(.empty)').count(),14);assert.match(await page.locator('.builder-footer').innerText(),/4 units · 14 cards/);
  assert.match(await page.locator('.wb-avg').innerText(),/avg \d\.\d/);
  // Tapping a shared deck slot removes it; tapping a crew slot removes that unit and its personal spells
  await page.locator('.wb-slot.shared').first().click();await page.locator('[data-sheet-minus]').click();await page.locator('.wb-sheet-close').click();assert.equal(await page.locator('.wb-slot.empty').count(),1);
  await page.locator('[data-crew-slot="oracle"]').click();assert.equal(await page.locator('.wb-crew-slot.empty').count(),1);assert.equal(await page.locator('#save-crew').isEnabled(),false);
  await page.locator('[data-robot="oracle"]').click();
  while(await page.locator('.wb-slot.empty').count()){const ok=page.locator('.wb-lib [data-plus]:not([disabled]):not([aria-disabled])').first();if(!await ok.count())break;await ok.click();}
  await page.locator('#deck-name').fill('Workshop QA');await page.screenshot({path:path.join(artifacts,'workshop-'+width+'.png')});
  await page.locator('#save-crew').click();await page.locator('.home-decks').waitFor();assert.match(await page.locator('.deck-card.in-use').innerText(),/Workshop QA/);
  await ctx.close();
 }
 assert.deepEqual(errors,[]);console.log('Deck workshop: deck grid, crew slots, personal vs shared spells, sheets, copies cap, removal and save passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
