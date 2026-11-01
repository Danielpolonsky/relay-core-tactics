const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height]of [[1365,950],[390,844],[320,568]])for(const objective of ['assault','heist'])for(const view of ['S','N']){
  const s=E.createMatch({objective,mode:'local'});s.activeTeam=view;s.players[view].energy=2;
  const dead=E.units(s).filter(u=>!u.isGeneral);dead.forEach((u,i)=>Object.assign(u,{position:null,health:0,respawnAtOwnerTurn:s.players[u.team].turnsStarted+(i%4)+1}));
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,offline}),page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));
  await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},s);
  await page.goto(url);await page.locator('#resume').click();const before=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));
  assert.equal(await page.locator('[data-return-id]').count(),dead.length);
  for(const u of dead){const chip=page.locator('[data-return-id="'+u.id+'"]');assert.match(await chip.getAttribute('aria-label'),new RegExp(E.CH[u.characterId].name+' · Returns in '+E.returnTurns(s,u)+' team turn'));const r=await chip.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width,'Every countdown chip fits on screen');assert.ok(await chip.locator('b').isVisible(),'Every countdown remains visible');}
  assert.equal(await page.locator('.return-group.yours').getAttribute('data-return-team'),view,'Your crew follows the North/South viewer');
  const layout=await page.evaluate(()=>{const a=document.querySelector('#return-status').getBoundingClientRect(),b=document.querySelector('.board-wrap').getBoundingClientRect(),end=document.querySelector('#end-turn').getBoundingClientRect();return {trayBottom:a.bottom,boardTop:b.top,boardHeight:b.height,endBottom:end.bottom,overflows:document.documentElement.scrollWidth>innerWidth};});
  assert.ok(layout.trayBottom<=layout.boardTop+1,'The recovery tray never covers board units or plaques');assert.ok(layout.boardHeight>200,'The crowded recovery tray leaves a usable board');assert.ok(layout.endBottom<=height,'End turn remains on screen');assert.equal(layout.overflows,false);
  await page.locator('.return-summary').click();assert.equal(await page.locator('.return-row').count(),dead.length);assert.equal(await page.locator('.return-roster-team.yours').getAttribute('data-return-roster-team'),view);
  for(const u of dead){const row=page.locator('[data-return-inspect="'+u.id+'"]');await row.scrollIntoViewIfNeeded();assert.ok(await row.isVisible());assert.equal(await row.locator('small').innerText(),'Returns in '+E.returnTurns(s,u)+' team turn'+(E.returnTurns(s,u)===1?'':'s'));}
  assert.ok(await page.locator('.returns-modal').evaluate(el=>el.scrollWidth<=el.clientWidth),'Full return names and labels fit inside the roster');
  if(view==='N'&&objective==='assault')await page.screenshot({path:path.join(artifacts,'return-roster-'+width+(offline?'-offline':'')+'.png')});
  await page.locator('[data-close]').click();if(view==='N'&&objective==='assault')await page.screenshot({path:path.join(artifacts,'return-tray-'+width+(offline?'-offline':'')+'.png')});
  await page.locator('.return-summary').focus();await page.keyboard.press('Enter');await page.locator('.returns-modal').waitFor();await page.locator('[data-return-inspect]').first().click();assert.ok(await page.locator('.modal h2').isVisible(),'Recovery rows open full unit details');await page.locator('[data-close]').click();assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),before,'Viewing returns does not change a match');
  await ctx.close();console.log(width+'px '+objective+' '+view+': all '+dead.length+' countdowns, perspective, full roster, keyboard, unit details, board clearance and save preservation passed'+(offline?' offline':'')+'.');
 }
 // A zero countdown means a blocked return, never a misleading zero-turn promise.
 const s=E.createMatch({objective:'assault',mode:'local'}),u=E.units(s).find(u=>!u.isGeneral);Object.assign(u,{position:null,health:0,respawnAtOwnerTurn:s.players[u.team].turnsStarted});
 const ctx=await browser.newContext({viewport:{width:320,height:568}}),page=await ctx.newPage();await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},s);await page.goto(url);await page.locator('#resume').click();assert.equal(await page.locator('[data-return-id] b').innerText(),'!');await page.locator('.return-summary').click();assert.equal(await page.locator('.return-row small').innerText(),'Waiting for a free home hex');await ctx.close();assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
