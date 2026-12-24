// All four actual printed General abilities through the production battle UI.
// Fixture antecedents are generated entirely with real legal engine commands;
// no account balance, reward, troop state, energy, or ability outcome is injected.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const dist=path.resolve(__dirname,'../dist'),origin='https://relay-fixture.test',out=process.env.RELAY_AUTH_QA_OUT||path.join(__dirname,'../artifacts/audit36-general');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
(async()=>{
 const E=await import('../dist/engine.js'),C=JSON.parse(fs.readFileSync(path.join(dist,'content.json')));E.configure(C);
 const proof=[],errors=[],failed=[];
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [f,w,h] of [['robots',390,844],['aliens',320,568],['squirrels',390,844],['frost',320,568]]){
  const south=C.assaultPresets.find(x=>x.faction===f),initial=E.createMatch({objective:'assault',south,mode:'local',firstTeam:'S'});let state=initial;const antecedents=[];
  const apply=a=>{antecedents.push(a);state=E.apply(state,a);E.invariants(state)};
  for(let i=0;i<12&&!E.legalActions(state,{mode:'general'}).length;i++){
   apply({type:'end'});
   while(state.players.N.energy){const g=E.general(state,'S'),a=E.legalActions(state,{mode:'step'}).filter(a=>a.path?.length&&!E.units(state).find(u=>u.id===a.actorId)?.isGeneral).sort((a,b)=>E.dist(a.path.at(-1),g.position)-E.dist(b.path.at(-1),g.position))[0];if(!a)break;apply(a);}
   apply({type:'end'});
  }
  const ability=E.CH[E.general(state,'S').characterId].ability,action=E.legalActions(state,{mode:'general'})[0];assert(action?.targetId,f);
  const expected=E.apply(state,action);E.invariants(expected);assert.equal(expected.players.S.energy,state.players.S.energy-ability.energy);
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.addInitScript(save=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));if(!localStorage.getItem('relay.match.v7'))localStorage.setItem('relay.match.v7',JSON.stringify(save));},{version:1,state,initial,log:[]});
  const p=await ctx.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure()?.errorText?.includes('ERR_ABORTED'))failed.push(r.url())});
  await p.route(origin+'/**',async route=>{const u=new URL(route.request().url());if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/.netlify/'))return route.fulfill({status:401,body:'Not required for local practice'});const file=path.resolve(dist,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));try{assert(file.startsWith(dist+path.sep));return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)})}catch{failed.push(u.pathname);return route.fulfill({status:404,body:'Not found'});}});
  await p.goto(origin+'/');await p.waitForSelector('#battle');const resume=p.locator('#resume');await resume.waitFor({state:'attached'});if(!await resume.isVisible())await p.locator('.art-settings summary').click();await resume.click();await p.waitForSelector('#battle-entry',{state:'hidden'});await p.waitForSelector('#general-command');
  const cmd=p.locator('#general-command');assert(await cmd.isEnabled(),f);const label=await cmd.getAttribute('aria-label');assert(label?.includes(ability.name)&&label.includes(String(ability.energy)),label);
  await cmd.tap();const target=p.locator('[id="unit-'+action.targetId+'"] .unit-hit');await target.tap();
  const confirm=p.locator('#confirm');await confirm.waitFor({state:'visible'});assert(await confirm.isEnabled());await p.screenshot({path:path.join(out,f+'-paid-preview.png')});await confirm.tap();
  const actual=await p.waitForFunction(({id,turn})=>{const z=JSON.parse(localStorage.getItem('relay.match.v7')||'null')?.state;return z?.units[id]?.generalAbilityTurn===turn?z:null;},{id:action.actorId,turn:state.globalTurn}).then(h=>h.jsonValue());
  assert.equal(actual.players.S.energy,expected.players.S.energy);assert.equal(actual.units[action.actorId].generalAbilityTurn,expected.units[action.actorId].generalAbilityTurn);assert.deepEqual(actual.units[action.targetId],expected.units[action.targetId]);assert.deepEqual(actual.players.S.hand,state.players.S.hand);
  await p.screenshot({path:path.join(out,f+'-paid-result.png')});proof.push({faction:f,viewport:[w,h],antecedents,action,label,energyBefore:state.players.S.energy,energyAfter:actual.players.S.energy,actualTarget:actual.units[action.targetId]});await ctx.close();
  console.log('PASS true paid '+f+' '+ability.name+' '+state.players.S.energy+' -> '+actual.players.S.energy);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({proof,errors,failed},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
