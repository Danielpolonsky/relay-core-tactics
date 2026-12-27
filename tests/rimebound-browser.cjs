const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));const C=E.C,p=(q,r)=>({q,r});
 const south={...C.assaultPresets.find(d=>d.id==='assault_rime_control'),commonCards:['fac_rime_frostbite','fac_rime_flashfreeze','fac_rime_shatter','fac_rime_shelter','cmd_cleanse','cmd_dash']};
 function fixture(){const s=E.createMatch({objective:'assault',south,north:C.assaultPresets.find(d=>d.id==='assault_circuit_foundry'),mode:'local'});s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;for(const [i,id]of s.players.S.characterIds.entries())s.units['S:'+id].position=[p(-1,1),p(0,0),p(-2,2),p(-1,2)][i];for(const [i,id]of s.players.N.characterIds.entries())s.units['N:'+id].position=[p(3,-2),p(3,-1),p(1,0),p(2,-2)][i];const all=[...s.players.S.hand,...s.players.S.drawPile],chosen=['fac_rime_frostbite','fac_rime_flashfreeze','fac_rime_shatter','fac_rime_shelter','cmd_cleanse'].map(d=>all.find(id=>s.cardInstances[id].definitionId===d));s.players.S.hand=chosen;s.players.S.drawPile=all.filter(id=>!chosen.includes(id));s.events=[];s.history=[];E.invariants(s);return s;}
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height]of [[1365,950],[390,844],[320,568]]){
  async function resume(page){
   await page.locator('#battle').click()
   if(offline)await page.locator('#resume-match').click()
  }
  async function open(s){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,offline}),requests=[]
   await ctx.addInitScript(s=>{
    // A reload must recover the game's own save, never seed the fixture again.
    if(performance.getEntriesByType('navigation')[0]?.type==='reload')return
    localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}))
    if(s)localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}))
   },s)
   const page=await ctx.newPage()
   page.on('pageerror',e=>errors.push(e.stack))
   page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
   await page.goto(url)
   if(s)await resume(page)
   return {ctx,page,requests}
  }
  const unit=(page,id)=>page.locator('[id="unit-'+id+'"] .unit-hit'),state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state),tap=async el=>width<700?el.tap():el.click();
  let {ctx,page,requests}=await open(null);
  await page.locator('#quick-play').click();await page.locator('#edit-crew').click();await page.locator('.wb-factions [data-faction="frost"]').click();assert.equal(await page.locator('[data-robot]').count(),12);assert.match(await page.locator('.general-preview').getAttribute('aria-label'),/Wintermere/);
  for(const id of south.characters)await page.locator('[data-robot="'+id+'"]').click();for(const id of ['fac_rime_frostbite','fac_rime_flashfreeze','fac_rime_shatter','fac_rime_shelter','fac_rime_slide','fac_rime_snowdrift'])await page.locator('[data-plus="'+id+'"]').click();
  await page.locator('[data-tab="neutral"]').click();for(const id of ['cmd_dash','cmd_dash','cmd_guard','cmd_guard'])await page.locator('[data-plus="'+id+'"]').click();assert.equal(await page.locator('#save-crew').isEnabled(),true);await page.locator('#deck-name').fill('Frost QA '+width);await page.locator('#save-crew').click();
  const decks=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.decks.v3')))
  const saved=await decks()
  assert.ok(saved.some(deck=>deck.name==='Frost QA '+width))
  await page.reload()
  assert.deepEqual(await decks(),saved,'Workshop decks should survive a full reload')
  await page.locator('#quick-play').click();assert.ok((await page.locator('#squad-select option').allTextContents()).includes('Frost QA '+width));await page.locator('#squad-select').selectOption('assault_rime_control');await page.locator('#difficulty-select').selectOption('easy');await page.locator('#rival-select').selectOption('assault_rime_shatter');await page.locator('#start-match').click();assert.equal((await state(page)).players.S.faction,'frost');assert.equal(await page.locator('[id="unit-S:wintermere"]').count(),1);assert.equal(await page.locator('.command-card').count(),5);await page.locator('#end-turn').click();await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('relay.match.v7'))?.state;return s?.globalTurn>=3&&s.activeTeam==='S';},null,{timeout:30000});assert.equal((await state(page)).players.N.faction,'frost');assert.equal(await page.locator('.command-card').count(),5);if(offline)assert.deepEqual(requests,[]);await ctx.close();
  let s=fixture();({ctx,page,requests}=await open(s));
  // A saved pre-Ferry confirmation preference must not cause an extra tap.
  const applied=async count=>{
   await page.waitForFunction(size=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history.length>=size,count)
   const n=await state(page)
   assert.equal(n.history.length,count,'Exactly one order should be committed')
   assert.equal(await page.locator('#confirm').isVisible(),false)
   assert.equal(await page.locator('#ferry-outcome').isVisible(),false)
   return n
  }
  async function cast(def,target){
   const n=await state(page),id=n.players.S.hand.find(id=>n.cardInstances[id].definitionId===def)
   assert.ok(id,def+' in hand')
   await tap(page.locator('#hand [data-card="'+id+'"]'))
   await tap(unit(page,'S:sleet'))
   await tap(unit(page,target))
   return applied(n.history.length+1)
  }
  let n=await cast('fac_rime_frostbite','N:ram')
  assert.equal(n.units['N:ram'].chill,1)
  n=await cast('fac_rime_flashfreeze','N:ram')
  assert.equal(E.frozen(n,n.units['N:ram']),true)
  await page.locator('[id="unit-N:ram"].frozen').waitFor()
  await page.screenshot({path:path.join(artifacts,'rimebound-freeze-'+width+(offline?'-offline':'')+'.png')})
  const health=n.units['N:ram'].health
  n=await cast('fac_rime_shatter','N:ram')
  assert.equal(health-n.units['N:ram'].health,4)
  assert.equal(n.units['N:ram'].health,3)
  assert.equal(E.frozen(n,n.units['N:ram']),false)
  assert.equal(E.warmed(n,n.units['N:ram']),true)
  assert.equal(n.players.S.energy,1)
  await page.reload()
  await resume(page)
  await unit(page,'N:ram').waitFor()
  assert.deepEqual((await state(page)).units['N:ram'],n.units['N:ram'])
  if(offline)assert.deepEqual(requests,[])
  await ctx.close()

  s=fixture()
  s.units['S:sleet'].frozen={untilOwnerTurn:6}
  s.units['S:sleet'].chill=0
  ;({ctx,page,requests}=await open(s))
  await tap(unit(page,'S:sleet'))
  assert.match(await page.locator('#instruction').innerText(),/Frozen/)
  const thaw=page.locator('#thaw-command')
  await thaw.waitFor()
  const rect=await thaw.boundingBox()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1,'Thaw fits')
  await tap(thaw)
  n=await applied(1)
  assert.equal(n.players.S.energy,5)
  assert.equal(E.frozen(n,n.units['S:sleet']),false)
  assert.equal(E.warmed(n,n.units['S:sleet']),true)
  await tap(unit(page,'S:sleet'))
  await page.locator('[data-hex="0,-1"].available').waitFor()
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(offline)assert.deepEqual(requests,[])
  await ctx.close()
  console.log(width+'px: workshop deck save, Wintermere, Chill, Freeze, Shatter, reload, Warm and Thaw passed'+(offline?' offline':''))
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

