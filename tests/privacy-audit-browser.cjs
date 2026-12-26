// Real static application files and actual isolated account route; no external accounts.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
const origin='https://relay-privacy.test',dist=path.resolve(__dirname,'../dist'),out=process.env.RELAY_PRIVACY_OUT||'/tmp/relay-privacy-proof';fs.mkdirSync(out,{recursive:true});
const {createGoogleAuthHandler,googleOAuthConfig}=await import('../server/google-auth.mjs');
const google=createGoogleAuthHandler({accountStore:{},providerStore:{},config:googleOAuthConfig({})});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.bin':'application/octet-stream','.json':'application/json','.webmanifest':'application/manifest+json'};
const errors=[],failed=[],browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [width,height] of [[390,844],[320,568]]){
const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url())});
await p.route(origin+'/**',async route=>{const url=new URL(route.request().url());if(url.pathname.startsWith('/api/auth/google/')){const response=await google(new Request(route.request().url()));return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});}const target=path.resolve(dist,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));try{return await route.fulfill({status:200,contentType:mime[path.extname(target)]||'application/octet-stream',body:fs.readFileSync(target)});}catch{failed.push(url.pathname);return route.fulfill({status:404,body:'Not found'});}});
await p.goto(origin+'/privacy/');assert.equal(await p.title(),'Privacy Policy | Relay Core Tactics');assert.equal(await p.locator('h1').innerText(),'Privacy Policy');await p.evaluate(()=>document.fonts.ready);
assert.equal(await p.locator('main').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await p.screenshot({path:path.join(out,width+'-privacy-top.png')});
await p.getByRole('link',{name:'daniel.polonsky22@gmail.com'}).scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,width+'-privacy-contact.png')});assert.equal(await p.getByRole('link',{name:'daniel.polonsky22@gmail.com'}).getAttribute('href'),'mailto:daniel.polonsky22@gmail.com');
await p.getByRole('link',{name:'Return to Relay Core Tactics'}).click();
await p.waitForSelector('#first-tutorial-skip,#battle');
if(await p.locator('#first-tutorial-skip').isVisible())await p.click('#first-tutorial-skip');
await p.waitForSelector('#battle');await p.locator('.art-settings summary').click();await p.getByRole('link',{name:'Privacy Policy'}).click();await p.waitForURL('**/privacy/');await p.getByRole('link',{name:'Return to Relay Core Tactics'}).click();await p.waitForSelector('#battle');
await p.click('#battle');await p.click('#play-create');await p.waitForSelector('.account-privacy a');await p.locator('.account-privacy a').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,width+'-account-privacy-link.png')});await p.locator('.account-privacy a').click();await p.waitForURL('**/privacy/');assert.equal(await p.locator('h1').innerText(),'Privacy Policy');await ctx.close();
}assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log(JSON.stringify({viewports:[[390,844],[320,568]],errors,failed,checks:'direct public page, contact, home settings link, signup link, mobile overflow'},null,2));}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
