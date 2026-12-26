const {playwright,browserLaunchOptions}=require('../../tests/browser-runtime.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=path.join(__dirname,'proofs')
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {response}=await import('./review.mjs')
 const b=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
 try{
 const p=await b.newPage({viewport:{width:1320,height:1550},deviceScaleFactor:1})
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000)
 await p.route('**/*',route=>route.fulfill(response(route.request().url())))
 await p.goto('http://127.0.0.1:4179/')
 await p.waitForFunction(()=>window.readyForReview)
 await p.evaluate(()=>Promise.all([...Array.from({length:8},(_,i)=>'cast'+i+'.png'),'env0.png','env1.png','atlas.webp',...Array.from({length:4},(_,i)=>'roster'+i+'.png')].map(src=>{let img=new Image();img.src=src;return img.decode()})))
 await p.screenshot({path:path.join(dir,'all.png'),fullPage:true})
 assert.equal(await p.locator('.hex').count(),408)
 assert.equal(await p.locator('.pawn').count(),80)
 await p.locator('[data-star="0"]').click();await p.locator('#filter').click()
 assert.equal(await p.locator('.item').count(),1)
 await p.locator('#filter').click();await p.locator('[data-n="0"]').click()
 await p.locator('#next').click();assert.equal(await p.locator('strong').textContent(),'Eclipse')
 await p.locator('#close').click()
 await p.setViewportSize({width:480,height:1024})
 await p.addStyleTag({content:'main{width:100%}header,.intro,.caption,small{display:none}section{gap:0}'})
 for(let i=0;i<8;i++){
 const x=p.locator('.screen').nth(i)
 const test=await x.evaluate(root=>{
 const squares=[...root.querySelectorAll('.hex')],units=[...root.querySelectorAll('.pawn')]
 return units.every(el=>{
   const r=el.getBoundingClientRect(),v=+el.dataset.sprite,n=el.dataset.team==='N'
   const cx=r.x+r.width*.5,cy=r.y+r.height*.75
   return (n?v<=4:v>=5)&&squares.some(s=>{const a=s.getBoundingClientRect();return Math.abs(a.x+a.width*.5-cx)<1&&Math.abs(a.y+a.height*.5-cy)<1})
 })
 })
 assert(test)
 await x.screenshot({path:path.join(dir,'0'+(i+1)+'.png')})
 }
 assert.deepEqual(errors,[]);console.log('Verified 408 hexes, 80 unit placements and team facings, favorite filter and detail navigation')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
