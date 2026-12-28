// node tests/match-results-capture.cjs <fixtures.json> <dist> <out> [sizes] [cases] [scale]
// One browser, PAGES at a time (4).
const fs=require('node:fs'),path=require('node:path'),H=require('./match-results-harness.cjs')
const [,,fx,dist,out,sizes='phone',names='win,loss',scale='2']=process.argv
;(async()=>{
 const fixtures=JSON.parse(fs.readFileSync(fx)),b=await H.launch();fs.mkdirSync(out,{recursive:true})
 const jobs=sizes.split(',').flatMap(size=>(names==='all'?Object.keys(H.cases):names.split(',')).map(name=>[size,name]))
 async function worker(){
  for(let job;(job=jobs.shift());){
   const [size,name]=job;let o
   try{
    o=await H.open(b,{dist:path.resolve(dist),size,scale:+scale})
    await H.show(o.page,name,fixtures)
    const fit=await o.page.evaluate(()=>{const m=document.querySelector('#modal-root .modal'),r=m.getBoundingClientRect();return [m.scrollHeight-m.clientHeight,Math.round(r.top),Math.round(r.bottom),innerHeight]})
    await o.page.screenshot({path:path.join(out,size+'-'+name+'.png')});console.log(size,name,JSON.stringify(fit),o.errors.join(' | '))
   }catch(e){process.exitCode=1;console.log('FAIL',size,name,e.message.split('\n').slice(0,3).join(' '),o?.errors.join('|'))}
   await o?.ctx.close()
  }
 }
 try{await Promise.all(Array.from({length:+process.env.PAGES||4},worker))}finally{await b.close()}
})()
