// Offline guest, emulated phone touch. No seeded storage or network server.
process.env.RELAY_TEST_LOCAL_ROUTE='1';
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:4173/';
const read=p=>p.evaluate(()=>localStorage.getItem('relay.arena.match.v1'));
const tap=(p,selector)=>p.locator(selector).first().tap();
async function deploy(p){
 await tap(p,'.deploy-card.ready');
 await tap(p,'[data-hex].available');
 await p.waitForSelector('#undo');
}
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{
  const errors=[];
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
   serviceWorkers:'block',offline:true,reducedMotion:'reduce'});
  context.setDefaultTimeout(30000);
  async function open(fresh=false){
   const p=await context.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   if(fresh)await tap(p,'#first-tutorial-skip');
   await tap(p,'#home-more');await tap(p,'#home-arenas');await tap(p,'#arena-practice');
   if(fresh){await tap(p,'[data-arena-stage]');await tap(p,'#arena-battle');}
   else await tap(p,'#arena-resume');
   if(fresh)await p.waitForSelector('.deploy-card.ready');
   return p;
  }
  const old=await open(true),initial=JSON.parse(await read(old));
  assert.equal(initial.state.history.length,0);
  const active=await open();
  await deploy(active);
  await tap(active,'#undo');await active.waitForSelector('#undo',{state:'hidden'});
  assert.deepEqual(JSON.parse(await read(active)).state,initial.state);
  await deploy(active);
  const latest=await read(active),{state}=JSON.parse(latest);
  assert.equal(state.history.length,1);
  assert.equal(state.history[0].type,'deploy');
  await old.goto('about:blank');
  assert.equal(await read(active),latest,'pagehide replaced the newer save');
  // A fresh reader is essential. Reloading the writer would save its state again.
  const reader=await open();
  await reader.waitForSelector('[id="unit-'+state.history[0].unitId+'"] .unit-hit');
  assert.equal(await read(reader),latest);
  assert.deepEqual(errors,[]);
  console.log('PASS Arena guest touch, undo, deploy, stale exit and fresh reader',state.history[0]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
