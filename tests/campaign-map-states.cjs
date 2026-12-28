// SIZES=390x844,320x568 NOSHOT=1 node tests/campaign-map-states.cjs
// Fresh in-memory accounts on the real handlers. Progress past the first clear
// is written to the local test store, never presented as an earned victory.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const tree=path.resolve(process.env.RELAY_TREE||path.join(__dirname,'..')),out=path.resolve(process.env.OUT||path.join(__dirname,'../artifacts/campaign-map'))
const {playwright:{chromium},browserLaunchOptions}=require('./browser-runtime.cjs')
const sizes=(process.env.SIZES||'390x844,375x667,320x568').split(',').map(s=>s.split('x').map(Number))
const imp=f=>import(path.join(tree,f))
fs.mkdirSync(out,{recursive:true})
async function main(){
 const {createAccountsHandler,memory,account,origin}=await imp('tests/chest-ui-qa-harness.mjs')
 const {createProgressionAuthority}=await imp('server/progression-authority.mjs')
 const {releaseProgressionCatalog}=await imp('server/progression-catalog.mjs')
 const {createAuthoritativeCollectionStore}=await imp('server/chest-service.mjs')
 const {grantMissing}=await imp('dist/progression/collection.js')
 const {TRACKS}=await imp('dist/progression/campaign.js')
 const catalog=releaseProgressionCatalog(),dist=path.join(tree,'dist'),errors=[]
 const browser=await chromium.launch(browserLaunchOptions())
 async function player(name,starter){
  const accounts=createAccountsHandler(memory()),store=memory(),token=await account(accounts,name)
  const authority=createProgressionAuthority({store,accountsHandler:accounts,catalog}),collections=createAuthoritativeCollectionStore({store,catalog})
  const api=async(p,body)=>{const r=await authority.handler(new Request(origin+'/api/'+p,{method:body?'POST':'GET',headers:{origin,authorization:'Bearer '+token,'content-type':'application/json'},body:body&&JSON.stringify(body)}));const j=await r.json();assert.equal(r.status,200,JSON.stringify(j).slice(0,200));return j}
  const start=await api('progression')
  if(starter)await api('progression',{op:'mutate',command:{type:'starter',faction:starter},requestId:'map-starter',expectedRevision:start.profile.revision})
  const owner=(await api('progression')).owner
  const clear=(...ids)=>collections.transact(owner,prior=>{const n=structuredClone(prior);for(const id of ids){
    n.campaign.clears.push(id);const t=TRACKS.find(t=>t.opponents[1].id===id)
    if(t){const d=catalog.content.assaultPresets.find(d=>d.id===t.deckId);grantMissing(catalog,n,[...new Set([...d.characters,...d.commonCards])]);n.campaign.owned.push(t.faction)}
   }n.revision++;return {profile:n}})
  const grant=(id,count)=>collections.transact(owner,prior=>{const n=structuredClone(prior);n.pending['research:9']={grantId:'research:9',choices:[{id,count}]};n.revision++;return {profile:n}})
  const net={offline:false,ops:[]}
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:process.env.MOTION?'no-preference':'reduce',serviceWorkers:'block'})
  await ctx.route('**/*',async route=>{
   const q=route.request(),u=new URL(q.url())
   if(u.origin!==origin)return route.abort('blockedbyclient')
   if(u.pathname==='/api/auth/google/status')return route.fulfill({json:{enabled:false}})
   if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/.netlify/')){
    if(net.offline)return route.abort('internetdisconnected')
    const body=q.postDataBuffer();if(body)net.ops.push(q.postDataJSON())
    const r=await (u.pathname.endsWith('accounts')?accounts:authority.handler)(new Request(u,{method:q.method(),headers:q.headers(),...(body?{body}:{})}))
    return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:await r.text()})
   }
   const f=path.join(dist,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname)
   if(!fs.existsSync(f)){errors.push('Missing '+u.pathname);return route.fulfill({status:404,body:''})}
   return route.fulfill({path:f})
  })
  await ctx.addInitScript(({s,motion})=>{if(location.protocol==='about:')return;localStorage.setItem('relay.account.v1',JSON.stringify(s));localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion}))},{motion:!!process.env.MOTION,s:{token,username:name,displayName:name,revision:0,dirty:false}})
  const page=await ctx.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message))
  await page.addLocatorHandler(page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.tap())
  return {ctx,page,api,clear,grant,net,go:h=>page.goto('about:blank').then(()=>page.goto(origin+'/campaign/'+h,{waitUntil:'domcontentloaded'}))}
 }
 const layout=()=>{
  const q=s=>[...document.querySelectorAll(s)],r=e=>e.getBoundingClientRect(),bad=[]
  const dock=r(q('.campaign-dock')[0]),head=r(q('.camphead')[0]),body=q('.body')[0]
  if(document.documentElement.scrollWidth>innerWidth+1||body.scrollWidth>body.clientWidth+1)bad.push('sideways scroll')
  if(innerHeight>=620&&body.scrollHeight>body.clientHeight+1)bad.push('vertical scroll '+(body.scrollHeight-body.clientHeight))
  for(const b of q('.body button')){if(innerHeight<620&&b.matches('.research-shortcut'))continue;const x=r(b);if(x.width<44||x.height<43.5)bad.push('small '+b.className+' '+x.width+'x'+x.height)
   if(x.left<-1||x.right>innerWidth+1||x.top<head.bottom-1||x.bottom>dock.top+1)bad.push('clipped '+b.className+' '+(b.dataset.stop||''))
   const hit=document.elementFromPoint(x.x+x.width/2,x.y+x.height/2);if(!b.contains(hit))bad.push('covered '+b.className+' '+b.innerText+' by '+hit?.className)}
  const names=q('.stop').flatMap((e,n)=>[e,...e.querySelectorAll('.stop-face,.stop-name')].map(x=>({n,part:x!==e,t:e.ariaLabel,...r(x).toJSON()}))),ground=q('.region-ground')[0]&&r(q('.region-ground')[0])
  names.forEach((a,i)=>{if(a.bottom>ground.bottom+1||a.top<ground.top-1)bad.push('stop off map '+a.t);names.slice(i+1).forEach(b=>{if(a.n!==b.n&&a.part===b.part&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)bad.push('stops overlap '+a.t+'/'+b.t)})})
  for(const e of q('.region-plate b,.region-plate small,.stop-name,.rival-copy h2,.rival-tip,.rival-meta,.region-head *,.rival-goal,.rival-crew span,.woodbtn,.research-shortcut *')){if(!e.offsetParent)continue;if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')bad.push('text spill '+e.innerText);if(parseFloat(getComputedStyle(e).fontSize)<11)bad.push('tiny '+e.innerText)}
  return bad
 }
 const findings=[]
 async function shot(p,name){
  const note=p.page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first();if(await note.waitFor({timeout:p.noted?1:1500}).then(()=>true,()=>false)){await note.evaluate(b=>b.click()).catch(()=>{});p.noted=true}
  for(const [w,h] of sizes){
   await p.page.setViewportSize({width:w,height:h});await p.page.evaluate(()=>document.fonts.ready.then(()=>new Promise(d=>requestAnimationFrame(()=>requestAnimationFrame(d)))))
   if(await p.page.locator('.campaign-map').count())for(const b of await p.page.evaluate(layout))findings.push(name+' '+w+'x'+h+' · '+b)
   if(!process.env.NOSHOT)await p.page.screenshot({path:path.join(out,name+'-'+w+'x'+h+'.png')})
  }
  await p.page.setViewportSize({width:390,height:844})
 }
 return {player,shot,findings,errors,browser,TRACKS,origin}
}
module.exports=main
if(require.main===module)(async()=>{
 const began=Date.now()
 const k=await main(),want=process.env.ONLY?.split(','),{player,shot,errors,findings}=k
 const run=(n,f)=>!want||want.includes(n)?f():null
 try{
  const p=await player('mapstates','robots'),ready=()=>p.page.locator('.campaign-map').waitFor(),is=async(q,n=1)=>assert.equal(await p.page.locator(q).count(),n,q)
  await p.go('');await ready()
  await is('[data-trail-faction="frost"][aria-pressed="true"]');await is('[data-rival="frost-snow-patrol"]');await is('[data-rival]')
  await run('fresh',()=>shot(p,'01-fresh'))
  await p.page.click('.stop[data-stop="frost-shatter-watch"]');await is('[data-rival]',0);await is('.rival-actions [data-stop="frost-snow-patrol"]')
  await run('locked',()=>shot(p,'02-second-rival-locked'))
  for(const [f,n] of [['aliens','03-bloom'],['squirrels','04-bramblefolk'],['robots','05-starter-mastery']]){await p.page.click(`[data-trail-faction="${f}"]`);await run('regions',()=>shot(p,n))}
  await is('[data-rival="robots-beacon-watch"]');await is('.stop',2)
  await p.page.click('[data-trail-faction="squirrels"]');await p.page.click('.stop-mastery');await is('[data-rival]',0);await run('locked',()=>shot(p,'06-mastery-locked'))
  await p.clear('squirrels-stash-keepers');await p.go('');await ready()
  await is('[data-trail-faction="squirrels"][aria-pressed="true"]');await is('[data-rival="squirrels-burrow-watch"]')
  await run('progress',()=>shot(p,'07-second-rival-open'))
  await p.page.click('.stop[data-stop="squirrels-stash-keepers"]');await is('[data-rival="squirrels-stash-keepers"]');await run('replay',()=>shot(p,'08-replay-cleared'))
  await p.clear('squirrels-burrow-watch');await p.go('#campaign:squirrels');await ready();await is('[data-rival="squirrels-pass-keepers"]')
  await run('progress',()=>shot(p,'09-deck-earned-mastery-open'))
  await p.go('#unlock:squirrels');await p.page.locator('.squad-member').first().waitFor();await run('unlock',()=>shot(p,'10-unlock'))
  await p.api('ranked',{op:'start',mode:'campaign',stageId:'aliens-spore-nursery',deckId:'assault_robots_easy'})
  await p.go('');await ready();await is('[data-resume]');await is('[data-abandon]');await is('[data-rival]',0);await is('[data-trail-faction="aliens"][aria-pressed="true"]')
  await run('active',()=>shot(p,'11-active-battle'))
  assert.deepEqual(errors,[]);assert.deepEqual(findings,[],findings.join('\n'));console.log('PASS states, layout and targets',((Date.now()-began)/1000).toFixed(1)+'s',process.env.SIZES||'390x844,375x667,320x568')
 }finally{await k.browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
