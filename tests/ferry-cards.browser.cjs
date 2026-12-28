// Run directly with Node. Local static modules, no server, game save or network.
const assert = require('node:assert/strict')
const path = require('node:path')
const { playwright, browserLaunchOptions } = require('./browser-runtime.cjs')
const dist = path.resolve(__dirname, '../dist')

async function inspect(page, width) {
  const cards = await page.evaluate(async width => {
    const { crewCard, orderCard } = await import('/ferry/cards.js')
    const data = await (await fetch('/content.json')).json()
    const scale = width/400
    const level = width===320 || width===393 || width===560 ? 2 : 1
    const card = (contents,w,h) => '<button style="width:'+w*scale+'px;height:'+h*scale+'px">'+contents+'</button>'
    document.body.innerHTML = [...data.characters, ...data.generals].map(c =>
      card(crewCard(c,c.deploymentCost,undefined,2,level),90.84,129.8)).join('') +
      data.cards.map(c=>card(orderCard(c,c.energy,undefined,level),72,136)).join('')
    await document.fonts.ready
    return Array.from(document.querySelectorAll('.ferry-card'), el=>{
      const id=el.dataset.id, order=el.classList.contains('order')
      const {x,y,width:w,height:h}=el.getBoundingClientRect()
      const seal=el.querySelector('.ferry-card-cost')?.getBoundingClientRect()
      const range=document.createRange()
      const name=el.querySelector('.ferry-card-name')
      range.selectNodeContents(name)
      const title=range.getBoundingClientRect()
      const protectedAreas=[title, seal, el.querySelector('.ferry-card-pennant').getBoundingClientRect(),
        el.querySelector('.ferry-card-lives')?.getBoundingClientRect()].filter(Boolean)
      const foil=Array.from(el.querySelectorAll('.ferry-card-gold path'),p=>p.getBoundingClientRect())
      const trimFits = level===1 ? !foil.length : foil.length>0 && foil.every(r=>protectedAreas.every(a=>
        r.bottom<=a.top || r.top>=a.bottom || r.right<=a.left || r.left>=a.right))
      return {
        id, x, y, w, h, order, trimFits,
        fullBleed:!!el.querySelector('.fc-oil'),
        clearTrim:[...el.querySelectorAll('.ferry-card-pennant,.ferry-card-lives')].every(item=>{
          const b=item.getBoundingClientRect(),s=el.querySelector('.fc-oil')
          return !s||(b.width>0&&b.height>0&&b.bottom<y+h*.30&&getComputedStyle(item).visibility==='visible'&&
            !!(s.compareDocumentPosition(item)&Node.DOCUMENT_POSITION_FOLLOWING))
        }),
        titleFits: parseFloat(getComputedStyle(name).fontSize)>=11.99 &&
          title.left>=x-.5 && title.right<=x+w+.5 && title.top>y+h*.62 && title.bottom<y+h*.89,
        centered: !seal || Math.abs(seal.left+seal.width/2-(x+w/2))<.2 && Math.abs(seal.top+seal.height/2-(y+h))<.2
      }
    })
  },width)
  await page.waitForLoadState('networkidle')
  // Inspect the ink alone, so a pennant can never hide an overlap.
  const style=await page.addStyleTag({content:`
    * { visibility:hidden!important }
    .ferry-card-subject,.ferry-card-subject * { visibility:visible!important }
  `})
  const png = await page.screenshot({fullPage:true,omitBackground:true,animations:'disabled'})
  await style.evaluate(s=>s.remove())
  const issues=await page.evaluate(async ({image,cards})=>{
    const img=new Image()
    img.src='data:image/png;base64,'+image
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.naturalWidth
    canvas.height=img.naturalHeight
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(img,0,0)
    const problems={empty:[],corner:[],pips:[],title:[],seal:[],trim:[]}
    for(const {id,x,y,w,h,order,titleFits,centered,trimFits,fullBleed,clearTrim} of cards){
      const alphaCount=(left,top,right,bottom)=>{
        const dots=ctx.getImageData(Math.ceil(left),Math.ceil(top),Math.floor(right)-Math.ceil(left),Math.floor(bottom)-Math.ceil(top)).data
        let count=0
        for(let n=3;n<dots.length;n+=4) if(dots[n]>0) count++
        return count
      }
      if(alphaCount(x,y,x+w,y+h)<w*h*(fullBleed ? .50 : .015)) problems.empty.push(id)
      if(!fullBleed&&alphaCount(x+w*2/3,y,x+w,y+h*(order ? 27/136 : 34/132))) problems.corner.push(id)
      if(!fullBleed && !order && alphaCount(x,y,x+w*.215,y+h*.094)) problems.pips.push(id)
      if(!titleFits) problems.title.push(id)
      if(!centered) problems.seal.push(id)
      if(!trimFits||!clearTrim) problems.trim.push(id)
    }
    return problems
  },{image:png.toString('base64'),cards})
  console.log(width+'px, '+cards.length+' cards',issues)
  return Object.values(issues).flat().length
}

