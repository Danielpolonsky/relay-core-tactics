process.env.RELAY_TEST_LOCAL_ROUTE ??= '1';
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
async function check(browser){
 const ctx=await browser.newContext({viewport:{width:360,height:640},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(16000);
 const shot=name=>p.screenshot({path:path.join(artifacts,'guides-replay-'+name+'.png')});
 const tap=s=>p.locator(s).first().tap();
 const guide=p.locator('#ferry-guide');
 const next=()=>tap('#ferry-guide .fg-actions button:last-child');
 const open=async()=>{
  await p.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await tap('.art-settings summary');await tap('#learn');
 };
 await ctx.addInitScript(()=>{localStorage.setItem('relay.first-visit-tutorial.v1','skip');
  localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:[]}))});
 try{
  await open();
  const ids=await p.locator('.school-hub button[data-guide]').evaluateAll(els=>els.map(b=>b.dataset.guide));
  assert.ok(ids.length>=20);
  for(const id of ids.filter(k=>!k.startsWith('heist'))){
   if(!await p.locator('.school-hub').count())await open();
   await tap('.school-hub button[data-guide="'+id+'"]');
   await p.locator('#ferry-guide[data-guide="'+id+'"]').waitFor();
   await shot(id);
   for(let i=0;i<15&&await guide.isVisible();i++){
    assert.ok(await guide.evaluate(el=>{
     const r=el.getBoundingClientRect();
     return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&[...el.querySelectorAll('*')].flatMap(n=>[...n.childNodes].filter(t=>t.nodeType===3&&t.data.trim())).every(t=>{const w=document.createRange();w.selectNodeContents(t);return [...w.getClientRects()].every(c=>c.left>=r.left&&c.right<=r.right&&c.top>=r.top&&c.bottom<=r.bottom+1)});
    }),id+' note overflow');
    if(await guide.locator('.fg-actions button').count()===2&&['robots','frost'].includes(id))await tap('#ferry-guide .fg-actions button:first-child');
    else await next();
   }
   assert.equal(await guide.isVisible(),false,id+' did not finish');
   console.log(id);
  }
  assert.deepEqual(errors,[]);
 }catch(err){await shot('failure');console.log(errors,await guide.allTextContents());throw err}
 finally{await ctx.close()}
}
(async()=>{const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
