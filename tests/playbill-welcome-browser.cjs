// First-visit playbill: layout at phone, tablet and desktop sizes, accessible
// text, keyboard order, start, skip and resume. Offline, no socket.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const dist=path.resolve(__dirname,'../dist'),shots=process.env.PLAYBILL_SHOTS,origin='http://127.0.0.1:4173'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'}
const sizes=(process.env.PLAYBILL_SIZES||'390x844,320x568,320x480,360x640,375x667,412x915,768x1024,1280x800,844x390,568x320').split(',').map(s=>s.split('x').map(Number))
const KEY='relay.first-visit-tutorial.v1'
;(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']}),errors=[],missing=[]
 const open=async([width,height],scale=1)=>{
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:scale,hasTouch:true,isMobile:width<700||height<520,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',route=>{
   const u=new URL(route.request().url()),p=decodeURIComponent(u.pathname),f=path.join(dist,p==='/'?'index.html':p)
   if(u.origin===origin&&f.startsWith(dist)&&fs.existsSync(f)&&fs.statSync(f).isFile())return route.fulfill({contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})
   if(/playbill|newsreader/.test(p))missing.push(p)
   return route.fulfill({status:404,body:''})
  })
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message))
  return page
 }
 const arrive=async page=>{
  await page.goto(origin+'/')
  const v=page.viewportSize()
  if(v.width>v.height&&v.height<520){await page.waitForSelector('#rotate-continue');await page.click('#rotate-continue')}
  await page.waitForSelector('.playbill');await page.evaluate(()=>Promise.all([document.fonts.ready,document.querySelector('.bill-king').decode()]))
 }
 const choice=page=>page.evaluate(k=>localStorage.getItem(k),KEY)
 try{
  if(process.env.PLAYBILL_PART!=='journey')for(const size of sizes){
   const page=await open(size,size[0]===390?2:1);await arrive(page)
   if(shots){await page.waitForTimeout(250);await page.screenshot({path:path.join(shots,`playbill-${size.join('x')}.png`)})}
   const r=await page.evaluate(()=>{
    const box=q=>{const b=document.querySelector(q).getBoundingClientRect();return {x:b.x,y:b.y,r:b.right,b:b.bottom,w:b.width,h:b.height}}
    const word=q=>{const n=document.createRange();n.selectNodeContents(document.querySelector(q));const b=n.getBoundingClientRect();return {x:b.x,y:b.y,r:b.right,b:b.bottom,w:b.width,h:b.height}}
    const d=document.querySelector('.welcome-portal-sheet'),q=getComputedStyle(document.querySelector('#first-tutorial-skip'))
    return {box:{paper:box('.bill-paper'),title:box('#welcome-portal-title'),king:box('.bill-king'),words:word('.bill-words'),start:box('#first-tutorial-start'),startText:word('#first-tutorial-start>span'),skip:box('#first-tutorial-skip'),skipText:word('#first-tutorial-skip>span')},
     scroll:[d.scrollHeight-d.clientHeight,document.documentElement.scrollWidth-innerWidth],font:q.fontFamily,glossary:document.querySelectorAll('.bill-paper button').length}
   })
   const at=size.join('x'),{box}=r,inside=(a,b,n)=>assert(a.x>=b.x-1&&a.y>=b.y-1&&a.r<=b.r+1&&a.b<=b.b+1,`${at} ${n} ${JSON.stringify([a,b])}`)
   const apart=(a,b,n)=>assert(a.r<=b.x+1||b.r<=a.x+1||a.b<=b.y+1||b.b<=a.y+1,`${at} ${n} ${JSON.stringify([a,b])}`)
   for(const k in box)inside(box[k],{x:0,y:0,r:size[0],b:size[1]},k+' on screen')
   for(const k of ['title','king','words'])inside(box[k],box.paper,k+' on paper')
   inside(box.startText,box.start,'start label');inside(box.skipText,box.skip,'skip label')
   const parts=['title','king','words','start','skip'];parts.forEach((a,i)=>parts.slice(i+1).forEach(b=>apart(box[a],box[b],a+'/'+b)))
   for(const k of ['start','skip'])assert(box[k].w>=44&&box[k].h>=44,at+' '+k+' target')
   assert(box.king.h>=90,at+' picture '+box.king.h);assert(r.scroll.every(n=>n<=1),at+' scroll '+r.scroll);assert.match(r.font,/Bill serif/);assert.equal(r.glossary,0)
   console.log('layout',at,JSON.stringify(Object.fromEntries(Object.entries(box).map(([k,b])=>[k,[b.x,b.y,b.w,b.h].map(Math.round)]))))
   await page.context().close()
  }
  if(process.env.PLAYBILL_PART==='layout')return
  let page=await open([390,844]);await arrive(page)
  assert.equal(await choice(page),'pending')
  const cdp=await page.context().newCDPSession(page);await cdp.send('Accessibility.enable')
  const tree=(await cdp.send('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored).map(n=>({role:n.role?.value,name:n.name?.value||'',description:n.description?.value||''}))
  assert.deepEqual(tree.find(n=>n.role==='dialog'),{role:'dialog',name:'Your first battle',description:'Learn to move, attack and win in four training battles.'})
  assert(tree.some(n=>n.role==='heading'&&n.name==='Your first battle'))
  assert.deepEqual(tree.filter(n=>n.role==='button').map(n=>n.name),['Start training','Skip training'])
  for(const t of ['Four short battles.','I’ll show you how to win.'])assert(tree.some(n=>n.role==='StaticText'&&n.name===t),t)
  const active=()=>page.evaluate(()=>[document.activeElement.id,getComputedStyle(document.activeElement).outlineStyle,document.activeElement.className])
  assert.match((await active())[2],/welcome-portal-sheet/)
  await page.keyboard.press('Tab');assert.deepEqual((await active()).slice(0,2),['first-tutorial-start','solid'])
  if(shots)await page.screenshot({path:path.join(shots,'playbill-focus.png')})
  await page.keyboard.press('Tab');assert.deepEqual((await active()).slice(0,2),['first-tutorial-skip','solid'])
  await page.keyboard.press('Enter');await page.waitForSelector('#battle');assert.equal(await choice(page),'skip')
  await page.reload();await page.waitForSelector('#battle');assert.equal(await page.locator('.playbill').count(),0)
  await page.context().close();console.log('skip ok')
  page=await open([390,844]);await arrive(page);await page.locator('#first-tutorial-start').click()
  await page.waitForSelector('#ferry-lesson');assert.equal(await choice(page),'tutorial')
  const step=()=>page.locator('#ferry-lesson').getAttribute('data-step')
  await page.waitForSelector('#ferry-lesson[data-step="objective"]');await page.click('#lesson-next');await page.waitForSelector('#ferry-lesson[data-step="protect"]')
  const saved=await step();await page.reload();await page.waitForSelector('#ferry-lesson')
  assert.equal(await page.locator('.playbill').count(),0);console.log('start ok, resumed at',await step(),'from',saved);assert.equal(await step(),saved)
  // The invitation shown again over an unfinished lesson picks that lesson up.
  await page.evaluate(k=>localStorage.setItem(k,'pending'),KEY);await page.reload();await page.waitForSelector('.playbill')
  await page.locator('#first-tutorial-start').click();await page.waitForSelector(`#ferry-lesson[data-step="${saved}"]`);console.log('resume from invitation ok')
  await page.context().close();assert.deepEqual(errors,[])
 }finally{await browser.close();console.log(JSON.stringify({errors,missing}))}
 assert.deepEqual(missing,[])
})().catch(e=>{console.error(e);process.exitCode=1})
