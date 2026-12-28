// Workshop at phone sizes: touch targets, tab lettering, and an inspector that
// ends on whole lines with nothing showing behind its actions. Local files only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const dist=path.resolve(__dirname,'../dist'),shots=process.env.WORKSHOP_SHOTS,origin='http://127.0.0.1:4173'
// WORKSHOP_FACTIONS splits the crew pages between runs on a slow machine.
const factions=(process.env.WORKSHOP_FACTIONS||'robots,aliens,squirrels,frost').split(',')
const sizes=(process.env.WORKSHOP_SIZES||'320x568,375x667,390x844').split(',').map(s=>s.split('x').map(Number))
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp'}
;(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}),errors=[],problems=[]
 try{for(const [width,height] of sizes){
  const at=width+'x'+height,context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.addInitScript(()=>{localStorage.setItem('relay.first-visit-tutorial.v1','skip');localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:[]}))})
  await context.route('**/*',route=>{const u=new URL(route.request().url()),f=path.join(dist,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname))
   return u.origin===origin&&f.startsWith(dist)&&fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}):route.fulfill({status:404,body:''})})
  const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
  const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,`${at}-${n}.png`)})}
  await page.goto(origin+'/');await page.locator('[data-home-tab="decks"]').first().click();await page.locator('.dc-edit').first().click();await page.waitForSelector('.wb-shell');await page.evaluate(()=>document.fonts.ready)
  await shot('builder')
  problems.push(...await page.evaluate(at=>{
   const out=[],box=e=>e.getBoundingClientRect()
   for(const e of document.querySelectorAll('.wb-shell :is(button,input)')){const b=box(e);if(b.width&&(b.width<43.5||b.height<43.5))out.push(`${at} ${e.id||e.className||Object.keys(e.dataset)} ${b.width.toFixed(1)}x${b.height.toFixed(1)}`)}
   for(const s of document.querySelectorAll('.wb-factions button>span:last-child')){const n=document.createRange();n.selectNodeContents(s);const t=n.getBoundingClientRect(),b=box(s.closest('button'));if(parseFloat(getComputedStyle(s).fontSize)<11||t.left<b.left||t.right>b.right)out.push(at+' tab '+s.textContent+' '+getComputedStyle(s).fontSize+' '+Math.round(t.width)+' in '+Math.round(b.width))}
   for(const c of document.querySelectorAll('.wb-count')){const card=box(c.closest('.wb-card')),k=[...c.children].map(box);if(k.some(b=>b.left<card.left-1||b.right>card.right+1))out.push(at+' stepper leaves its card');if(k.some((a,i)=>k.slice(i+1).some(b=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)))out.push(at+' stepper overlap')}
   const v=document.querySelector('.wb-shell');if(v.scrollWidth>v.clientWidth+1)out.push(at+' sideways scroll');return [...new Set(out)]},at))
  await page.locator('[data-jump-shared]').click();await shot('shared')
  // A copy can still be taken out and put back.
  await page.locator('.wb-tabs [data-tab="neutral"]').click();await page.waitForSelector('[data-minus]:enabled')
  const pips=()=>page.locator('.wb-count i.on').count(),before=await pips();await page.locator('[data-minus]:enabled').first().click();assert.equal(await pips(),before-1)
  await page.locator('[data-plus]:not([aria-disabled])').first().click();assert.equal(await pips(),before);await shot('stepped')
  await page.locator('.wb-face').first().click();await page.waitForSelector('#wb-sheet:not([hidden]) .fc-detail');await shot('card')
  problems.push(...await page.evaluate(async at=>{
   const paint=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))),out=[]
   for(const id of [...document.querySelectorAll('.wb-face')].map(e=>e.dataset.cardInfo)){
    document.querySelector('#wb-sheet .fc-close')?.click();await paint();document.querySelector(`.wb-face[data-card-info="${id}"]`).click();await paint()
    const tray=document.querySelector('#wb-sheet .wb-sheet-actions').getBoundingClientRect(),copy=document.querySelector('#wb-sheet .fd-copy'),top=document.querySelector('#wb-sheet .fc-detail').getBoundingClientRect().top
    if(tray.bottom>innerHeight||top<-1||copy.scrollHeight-copy.clientHeight>3)out.push(`${at} card ${id} tray ${Math.round(tray.bottom)} top ${Math.round(top)} hidden text ${copy.scrollHeight-copy.clientHeight}`)
   }
   return out},at));await shot('card')
  await page.locator('#wb-sheet .fc-close').first().click();await page.waitForSelector('#wb-sheet[hidden]',{state:'attached'})
  await page.locator('[data-peek]').first().click();await page.waitForSelector('.regal-workshop-modal .fd-copy');await page.waitForTimeout(200);await shot('inspector');await page.locator('#back-builder').click()
  // Every crew member's page, opened and closed inside the browser to keep this quick.
  const crew=await page.evaluate(async factions=>{
   const paint=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))),all=[]
   for(const faction of factions){
    document.querySelector(`.wb-factions [data-faction="${faction}"]`).click();await paint()
    for(const id of [...document.querySelectorAll('[data-peek]')].map(e=>e.dataset.peek)){
     document.querySelector(`[data-peek="${id}"]`).click();await paint()
     const copy=document.querySelector('.regal-workshop-modal .fd-copy');if(!copy){all.push({id,missing:true});document.querySelector('#back-builder')?.click();await paint();continue}
     const b=copy.getBoundingClientRect(),n=document.createRange();n.selectNodeContents(copy.querySelector('.fc-rule'))
     const q=[...document.querySelectorAll('.regal-workshop-actions button')].map(e=>e.getBoundingClientRect())
     all.push({id,cut:[...n.getClientRects()].filter(l=>l.top<b.bottom-1&&l.bottom>b.bottom+2).length,over:copy.scrollHeight-copy.clientHeight,small:q.some(x=>x.height<43.5),off:q.some(x=>x.bottom>innerHeight||x.left<0||x.right>innerWidth),top:document.querySelector('.fc-detail').getBoundingClientRect().top<-1,behind:[...document.querySelectorAll('.builder-footer>*')].some(e=>getComputedStyle(e).visibility!=='hidden')})
     document.querySelector('#back-builder').click();await paint()
    }
   }
   return all},factions)
  assert(crew.length>=10*factions.length,'every crew member, saw '+crew.length)
  for(const {id,...r} of crew)if(Object.values(r).some(v=>v===true||v>3)||r.cut)problems.push(at+' '+id+' '+JSON.stringify(r))
  console.log(at,'crew pages',crew.length)
  assert.equal(await page.locator('.builder-footer #save-crew').evaluate(e=>getComputedStyle(e).visibility),'visible','footer returns')
  await context.close();console.log('checked',at)
 }}finally{await browser.close()}
 console.log(problems.join('\n')||'no problems');assert.deepEqual(errors,[]);assert.deepEqual(problems,[])
})().catch(e=>{console.error(e.message.slice(0,1500));process.exitCode=1})
