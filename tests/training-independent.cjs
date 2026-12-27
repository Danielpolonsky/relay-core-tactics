// End-to-end, no injected actions or state writes. A stronger player selects
// legal orders from the saved run and executes each with touch controls.
// Run: RELAY_TEST_LOCAL_ROUTE=1 RELAY_TEST_BROWSER=chrome node tests/training-independent.cjs
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url='http://127.0.0.1:4173/?entry=tutorial';
const unit=id=>'[id="unit-'+id+'"] .unit-hit',hex=p=>'[data-hex="'+p.q+','+p.r+'"].available';
const reserve=id=>'[data-deploy-pick="'+id+'"]',card=id=>'#hand [data-card="'+id+'"]';
const runData=n=>JSON.parse(localStorage.getItem('relay.school.1:guest:')).runs[n]?.data;
const mode=process.argv[2]||'all';
const n=({second:2,third:3})[mode]||4;
(async()=>{
 const E=await import('../dist/engine.js'), {createTraining,advance}=await import('../dist/training.js'),{createBot}=await import('../dist/bot.js');
 E.configureClient(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 const width=Number(process.argv[3]||390),height=Number(process.argv[4]||844);
 const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:width<600,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.setDefaultTimeout(12000);
 const tap=async selector=>page.locator(selector).first().tap();
 const shot=async label=>page.screenshot({path:path.join(artifacts,'independent-'+mode+'-'+width+'-'+label+'.png')});
 const shown=selector=>page.locator(selector).first().isVisible();
 const hand=async selector=>{if(!await shown(selector))await tap('#hand-view-toggle');};
 const read=()=>page.evaluate(runData,n);
 const result='#tutorial-done';
 async function enter(){
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('#ferry-lesson:not([hidden])',{timeout:35000});
  for(const selector of ['#lesson-pause','#ask-skip-training','#skip-training','.art-settings summary','#learn','[data-training="'+n+'"]'])await tap(selector);
 }
 async function guide(){
  const step=()=>page.locator('#ferry-lesson').evaluate(e=>e.hidden?null:e.dataset.step);
  const hold=async selector=>{
   const area=page.locator(selector).first();
   await area.waitFor();
   const r=await area.boundingBox();
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);
   await page.mouse.down();await page.waitForTimeout(680);await page.mouse.up();
  };
  const available='[data-hex].available';
  const face=id=>'#hand [data-design="'+id+'"]';
  const inspect={reserve:reserve('S:zip'),scout:reserve('S:zip'),enemy:unit('N:sleet'),ice:unit('S:ram'),formation:face('cmd_guard'),personal:face('sig_volt_capacitor')};
  for(let i=0;i<45;i++){
   const key=await step();
   if(!key)break;
   const expect=await page.locator('#ferry-lesson').getAttribute('data-expect');
   console.log(key,expect);
   if(expect==='next')await tap('#lesson-next');
   else if(expect==='inspect'){
    await hold(inspect[key]);
    if(key==='scout'&&await shown('.fc-close'))await tap('.fc-close');
   }
   else if(expect==='end')await tap('#end-turn');
   else if(expect==='actions'||expect==='crew')await tap('#hand-view-toggle');
   else if(expect==='eye')await tap('#threat-toggle');
   else if(expect==='cycle'){await tap('#cycle-side');await tap(face('sig_slipstream'));}
   else if(expect==='deploy'){await tap(reserve(key==='volt'?'S:volt':'S:zip'));await tap(available);}
   else if(key==='command'){await tap('#general-command');await tap(unit('S:ram'));}
   else if(key==='thaw'){await tap('#thaw-command');if(await step()==='thaw')await tap(unit('S:ram'));}
   else if(expect==='play'){
    await tap(face(({cast:'cmd_guard',charge:'sig_volt_capacitor',build:'build_relay_pylon'})[key]));
    await tap(unit(key==='build'?'S:ram':'S:zip'));
    if(key==='build')await tap(available);
   }else if(['forward','angle'].includes(key)){
    await tap(unit(key==='angle'?'S:ram':'S:zip'));
    await tap(key==='angle'?hex({q:-1,r:0}):available);
   }else if(key==='engage'){await tap('[data-basic="jab"]');await tap(unit('N:ram'));}
   else throw Error('Missing input '+key);
   await page.waitForFunction(id=>{const pane=document.querySelector('#ferry-lesson');return pane.hidden||pane.dataset.step!==id;},key);
   await page.waitForTimeout(170);
  }
  await page.waitForSelector('#ferry-lesson',{state:'hidden'});
  await shot('independent');
 }
 async function begin(){
  if(n!==4)await guide();
  else{
  await page.waitForSelector('#ferry-lesson[data-step="prove"]:not([hidden])');
  await shot('brief');
  await tap('#lesson-next');
  await page.waitForSelector('#ferry-lesson',{state:'hidden'});
  }
  await page.evaluate(()=>{
   window.trainingViolations=[];
   const check=()=>{
    if(document.querySelector('#hand [data-card^="N:"],#hand [data-deploy-pick^="N:"]'))window.trainingViolations.push('rival card');
    for(const el of document.querySelectorAll('#ferry-lesson:not([hidden]),#coach:not([hidden])')){
     if(el.getClientRects().length)window.trainingViolations.push(el.id);
    }
   };
   check(); window.trainingObserver=new MutationObserver(check);
   window.trainingObserver.observe(document.body,{attributes:true,attributeFilter:['hidden','data-card','data-deploy-pick'],childList:true,subtree:true});
  });
  await shot('opening');
  const data=await read();
  if(n===4){assert.equal(data.events.length,1);assert.equal(data.events[0].type,'next');}
  return data.seed;
 }
 async function doOrder(s,a){
  const before=(await read()).events.length;
  const changed=async()=>(await read())?.events.length!==before;
  if(a.type==='end')await tap('#end-turn');
  else if(a.type==='deploy'){
   await hand(reserve(a.unitId));
   await tap(reserve(a.unitId));
   await tap(hex(a.hex));
  }else if(a.type==='basic'){
   await tap(unit(a.actorId));
   if(a.action==='jab'){await tap('[data-basic="jab"]');await tap(unit(a.targetId));}
   else await tap(hex(a.path.at(-1)));
  }else if(a.type==='play'||a.type==='cycle'){
   await hand(card(a.cardId));
   if(a.type==='cycle')await tap('#cycle-side');
   await tap(card(a.cardId));
   if(a.type==='play'){
    const def=E.matchCardDefinition(s,a.cardId);
    if(def.actor==='anyFriendly')await tap(unit(a.actorId));
    if(!await changed()){
     if(a.path||a.hex)await tap(hex(a.hex||a.path.at(-1)));
     else await tap(unit(a.targetId||a.actorId));
    }
   }
  }else if(a.type==='general'){
   await tap('#general-command');await tap(unit(a.targetId));
  }else if(a.type==='thaw'){
   await tap('#thaw-command');if(!await changed())await tap(unit(a.targetId));
  }else throw Error('Unsupported UI order '+JSON.stringify(a));
  await page.waitForFunction(({count,n})=>{
   const run=JSON.parse(localStorage.getItem('relay.school.1:guest:')).runs[n]?.data;
   return run?.events.length>count||document.querySelector('#tutorial-done');
  },{count:before,n});
 }
 async function resume(){
  const seed=await begin();
  const s=createTraining(4,seed).s;
  const a={type:'deploy',unitId:'S:zip',hex:{q:-1,r:3}};
  await doOrder(s,a);
  await shot('deployed');
  await tap('#undo');
  assert.equal((await read()).events.length,1);
  await doOrder(s,a);
  await doOrder(E.apply(s,a),{type:'end'});
  await page.waitForSelector('#end-turn:not([disabled])',{timeout:45000});
  const snapshot=await read();
  assert.ok(snapshot.events.length>=5);
  await tap('#menu');await shot('pause');
  await tap('#return-tutorial');
  await tap('#menu');await tap('#exit-tutorial');
  assert.deepEqual(await read(),snapshot);
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('#continue-tutorial',{timeout:35000});
  await shot('restore');
  await tap('#continue-tutorial');
  await page.waitForSelector(unit('S:zip'));
  assert.deepEqual(await read(),snapshot);
  assert.equal(await shown('#ferry-lesson'),false);
  await shot('resumed');
  await tap('#menu');await tap('#restart-tutorial');
  await page.waitForSelector('#ferry-lesson[data-step="prove"]:not([hidden])');
  assert.equal((await read()).events.length,0);
  assert.ok(await shown(reserve('S:zip')));
  await tap('#lesson-next');await tap('#menu');await tap('.rp-preferences');await shot('preferences');await tap('#training-concede');
  await tap('#confirm-concede');
  await page.waitForSelector('#retry-training');
  await tap('#tutorial-done');
  await page.waitForSelector('.art-settings summary');
  assert.deepEqual(errors,[]);
  console.log('Resume, Undo, restart, concede, continue passed',seed);
 }
 async function battle(goal){
  const seed=await begin(),pick=createBot();
  console.log('Started',goal,seed);
  let actions=0,aiTurns=0,aiOrders=0;
  const guided=(await read()).events.length;
  const initial=createTraining(n,seed);
  for(;actions<200;actions++){
   await page.waitForSelector('#end-turn:not([disabled]),#tutorial-done',{timeout:45000});
   if(await shown(result))break;
   const data=await read();
   assert.equal(data.seed,seed);
   const run=data.events.reduce((q,ev)=>q.step?advance(q.s,q.step,ev):{s:E.apply(q.s,ev),step:null},initial);
   assert.equal(run.step,null);
   const s=run.s;
   assert.equal(s.activeTeam,'S');
   const a=goal==='loss'?{type:'end'}:pick({...s,difficulty:'hard'});
   console.log(s.globalTurn,E.general(s,'S').health,E.general(s,'N').health,JSON.stringify(a));
   aiOrders=data.events.length-actions-guided;
   if(a.type==='end')aiTurns++;
   if(aiTurns===2&&a.type==='end')await shot('combat');
   await doOrder(s,a);
  }
  await page.waitForSelector(result);
  await shot(goal);
  const text=await page.locator('.reward-title').first().innerText();
  console.log('Finished',goal,text,{actions,aiTurns,aiOrders});
  assert.ok(aiOrders>0&&aiTurns>0);
  assert.equal(await read(),null);
  assert.deepEqual(await page.evaluate(()=>{window.trainingObserver.disconnect();return [...new Set(window.trainingViolations)];}),[]);
  assert.deepEqual(errors,[]);
  if(goal==='loss'){
   assert.match(text,/defeat/i);
   for(const sel of ['#retry-training','#review-training','#tutorial-done'])assert.ok(await shown(sel));
   await tap('#retry-training');
   await page.waitForSelector('#ferry-lesson[data-step="prove"]:not([hidden])');
  }else{
   assert.match(text,n===4?/training complete/i:/victory/i);
   assert.ok(await page.evaluate(n=>JSON.parse(localStorage.getItem('relay.school.1:guest:')).seen.includes('battle:'+n),n));
   if(n!==4){await tap('#next-training');await page.waitForSelector('#ferry-lesson[data-step="'+(n===2?'scout':'prove')+'"]:not([hidden])');return;}
   await tap('#review-training');
   await tap('[data-training="4"]');
   await page.waitForSelector('#ferry-lesson[data-step="prove"]:not([hidden])');
  }
 }
 try{
  await enter();
  if(n!==4)await battle('win');
  else if(mode==='resume')await resume();
  else{
   if(mode!=='win')await battle('loss');
   if(mode!=='loss')await battle('win');
  }
 }catch(error){
  await shot('failure').catch(()=>{});
  console.error('Page errors',errors,'last actions',await read().then(d=>d?.events.slice(-4)).catch(()=>null));
  throw error;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
