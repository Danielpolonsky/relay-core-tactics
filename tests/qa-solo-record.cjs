// Two isolated Chromium renderers settle only disposable local records.
const {playwright:{chromium},browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const code=fs.readFileSync(require.resolve('../dist/extras.js'),'utf8')
;(async()=>{
 const b=await chromium.launch(browserLaunchOptions())
 try{
 for(const mode of ['native','indexedDB','storage','open-denied','access-denied']){
  const c=await b.newContext({serviceWorkers:'block',offline:true})
  await c.route('**/*',r=>r.fulfill(r.request().url().endsWith('.js')?{body:code,contentType:'text/javascript'}:{body:'<p>Local record fixture</p>',contentType:'text/html'}))
  const pages=await Promise.all([c.newPage(),c.newPage()])
  await Promise.all(pages.map(async p=>{
   await p.goto('https://relay-fixture.test/')
   await p.evaluate(async mode=>{
    if(!navigator.locks||!indexedDB)throw Error('Expected native browser APIs before masking')
    const denied=()=>{throw new DOMException('Access denied','SecurityError')}
    if(mode==='access-denied'){
     Object.defineProperty(navigator,'locks',{get:denied})
     Object.defineProperty(window,'indexedDB',{get:denied})
    }else{
     if(mode!=='native')Object.defineProperty(navigator,'locks',{value:undefined})
     if(mode==='storage')Object.defineProperty(window,'indexedDB',{value:undefined})
     if(mode==='open-denied')Object.defineProperty(window,'indexedDB',{value:{open:denied}})
    }
    window.X=await import('/extras.js')
   },mode)
  }))
  for(let trial=0;trial<3;trial++){
   // Pre-existing totals and receipts must survive concurrent settlements.
   await pages[0].evaluate(trial=>{
    const r={...X.emptyRecord(),games:7,wins:4,losses:3,settled:['prior-'+trial]}
    localStorage.setItem(X.RECORD_KEY,JSON.stringify(r))
   },trial)
   await pages[1].waitForFunction(i=>JSON.parse(localStorage.getItem(X.RECORD_KEY))?.settled[0]==='prior-'+i,trial)
   const when=Date.now()+150,count=24
   const events=await Promise.all(pages.map((p,lane)=>p.evaluate(async({lane,when,count})=>{
    const pending=[]
    for(let i=0;i<count;i++){
     await new Promise(r=>setTimeout(r,Math.max(0,when+7*i-Date.now())))
     const runId=lane+'-'+i
     const state={mode:'solo',phase:'ended',objective:'assault',arenaRun:lane?{runId}:null,players:{S:{faction:lane?'robots':'aliens'}},winner:lane?'S':'N',globalTurn:6}
     for(let n=0;n<(i%3===0?2:1);n++){
      const result=X.saveSoloRecord(localStorage,state,runId)
      pending.push(result?.pending??result)
     }
    }
    return (await Promise.all(pending)).filter(r=>!r).length
   },{lane,when,count})))
   assert.deepEqual(events,[0,0])
   // Read the persisted totals in a fresh renderer as well as both writers.
   const fresh=await c.newPage()
   await fresh.goto('https://relay-fixture.test/')
   const records=await Promise.all([...pages,fresh].map(p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.record.v1')))))
   await fresh.close()
   assert.deepEqual(records[2],records[0])
   const [record,other]=records
   console.log(mode,trial,record.games,record.wins,record.losses)
   assert.deepEqual(other,record)
   assert.equal(record.games,7+count*2)
   assert.equal(record.wins,4+count)
   assert.equal(record.losses,3+count)
   assert.equal(new Set(record.settled).size,count*2+1)
   assert.equal(record.settled[0],'prior-'+trial)
   assert.deepEqual(record.byFaction,{robots:{games:count,wins:count},aliens:{games:count,wins:0}})
  }
  await c.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
