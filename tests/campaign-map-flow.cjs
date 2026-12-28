// Rerun: SUITE=battle|offline|links|rewards|wide node tests/campaign-map-flow.cjs
const assert=require('node:assert/strict'),setup=require('./campaign-map-states.cjs')
const only=process.env.SUITE
;(async()=>{
 const began=Date.now(),k=await setup(),{player,shot,errors,findings,TRACKS}=k
 const on=(p,q)=>p.page.locator(q).first(),count=(p,q)=>p.page.locator(q).count()
 const view=async p=>(await p.api('progression')).campaign
 const map=(p,h='')=>p.go(h).then(()=>on(p,'.campaign-map').waitFor())
 const suites={
 async battle(){
  const prompt=async answer=>{const [d]=await Promise.all([p.page.waitForEvent('dialog'),p.page.click('[data-abandon]',{noWaitAfter:true}).catch(()=>{})].map((x,i)=>i?x:x.then(async d=>{await d[answer]();return d})));assert.match(d.message(),/keep previous wins/)}
  const p=await player('mapbattle','robots'),id='frost-snow-patrol';await map(p)
  await p.page.click(`[data-rival="${id}"]`);await p.page.waitForURL(u=>u.searchParams.get('campaign')==='battle')
  assert.deepEqual(p.net.ops.filter(o=>o.op==='start').map(o=>[o.mode,o.stageId]),[['campaign',id]])
  await map(p);const room=(await p.api('ranked')).room
  assert.equal((await view(p)).active.opponentId,id)
  // Browsing elsewhere keeps the unfinished battle in reach and blocks a second start.
  await p.page.click('[data-trail-faction="aliens"]');assert.equal(await count(p,'[data-rival]'),0)
  assert.match(await on(p,'.rival-goal').innerText(),/Snow Patrol/)
  await p.page.click('[data-resume]');await p.page.waitForURL(u=>u.searchParams.get('campaign')==='battle')
  assert.equal((await p.api('ranked')).room.id,room.id,'Resume keeps the same battle')
  await map(p);await prompt('dismiss');assert.equal((await view(p)).active.opponentId,id)
  const before=(await p.api('progression')).profile
  await prompt('accept');await on(p,`[data-rival="${id}"]`).waitFor()
  assert.match(await on(p,'.nextbrief').innerText(),/abandoned/i)
  const after=(await p.api('progression')).profile;assert.deepEqual(after.items,before.items);assert.deepEqual(after.campaign.clears,[])
  await p.page.click(`[data-rival="${id}"]`);await p.page.waitForURL(u=>u.searchParams.get('campaign')==='battle')
  const again=(await p.api('ranked')).room;assert.equal(again.stageId,id);assert.notEqual(again.id,room.id,'Retry is a new battle')
 },
 async offline(){
  const p=await player('mapoffline','robots');await map(p);p.net.offline=true
  await p.page.click('[data-trail-faction="squirrels"]');await p.page.click('.stop[data-stop="squirrels-burrow-watch"]')
  assert.match(await on(p,'#rival-name').innerText(),/Burrow Watch/)
  await p.page.click('.rival-actions [data-stop="squirrels-stash-keepers"]')
  await p.page.click('[data-rival="squirrels-stash-keepers"]')
  await p.page.waitForFunction(()=>document.querySelector('.nextbrief')?.textContent.length>5&&!/Opening/.test(document.querySelector('.nextbrief').textContent))
  assert.match(await on(p,'.nextbrief').innerText(),/^No connection/);await shot(p,'12-offline-start')
  p.net.offline=false;await p.page.click('[data-rival="squirrels-stash-keepers"]');await p.page.waitForURL(u=>u.searchParams.get('campaign')==='battle')
  const guest=await player('mapguest');await guest.ctx.addInitScript(()=>{if(location.protocol!=='about:')localStorage.removeItem('relay.account.v1')})
  await guest.go('');await on(guest,'.campaign-signin').waitFor();await shot(guest,'13-guest')
 },
 async links(){
  const p=await player('maplinks','frost');await map(p,'#mastery:frost')
  assert.equal(await count(p,'[data-rival="frost-icebound-gate"]'),1)
  await map(p,'#campaign:aliens');assert.equal(await count(p,'[data-trail-faction="aliens"][aria-pressed="true"]'),1)
  await map(p,'#mastery');assert.equal(await count(p,'[data-rival="frost-icebound-gate"]'),1)
  await map(p,'#nonsense:x');assert.equal(await count(p,'[data-rival="squirrels-stash-keepers"]'),1)
  const note=on(p,'#ferry-guide [data-fg-close]');if(await note.waitFor({timeout:1500}).then(()=>1,()=>0))await note.evaluate(b=>b.click()).catch(()=>{})
  const moving=await p.page.evaluate(()=>document.getAnimations().filter(a=>a.effect.target?.closest('.campaign-map')).length);assert.equal(moving>0,!!process.env.MOTION,'motion setting respected')
  const depth=await p.page.evaluate(()=>history.length)
  for(const [q,key,want] of [['[data-trail-faction="robots"]','Enter','trailFaction'],['.stop-mastery','Space','stop'],['.stop[data-stop="robots-forward-foundry"]','Enter','stop']]){
   const id=await on(p,q).evaluate((e,w)=>e.dataset[w],want);await on(p,q).press(key)
   assert.equal(await p.page.evaluate(w=>document.activeElement.dataset[w],want),id,'focus stays on '+q)
  }
  assert.equal(await p.page.evaluate(()=>history.length),depth,'Browsing adds no Back steps')
  await p.page.reload({waitUntil:'domcontentloaded'});await on(p,'[data-trail-faction="robots"][aria-pressed="true"]').waitFor()
  await p.page.click('[data-preview-faction="robots"]');await on(p,'.squad-member').waitFor();await p.page.click('[data-go="campaign"].action')
  await on(p,'[data-trail-faction="robots"][aria-pressed="true"]').waitFor()
  const rgb=await p.page.evaluate(()=>[...document.querySelectorAll('.region,.stop,.rival-actions button')].every(e=>e.ariaLabel||e.innerText.trim()));assert(rgb)
  await p.page.click('.campback');await p.page.waitForURL(u=>u.searchParams.get('tab')==='battle')
 },
 async rewards(){
  const p=await player('maprewards','aliens')
  await p.clear('squirrels-stash-keepers','squirrels-burrow-watch','frost-snow-patrol','frost-shatter-watch','robots-repair-shift','robots-forward-foundry',...TRACKS.filter(t=>t.faction!=='robots').map(t=>t.opponents[2].id))
  await map(p);assert.equal(await count(p,'[data-rival="robots-beacon-watch"]'),1,'opens the last Mastery rival')
  assert.match(await on(p,'[data-trail-faction="frost"]').innerText(),/Mastered/);await shot(p,'14-one-mastery-left')
  await p.page.click('[data-trail-faction="frost"]');assert.match(await on(p,'.rival-goal').innerText(),/Mastered.*first qualifying win/);assert.equal(await on(p,'[data-rival]').innerText(),'Replay battle')
  await p.grant('patch',2);await map(p);assert.match(await on(p,'.research-shortcut').innerText(),/Claim copies/);await shot(p,'15-reward-ready')
  const had=(await p.api('progression')).profile.items.patch.copies
  await p.page.click('.research-shortcut');await p.page.click('[data-claim]');await on(p,'text=Reward claimed').waitFor()
  assert.equal((await p.api('progression')).profile.items.patch.copies,had+2);await p.page.click('.research-back');assert.match(await on(p,'.research-shortcut').innerText(),/Pin crew/)
 },
 async wide(){
  const p=await player('mapwide','squirrels');await map(p);process.env.SIZES;await shot(p,'16-map')
 }}
 try{
  for(const [n,f] of Object.entries(suites))if(!only||only===n){await f();console.log('PASS',n,((Date.now()-began)/1000).toFixed(1)+'s')}
  assert.deepEqual(errors,[]);assert.deepEqual(findings,[],findings.join('\n'))
 }finally{await k.browser.close()}
})().catch(e=>{console.error('FAIL',only||'',e.stack.slice(0,1500));process.exitCode=1})
