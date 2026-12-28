// Opens every kind of battle result in the real game, from local fixtures only.
// The page is fully routed: files come from dist, anything else is refused.
// `__qa` is appended to the served copy of app.js, never to the shipped file.
const fs=require('node:fs'),path=require('node:path')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const origin='http://127.0.0.1:4173/'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'}
// Each case starts from a clean slate, so one page can show them all in turn.
const put=`tutorial=null;starterTrial=null;onlineEnabled=canonicalActive=false;canonicalView=onlineView=null;$('#ferry-guide [data-fg-close]')?.click();state=structuredClone(m.state);initial=structuredClone(m.initial);log=[];replay=null;scene=null;restored=true;clearSelection();drawTiles();closeModal();render();`
const online=`onlineEnabled=true;restored=false;`
const canonical=(kind,extra='')=>`${put}${online}canonicalActive=true;canonicalView={room:{id:'fixture',kind:'${kind}',you:'S',phase:'ended',players:{S:{name:'You'},N:{name:'Rival'}},${extra}},rewardPending:RP,reward:{receipt:RC}};onlineView=canonicalView.room;canonicalResult();`
// Arena results only open for a battle that owns the saved Arena slot.
const arena=id=>`const A=await import('./arena.js');m.state.arenaRun=m.initial.arenaRun={arenaId:A.ARENA_ID,stageId:A.ALL_OPPONENTS[0].id,runId:'${id}',deckId:'assault_circuit_engine'};localStorage.setItem(A.MATCH_KEY,JSON.stringify({version:1,state:m.state,initial:m.initial,log:[]}));window.RELAY_ARENA.resume()`
const cases={
 win:['win',put+'result()'],
 loss:['loss',put+'result()'],
 concede:['concede',put+'result()'],
 draw:['loss',put+`state.winner=null;state.resultReason='generalTurnCap';for(const t of ['S','N'])E.general(state,t).health=5;result()`],
 'turn-limit':['loss',put+`state.winner='S';state.resultReason='generalTurnCap';E.general(state,'S').health=8;result()`],
 local:['win',put+`state.mode=initial.mode='local';state.winner='S';result()`],
 'bot-loss':['loss',put+`state.botOpponentId=initial.botOpponentId=(await import('./bot-opponents.js')).BOT_OPPONENTS?.[0]?.id||'bot';result()`],
 'arena-win':['win',arena('fixture-win-1')],
 'arena-loss':['loss',arena('fixture-loss-1')],
 'trial-win':['win',put+`starterTrial={back:new URL('./campaign/',location.href)};starterTrialMenu()`],
 'trial-loss':['loss',put+`starterTrial={back:new URL('./campaign/',location.href)};starterTrialMenu()`],
 'friend-win':['win',put+online+`onlineView={id:'AAAABBBB',you:'S',phase:'ended',state};result()`],
 'friend-loss':['loss',put+online+`onlineView={id:'AAAABBBB',you:'S',phase:'ended',state};result()`],
 'ranked-loss':['loss',canonical('ranked').replace('RP','false').replace('RC',"{ranked:{trophiesBefore:64,trophiesAfter:52,change:-12},generalXP:{granted:0}}")],
 'ranked-win-no-chest':['win',canonical('ranked-ai').replace('RP','false').replace('RC',"{ranked:{trophiesBefore:52,trophiesAfter:70,change:18},chestId:null}")],
 'campaign-loss':['loss',canonical('campaign',"stageId:'stage-1'").replace('RP','false').replace('RC','{}')],
 'campaign-win':['win',canonical('campaign',"stageId:'stage-1'").replace('RP','false').replace('RC','{}')],
 pending:['win',canonical('ranked').replace('RP','true').replace('RC','null')],
 'lesson-win':['win',put+`restored=false;tutorial={n:1,step:null,events:[],initial};settleTutorial=()=>true;finishTutorial()`],
 'lesson-complete':['win',put+`restored=false;tutorial={n:4,step:null,events:[],initial};settleTutorial=()=>true;finishTutorial()`],
 'lesson-loss':['loss',put+`restored=false;tutorial={n:2,step:null,events:[],initial};settleTutorial=()=>true;finishTutorial()`],
}
const sizes={phone:[390,844],compact:[360,640],se:[320,568],tall:[430,932],landscape:[844,390],'landscape-se':[667,375],tablet:[820,1180],desktop:[1280,800]}
async function launch(){return playwright.chromium.launch(browserLaunchOptions())}
async function open(browser,{dist,size='phone',scale=2,motion=false,record=null}){
 const [width,height]=sizes[size],errors=[]
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:scale,isMobile:width<1000,hasTouch:width<1000,reducedMotion:motion?'no-preference':'reduce',serviceWorkers:'block'})
 await ctx.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.origin+'/'!==origin||/^\/(api|\.netlify)\//.test(url.pathname))return route.abort('blockedbyclient')
  const file=path.resolve(dist,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''))
  if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)){errors.push('missing '+url.pathname);return route.fulfill({status:404,body:''})}
  let body=fs.readFileSync(file)
  if(url.pathname==='/app.js')body=body.toString().replace('function settleTutorial(','var settleTutorial=settleTutorial0;function settleTutorial0(')+'\nwindow.__qa=(code,m)=>eval("(async()=>{"+code+"})()");'
  return route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body})
 })
 const page=await ctx.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(20000)
 if(record)await page.addInitScript(r=>{if(!localStorage.getItem('relay.record.v1'))localStorage.setItem('relay.record.v1',JSON.stringify(r))},record)
 await page.goto(origin)
 // Sideways phones are asked to turn upright before anything else opens.
 await page.waitForFunction(()=>window.__qa)
 if(width<1000&&width>height)await page.locator('#rotate-continue').click()
 await page.locator('#first-tutorial-skip').click()
 return {page,ctx,errors}
}
const noted=new WeakSet()
async function show(page,name,fixtures,keepGuide=false){
 const [key,code]=cases[name]
 await page.evaluate(([code,m])=>window.__qa(code,m),[code,fixtures[key]])
 await page.locator('#modal-root .modal').waitFor()
 // The one-time help note has its own check; close it here.
 if(!keepGuide&&!noted.has(page))await page.locator('#ferry-guide').waitFor({timeout:900}).then(async()=>{await page.locator('#ferry-guide [data-fg-close]').click();noted.add(page)},()=>{})
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForTimeout(250)
}
module.exports={launch,open,show,cases,sizes,origin}
