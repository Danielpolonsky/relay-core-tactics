// Deploy tray: reserve crew as deploy cards, tap → glowing home hexes → choose a hex → confirm.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 const read=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
 try{for(const [width,height] of [[390,844],[320,568],[1365,950]]){
  const touch=width<700,ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',offline});
  await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true})));
  const page=await ctx.newPage(),requests=[];page.on('pageerror',e=>errors.push(e.stack));page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url());});await page.goto(url);await page.locator('.modal.home').waitFor();
  await page.locator('#quick-play').click();await page.locator('[data-seg="mode-select"] [data-val="local"]').click();await page.locator('[data-seg="first-select"] [data-val="S"]').click();await page.locator('#start-match').click();await page.locator('.deploy-tray [data-deploy-pick]').first().waitFor();await page.waitForFunction(()=>!document.querySelector('#app').inert);
  let s=await read(page);const mine=E.units(s).filter(u=>u.team==='S'&&!u.isGeneral);
  // Whose turn is always on screen
  assert.match(await page.locator('#turn-who').innerText(),/south.s turn/i);assert.ok(await page.locator('#turn-who').isVisible(),'Turn pill visible');
  // Every reserve is a deploy card with its own price and two lives; affordable ones glow
  assert.equal(await page.locator('.deploy-cards [data-deploy-pick]').count(),mine.length);
  for(const u of mine){const card=page.locator(`[data-deploy-pick="${u.id}"]`);assert.equal(await card.locator('.ferry-card-cost').innerText(),String(E.deployCost(s,u)));assert.equal(Number(await card.locator('.ferry-card').getAttribute('data-lives')),2);assert.equal(await card.evaluate(e=>e.classList.contains('ready')),E.canDeploy(s,u));}
  const tray=await page.locator('#return-status').boundingBox(),board=await page.locator('#tiles').boundingBox();assert.ok(tray.y>=board.y+board.height-1||!touch&&tray.x>=board.x+board.width-1,'Deployment crew shares the hand area, below the board or beside it on a wide screen');
  for(const card of await page.locator('.deploy-cards [data-deploy-pick]').all()){const r=await card.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1,'Deploy cards fit the screen width');}
  // Too expensive: a reason, no selection
  const poor=mine.find(u=>!E.canDeploy(s,u));if(poor){await page.locator(`[data-deploy-pick="${poor.id}"]`).click();assert.equal(await page.evaluate(()=>document.body.classList.contains('deploy-mode')),false);assert.match(await page.locator('#toast').innerText(),/energy|turn|hex/i);}
  // Tap a ready card: its home hexes glow; choose the last one (not the default) and confirm
  const u=mine.find(u=>E.canDeploy(s,u)),hexes=E.deploymentHexes(s,u),pick=hexes.at(-1),energy=s.players.S.energy;
  await page.locator(`[data-deploy-pick="${u.id}"]`).click();assert.equal(await page.evaluate(()=>document.body.classList.contains('deploy-mode')),true);
  assert.equal(await page.locator('[data-wrap].available').count(),hexes.length,'Exactly the free home hexes glow');assert.match(await page.locator('#instruction').innerText(),new RegExp('gold home hex to place '+E.CH[u.characterId].name));
  await page.screenshot({path:path.join(artifacts,'deploy-tray-choose-'+width+'.png')});
  await page.locator(`[data-wrap="${E.key(pick)}"]`).locator('[data-hex]').click();await page.waitForFunction(id=>JSON.parse(localStorage.getItem('relay.match.v7')).state.units[id].position,u.id);
  s=await read(page);assert.deepEqual(s.units[u.id].position,pick,'Unit lands on the chosen hex');assert.equal(s.players.S.energy,energy-E.deployCost(s,u));assert.equal(await page.locator('.deploy-card.fielded').count(),1,'The deployed card stays in the hand, marked in play');assert.equal(await page.locator('[data-deploy-pick]:not(.fielded)').count(),mine.length-1,'It is no longer offered');
  // Tapping the same card twice cancels
  const next=E.units(s).find(v=>E.canDeploy(s,v));if(next){await page.locator(`[data-deploy-pick="${next.id}"]`).click();await page.locator(`[data-deploy-pick="${next.id}"]`).click();assert.equal(await page.evaluate(()=>document.body.classList.contains('deploy-mode')),false);}
  // Crew info for a reserve shows full health and lives, not 0 health
  const reserve=E.units(s).find(v=>v.team==='S'&&!v.isGeneral&&!v.position);if(reserve){await page.locator('#ferry-reserves').click();await page.locator('#rv-tab-yours').click();await page.locator(`[data-return-inspect="${reserve.id}"]`).click();const info=await page.locator('.fc-detail').innerText();assert.match(info,/In reserve · 2 lives/);assert.ok(!/\b0 \/ \d/.test(info),'No "0 / max" health for a reserve');assert.match((await page.locator('.fc-detail [data-part=cost]').innerText()).replace(/\s+/g,' '),new RegExp('Deploy '+E.deployCost(s,reserve)+' ?energy','i'));await page.locator('[data-close]').click();}
  if(offline)assert.deepEqual(requests,[],'Standalone deployment works without HTTP requests');await ctx.close();
 }
 assert.deepEqual(errors,[]);console.log('Deploy tray: prices, lives, glow, chosen-hex deployment, cancel and reserve crew info passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
