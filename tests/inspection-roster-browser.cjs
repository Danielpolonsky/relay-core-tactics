// Render each active inspection with the shipping styles. Batch the reads so
// one layout covers a group of cards, without replaying a battle per card.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const compact=process.argv.includes('--battle')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
;(async()=>{
 const browser=await (process.env.RELAY_TEST_BROWSER==='webkit'?playwright.webkit:playwright.chromium).launch(browserLaunchOptions())
 try{
  const p=await browser.newPage({viewport:{width:390,height:669},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
  await p.waitForSelector('#battle',{timeout:90000})
  await p.evaluate(async compact=>{
   const E=await import('./engine.js'),{collectionDetail}=await import('./ferry/collection.js'),{getRarityMeta}=await import('./rarity.js')
   const items=[...Object.values(E.CH),...Object.values(E.CA)].filter(x=>!x.legacy&&!x.isBuilding)
   const inputs=items.map(x=>{
    const order=!!E.CA[x.id]
    return {id:x.id,title:x.name,rarity:getRarityMeta(order?'card':'unit',x.id)?.label,
     rule:order?x.assaultText||x.text:x.passive?.text||x.ability?.text||'',
     cost:order?x.energy:x.isGeneral?x.ability.energy:x.deploymentCost,
     owner:order?E.CH[x.actor]?.name||'Any crew':'Rival '+x.faction,
     actions:order?'':'<button data-field-codex type="button">Abilities, stats &amp; lore</button>',
     detailStats:order?[]:[['HP',x.maxHealth+' / '+x.maxHealth],['Shield',x.isGeneral?'0 / 2':'0 / 3'],['Move',x.moveSpeed],['Attack',x.basicAttack],['Range',x.jabRange]]}
   })
   const root=document.querySelector('#modal-root')
   root.innerHTML='<div class="overlay"><section class="modal painted-inspector field-inspector"></section></div>'
   window.inspections=inputs.map(props=>collectionDetail(props))
   window.ids=inputs.map(x=>x.id)
   const modal=root.querySelector('.modal')
   modal.classList.toggle('battle-peek',compact)
   modal.innerHTML=inspections[0]
   await document.fonts.ready
   window.measure=()=>{
    const issues={},sheets=new Set()
    for(let i=0;i<ids.length;i+=12){
     modal.innerHTML=inspections.slice(i,i+12).join('')
     for(const [j,card] of [...modal.children].entries()){
      const id=ids[i+j],find=s=>card.querySelector(s)
      const fail=why=>(issues[why]??=[]).push(id)
      const subject=find('.hf-frame .hf-paint image')
      if(!subject||card.dataset.cardInspected!==id){fail('wrong template');continue}
      const bounds=find('.hf-face').getBoundingClientRect()
      if(Math.abs(bounds.width*628/360-bounds.height)>1)fail('distorted frame')
      const image=subject.getAttribute('href')
      const paint=subject.parentElement,frame=find('.hf-frame')
      if(paint.y.baseVal.value<72||paint.x.baseVal.value!==7||paint.width.baseVal.value!==346||getComputedStyle(paint).overflow!=='hidden'||!frame.contains(paint))fail('art outside frame')
      if(!image.includes('mantle-cards-'))fail('missing art')
      else sheets.add(image)
      for(const selector of ['h2','.hf-caption','.hf-stats','.hf-explain','.hf-cost']){
       const el=find(selector)
       if(el&&el.scrollWidth>el.clientWidth+2)fail(selector+' overflow')
      }
      const info=find('.hf-info'),summary=find('.hf-short')
      if(summary&&summary.clientHeight<14)fail('no readable line')
      if(info.scrollHeight>info.clientHeight+2)fail('ability clipped')
      if(!find('.hf-cost').textContent.trim()||/undefined|NaN/.test(card.innerText))fail('invalid value')
      if(card.getBoundingClientRect().height>(compact?innerHeight*.53:innerHeight-36))fail('too tall')
     }
    }
    return {count:ids.length,sheets:[...sheets],issues}
   }
  },compact)
  let bad=0
  for(const [width,height] of [[390,669],[320,568],[430,932]]){
   await p.setViewportSize({width,height})
   const {count,sheets,issues}=await p.evaluate(()=>measure())
   console.log(width,height,count,'inspections',sheets.length,'sheets',JSON.stringify(issues))
   if(count!==288||!sheets.length||Object.keys(issues).length)bad++
   if(width===390)await p.evaluate(async sheets=>{
    for(const background of sheets){
     const im=new Image()
     im.src=background;await im.decode()
     if(!im.naturalWidth)throw Error(im.src)
    }
   },sheets)
  }
  // A correctly positioned DOM box did not catch WebKit painting the
  // portrait over the plaque. Compare actual pixels with and without art.
  await p.setViewportSize({width:390,height:669})
  for(const id of ['zip','matriarch']){
   await p.evaluate(id=>{document.querySelector('#modal-root .modal').innerHTML=inspections[ids.indexOf(id)]},id)
   const face=p.locator('.hf-face')
   const capture=async()=> (await face.screenshot({animations:'disabled'})).toString('base64')
   const painted=await capture()
   await face.locator('.hf-paint image').evaluate(el=>el.style.visibility='hidden')
   const empty=await capture()
   const [title,portrait]=await p.evaluate(async shots=>{
    const pixels=await Promise.all(shots.map(async shot=>{
     const im=new Image()
     im.src='data:image/png;base64,'+shot
     await im.decode()
     const canvas=document.createElement('canvas')
     canvas.width=360;canvas.height=628
     const ctx=canvas.getContext('2d')
     ctx.drawImage(im,0,0,360,628)
     return ctx.getImageData(0,0,360,628).data
    }))
    function changed(y0,y1){
     let n=0
     for(let y=y0;y<y1;y++)for(let x=32;x<328;x++){
      const i=(360*y+x)*4
      if(Math.abs(pixels[0][i]-pixels[1][i])>8)n++
     }
     return n
    }
    return [changed(16,68),changed(120,300)]
   },[painted,empty])
   console.log(id,'pixels changed', {title,portrait})
   assert.equal(title,0,id+' painting obscures title')
   assert.ok(portrait>25000,id+' missing painting')
  }
  assert.deepEqual(errors,[])
  assert.equal(bad,0)
 }finally{await browser.close()}
})()
