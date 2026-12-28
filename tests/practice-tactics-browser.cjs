// Offline phone interaction using only the checked-out static files.
process.env.RELAY_TEST_LOCAL_ROUTE='1';
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:4173/';
const shots=process.env.RELAY_TACTICS_SHOTS;
async function main(){
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',offline:true,viewport:{width:390,height:844},
   isMobile:true,hasTouch:true,timezoneId:'UTC',reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
  p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().match(/^(blob|data):/))errors.push('external request')});
  const tap=async(...selectors)=>{for(const s of selectors)await p.locator(s).first().tap()};
  const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'.png'})};
  const data=()=>p.evaluate(()=>Object.fromEntries(['relay.match.v7','relay.recovery.relay.match.v7','relay.record.v1','relay.crew.v1','relay.practice-bot-record.v1'].map(k=>[k,localStorage.getItem(k)])));
  const board=async()=>{await p.locator('#modal-root .modal').waitFor({state:'detached'});await p.locator('#battle-entry').waitFor({state:'detached'});await p.locator('#menu').waitFor()};
  const unit=id=>'[id="unit-'+id+'"] .unit-hit';
  const card=id=>'#hand [data-design="'+id+'"]';
  await p.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.evaluate(e=>e.click()));
  try{
   await p.goto(origin);
   await tap('#first-tutorial-skip','#battle','#play-practice');
   await shot('setup');
   await tap('#daily-tactic','#practice-back','#start-match');
   await board();
   await tap('#menu','#main-menu');
   const original=await data();
   assert(original['relay.match.v7']);
   // The ferry lobby keeps Custom inside More when a saved match occupies Battle.
   await tap('#home-more','#quick-play','#daily-tactic');
   await shot('intro');
   await tap('#solve-tactic');
   await board();
   await shot('board');
   await tap('#end-turn','#retry-tactic','#menu','#modal-root summary','#resume-tactic');
   await tap(card('sig_vesper_seed'),unit('N:spark'),card('sig_leech_drain'),unit('N:spark'));
   await p.locator('#retry-tactic').waitFor();
   assert.match(await p.locator('#modal-root h2').innerText(),/puzzle solved/i);
   await shot('solved');
   await tap('#retry-tactic','#menu','#practice-back');
   assert.deepEqual(await data(),original);
   console.log('Puzzle solved, pause, hint, retry and existing save passed');
   await tap('[data-choice-group="first-select"][data-val="N"]','#custom-rival');
   await shot('editor');
   await p.selectOption('#rival-faction','robots');
   const second=await p.inputValue('#rival-characters-1');
   assert(await p.locator('#rival-characters-0 option[value="'+second+'"]').isDisabled());
   const before=await p.locator('[data-slot="commonCards"]').count();
   await p.selectOption('#rival-characters-0','ram');
   assert.equal(await p.locator('[data-slot="commonCards"]').count(),before+1);
   const spell=await p.locator('#rival-commonCards-0 option:enabled').last().getAttribute('value');
   await p.selectOption('#rival-commonCards-0',spell);
   await p.locator('#practice-rival').scrollIntoViewIfNeeded();
   await shot('spells');
   await tap('#practice-rival');
   await board();
   await p.locator('#end-turn:enabled').waitFor({timeout:30000});
   await shot('rival');
   await tap('#menu','#resume-rival','#menu','#concede','#confirm-concede','#practice-retry');
   await board();
   await tap('#menu','#practice-back');
   assert.equal(await p.inputValue('#rival-characters-0'),'ram');
   assert.equal(await p.inputValue('#rival-commonCards-0'),spell);
   assert.deepEqual(await data(),original);
   await tap('#practice-back','[data-choice-group="objective-select"][data-val="heist"]','#custom-rival');
   assert.equal(await p.locator('[data-slot="characters"]').count(),3);
   await p.setViewportSize({width:320,height:568});
   await shot('small');
   assert(await p.locator('#modal-root .inner-paper-scroll').evaluate(e=>
    e.scrollWidth<=e.clientWidth+1&&e.scrollHeight>e.clientHeight&&e.getBoundingClientRect().bottom<innerHeight));
   await tap('#practice-rival');await board();
   await p.locator('#end-turn:enabled').waitFor({timeout:30000});
   await p.reload();
   await p.locator('#battle').waitFor();
   await tap('#battle');
   await p.locator('#end-turn:enabled').waitFor();
   await board();
   assert.deepEqual(await data(),original);
   assert.deepEqual(errors,[]);
   console.log('Custom rival, first turn, bot, concede, retry, edit, Heist, pagehide and resume passed');
  }catch(error){await shot('failure');throw error}
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
