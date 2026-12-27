process.env.RELAY_TEST_LOCAL_ROUTE ??= '1'
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
async function check(browser,width,height){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:width<600,deviceScaleFactor:1,serviceWorkers:'block'});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.setDefaultTimeout(12000);
 const shot=name=>p.screenshot({path:path.join(artifacts,'guides-'+width+'-'+name+'.png')});
 const tap=s=>p.locator(s).first().tap();
 const guide=p.locator('#ferry-guide');
 const next=()=>tap('#ferry-guide .fg-actions button:last-child');
 const wait=id=>p.locator('#ferry-guide[data-guide="'+id+'"]').waitFor();
 await ctx.addInitScript(()=>localStorage.setItem('relay.first-visit-tutorial.v1','skip'));
 try{
  await p.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await wait('home');await p.evaluate(()=>document.fonts.ready);
  await shot('home');
  for(let n=0;n<4;n++){
   assert.ok(await guide.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const targets=['#battle','#campaign-trail','.art-settings summary','[data-home-tab="decks"]'];
    return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&targets.every(s=>{
      const b=document.querySelector(s).getBoundingClientRect();
      return b.top>=r.bottom||b.bottom<=r.top||b.right<=r.left||b.left>=r.right;
    });
   }),'Home note covers control '+width+' step '+n);
   if(n!==3)await next();
  }
  await tap('.art-settings summary');
  await guide.waitFor({state:'hidden'});await shot('settings');
  await tap('#learn');await tap('button[data-guide="frost"]');
  await wait('frost');await shot('preview');
  await next();await next();await next();
  assert.match(await guide.innerText(),/Frozen/i);
  await shot('command');
  for(let i=0;i<4;i++)await next();
  await tap('#ferry-guide .fg-actions button:first-child');
  await next();
  await guide.waitFor({state:'hidden'});
  assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:guest:')).seen.includes('faction:frost')));
  await p.goto('http://127.0.0.1:4173/?tab=decks',{waitUntil:'domcontentloaded'});
  await wait('decks');await shot('deck');
  for(let i=0;i<3;i++)await next();
  await shot('card');await next();
  await p.waitForTimeout(700);await shot('detail');
  assert.deepEqual(errors,[]);
  console.log('Passed '+width);
 }catch(err){await shot('failure');console.log(errors,await guide.allTextContents());throw err}
 finally{await ctx.close()}
}
(async()=>{const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{for(const dim of [[320,568],[390,844],[430,932],[1280,900]])await check(browser,...dim)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
