// Build a fresh single-file game in an empty directory. Never exercise or
// overwrite a user's packaged release, and never connect to the game server.
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {playwright:{chromium},browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');

async function run(browser,file){
 const url=pathToFileURL(file).href;
 const context=await browser.newContext({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
 const errors=[],external=[];
 context.on('request',r=>{if(r.url()!==url&&!/^(?:blob|data):/.test(r.url()))external.push(r.url().slice(-120))});
 context.on('requestfailed',r=>errors.push(r.url().slice(-120)+' '+r.failure()?.errorText));
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(20000);
 // First-visit tips return above the catalog after leaving an inspector.
 await page.addLocatorHandler(page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),button=>button.click());
 // Observe worker responses without replacing the worker or its strategy.
 await page.addInitScript(()=>{
  // Safari and Chromium do not expose randomUUID on plain Wi-Fi HTTP.
  // Exercise local identifiers for both deck creation and Arena saves.
  Object.defineProperty(window.crypto,'randomUUID',{value:undefined,configurable:true});
  window.botActions=[];
  const NativeWorker=window.Worker;
  window.Worker=class extends NativeWorker{
   constructor(...args){
    super(...args);
    this.addEventListener('message',({data})=>{
     if(data?.action?.type&&!data.provisional)window.botActions.push({type:data.action.type,error:data.error});
    });
   }
  };
 });
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 await page.click('#first-tutorial-skip',{timeout:45000});
 assert.ok(await page.evaluate(()=>window.RELAY_STANDALONE&&!navigator.onLine));
 await page.click('[data-home-tab=decks]');
 await page.waitForSelector('.dc-catalog-pane [data-def-info=cmd_dash]');
 await page.click('.dc-catalog-pane [data-def-info=cmd_dash]');
 await page.waitForSelector('.fc-detail[data-card-inspected="cmd_dash"] .ferry-card');
 await page.click('#def-back');
 await page.click('#relay-dc-mytab');
 await page.click('.dc-edit:visible');
 await page.fill('#deck-name','Sunrise crew');
 await page.click('#save-crew');
 await page.waitForSelector('.dc-active-name span');
 assert.equal(await page.locator('.dc-active-name span').first().innerText(),'Sunrise crew');
 const localId=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.decks.v3'))[0].id);
 assert.match(localId,/^deck-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 await page.click('[data-home-tab=factions]');
 await page.click('[data-open-faction=frost]');
 await page.waitForSelector('[data-gallery=frost] .gallery-pick');
 await page.click('[data-faction-index]');
 assert.equal(await page.locator('[data-home-tab=learn]').count(),0);
 await page.click('[data-home-tab=battle]');
 await page.click('.art-settings summary');
 await page.click('#learn');
 await page.waitForSelector('[data-training="4"]');
 await page.click('.school-hub [data-close]');
 await page.click('#home-more');
 await page.click('#home-arenas');
 await page.waitForSelector('#arena-practice svg');
 assert.equal(await page.locator('#arena-ladder').count(),0,'ranked play needs the hosted game');
 await page.click('#arena-practice');
 await page.waitForSelector('[data-arena-stage]');
 assert.equal(await page.locator('.trail-route li').count(),5);
 assert.equal(await page.locator('.arena-stop').count(),3);
 await page.click('[data-arena-stage]');
 await page.waitForSelector('#arena-battle');
 assert.ok(await page.locator('#arena-team .arena-portrait').count()>0);
 await page.click('#arena-battle');
 await page.waitForSelector('#tokens .ff-token');
 await page.reload({waitUntil:'domcontentloaded',timeout:100000});
 await page.click('#home-more');
 await page.click('#home-arenas');
 await page.click('#arena-practice');
 await page.waitForSelector('#arena-resume');
 await page.click('#arena-home');
 await page.click('#home-more');
 await page.click('#quick-play');
 await page.waitForSelector('#start-match');
 assert.equal(await page.inputValue('#collection-mode'),'practice');
 assert.equal(await page.inputValue('#mode-select'),'solo');
 await page.click('#start-match');
 await page.waitForSelector('#tokens .ff-token');
 await page.click('#hand-view-toggle');
 await page.waitForSelector('#hand .ferry-card');
 const inspect=await page.evaluate(async()=>{
  const files=Object.entries(window.RELAY_MEDIA).filter(([src])=>/^ferry\/(land\d+|e0)\.png$/.test(src));
  await Promise.all(files.map(async([,url])=>{const image=new Image();image.src=url;await image.decode()}));
  const font=await document.fonts.load('700 14px FerryCardDigits');
  return {images:files.length,font:font.length,orders:document.querySelectorAll('#hand .ferry-card').length};
 });
 assert.equal(inspect.images,5);
 assert.ok(inspect.font>0&&inspect.orders>0);
 await page.click('#end-turn');
 await page.waitForFunction(()=>{
  const state=JSON.parse(localStorage.getItem('relay.match.v7'))?.state;
  return state?.globalTurn>=3&&state.activeTeam==='S';
 },null,{timeout:90000});
 const replies=await page.evaluate(()=>window.botActions);
 assert.ok(replies.length&&replies.every(a=>!a.error),'practice bot must answer from its own module worker');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
 await page.reload({waitUntil:'domcontentloaded',timeout:100000});
 await page.click('#battle');
 await page.click('#resume-match');
 await page.waitForSelector('#tokens .ff-token');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state),saved);
 await page.click('#menu');
 await page.getByRole('button',{name:/Resume battle/i}).first().click();
 await page.waitForSelector('#end-turn');
 assert.deepEqual(errors,[]);
 assert.deepEqual(external,[]);
 console.log('Offline catalog, factions, inspector, arena battle, game setup, art, hand, '+replies.length+' worker replies, save, reload and resume passed with no outside files or network requests.');
}

(async()=>{
 const {buildStandalone}=await import('../build-standalone.mjs');
 const dir=fs.mkdtempSync(path.join(artifacts,'offline-smoke-')),file=path.join(dir,'play.html');
 let browser;
 try{
  const report=buildStandalone(file);
  console.log('Isolated package:',report);
  assert.ok(report.bytes<25*1024*1024,'Offline package exceeds the 25 MiB budget');
  browser=await chromium.launch(process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions());
  await run(browser,file);
 }finally{
  await browser?.close();
  fs.rmSync(file,{force:true});
  fs.rmdirSync(dir);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
