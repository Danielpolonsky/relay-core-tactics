// Every battle result, on seven screens, plus the real buttons behind them.
// Run: NODE_PATH=<dir with playwright> node tests/match-results-browser.cjs [fixtures.json]
// Offline and account-free. See match-results-harness.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const H=require('./match-results-harness.cjs')
const dist=path.resolve(__dirname,'../dist')
const expected={
 win:['win','Victory!',/Rival general Mechanarch has fallen/,'Rematch'],
 loss:['loss','Defeat',/Your general Wintermere has fallen/,'Rematch'],
 concede:['loss','Defeat',/You conceded/,'Rematch'],
 draw:['draw','A draw',/Turn limit reached.*equal health/,'Rematch'],
 'turn-limit':['win','Victory!',/Your general had more health/,'Rematch'],
 local:['win','South wins!',/^Mechanarch has fallen/,'Rematch'],
 'bot-loss':['loss','Defeat',/has fallen/,'Rematch'],
 'arena-win':['win','Victory!',/has fallen/,'Meet The Bloomkeeper'],
 'arena-loss':['loss','Defeat',/has fallen/,'Choose deck & retry'],
 'trial-win':['win','Victory!',/has fallen/,'Back to starters'],
 'trial-loss':['loss','Defeat',/has fallen/,'Back to starters'],
 'friend-win':['win','Victory!',/has fallen/,'Back to menu'],
 'friend-loss':['loss','Defeat',/has fallen/,'Back to menu'],
 'ranked-loss':['loss','Defeat',/has fallen/,'Back to menu'],
 'ranked-win-no-chest':['win','Victory!',/has fallen/,'Back to menu'],
 'campaign-loss':['loss','Defeat',/has fallen/,'Try again'],
 'campaign-win':['win','Victory!',/has fallen/,'Back to Campaign'],
 'lesson-win':['win','Victory!',/has fallen/,'Reinforcements →'],
 'lesson-complete':['win','Training complete',/on your own/,'Continue to game'],
 'lesson-loss':['loss','Defeat',/Try again/,'Try again'],
}
async function layouts(browser,fixtures,size){
 const o=await H.open(browser,{dist,size,scale:1}),{page}=o
 for(const [name,[outcome,title,reason,next]] of Object.entries(expected)){
  await H.show(page,name,fixtures)
  const r=await page.evaluate(()=>{
   const m=document.querySelector('#modal-root .modal'),box=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]}
   const text=s=>m.querySelector(s)?.innerText.replace(/\s+/g,' ').trim(),shown=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length)
   return {cls:m.className,title:text('.reward-title'),reason:text('.result-reason'),scene:m.querySelectorAll('.rv-scene').length,box:box(m),scroll:m.scrollHeight-m.clientHeight,
    wide:m.scrollWidth-m.clientWidth,primary:shown.filter(b=>b.classList.contains('primary')).map(b=>[b.innerText.replace(/\s+/g,' ').trim(),box(b)]),
    buttons:shown.map(b=>[b.innerText.replace(/\s+/g,' ').trim(),b.offsetWidth,b.offsetHeight,b.scrollWidth-b.clientWidth]),view:[innerWidth,innerHeight],
    small:[...m.querySelectorAll('.rs-row span,.rs-row b,.rs-record span,.result-reason,.result-note,.rs-arena span,button')].filter(e=>e.getClientRects().length&&parseFloat(getComputedStyle(e).fontSize)<11.9).length}
  })
  const at=size+' '+name+' '+JSON.stringify(r)
  assert(r.cls.includes('outcome-'+outcome),at);assert.equal(r.title,title,at);assert.match(r.reason,reason,at)
  assert(r.scene===1,at)
  assert(r.box[0]>=0&&r.box[1]>=0&&r.box[2]<=r.view[0]&&r.box[3]<=r.view[1],'sheet leaves the screen: '+at)
  assert(r.wide<=0,'sideways scroll: '+at)
  assert.equal(r.primary.length,1,'one main action: '+at);assert.equal(r.primary[0][0],next,at)
  assert(r.primary[0][1][3]<=r.box[3],'main action hidden below the fold: '+at)
  assert(r.buttons.every(([,w,h])=>w>=44&&h>=44),'touch target: '+at);assert.equal(r.small,0,'small text: '+at)
  assert(r.scroll<=2,'result needs scrolling: '+at)
 }
 assert.deepEqual(o.errors,[]);await o.ctx.close();return size+': '+Object.keys(expected).length+' results fit'
}
const record=p=>p.evaluate(()=>navigator.locks.request('relay.record.v1',()=>JSON.parse(localStorage.getItem('relay.record.v1'))))
// The player's last order really ends the match, then each button is used.
async function winning(browser,fixtures){
 const o=await H.open(browser,{dist,scale:1}),{page:p}=o,m=fixtures.win
 await p.evaluate(m=>window.__qa(`state=structuredClone(m.before);initial=structuredClone(m.initial);restored=true;clearSelection();drawTiles();closeModal();render();commit(m.state.history.at(-1))`,m),m)
 await p.locator('.result-sheet.outcome-win #rematch').waitFor()
 await p.locator('#practice-record .rs-record').waitFor()
 assert.equal((await record(p)).wins,1)
 await p.waitForTimeout(350);await p.evaluate(()=>document.querySelector('#ferry-guide [data-fg-close]')?.click())
 await p.locator('#watch').click()
 await p.locator('.result-sheet').waitFor({state:'detached'})
 await p.locator('#rb-next').click();await p.locator('#rb-leave').click()
 await p.locator('.result-sheet.outcome-win #rematch').waitFor()
 assert.equal((await record(p)).games,1,'opening the replay must not count the win twice')
 await p.locator('#rematch').click()
 await p.locator('.result-sheet').waitFor({state:'detached'})
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.match.v7'))?.state.phase==='actions')
 const next=await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).initial)
 for(const t of ['S','N'])assert.deepEqual(next.players[t].characterIds,m.initial.players[t].characterIds)
 assert.equal(next.mapId,m.initial.mapId);assert.deepEqual(o.errors,[]);await o.ctx.close()
 return 'win: last order, record, replay and back, rematch'
}
async function conceding(browser,fixtures){
 const o=await H.open(browser,{dist,scale:1}),{page:p}=o,m=fixtures.loss
 await p.evaluate(m=>window.__qa(`state=structuredClone(m.initial);initial=structuredClone(m.initial);restored=true;clearSelection();drawTiles();closeModal();render();`,m),m)
 for(const s of ['#menu','#concede','#confirm-concede'])await p.locator(s).click()
 await p.locator('.result-sheet.outcome-loss #rematch').waitFor()
 await p.locator('#practice-record .rs-record').waitFor()
 const r=await record(p);assert.deepEqual([r.games,r.losses],[1,1])
 await p.waitForTimeout(350);await p.evaluate(()=>document.querySelector('#ferry-guide [data-fg-close]')?.click())
 await p.locator('#result-home').click()
 await p.locator('.result-sheet').waitFor({state:'detached'});await p.locator('#modal-root .home').first().waitFor()
 assert.equal((await record(p)).games,1);assert.deepEqual(o.errors,[]);await o.ctx.close()
 return 'loss: concede from the pause menu, record, menu'
}
async function motion(browser,fixtures){
 const o=await H.open(browser,{dist,scale:1,motion:true}),still=await H.open(browser,{dist,scale:1})
 const count=p=>p.evaluate(()=>document.getAnimations().filter(a=>/^rv-/.test(a.animationName||'')).length)
 await Promise.all([H.show(o.page,'win',fixtures),H.show(still.page,'win',fixtures)])
 assert(await count(o.page)>0);assert.equal(await count(still.page),0,'reduced motion stays still')
 await o.ctx.close();await still.ctx.close();return 'motion: arrival plays, reduced motion is still'
}
// A first result also opens a help note. It may cover the painting, never the
// outcome, the reason or a button.
async function note(browser,fixtures){
 for(const size of ['phone','compact','se','landscape'])for(const name of ['win','bot-loss']){
  const o=await H.open(browser,{dist,size,scale:1})
  await H.show(o.page,name,fixtures,true);await o.page.locator('#ferry-guide').waitFor()
  for(let step=0;step<2;step++){
   await o.page.waitForTimeout(150)
   const hit=await o.page.evaluate(()=>{const g=document.querySelector('#ferry-guide').getBoundingClientRect();return [...document.querySelectorAll('.result-sheet :is(h2,.result-reason,button)')].filter(e=>{const r=e.getBoundingClientRect();return r.left<g.right&&r.right>g.left&&r.top<g.bottom-3&&r.bottom>g.top}).map(e=>e.id||e.className)})
   assert.deepEqual(hit,[],size+' '+name+' note step '+step+' covers '+hit)
   if(!step)await o.page.locator('#ferry-guide .fg-actions button:last-child').click()
  }
  await o.page.locator('#rematch').click();await o.page.locator('.result-sheet').waitFor({state:'detached'})
  assert.deepEqual(o.errors,[]);await o.ctx.close()
 }
 return 'help note: outcome and buttons stay clear and usable'
}
;(async()=>{
 let file=process.argv[2]
 if(!file){file=path.join(os.tmpdir(),'relay-match-results-'+process.pid+'.json');(await import('./match-results-fixtures.mjs')).build(file)}
 const fixtures=JSON.parse(fs.readFileSync(file)),browser=await H.launch()
 // ONLY=flows or ONLY=se,landscape runs a part. PAGES sets how many tabs work at once.
 const flows=[()=>winning(browser,fixtures),()=>conceding(browser,fixtures),()=>motion(browser,fixtures),()=>note(browser,fixtures)],only=process.env.ONLY?.split(',')
 const sizes=['phone','compact','se','tall','landscape','landscape-se','desktop'].filter(s=>!only||only.includes(s))
 const jobs=[...(!only||only.includes('flows')?flows:[]),...sizes.map(s=>()=>layouts(browser,fixtures,s))]
 let failed=0
 try{await Promise.all(Array.from({length:+process.env.PAGES||4},async()=>{for(let job;(job=jobs.shift());)try{console.log('PASS '+await job())}catch(e){failed++;console.log('FAIL '+String(e.message).slice(0,1500))}}))}finally{await browser.close()}
 process.exitCode=failed?1:0
})()
