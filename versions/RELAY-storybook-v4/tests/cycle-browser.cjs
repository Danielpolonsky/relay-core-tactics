// Stormbound-style cycle tab: shown while the free cycle is unused, arms on tap, cycles the tapped card,
// disappears once used and returns next turn; with a card selected it cycles that card directly.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');const assert=require('node:assert/strict');
const out=artifacts,url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{const b=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
for(const [w,h] of [[390,844],[1365,950]]){const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:w<700,hasTouch:w<700,serviceWorkers:'block'});
await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.goto(url);await p.locator('#quick-play').click();await p.locator('[data-seg="mode-select"] [data-val="local"]').click();await p.locator('#start-match').click();await p.waitForTimeout(800);
// Paid matches open on the Crew panel; the cycle tab lives with the action cards.
if(!(await p.locator('#hand').isVisible())&&await p.locator('#hand-view-toggle').isVisible())await p.locator('#hand-view-toggle').click();
const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
assert.ok(await p.locator('#cycle-side').isVisible(),'cycle tab visible at turn start');
const before=(await save()).players.S.hand;
await p.locator('#cycle-side').click();assert.ok(await p.evaluate(()=>document.body.classList.contains('cycle-mode')),'armed');
assert.match(await p.locator('#instruction').innerText(),/swap/);
await p.screenshot({path:`${out}/cycle-armed-${w}.png`});
// tapping it again disarms
await p.locator('#cycle-side').click();assert.ok(!(await p.evaluate(()=>document.body.classList.contains('cycle-mode'))),'disarmed');
await p.locator('#cycle-side').click();
const first=before[0];await p.locator(`[data-card="${first}"]`).click();await p.waitForTimeout(300);
const after=await save();assert.equal(after.players.S.cyclesUsed,1);assert.ok(!after.players.S.hand.includes(first),'cycled card left the hand');assert.equal(after.players.S.hand.length,before.length);
assert.ok(await p.locator('#cycle-side').isHidden(),'cycle tab gone after use');
await p.screenshot({path:`${out}/cycle-used-${w}.png`});
// next own turn: back again (local pass & play: end twice)
const pass=async()=>{await p.locator('#end-turn').click();await p.waitForTimeout(900);for(let i=0;i<3&&await p.locator('.overlay .primary').count();i++){await p.locator('.overlay .primary').first().click();await p.waitForTimeout(500);}};await pass();await pass();
assert.ok(await p.locator('#cycle-side').isVisible(),'cycle tab returns next turn');
// selected card + tab cycles that card
const s2=await save();const card=s2.players.S.hand[0];await p.locator(`[data-card="${card}"]`).click();
if(await p.locator('#cycle-side').isVisible()){await p.locator('#cycle-side').click();}else{await p.locator('#cancel').click();await p.locator('#cycle-side').click();await p.locator(`[data-card="${card}"]`).click();}
await p.waitForTimeout(300);assert.ok(!(await save()).players.S.hand.includes(card));
console.log(w+'px: cycle tab shows, arms, cycles, hides after use and returns next turn.');await ctx.close();}
await b.close();if(errors.length){console.error(errors);process.exit(1);}})().catch(e=>{console.error(e);process.exit(1)});
