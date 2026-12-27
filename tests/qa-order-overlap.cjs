// Two renderers share one seat and storage area. The real clients each
// see a failing transport. Only the persisted order should ever reach it.
// Use a common time in the near future to exercise concurrent writers.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const origin='https://relay-fixture.test'
async function run(){
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  for(const mode of ['native','indexedDB','storage']){
   const ctx=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true,offline:true,serviceWorkers:'block'})
   await ctx.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin!==origin)return r.abort()
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture</title>'})
    if(!/^\/[\w-]+\.js$/.test(url.pathname))return r.abort()
    return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'../dist',url.pathname))})
   })
   const pages=[await ctx.newPage(),await ctx.newPage()]
   for(const p of pages){
    await p.goto(origin)
    await p.evaluate(async mode=>{
     if(!navigator.locks||!indexedDB)throw Error('Expected native browser APIs')
     if(mode!=='native')Object.defineProperty(navigator,'locks',{value:undefined})
     if(mode==='storage')Object.defineProperty(window,'indexedDB',{value:undefined})
     const {FriendRoom}=await import('/online.js'),{RankedRoom}=await import('/ranked-online.js')
     const account={session:{username:'fixture',token:'fixture'},read(){return this.session}}
     const base={roomId:'fixture',token:'local',team:'S',pending:null}
     const state={id:'fixture',revision:3,phase:'playing',you:'S',state:{activeTeam:'S'}}
     window.prepare=kind=>{
      const friend=kind==='friend'
      const stored=friend?'relay.online.v1':'relay.canonical.pending:fixture'
      const posted=[]
      const submit=async body=>{posted.push(body.requestId);throw Error('offline')}
      const room=friend?new FriendRoom():new RankedRoom({account,request:submit})
      room.room=state
      if(friend){room.session={...base};room.request=submit}
      else room.latest={status:'matched',room:state}
      window.submit=async (when,cmd)=>{
       await new Promise(resolve=>setTimeout(resolve,Math.max(0,when-Date.now()-3)))
       while(Date.now()<when){}
       let error
       try{await room.command(cmd)}catch(e){error=e.message}
       return {posted,error}
      }
      window.order=()=>JSON.parse(localStorage.getItem(stored))?.pending?.requestId
     }
     window.reset=()=>{localStorage.setItem('relay.online.v1',JSON.stringify(base));localStorage.removeItem('relay.canonical.pending:fixture')}
    },mode)
   }
   for(const kind of ['friend','ranked']){
    let double=0,lost=0,missing=0
    const n=40
    for(let i=0;i<n;i++){
     await pages[0].evaluate(()=>reset())
     await pages[1].waitForFunction(()=>!localStorage.getItem('relay.canonical.pending:fixture')&&JSON.parse(localStorage.getItem('relay.online.v1'))?.pending===null)
     await Promise.all(pages.map(p=>p.evaluate(kind=>prepare(kind),kind)))
     const when=Date.now()+25
     const outcomes=await Promise.all(pages.map((p,j)=>p.evaluate(([t,c])=>submit(t,c),[when,j?{type:'deploy',unitId:'S:zip'}:{type:'end'}])))
     const sent=outcomes.flatMap(row=>row.posted)
     await pages[0].waitForFunction(()=>!!order(),null,{timeout:2000})
     const saved=await pages[0].evaluate(()=>order())
     if(sent.length===1)assert.match(outcomes.find(r=>!r.posted.length).error,/sync|changed/i)
     if(sent.length>1)double++
     if(!sent.length||!saved)missing++
     if(sent.some(id=>id!==saved))lost++
    }
    console.log(mode,kind,n,'attempt pairs, duplicates',double,'lost',lost,'missing',missing)
    if(double||lost||missing)process.exitCode=1
   }
   await ctx.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
