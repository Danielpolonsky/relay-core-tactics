// Private localhost-only test of actual app, using fresh browser contexts and
// engine-validated fixture saves. No production URL or user storage.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'../dist'),fixture=await import('./progression-battle-ui-fixtures.mjs'),{E,C}=fixture,B=await import('../dist/progression/battle-ui.js');
 const mime={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.bin':'application/octet-stream'};
 const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://127.0.0.1').pathname;let f=path.resolve(root,'.'+p);if(!f.startsWith(root))return res.writeHead(404).end();if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f))return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;const report=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox'],headless:true});
  const url='http://127.0.0.1:'+server.address().port+'/',errors=[];
  async function boot(s,w,h){const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<700,isMobile:w<700,serviceWorkers:'block'});await ctx.addInitScript(data=>{if(!localStorage.getItem('relay.match.v7'))localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:data,initial:data,log:[]}));localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:false}));},s);const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.stack));await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#relay-boot').waitFor({state:'detached',timeout:25000});
   await page.addLocatorHandler(page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),el=>el.click());
   if(await page.locator('#resume').count()){
    if(!await page.locator('#resume').isVisible())await page.locator('.art-settings summary').click();
    await page.locator('#resume').click();
   }else{
    await page.locator('#battle').click();
    if(await page.locator('#resume-match').isVisible())await page.locator('#resume-match').click();
   }
   await page.locator('#end-turn').waitFor({state:'visible'});if(await page.locator('#ready').isVisible())await page.locator('#ready').click();return{ctx,page};}
  const read=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7:guest')||localStorage.getItem('relay.match.v7')).state);
  for(const [w,h]of [[390,844],[1365,950]]){
   const {state:s,cardId,actorId}=fixture.drawFixture('scout'),cmd=B.battleOrders(E,s,{cardId,actorId}).find(c=>c.bown?.k==='drawPick'&&c.bown.i===1&&c.bown.t==='N:zip'),expected=E.apply(s,cmd);
   const {ctx,page}=await boot(s,w,h);
   try{
    const orderButton=page.locator('#battle-evo-open');await orderButton.waitFor({state:'visible'});
    const orderBox=await orderButton.boundingBox()
    A.ok(orderBox.width>=24&&orderBox.height>=128,'vertical orders tab')
    A.ok(Math.abs(orderBox.x)<1&&Math.abs(orderBox.y+orderBox.height/2-h/2)<1,'flush with the middle of the left edge')
    A.ok(await orderButton.evaluate(el=>{
     const r=el.getBoundingClientRect(),t=el.querySelector('span').getBoundingClientRect()
     if(t.left<0||t.right>r.right||t.top<r.top||t.bottom>r.bottom)return false
     return [...document.querySelectorAll('[data-hex]')].every(hex=>{
      const b=hex.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
      return !b.width||x>r.right||y<r.top||y>r.bottom
     })
    }),'readable label and no covered hex centers')
    if(!await page.locator('[data-card="'+cardId+'"]').isVisible())await page.locator('#hand-view-toggle').click();
    await page.locator('[data-card="'+cardId+'"]').click();
    await page.locator('[id="unit-N:zip"] .unit-hit').click({force:true});
    const sheet=page.locator('.battle-evo-sheet');await sheet.waitFor({state:'visible'});
    A.deepEqual(await read(page),s,'target tap cannot spend a branch before choice');
    const chosen=page.locator('[data-be-option]').filter({hasText:"Scout's choice"}).filter({hasText:'Draw Dash'});
    await chosen.first().waitFor({timeout:7000});A.equal(await chosen.count(),1,'one exact contextual target and draw index');
    await chosen.click();await page.locator('.battle-evo-detail').waitFor({state:'visible'});A.match(await sheet.innerText(),/Your private top two/);A.match(await sheet.innerText(),/Card 2 · Draw/);
    A.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+2));const execute=await page.locator('#be-execute').boundingBox();A.ok(execute&&execute.y>=0&&execute.y+execute.height<=h,'execute control visible before scrolling');A.match(await sheet.innerText(),/Equalized level 5/i);A.ok(!(await sheet.innerText()).includes(s.players.S.drawPile[1]));
    if(process.env.BATTLE_UI_SHOTS)await page.screenshot({path:path.join(process.env.BATTLE_UI_SHOTS,'scout-choice-'+w+'.png')});
    await page.locator('#be-execute').click();await page.waitForFunction(len=>JSON.parse(localStorage.getItem('relay.match.v7:guest')||localStorage.getItem('relay.match.v7')).state.history.length===len,s.history.length+1);
    A.deepEqual(await read(page),expected);A.equal(await page.locator('.battle-evo-sheet').count(),0);report.push({viewport:w+'x'+h,contextual:'scout exact by-index second draw',savedReplay:true,privateNoRawId:true});
   }catch(e){console.error('contextual failed',w,await page.locator('#modal-root').innerText().catch(()=>''),await page.locator('#instruction').innerText().catch(()=>''),errors);throw e;}finally{await ctx.close();}
  }
  for(const [opener,w,h] of [['#end-turn',375,667],['#battle-evo-open',390,844]]){
   const s=fixture.brambleEndFixture(),{ctx,page}=await boot(s,w,h);
   try{
    const choose=async()=>{
     await page.locator(opener).click();
     await page.locator('[data-be-option]').filter({hasText:'Rooted guard'}).first().click();
    };
    const field=name=>page.locator('select[id^=be-crew-]').filter({has:page.locator('option',{hasText:name})});
    const pair=async()=>{
     await field('Refuge').selectOption({label:'Refuge'});
     await page.locator('#be-execute').filter({hasText:'2 orders'}).waitFor();
    };
    await choose();await pair();
    await field('Rooted guard').selectOption('');
    A.equal(await page.locator('.battle-evo-detail h3').innerText(),'Refuge');
    await field('Refuge').selectOption('');
    await page.locator('[data-be-option]').first().waitFor();
    await page.locator('.battle-evo-sheet [data-close]').click();
    A.deepEqual(await read(page),s);
    await choose();await pair();
    const button=page.locator('#be-execute'),box=await button.boundingBox();
    A.ok(box&&box.y>=0&&box.y+box.height<=h&&box.x>=0&&box.x+box.width<=w,'combined confirmation fits');
    A.ok(await page.locator('.battle-evo-sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(process.env.BATTLE_UI_SHOTS)await page.screenshot({path:path.join(process.env.BATTLE_UI_SHOTS,'guard-refuge-'+w+'.png')});
    await button.click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.match.v7:guest')||localStorage.getItem('relay.match.v7')).state.history.length===1);
    const options=B.endOrders(E,s),pick=id=>options.find(c=>c.brambleOrders?.[0].actorId==='S:'+id).brambleOrders[0];
    A.deepEqual(await read(page),E.apply(s,{type:'end',brambleOrders:[pick('oak'),pick('willow')]}));
    report.push({opener,w,h,combined:'Rooted guard + Refuge',cancel:true});
   }catch(e){
    console.error(opener,await page.locator('#modal-root').innerText().catch(()=>''),errors);throw e;
   }finally{await ctx.close();}
  }
  {const s=fixture.endFixture(),c=B.endOrders(E,s).find(c=>c.bankMender);A.ok(c);const expected=E.apply(s,c),{ctx,page}=await boot(s,390,844);await page.locator('#end-turn').click();await page.locator('.battle-evo-sheet').waitFor({state:'visible'});A.deepEqual(await read(page),s);
   await page.locator('[data-be-option]').filter({hasText:/Night Shift|Bank Mender/}).first().click();await page.locator('#be-execute').click();await page.waitForFunction(len=>JSON.parse(localStorage.getItem('relay.match.v7:guest')||localStorage.getItem('relay.match.v7')).state.history.length===len,s.history.length+1);A.deepEqual(await read(page),expected);report.push({endOrder:'Night Shift actual end receipt',savedReplay:true});await ctx.close();}
  {const s=fixture.basicFixture(),{ctx,page}=await boot(s,390,844);A.equal(await page.locator('#battle-evo-open').count(),0);const c=E.legalActions(s,{mode:'step'})[0],t=c.path.at(-1);await page.locator('[id="unit-'+c.actorId+'"] .unit-hit').click({force:true});await page.locator('[data-hex="'+E.key(t)+'"]').click({force:true});A.equal(await page.locator('.battle-evo-sheet').count(),0);report.push({baseline:'no progression control or new popup'});await ctx.close();}
  A.deepEqual(errors,[]);console.log(JSON.stringify(report,null,2));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
