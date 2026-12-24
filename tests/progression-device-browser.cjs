// Private test fixture served from memory at a dedicated origin. Nothing touches a player's real device storage.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),args:['--no-sandbox']});
 try{const ctx=await browser.newContext();await ctx.route('https://relay-progression.test/**',route=>{
  const p=new URL(route.request().url()).pathname;if(p==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Relay test device</title>'});
  if(!/^\/progression\/(catalog|collection|storage|reactions|numbers)\.js$/.test(p))return route.abort();return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(__dirname,'../dist',p))});});
 async function tab(){const page=await ctx.newPage();await page.goto('https://relay-progression.test');await page.evaluate(async()=>{
  const {compileCatalog,TIERS}=await import('/progression/catalog.js'),{openCollectionDB,openProgression}=await import('/progression/storage.js');
  const c=compileCatalog({content:{characters:[{id:'patch',name:'Patch',faction:'robots',maxHealth:5,signatureCardIds:[]}],cards:[]},
   rows:[{id:'patch',kind:'crew',faction:'robots',rarity:'common',grows:[{path:'maxHealth',label:'Hull',values:[5,6,7]}]}],
   rules:{id:'browser-test',maxLevel:3,masteryLevel:3,evolutionLevels:[2],costs:Object.fromEntries(TIERS.map(t=>[t,[4,8]])),winsPerDrop:3,copiesPerDrop:2}});
  window.db=await openCollectionDB();window.app=await openProgression({catalog:c,starters:['patch'],storage:window.db});
 });return page;}
 const a=await tab(),b=await tab();await a.evaluate(()=>window.db.transact('v1:guest',old=>({...old,pending:{batch:{grantId:'batch',choices:[{id:'patch',count:4}]}}})));
 const claims=await Promise.allSettled([a,b].map(page=>page.evaluate(()=>app.dispatch({type:'claim',grantId:'batch',choiceId:'patch'}))));
 assert.equal(claims.filter(r=>r.status==='fulfilled').length,1);assert.equal(claims.filter(r=>r.status==='rejected').length,1);
 const upgrades=await Promise.allSettled([a,b].map(page=>page.evaluate(()=>app.dispatch({type:'upgrade',id:'patch'}))));
 assert.equal(upgrades.filter(r=>r.status==='fulfilled').length,1);assert.equal(upgrades.filter(r=>r.status==='rejected').length,1);
 await a.close();await b.close();const r=await tab(),v=await r.evaluate(()=>app.view('patch'));assert.equal(v.level,2);assert.equal(v.copiesOwned,0);assert.equal(v.growth[0].current,6);
 console.log('PASS two real Chromium tabs: exactly one claim, one upgrade, reopen conserved balances.');await ctx.close();}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
