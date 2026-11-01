// Owner-requested rollback of the close redesign and regression coverage for the complete hand.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),offline=process.argv.includes('--offline');
const url=offline?pathToFileURL(path.join(root,'release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const output=path.join(artifacts,'cards-crosses'+(offline?'-offline':''));fs.mkdirSync(output,{recursive:true});
(async()=>{
 const E=await import(pathToFileURL(path.join(root,'dist/engine.js')));E.configure(JSON.parse(fs.readFileSync(path.join(root,'dist/content.json'))));
 const deck=E.C.assaultPresets.find(d=>d.id==='assault_circuit_foundry');
 const state=E.createMatch({objective:'assault',mode:'local',south:deck,north:deck,seed:314159,deploymentMode:'paid'});
 state.players.S.energy=6;E.invariants(state);
 const save={version:1,state,initial:state,log:[]},browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 async function fresh(width,height,coach=99,ios=false){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,offline,serviceWorkers:'block',...(ios?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1'}:{})});
  ctx.setDefaultTimeout(10000);await ctx.addInitScript(({save,coach})=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach}));localStorage.setItem('relay.match.v7',JSON.stringify(save));},{save,coach});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.goto(url);await p.evaluate(()=>document.fonts.ready);return {ctx,p};
 }
 async function frame(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
 async function wholeHand(p){
  await frame(p);
  const r=await p.locator('#hand').evaluate(e=>({h:e.getBoundingClientRect().toJSON(),width:innerWidth,height:innerHeight,cards:[...e.querySelectorAll('.command-card')].map(c=>{const f=c.querySelector('.card-face');return {b:f.getBoundingClientRect().toJSON(),overflowX:f.scrollWidth-f.clientWidth,overflowY:f.scrollHeight-f.clientHeight};})}));
  assert.equal(r.cards.length,5);
  for(const {b,overflowX,overflowY}of r.cards){assert.ok(b.left>=r.h.left-1&&b.right<=r.h.right+1&&b.top>=r.h.top-1&&b.bottom<=r.h.bottom+1,'All five cards fit without scrolling: '+JSON.stringify(r));assert.ok(b.left>=0&&b.right<=r.width+1&&b.top>=0&&b.bottom<=r.height+1,'Full card face stays on screen');assert.ok(overflowX<=1&&overflowY<=1,'Card contents fit their face: '+JSON.stringify({b,overflowX,overflowY}));}
 }
 async function originalCross(p,selector){
  const el=p.locator(selector).first();await el.waitFor();assert.equal(await el.innerText(),'×');assert.equal(await el.locator('svg').count(),0);assert.equal(await el.getAttribute('style'),null,'Original CSS positions the close');assert.equal(await p.locator('.close-control,.close-icon').count(),0,'Rejected redesign is absent');
 }
 try{
  for(const [width,height]of [[320,568],[360,640],[390,664],[390,844],[430,932],[768,1024],[844,390],[1365,768],[1365,950]]){
   for(const coach of width<700?[99,0]:[99]){
    const {ctx,p}=await fresh(width,height,coach);await p.locator('#resume').click();await wholeHand(p);
    await p.screenshot({path:path.join(output,`hand-${width}x${height}-coach${coach}.png`)});
    await p.locator('#menu').click();await originalCross(p,'[data-close]');await p.screenshot({path:path.join(output,`pause-${width}x${height}.png`)});await p.locator('[data-close]').click();await wholeHand(p);
    await p.locator('#help').click();await originalCross(p,'[data-close]');await p.locator('.modal [data-kw]:visible').first().click();await originalCross(p,'#kw-close');await p.locator('#kw-close').click();await p.locator('[data-close]').click();await wholeHand(p);
    await ctx.close();
   }
   console.log(`${width}x${height}: five complete hand cards, original pause/help/keyword crosses and close/reopen passed${offline?' offline':''}`);
  }
  if(!offline){const {ctx,p}=await fresh(390,844,99,true);await originalCross(p,'#hide-install');await p.locator('#hide-install').click();assert.equal(await p.locator('#hide-install').count(),0);await ctx.close();}
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
