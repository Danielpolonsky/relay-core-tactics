// The animated King on the first-visit Playbill: swap from the illustration,
// crown and staff, lifecycle, reduced motion, missing art, start, skip and offline.
// BILL_PART=look|life|play|offline runs one part. BILL_SHOTS saves captures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const dist=path.resolve(__dirname,'../dist'),shots=process.env.BILL_SHOTS,origin='http://127.0.0.1:4173',part=process.env.BILL_PART
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'}
const KEY='relay.first-visit-tutorial.v1',sizes=(process.env.BILL_SIZES||'390x844,320x568,844x390,568x320').split(',').map(s=>s.split('x').map(Number))
;(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[]
 const open=async([width,height]=[390,844],{missing=/^$/,motion='no-preference',scale=2}={})=>{
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:scale,hasTouch:true,isMobile:true,reducedMotion:motion,serviceWorkers:'block'})
  await context.route('**/*',route=>{
   const u=new URL(route.request().url()),f=path.join(dist,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname))
   if(u.origin===origin&&!missing.test(u.pathname)&&f.startsWith(dist)&&fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})
   return route.fulfill({status:404,body:''})
  })
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message))
  // Count animation callbacks that belong to the King.
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.kingFrames=0;window.requestAnimationFrame=f=>raf(t=>{if(f===document.querySelector('relay-bill-king')?.tick||f.king)window.kingFrames++;f(t)})})
  await page.goto(origin+'/');return page
 }
 const arrive=async page=>{const v=page.viewportSize();if(v.width>v.height){await page.waitForSelector('#rotate-continue');await page.click('#rotate-continue')}await page.waitForSelector('.playbill')}
 const live=page=>page.waitForSelector('relay-bill-king[data-live]')
 const until=(page,t)=>page.waitForFunction(t=>document.querySelector('relay-bill-king').elapsed>=t,t)
 const look=page=>page.evaluate(()=>{const e=document.querySelector('relay-bill-king');return {live:'live' in e.dataset,layers:document.querySelectorAll('.bill-live').length,canvases:e.querySelectorAll('canvas').length,frame:!!e.frame,elapsed:e.elapsed,king:!!e.king}})
 const still={live:false,layers:0,canvases:0,frame:false,king:false}
 const isStill=async(page,why)=>{const {elapsed,...r}=await look(page);assert.deepEqual(r,still,why);assert(await page.evaluate(()=>{const i=document.querySelector('.bill-king');return i.complete&&i.naturalWidth===750&&i.getBoundingClientRect().height>=90}),why+' illustration')}
 // Gold pixels on the screen itself, where the crown and the lantern of the staff belong.
 // Reading the canvas alone would miss a King hidden or squashed by the page's styles.
 const regalia=async page=>{
  const png='data:image/png;base64,'+(await page.screenshot()).toString('base64')
  return page.evaluate(async png=>{
   const im=new Image();im.src=png;await im.decode();const v=document.createElement('canvas');v.width=im.width;v.height=im.height;const x=v.getContext('2d');x.drawImage(im,0,0)
   const b=document.querySelector('relay-bill-king canvas').getBoundingClientRect(),k=im.width/innerWidth,s=b.width/792
   const gold=(a,t,w,h)=>{const d=x.getImageData((b.x+(a+396)*s)*k,(b.y+(t+660)*s)*k,w*s*k,h*s*k).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>140&&d[i]<225&&d[i+1]>75&&d[i+1]<170&&d[i+2]<90&&d[i]>d[i+2]*2)n++;return +(n/(d.length/4)).toFixed(3)}
   return {shape:+(b.width/b.height).toFixed(2),crown:gold(-60,-440,120,50),staff:gold(135,-450,75,110)}},png)}
 try{
  if(!part||part==='look')for(const size of sizes){
   const at=size.join('x'),page=await open(size);await arrive(page)
   if(shots)await page.screenshot({path:path.join(shots,`${at}-first.png`)})
   await live(page);const low={crown:1,staff:1}
   for(const t of [1.6,3.6,5.2]){
    await until(page,t);const r=await regalia(page);assert.equal(r.shape,1.06,at+' shape');for(const k in low)low[k]=Math.min(low[k],r[k])
    if(shots)await page.screenshot({path:path.join(shots,`${at}-${t}.png`)})
   }
   assert(low.crown>.25,at+' crown '+low.crown);assert(low.staff>.25,at+' staff '+low.staff)
   const r=await page.evaluate(()=>{
    const b=q=>document.querySelector(q).getBoundingClientRect().toJSON(),hit=q=>{const r=b(q),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!e?.closest(q)}
    const ids=[...document.querySelectorAll('[id]')].map(e=>e.id)
    return {king:b('.bill-king'),live:b('.bill-live'),paper:b('.bill-paper'),hits:['#first-tutorial-start','#first-tutorial-skip'].map(hit),repeated:ids.filter((id,i)=>ids.indexOf(id)!==i),scroll:document.documentElement.scrollWidth-innerWidth}})
   assert.deepEqual(r.hits,[true,true],at+' buttons');assert.deepEqual(r.repeated,[],at+' ids');assert(r.scroll<=0)
   assert.deepEqual(r.king,r.live,at+' windows line up');assert(Math.abs(r.king.width/r.king.height-750/924)<.01,at+' shape')
   assert(r.king.top>=r.paper.top&&r.king.bottom<=r.paper.bottom,at+' on the paper');assert(r.king.height>=90)
   console.log('look',at,Math.round(r.king.width)+'x'+Math.round(r.king.height),JSON.stringify(low));await page.context().close()
  }
  if(!part||part==='life'){
    { // one loop, pause, rest, leave and return
     const page=await open();await arrive(page);await live(page);await until(page,1.5)
     const rate=()=>page.evaluate(()=>new Promise(ok=>{const from=window.kingFrames;let n=0;const f=()=>++n>20?ok((window.kingFrames-from)/n):requestAnimationFrame(f);requestAnimationFrame(f)}))
     let r=await rate();assert(r<=1.1,'one loop, saw '+r)
     await page.evaluate(()=>{for(let i=0;i<5;i++)document.dispatchEvent(new Event('visibilitychange'));document.body.classList.toggle('x');document.body.classList.toggle('x')})
     r=await rate();assert(r<=1.1,'one loop after repeated events, saw '+r)
     await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))})
     const a=await look(page);await page.waitForTimeout(300);const b=await look(page);assert.equal(a.frame,false);assert.equal(a.elapsed,b.elapsed,'rests while hidden')
     await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await until(page,b.elapsed+.2);assert((await look(page)).elapsed<b.elapsed+2,'no jump on return')
     // Context loss shows the print, and the return shows the King.
     const lost=n=>page.evaluate(n=>{document.querySelector('relay-bill-king canvas').dispatchEvent(new Event(n));return 'live' in document.querySelector('relay-bill-king').dataset},n)
     assert.equal(await lost('contextlost'),false);assert.equal(await lost('contextrestored'),true)
     await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!document.querySelector('.bill-live'));await isStill(page,'phone setting')
     await page.emulateMedia({reducedMotion:'no-preference'});await live(page);assert.equal((await look(page)).canvases,1)
     await page.evaluate(()=>document.body.classList.add('reduced-motion'));await page.waitForFunction(()=>!document.querySelector('.bill-live'));await isStill(page,'game setting')
     await page.evaluate(()=>document.body.classList.remove('reduced-motion'));await live(page)
     // Taken out and put back, as a sheet swap does.
     assert.deepEqual(await page.evaluate(()=>{const e=document.querySelector('relay-bill-king'),p=e.parentNode,n=e.nextSibling;e.remove();const gone=[!!e.king,!!e.frame,e.querySelectorAll('canvas').length];p.insertBefore(e,n);return gone}),[false,false,0])
     await live(page);assert.equal((await look(page)).canvases,1);r=await rate();assert(r<=1.1,'one loop after return, saw '+r)
     await page.context().close();console.log('lifecycle ok')}
    {const page=await open([390,844],{motion:'reduce'});await arrive(page);await page.waitForTimeout(700);await isStill(page,'reduced motion')
     if(shots)await page.screenshot({path:path.join(shots,'390x844-reduced.png')});await page.context().close();console.log('reduced motion ok')}
    for(const [name,missing] of [['sheet',/lantern-king/],['window',/playbill-window/]]){const page=await open([390,844],{missing});await arrive(page);await page.waitForFunction(()=>document.querySelector('relay-bill-king').failed);await isStill(page,'missing '+name)
     if(shots)await page.screenshot({path:path.join(shots,`390x844-missing-${name}.png`)});await page.context().close();console.log('missing',name,'ok')}
    { // The turn-your-phone notice holds his wave.
     const page=await open([844,390]);await page.waitForSelector('#rotate-continue');await live(page);await page.waitForTimeout(500);const a=(await look(page)).elapsed;await page.waitForTimeout(500)
     const held=(await look(page)).elapsed;assert.equal(held,a,'held behind the notice');await page.click('#rotate-continue');await until(page,held+.3);await page.context().close();console.log('notice ok')}
  }
  if(!part||part==='play'){
   {const page=await open();await arrive(page);await live(page);await until(page,2);await page.click('#first-tutorial-skip');await page.waitForSelector('#battle')
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),KEY),'skip');assert.equal(await page.locator('relay-bill-king').count(),0)
    const n=await page.evaluate(()=>kingFrames);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>kingFrames),n,'loop ended')
    await page.reload();await page.waitForSelector('#battle');assert.equal(await page.locator('.playbill').count(),0,'returning player');await page.context().close();console.log('skip and returning save ok')}
   {const page=await open();await arrive(page);await page.click('#first-tutorial-start');await page.waitForSelector('#ferry-lesson') // before he is ready
    await page.waitForTimeout(500);assert.equal(await page.locator('relay-bill-king').count(),0);await page.waitForSelector('#ferry-lesson[data-step="objective"]');await page.click('#lesson-next');await page.waitForSelector('#ferry-lesson[data-step="protect"]')
    // Asked again over an unfinished lesson, he appears and the lesson resumes.
    await page.evaluate(k=>localStorage.setItem(k,'pending'),KEY);await page.reload();await arrive(page);await live(page);await until(page,1.6);await page.click('#first-tutorial-start')
    await page.waitForSelector('#ferry-lesson[data-step="protect"]');assert.equal(await page.locator('relay-bill-king').count(),0);await page.context().close();console.log('start, guide and resume ok')}
  }
  if(part==='offline'){
   const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,offline:true}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
   await page.goto('file://'+path.resolve(process.env.BILL_HTML));await page.waitForSelector('.playbill',{timeout:40000});await live(page);await until(page,3.6);const r=await regalia(page);assert(r.crown>.25&&r.staff>.25,JSON.stringify(r))
   if(shots)await page.screenshot({path:path.join(shots,'offline-file.png')});await page.click('#first-tutorial-start');await page.waitForSelector('#ferry-lesson');await context.close();console.log('offline file ok')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
