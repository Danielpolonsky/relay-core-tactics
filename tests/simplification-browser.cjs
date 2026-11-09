const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'),'utf8')));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height]of [[320,568],[390,844],[1365,950]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block',offline});
  await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));const fixture=sessionStorage.getItem('relay.simple.fixture');if(fixture){localStorage.setItem('relay.match.v7',fixture);sessionStorage.removeItem('relay.simple.fixture');}});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.goto(url);await page.locator('.modal.home').waitFor();
  assert.ok(await page.locator('#learn-tutorial.start-here').isVisible(),'First match is clearly offered to newcomers');
  await page.locator('[data-home-tab="decks"]').click();assert.match(await page.locator('.deck-card.in-use').innerText(),/Robots.*First Steps/s);
  assert.equal(await page.locator('.deck-card .easy-tag').count(),4,'One approachable starter for every faction');
  await page.locator('[data-home-tab="battle"]').click();await page.locator('#quick-play').click();await page.locator('#mode-select').selectOption('local');await page.locator('#start-match').click();
  const fresh=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);assert.deepEqual(fresh.players.S.characterIds,['patch','zip','ram','sentinel']);
  const s=E.createMatch({objective:'assault',mode:'local',deploymentMode:'paid'});
  for(const u of E.units(s).filter(u=>!u.isGeneral))Object.assign(u,{position:{...u.originalSlot},health:E.CH[u.characterId].maxHealth,deployments:1});
  s.players.S.energy=4;s.units['S:zip'].position={q:0,r:0};s.units['N:vesper'].position={q:0,r:-1};E.invariants(s);
  await page.evaluate(s=>sessionStorage.setItem('relay.simple.fixture',JSON.stringify({version:1,state:s,initial:s,log:[]})),s);await page.reload();await page.locator('#resume').click();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state),before=await read();
  const geometry=()=>page.locator('.board-wrap').evaluate(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);});const board=await geometry();
  await page.locator('[id="unit-S:zip"] .unit-hit').click();
  assert.ok(await page.locator('[id="unit-N:vesper"].in-reach').count(),'Selected unit makes current attack reach clear');
  if(width<700){await page.locator('#sel-readout').waitFor({state:'visible'});assert.match(await page.locator('#sel-readout').innerText(),/Zip.*Quick cover/is);assert.equal(await page.locator('#sel-readout .ro-stat.sh').count(),0,'No empty shield badge');const fits=await page.locator('#sel-readout').evaluate(el=>el.scrollWidth<=el.clientWidth+1);assert.ok(fits);assert.deepEqual(await geometry(),board);await page.screenshot({path:path.join(artifacts,'simplified-selected-'+width+(offline?'-offline':'')+'.png')});await page.locator('#sel-readout').click();}
  else{await page.locator('[id="unit-S:zip"]').focus();await page.keyboard.press('i');}
  await page.locator('.crew-inspection').waitFor();const text=await page.locator('.crew-page-abilities').innerText();assert.ok(text.includes(E.CH.zip.passive.text));const personal=E.CA[E.CH.zip.signatureCardIds[0]];assert.equal(text.split(personal.text).length-1,1,'Personal effect is explained once');assert.equal(await page.locator('.crew-info-family,.evolution-box').count(),0);
  await page.locator('[data-crew-page="2"]').click();assert.equal(await page.locator('details.cs-rules[open]').count(),0);await page.screenshot({path:path.join(artifacts,'simplified-inspection-'+width+(offline?'-offline':'')+'.png')});await page.locator('[data-close]').click();assert.deepEqual(await read(),before,'Reading preserves the match and pending order');
  assert.equal(await page.locator('#own-chip [data-plaque]').count(),0,'Robots have no redundant resource counter');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await ctx.close();console.log(width+'px: simple starters, selected stats/reach, single ability/card, optional reference and unchanged board/save passed'+(offline?' offline':'')+'.');
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
