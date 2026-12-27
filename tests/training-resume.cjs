// Local browser only. Each test uses an isolated context. The only storage
// fixture is a previous version's legal, unfinished tutorial and settings.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const base='http://127.0.0.1:4173/',direct=base+'?entry=tutorial';
const storage='relay.school.1:guest:',legacyKey='relay.tutorial.v2',visit='relay.first-visit-tutorial.v1';
const sizes={1:[320,568],2:[375,812],3:[430,932],legacy:[360,640],skip:[400,852]};
const first={1:'objective',2:'reserve',3:'scout'};
const resumeSelector='#continue-tutorial',home='.art-settings summary',panel='#ferry-lesson';
const inspect='.painted-inspector',toggle='#hand-view-toggle',hand='#hand [data-card]',crew='[data-deploy-pick="S:volt"]';
const tapUnit=id=>'[id="unit-'+id+'"] .unit-hit',kiro='[data-deploy-pick="S:zip"]';
const options={waitUntil:'domcontentloaded',timeout:80000};

async function fixture(){
 const E=await import('../dist/engine.js'),T=await import('../dist/tutorial.js');
 E.configureClient(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 const initial=T.makeTrack('core'),state=T.applyTutorial(initial,'deploy',T.tutorialCommand(initial,'deploy'));
 return JSON.stringify({version:5,track:'core',step:1,waiting:false,initial,state,log:[]});
}
async function check(browser,which){
 const [width,height]=sizes[which],n=Number(which);
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(17000);
 const log=(...xs)=>console.log(which,width,height,...xs);
 const snap=id=>p.screenshot({path:path.join(artifacts,'training-resume-'+which+'-'+id+'.png')});
 const tap=async selector=>{await p.locator(selector).first().tap();await p.waitForTimeout(150);};
 const hold=async selector=>{
  const loc=p.locator(selector).first();await loc.waitFor();
  const b=await loc.boundingBox();
  await p.mouse.move(b.x+b.width/2,b.y+b.height/2);
  await p.mouse.down();await p.waitForTimeout(720);await p.mouse.up();await p.waitForTimeout(200);
 };
 const wait=step=>p.waitForSelector(panel+'[data-step="'+step+'"]:not([hidden])');
 const local=key=>p.evaluate(key=>localStorage.getItem(key),key);
 const read=async()=>JSON.parse(await local(storage));
 const run=async()=>(await read()).runs[n].data;
 const help=async i=>{await tap(home);await tap('#learn');await tap('[data-training="'+i+'"]');};
 const next=async key=>{await tap('#lesson-next');await wait(key);};
 const pause=async()=>{await tap('#lesson-pause');await p.waitForSelector('#exit-tutorial');};
 const restore=async(key,viaHome,inspector=false)=>{
  await wait(key);
  const saved=await run();
  if(inspector)await p.waitForSelector(inspect);
  const threat=await p.locator('#threat-toggle').getAttribute('aria-pressed');
  if(viaHome){
   await pause();await tap('#exit-tutorial');await p.waitForSelector(home);
   assert.deepEqual(await run(),saved);
   await help(n);
  }else await p.reload(options);
  await p.waitForSelector(resumeSelector,{timeout:45000});
  await tap(resumeSelector);
  await wait(key);
  if(inspector)await p.waitForSelector(inspect);
  await snap(key+(viaHome?'-home':'-reload'));
  assert.deepEqual(await run(),saved);
  const now=await p.locator('#threat-toggle').getAttribute('aria-pressed');
  if(threat!==now)errors.push('Enemy reach changed at '+key+' from '+threat+' to '+now);
  log(viaHome?'home restore':'reload restore',key,saved.handView,inspector?'inspecting':'',threat,now);
 };
 try{
  const old=which==='legacy'?await fixture():null;
  if(old)await p.addInitScript(({legacyKey,old,visit})=>{
   if(!localStorage.getItem(legacyKey)){
    localStorage.setItem(legacyKey,old);
    localStorage.setItem(visit,'tutorial');
    localStorage.setItem('relay.settings.v1',JSON.stringify({coach:4,motion:false}));
   }
  },{legacyKey,old,visit});
  if(!n){
   await p.goto(base,options);
   if(!old){
    await p.waitForSelector('#first-tutorial-skip',{timeout:45000});await snap('invitation');
    await tap('#first-tutorial-skip');
    await p.waitForSelector(home);
    assert.equal(await local(visit),'skip');
    assert.ok((await read()).seen.includes('skip:invitation'));
   }
   await p.waitForSelector(home,{timeout:45000});
   await p.reload(options);
   await p.waitForSelector(home,{timeout:45000});
   assert.equal(await p.locator('.welcome-portal-sheet').isVisible(),false);
   if(old)assert.equal(await local(legacyKey),old);
   await snap('returning');await help(1);await wait('objective');
   if(old)assert.equal(await local(legacyKey),old);
   log('returning home, manual replay, prior state preserved');
  }else{
   await p.goto(direct,options);
   await p.waitForSelector(panel+':not([hidden])',{timeout:45000});
   if(n!==1){await pause();await tap('#exit-tutorial');await help(n);}
   await wait(first[n]);
   if(n===1){
    await next('protect');await next('kiro');await hold(tapUnit('S:zip'));
    await restore('health',true,true);await next('range');
    await restore('range',false,true);await next('passive');await next('energy');await next('approach');
    await tap(tapUnit('S:zip'));await tap('[data-hex].available');await next('strike');
    await restore('strike',true);
    assert.ok(await p.locator('[data-basic="jab"]').isEnabled(),'Kiro should still be selected');
    await tap('[data-basic="jab"]');await tap(tapUnit('N:matriarch'));await wait('spent');
   }
   if(n===2){
    await hold(kiro);await restore('crewCost',true,true);
    await next('crewStats');await next('crewLives');await next('deploy');
    await tap(kiro);await tap('[data-hex].available');await wait('pass');
    await tap('#end-turn');await wait('actions');await tap(toggle);await wait('formation');
    await tap(toggle);await p.waitForSelector(crew);await restore('formation',false);
    await p.waitForSelector(crew);await tap(toggle);await p.waitForSelector(hand);
    await hold('#hand [data-design="cmd_guard"]');await restore('shared',false,true);
    await next('caster');await next('cast');
    await tap('#hand [data-design="cmd_guard"]');await tap(tapUnit('S:zip'));await wait('forward');
    await restore('forward',true);await tap('[data-basic="step"]');await tap('[data-hex].available');
    await restore('engage',false);await tap('[data-basic="jab"]');await tap(tapUnit('N:ram'));await wait('personal');
   }
   if(n===3){
    await hold(kiro);if(await p.locator('.fc-close').first().isVisible())await tap('.fc-close');
    await wait('recruit');await tap(kiro);await tap('[data-hex].available');await wait('opening');
    await tap('#end-turn');await wait('enemy');await hold(tapUnit('N:sleet'));
    await restore('frost',true,true);await next('reach');
    await tap('#threat-toggle');await restore('threats',false);
    await next('command');await restore('command',false);
    await tap('#general-command');await tap(tapUnit('S:ram'));await wait('power');
   }
   await pause();await tap('#restart-tutorial');await wait(first[n]);
   assert.equal((await run()).events.length,0);
   await pause();await tap('.rp-preferences');await tap('#skip-training');
   await p.waitForSelector(home);
   assert.ok((await read()).seen.includes('skip:'+n));
   assert.equal(await local(visit),'skip');
   await help(n);await tap(resumeSelector);await wait(first[n]);
   log('restart, skip and replay passed');
  }
  assert.deepEqual(errors,[]);
 }catch(e){
  console.error('FAIL',which,errors,await p.locator(panel).getAttribute('data-step',{timeout:1500}).catch(()=>null),e.message.slice(0,500));
  await snap('failure').catch(()=>{});throw e;
 }finally{await ctx.close();}
}
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{
  for(const which of (process.argv.length>2?process.argv.slice(2):Object.keys(sizes))){
   try{await check(browser,which);}catch{process.exitCode=1;}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