// Render the same two upgrade views as the app, backed only by a fresh profile.
async function inspectUpgrades(page) {
  await page.emulateMedia({reducedMotion:'no-preference'})
  const state=await page.evaluate(async()=>{
    const {loadAccountCatalog}=await import('/progression/account-ui-session.js')
    const loaded=await loadAccountCatalog(), {content,catalog}=loaded
    const {setCollectionLevels,collectionFace}=await import('/ferry/collection.js')
    const {newCollection,viewItem,applyCommand}=await import('/progression/collection.js')
    const {mountSpellDetail}=await import('/progression/catalog-view.js')
    const {mountCrew}=await import('/progression/crew-view.js')
    let profile=newCollection(catalog,{starters:['patch','cmd_dash']})
    const api={...loaded,view:id=>viewItem(catalog,profile,id),snapshot:()=>profile,
      campaign:()=>null,refresh:async()=>{},
      upgrade:(id,wildcards)=>{ profile=applyCommand(catalog,profile,{type:'upgrade',id,wildcards}) }}
    for(const id of ['patch','cmd_dash']) profile.items[id].copies=api.view(id).copiesRequired
    setCollectionLevels(id=>profile.items[id]?.level||0)
    document.body.className='ferry-ui'
    document.body.innerHTML='<main id="modal-root"><header></header><section id="crew"></section><section id="order"></section></main>'
    const root=document.getElementById('modal-root'), crew=root.querySelector('#crew'), order=root.querySelector('#order')
    const draw=id=>{root.querySelector('header').innerHTML=collectionFace(content.characters.find(c=>c.id===id))}
    draw('patch')
    mountCrew(crew,api,{crewId:'patch',initialTab:'upgrade',onChanged:draw})
    mountSpellDetail(order,api,{id:'cmd_dash',faceHTML:d=>collectionFace(d,d.energy)})
    const notes=()=>[crew,order].map(el=>el.querySelector('.fc-frame-note')?.textContent)
    const before=notes()
    let initial=root.querySelectorAll('[data-finish="gold"]').length
    crew.querySelector('[data-cp-action="upgrade"]').click()
    order.querySelector('[data-sp-upgrade]').click()
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const frame=order.querySelector('.sp-face .ferry-card-burnish')
    return {before,after:notes(),initial,upgraded:root.querySelectorAll('[data-finish="gold"]').length,
            motion:frame && getComputedStyle(frame).animationName}
  })
  assert.equal(state.initial,0)
  assert.equal(state.upgraded,2)
  for(const note of state.before) assert.match(note,/Level 2 unlocks a gold frame/)
  for(const note of state.after) assert.match(note,/Gold frame unlocked/)
  assert.equal(state.motion,'ferry-burnish')
  const sheen=()=>page.locator('.sp-face .ferry-card-burnish').first().evaluate(el=>getComputedStyle(el).animationName)
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await sheen(),'none')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>document.body.classList.add('reduced-motion'))
  assert.equal(await sheen(),'none')
}

async function run(){
  const executablePath=process.env.RELAY_BROWSER_EXE
  const browser=await playwright.chromium.launch(executablePath ? {executablePath,headless:true} : browserLaunchOptions())
  try {
    const page=await browser.newPage({viewport:{width:1300,height:720},deviceScaleFactor:1})
    await page.route('**/*',route=>{
      const pathname=new URL(route.request().url()).pathname
      if(pathname==='/') return route.fulfill({contentType:'text/html',body:`<!doctype html><link rel="stylesheet" href="/ferry/cards.css"><style>
        body{display:grid;grid-template-columns:repeat(9,1fr);gap:32px 0;margin:4px}
        button{background:none;margin:0;padding:0;border:0}
      </style><body></body>`})
      const file=path.resolve(dist,'.'+pathname)
      return file.startsWith(dist+path.sep) ? route.fulfill({path:file}) : route.abort()
    })
    await page.goto('http://cards.test/')
    let errors=0
    for(const width of [320,340,360,393,400,560]) errors+=await inspect(page,width)
    assert.equal(errors,0)
    await inspectUpgrades(page)
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
