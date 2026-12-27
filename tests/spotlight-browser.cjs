const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const offline=process.argv.includes('--offline'),url=offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height] of [[1365,950],[390,844],[360,640],[320,568]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<=700,offline});
  await ctx.addInitScript(motion=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion,coach:99})),width===390);
  const page=await ctx.newPage(),requests=[];page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.stack));page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url());});await page.goto(url);
  await page.locator('#learn-tutorial').click();assert.equal(await page.locator('#tutorial-guide').getAttribute('data-phase'),'intro');
  let resumed=false,actions=0;
  const progress=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.tutorial.v2')));
  async function tap(el){if(width<=700)await el.tap();else await el.click();}
  async function geometry(){
   const result=await page.evaluate(()=>{
    const root=document.querySelector('#tutorial-guide'),board=document.querySelector('#board'),b=board.getBoundingClientRect();root.hidden=true;const normal=board.getBoundingClientRect();root.hidden=false;
    const card=document.querySelector('.spotlight-card').getBoundingClientRect(),action=document.querySelector('#spotlight-action'),a=(action.hidden?document.querySelector('.spotlight-ring'):action).getBoundingClientRect();
    return {size:Math.abs(b.width-normal.width)<1&&Math.abs(b.height-normal.height)<1,card:{x:card.x,y:card.y,right:card.right,bottom:card.bottom},action:{x:a.x,y:a.y,width:a.width,height:a.height,right:a.right,bottom:a.bottom},interactive:!action.hidden,inert:document.querySelector('#app').inert,overlap:Math.max(0,Math.min(a.right,card.right)-Math.max(a.x,card.x))*Math.max(0,Math.min(a.bottom,card.bottom)-Math.max(a.y,card.y))};
   });
   assert.ok(result.size,'Spotlight must not shrink the regular board');assert.ok(result.inert,'Unrelated game controls must be inactive');assert.ok(result.card.x>=0&&result.card.y>=0&&result.card.right<=width+1&&result.card.bottom<=height+1,'Instruction stays inside the screen');
   assert.ok(result.overlap<1,'Instructions sit on the faded area, away from the target');
   if(result.interactive){assert.ok(result.action.width>=44&&result.action.height>=44,'Touch target is large enough');assert.ok(result.action.x>=0&&result.action.y>=0&&result.action.right<=width+1&&result.action.bottom<=height+1);}
  }
  async function lesson(track){
   let heldReserve=false;
   for(let n=0;n<100;n++){
    if(await page.locator('#tutorial-play').isVisible())break;
    await geometry();const phase=await page.locator('#tutorial-guide').getAttribute('data-phase'),saved=await progress();
    assert.notEqual(phase,'confirm');assert.equal(await page.locator('#confirm').isVisible(),false);
    const before=JSON.stringify(saved);await page.mouse.click(2,2);assert.equal(JSON.stringify(await progress()),before,'Tapping faded background does not issue an order');
    if(phase==='choice'){
     const cards=page.locator('[data-lesson-card]');
     const trade=saved.step===5;
     assert.equal(await cards.count(),trade?4:5);
     assert.equal(await page.locator('#spotlight-action').isVisible(),false);
     const prompt=page.locator('#spotlight-prompt'),question=await prompt.innerText();
     await tap(cards.first());
     assert.notEqual(await prompt.innerText(),question);
     assert.equal(JSON.stringify(await progress()),before,'A wrong card spends nothing');
     const answer=page.locator('[data-lesson-card][aria-label^="'+(trade?'Capacitor':'Crossfire')+'"]');
     if(width===390){
      const r=await answer.boundingBox();
      await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
      await page.locator('#modal-root [data-close]').first().waitFor();await page.mouse.up();
      await page.locator('#modal-root [data-close]').first().click();
      await page.locator('#tutorial-guide[data-phase="choice"]').waitFor();
      assert.equal(JSON.stringify(await progress()),before,'Reading the card preserves the choice');
     }
     if(width===360){
      await tap(page.locator('#tutorial-next'));
      assert.equal(JSON.stringify(await progress()),before,'Hint does not play a card');
      assert.equal(await page.locator('#tutorial-guide').getAttribute('data-phase'),'card');
     }else await tap(answer);
    }else if(phase==='intro'||phase==='result'){
     if(track==='core'&&phase==='result'&&saved.step===0&&!resumed){await page.reload();await page.locator('#learn-tutorial').click();await page.locator('#continue-tutorial').click();assert.equal(await page.locator('#tutorial-guide').getAttribute('data-phase'),'result');resumed=true;}
     await tap(page.locator('#tutorial-next'));
    }else{
     if(saved.step===0&&phase==='actor')await page.screenshot({path:path.join(artifacts,'spotlight-'+track+'-'+width+(offline?'-offline':'')+'.png')});
     if(track==='core'&&saved.step===0&&phase==='card'){
      heldReserve=true;const beforeHold=JSON.stringify(await progress()),target=page.locator('#spotlight-action'),r=await target.boundingBox();
      if(width<=700){const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:0}]});await page.locator('.field-inspector .fc-detail').waitFor();await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
      else{await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.locator('.field-inspector .fc-detail').waitFor();await page.mouse.up();}
      await page.locator('[data-close]').click();assert.equal(JSON.stringify(await progress()),beforeHold,'Holding the spotlight reserve preserves tutorial progress');assert.equal(await page.locator('#tutorial-guide').getAttribute('data-phase'),'card');
     }
     await tap(page.locator('#spotlight-action'));actions++;
    }
   }
   if(track==='core')assert.ok(heldReserve,'The deploy step exercises reserve hold inspection through the spotlight');
   assert.equal(await page.locator('#tutorial-play').isVisible(),true,'Lesson reaches completion');
   assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),null,'Training does not replace a real match save');
  }
  await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>!!document.activeElement.closest('#tutorial-guide')));
  await lesson('core');assert.ok(actions>=15&&actions<=22,'Concise core reaches victory');assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.settings.v1')))).tutorialComplete,true);
  await tap(page.locator('#tutorial-guidebook'));
  for(const tab of ['board','factions','keywords','basics'])await tap(page.locator('[data-help-tab='+tab+']'));
  assert.match(await page.locator('.help-body').innerText(),/Crew and action cards/);
  await tap(page.locator('#back-game'));
  await page.locator('#tutorial-buildings').click();await lesson('buildings');
  await page.locator('#tutorial-play').click();const match=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));assert.equal(JSON.parse(match).state.difficulty,'easy');assert.equal(await page.locator('#tutorial-guide').isHidden(),true);await page.waitForFunction(()=>!document.querySelector('#app').inert);assert.equal(await page.locator('#app').evaluate(el=>el.inert),false);
  await page.locator('#menu').click();await page.locator('#modal-root .rp-preferences:visible').press('Enter');await page.locator('#modal-root #rules-menu:visible').click();await page.locator('#guided-tutorial').click();await tap(page.locator('#tutorial-pause'));await page.locator('#exit-tutorial').click();assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),match,'Exiting training preserves the existing match');
  await page.locator('#menu').click();await page.locator('#modal-root .rp-preferences:visible').press('Enter');await page.locator('#modal-root #rules-menu:visible').click();await page.locator('#guided-tutorial').click();await page.locator('#continue-tutorial').click();await tap(page.locator('#tutorial-pause'));await page.locator('#restart-tutorial').click();assert.equal((await progress()).step,0);
  if(offline)assert.deepEqual(requests,[]);await ctx.close();console.log(width+'×'+height+': spotlight micro-actions, dimmed background, regular board size, core victory, optional buildings, resume/restart, Easy match and save preservation passed'+(offline?' offline':'')+'.');
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
