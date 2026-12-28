// A lit control must be lit exactly: its own painted sign in colour, every
// neighbour, rod and strap still grey. Reads the veil's pixels, not its data.
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const content=require('../dist/content.json')
const url='http://127.0.0.1:4173/'
const sizes=(process.env.VIEW_SIZES||'320x568,360x640,390x844').split(',').map(s=>s.split('x').map(Number))
const kiro='[id="unit-S:zip"] .unit-hit'
async function main(){
 const E=await import('../dist/engine.js'),T=await import('../dist/training.js')
 E.configureClient(content)
 function checkpoint(n,step){
  const seed=21,events=[]
  let run=T.createTraining(n,seed)
  while(run.step!==step){
   assert(run.step&&events.length<40,'unreachable '+step)
   const {s}=run,{expect,id,actorId,action}=T.current(s,run.step)
   const input=['inspect','next','eye','crew','actions','end'].includes(expect)?{type:expect,...((id||expect==='inspect')?{id:id||'S:volt'}:{})}:
    E.legalActions(s,{mode:expect==='play'?'printed':action||expect,cardId:expect==='play'?id:null,actorId}).find(a=>T.allowed(s,run.step,a))
   events.push(input);run=T.advance(s,run.step,input)
  }
  return {v:1,n,seed,events,handView:'crew'}
 }
 const browser=await playwright.chromium.launch(browserLaunchOptions()),problems=[]
 async function phone([width,height]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
  const page=await ctx.newPage(),at=width+'x'+height+' '
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>problems.push(at+err.message))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#first-tutorial-start')
  async function resume(n,step){
   const data=checkpoint(n,step)
   await page.evaluate(data=>{
    localStorage.setItem('relay.first-visit-tutorial.v1','tutorial')
    localStorage.setItem('relay.school.1:guest:',JSON.stringify({runs:{[data.n]:{at:1,data}}}))
   },data)
   await page.reload({waitUntil:'domcontentloaded'})
   await arrive(step)
  }
  async function arrive(step){
   await page.waitForSelector('#ferry-lesson[data-step="'+step+'"]:not([hidden])')
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(700)
   const note=await page.locator('#ferry-lesson').innerText()
   if(/\d\s*\/\s*4/.test(note))problems.push(at+step+' still counts lessons: '+note)
  }
  // lit: elements that must be mostly in colour. A lamp's box also holds its faint halo.
  // grey: elements that must have none.
  async function fits(label,lit,grey){
   const found=await page.evaluate(({lit,grey})=>{
    const veil=document.querySelector('#teach-grey'),k=veil.width/innerWidth,c=veil.getContext('2d')
    const note=document.querySelector('#ferry-lesson section').getBoundingClientRect()
    const share=(el,part)=>{
     const b=el.getBoundingClientRect(),r=part?part(b):b
     const x=Math.max(0,Math.round(r.left*k)),y=Math.max(0,Math.round(r.top*k)),w=Math.round(r.right*k)-x,h=Math.round(r.bottom*k)-y
     const d=c.getImageData(x,y,w,h).data
     let on=0;for(let i=3;i<d.length;i+=4)if(d[i]<250)on++
     return {on:on/(w*h),covered:Math.min(b.right,note.right)>Math.max(b.left,note.left)&&Math.min(b.bottom,note.bottom)>Math.max(b.top,note.top)}
    }
    const all=s=>[...document.querySelectorAll(s)].filter(el=>el.getBoundingClientRect().width)
    const out={lit:lit.map(s=>[s,all(s).map(el=>share(el))]),grey:grey.map(s=>[s,all(s).map(el=>share(el))])}
    // The rod and its straps, drawn just over the first stat row.
    const sign=document.querySelector('.fd-sign')
    if(sign)out.grey.push(['stat sign rod',[share(sign,b=>({left:b.left-5,right:b.right+5,top:b.top-7,bottom:b.top+6}))]])
    return out
   },{lit,grey})
   for(const [s,list] of found.lit)if(!list.length||list.some(r=>r.on<(s.includes('lamp')?.2:.55)||r.covered))problems.push(at+label+' unlit '+s+JSON.stringify(list))
   for(const [s,list] of found.grey)if(!list.length||list.some(r=>r.on>0))problems.push(at+label+' spills on '+s+JSON.stringify(list))
  }
  const sign=k=>'#ferry-dock .f-command.'+k+' .cmd',others=(...on)=>['step','jab','endTurn','general'].filter(k=>!on.includes(k)).map(sign)
  const row=k=>'.fd-sign [data-part="'+k+'"]'
  const next=async step=>{await page.tap('#lesson-next');await arrive(step)}
  await resume(1,'health')
  await fits('health',['health','move'].map(row),['shield','attack','range'].map(row))
  await next('range')
  await fits('range',['attack','range'].map(row),['health','shield','move'].map(row))
  await next('passive');await next('energy')
  const text=await page.locator('#ferry-lesson [role=status]').innerText()
  if(!/lantern/i.test(text)||!/box/i.test(text)||await page.locator('.f-lamp.burning').count()!==2)problems.push(at+'energy text')
  // The box is painted over the roof of War Protocol, so that sign is not asked to be grey.
  await fits('energy',['.f-lamp.burning','#ferry-dock g:has(>.f-energy-count)'],['.f-lamp.sealed',...others('general')])
  await next('approach')
  await page.tap(kiro);await page.waitForTimeout(500)
  await fits('move',[sign('step')],['.f-lamp',...others('step')])
  await page.locator('[data-hex].available').first().tap()
  await arrive('covered');await next('strike')
  await fits('attack',[sign('jab')],['.f-lamp',...others('jab')])
  await page.tap('[data-basic=jab]');await page.waitForTimeout(500)
  await fits('aimed attack',[sign('jab')],others('jab'))
  await page.tap('[id="unit-N:matriarch"] .unit-hit');await arrive('spent')
  await fits('end turn',[sign('endTurn')],others('endTurn'))
  if(width===sizes[0][0])for(const [n,step] of [[2,'reserve'],[3,'scout'],[4,'prove']])await resume(n,step)
  await ctx.close()
 }
 try{
  await Promise.all(sizes.map(phone))
  assert.deepEqual(problems,[])
  console.log('Lights fit their own controls at '+sizes.map(s=>s.join('x')).join(', '))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
