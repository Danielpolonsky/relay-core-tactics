// Touch and keyboard coverage for Factions, including reopening a direct link.
// Set QA_SIZES to a JSON array of [width,height] pairs for an individual device.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const path=require('node:path'),assert=require('node:assert/strict')
const {playwright:{chromium},browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const out=path.join(artifacts,'factions-windows')
require('node:fs').mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch(browserLaunchOptions()),report=[]
 try{
  for(const [w,h] of (process.env.QA_SIZES?JSON.parse(process.env.QA_SIZES):[[390,844],[320,568],[375,667],[430,932],[360,800]])){
   const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:w===390?2:1,serviceWorkers:'block',hasTouch:true,isMobile:true,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'})
   // a fresh profile lands on the first-battle choice; skipping it is the app's own path to Home
   try{
    await p.locator('[data-home-tab="factions"], #first-tutorial-skip').first().waitFor({timeout:40000})
    if(await p.locator('#first-tutorial-skip').count()){await p.locator('#first-tutorial-skip').click();await p.locator('[data-home-tab="factions"]').first().waitFor({timeout:30000})}
   }catch(e){
    await p.screenshot({path:path.join(out,'boot-failure-'+w+'x'+h+'.png')}).catch(()=>{})
    console.error('boot failed',errors,await p.evaluate(()=>document.body.innerText.slice(0,500)).catch(()=>''));throw e
   }
   await p.locator('[data-home-tab="factions"]').first().click()
   await p.locator('.port-factions.fac-windows [data-open-faction="frost"]').waitFor()
   await p.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.querySelectorAll('.fac-windows image')].map(node=>{
     const img=new Image();img.src=node.getAttribute('href');return img.decode()
    }))
   });await p.waitForTimeout(350)
   const m=await p.evaluate(()=>{
    const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}}
    const ink=e=>{const g=document.createRange();g.selectNodeContents(e);return box(g)}
    const plane=document.querySelector('.port-factions'),dock=document.querySelector('.port-dock')
    return {plane:box(plane),dock:box(dock),mast:box(plane.querySelector('.fac-mast')),title:ink(plane.querySelector('h1')),
     titleFont:getComputedStyle(plane.querySelector('h1')).fontFamily,current:dock.querySelector('[aria-current="page"]')?.dataset.homeTab,
     loaded:[...plane.querySelectorAll('image')].map(i=>i.getBBox().width>0),
     houses:[...plane.querySelectorAll('.port-house')].map(s=>{const sign=s.querySelector('[data-open-faction]'),win=s.querySelector('[data-unit-info]')
      return {id:s.dataset.clan,house:box(s),sign:box(sign),win:box(win),the:ink(sign.querySelector('small i')),name:ink(sign.querySelector('strong')),tag:ink(sign.querySelector('span')),
       nameFont:getComputedStyle(sign.querySelector('strong')).fontSize,tagFont:getComputedStyle(sign.querySelector('span')).fontSize,svg:!!win.querySelector(':scope > svg')}})}
   })
   const tag=w+'x'+h
   assert.equal(m.loaded.length,8);assert.ok(m.loaded.every(Boolean))
   assert.equal(errors.length,0,tag+' page errors '+errors.join('; '))
   assert.equal(m.current,'factions',tag+' dock marks Factions current');assert.equal(m.houses.length,4)
   assert.ok(Math.abs(m.plane.b-m.dock.y)<2&&m.dock.b<=h+1&&m.dock.h>=44,tag+' dock sits under the wall '+JSON.stringify({plane:m.plane,dock:m.dock}))
   assert.ok(m.title.x>=m.mast.x+w*.17&&m.title.r<=m.mast.r-w*.17&&m.title.b<=m.mast.b,tag+' title inside its sign '+JSON.stringify(m.title))
   for(const x of m.houses){
    assert.ok(x.svg,tag+' '+x.id+' window art')
    assert.ok(x.house.x>=-0.5&&x.house.r<=w+.5&&x.house.y>=m.mast.y&&x.sign.b<=m.dock.y+1,tag+' '+x.id+' house inside the wall '+JSON.stringify(x.house))
    assert.ok(x.sign.w>=44&&x.sign.h>=44&&x.win.w>=44&&x.win.h>=44,tag+' '+x.id+' touch targets')
    for(const k of ['the','name','tag'])assert.ok(x[k].x>=x.sign.x+2&&x[k].r<=x.sign.r-2&&x[k].y>=x.sign.y&&x[k].b<=x.sign.b,tag+' '+x.id+' '+k+' inside sign '+JSON.stringify([x[k],x.sign]))
    assert.ok(x.the.b<=x.name.y+x.name.h*.3&&x.name.b<=x.tag.y+x.tag.h*.45,tag+' '+x.id+' lines do not collide '+JSON.stringify([x.the,x.name,x.tag]))
   }
   const [a,b,c,d]=m.houses
   assert.ok(a.house.r<=b.house.x&&c.house.r<=d.house.x&&a.sign.b<=c.house.y+1&&b.sign.b<=d.house.y+1,tag+' houses do not overlap')
   await p.screenshot({path:path.join(out,'factions-'+tag+'.png')})
   report.push({tag,house:Math.round(a.house.w),name:m.houses.map(x=>x.nameFont),tag_px:a.tagFont,titleFont:m.titleFont.split(',')[0]})
   if(w===390||w===320||w===375){
    // keyboard: faction then general in each house, with a visible ring; Enter opens the roster
    await p.locator('[data-open-faction="robots"]').focus();await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.unitInfo),'mechanarch',tag+' tab order');await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.openFaction),'aliens',tag+' tab order next house')
    assert.notEqual(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none',tag+' focus ring')
    if(w===390)await p.screenshot({path:path.join(out,'factions-focus-'+tag+'.png')})
    await p.keyboard.press('Enter');await p.locator('.gallery[data-gallery="aliens"]').waitFor({timeout:15000})
    await p.locator('.gallery-back').first().click();await p.locator('.port-factions.fac-windows').waitFor()
    // pointer: sign opens its faction, window opens its general
    await p.locator('[data-open-faction="frost"]').click();await p.locator('.gallery[data-gallery="frost"]').waitFor({timeout:15000})
    await p.locator('.gallery-back').first().click();await p.locator('.port-factions.fac-windows').waitFor()
    await p.locator('[data-unit-info="kingbriar"]').click();await p.waitForFunction(()=>{const front=document.querySelector('#modal-root > .overlay'),menu=document.querySelector('.port-factions.fac-windows')?.closest('.overlay');return front?.querySelector('.painted-inspector')&&menu&&menu!==front&&menu.inert&&menu.getAttribute('aria-hidden')==='true'},null,{timeout:15000})
    const after=await p.evaluate(()=>({gallery:document.querySelector('.gallery')?.dataset.gallery||null,sheet:document.querySelector('#modal-root .modal')?.className||null,text:document.querySelector('#modal-root')?.innerText.slice(0,400)}))
    assert.ok(/King Briar/i.test(after.text),tag+' general opens King Briar '+JSON.stringify(after))
    report.at(-1).general=after.gallery||after.sheet
    // bottom nav still leaves and returns
    await p.goto('http://127.0.0.1:4173/?tab=factions',{waitUntil:'domcontentloaded'});await p.locator('.port-factions.fac-windows').waitFor({timeout:30000})
    await p.reload({waitUntil:'domcontentloaded'})
    await p.locator('.port-factions.fac-windows').waitFor()
    await p.locator('[data-home-tab="battle"]').first().tap()
    await p.locator('#battle').waitFor()
    await p.locator('.lr-dock [data-home-tab="factions"]').waitFor()
    assert.equal(await p.locator('.port-factions.fac-windows').count(),0)
    await p.locator('.lr-dock [data-home-tab="factions"]').tap()
    await p.locator('.port-factions.fac-windows').waitFor()
    await p.locator('[data-home-tab="battle"]').first().tap()
    await p.locator('#battle').waitFor()
    console.log('PASS reload and roundtrip',tag)
    await p.locator('[data-home-tab="factions"]').first().click();await p.locator('.port-factions.fac-windows').waitFor()
   }
   assert.deepEqual(errors,[])
   console.log('PASS layout and buttons',tag)
   await ctx.close()
  }
  console.log(JSON.stringify(report,null,1));console.log('factions windows browser QA passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
