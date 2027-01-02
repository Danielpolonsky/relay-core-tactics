// Older checkpoints only. Exercise all version 3 lesson text in the game stylesheet without playing each path nine times.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
assert.ok(['127.0.0.1','localhost'].includes(new URL(url).hostname))
;(async()=>{
 const b=await playwright.chromium.launch(browserLaunchOptions())
 try{
 const ctx=await b.newContext({viewport:{width:390,height:669},isMobile:true,hasTouch:true,serviceWorkers:'block',deviceScaleFactor:1,reducedMotion:'reduce'})
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p)
 p.setDefaultTimeout(60000)
 await p.addInitScript(()=>{if(!localStorage.getItem('relay.school.1:guest:'))localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['path:start'],runs:{1:{at:1,data:{v:3,n:1,seed:21,events:[]}}}}))})
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.tap('#battle');await p.waitForSelector('#ferry-lesson[data-step=goal]')
 const lines=await p.evaluate(async()=>{
  await document.fonts.ready
  const E=await import('./engine.js'),T=await import('./training.js')
  E.configureClient(await (await fetch('./content.json')).json())
  const out=[]
  for(const n of T.scripted[3]){
   let run=T.createTraining(n,21,3)
   for(let i=0;i<30;i++){
    const {s,step}=run,t=T.current(s,step,3),{expect,id,actorId}=t
    const btn=expect==='next'?'Next':['play','basic','deploy','inspect'].includes(expect)?'Inspect':t.hints.length?'Hint':''
    for(const str of Object.values(t.cues||{pick:t.text}))out.push([step,str,btn])
    t.hints.forEach((str,j)=>out.push([step,str,j===t.hints.length-1?'Show goal':'Hint']))
    if(t.freeplay)break
    const event=['next','inspect','end'].includes(expect)?{type:expect,id}:expect==='cycle'?{type:expect,cardId:id}:expect==='ultimateSignal'?{type:expect,targetId:t.targetId}:E.legalActions(s,{mode:t.action||(expect==='play'?'printed':expect),actorId,cardId:expect==='play'?id:null}).find(e=>T.allowed(s,step,e,3))
    run=T.advance(s,step,event,3)
   }
  }
  return out
 })
 assert.ok(lines.length>=40)
 let errors=0
 for(const [width,height,top=0,bottom=0] of [[320,568],[360,640],[375,667],[390,669],[390,844,47,34],[430,932,59,34],[768,1024],[1024,768],[844,390]]){
  await p.setViewportSize({width,height})
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,topMax:top,bottom,bottomMax:bottom}})
  await p.waitForTimeout(200)
  const fail=await p.evaluate(async lines=>{
   const {placeNote,chalkText}=await import('./training-view.js')
   const $=id=>document.querySelector(id),btn=$('#lesson-next'),task=$('#lesson-task'),panel=$('#ferry-lesson section'),app=$('#app'),bugs=[]
   const lesson=$('#ferry-lesson')
   lesson.hidden=true
   const normal=app.getBoundingClientRect()
   lesson.hidden=false
   for(const [step,text,label] of lines){
    lesson.dataset.expect=label==='Next'?'next':'action'
    chalkText(task,text,step==='move'&&text.startsWith('Tap a lit hex'));btn.hidden=!label;btn.textContent=label
    placeNote(panel,[])
    if(label==='Next'){
     const r=btn.getBoundingClientRect(),note=task.getBoundingClientRect()
     if(r.height<44||r.top<note.bottom||r.top>note.bottom+18||r.right<note.left||r.left>note.right)bugs.push([step,'Next detached'])
    }
    const els=[task,$('#bug-report'),$('#lesson-pause'),...(label?[btn]:[])]
    for(const [i,el] of els.entries()){
     const r=el.getBoundingClientRect()
     if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)bugs.push([step,el.id,'clipped',el.scrollHeight,el.clientHeight,text])
     if(r.top<0||r.right>innerWidth||r.bottom>innerHeight||r.left<0)bugs.push([step,el.id,'outside'])
     for(const other of els.slice(i+1)){
      const o=other.getBoundingClientRect()
      if(r.left<o.right&&r.right>o.left&&r.top<o.bottom&&r.bottom>o.top)bugs.push([step,el.id,other.id])
     }
    }
    const game=app.getBoundingClientRect()
    if(game.width!==normal.width||game.height!==normal.height||game.top!==normal.top)bugs.push([step,'board'])
    const rect=panel.getBoundingClientRect(),report=$('#bug-report').getBoundingClientRect()
    if(rect.left<report.right&&rect.right>report.left&&rect.top<report.bottom&&rect.bottom>report.top)bugs.push([step,'report'])
   }
   return bugs
  },lines)
  console.log(width,height,top,bottom,lines.length,'lines',fail.length,'failures',JSON.stringify(fail.slice(0,6)));errors+=fail.length
 }
 assert.equal(errors,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
