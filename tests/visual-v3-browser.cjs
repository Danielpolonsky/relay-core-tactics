// Exact-source visual comparisons and real UI checks; no production or source data is written.
// node tests/visual-v3-browser.cjs --label=after [--baseline] [--source=../RELAY-claude-v1/dist]
// --baseline records home/match bounds without applying the new design's assertions to old versions.
// --offline checks the generated standalone; --sizes=390x844 limits a review pass.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const option=(name,fallback)=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)||fallback;
const source=path.resolve(option('source',path.join(__dirname,'../dist'))),label=option('label','after');
assert.match(label,/^[a-z0-9-]+$/i,'Use a simple screenshot label');
const baseline=process.argv.includes('--baseline'),offline=process.argv.includes('--offline');
const motionCheck=process.argv.includes('--motion-check');
const output=path.resolve(option('output',path.join(__dirname,'../docs/screenshots/visual-v3')));
const sizes=option('sizes','320x568,390x844,768x1024,1365x950').split(',').map(s=>s.split('x').map(Number));
const origin='http://127.0.0.1:4175',url=offline?pathToFileURL(path.join(__dirname,'../release/RELAY.html')).href:origin+'/';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const intersects=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
fs.mkdirSync(output,{recursive:true});
(async()=>{
 const E=await import(pathToFileURL(path.join(source,'engine.js')).href);
 E.configure(JSON.parse(fs.readFileSync(path.join(source,'content.json'),'utf8')));
 const deck=E.C.assaultPresets.find(d=>d.id==='assault_circuit_foundry');
 function fixture(){
  let s=E.createMatch({objective:'assault',mode:'local',south:deck,north:deck,seed:314159});
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;
  for(const [id,q,r] of [['S:architect',0,0],['S:volt',-2,2],['S:ram',0,2],['S:sentinel',-1,2],['N:ram',1,-1]])s.units[id].position={q,r};
  const p=s.players.S,card=[...p.hand,...p.drawPile].find(id=>s.cardInstances[id].definitionId==='build_relay_pylon');
  assert.ok(card,'Representative foundry deck contains its Pylon');
  p.hand=p.hand.filter(id=>id!==card);p.drawPile=p.drawPile.filter(id=>id!==card);p.hand.push(card);
  s=E.apply(s,{type:'play',cardId:card,actorId:'S:architect',hex:{q:1,r:0}});
  s.deploymentMode='paid';
  for(const u of E.units(s).filter(u=>!u.isGeneral)){u.deployments=1;u.deployAvailableOwnerTurn=0;u.respawnAtOwnerTurn=null;}
  for(const team of ['S','N'])Object.assign(s.units[team+':sentinel'],{position:null,health:0,deployments:0});
  while(s.players.S.hand.length<5)s.players.S.hand.push(s.players.S.drawPile.shift());
  s.players.S.energy=6;s.history=[];s.events=[];E.invariants(s);return s;
 }
 const state=fixture(),report={label,source,offline,baseline,fixture:{seed:314159,contentHash:state.contentHash,hand:state.players.S.hand.map(id=>state.cardInstances[id].definitionId)},screens:[],failures:[]};
 const errors=[],browser=await playwright.chromium.launch(browserLaunchOptions());
 try{for(const [width,height]of sizes){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,serviceWorkers:'block',offline});
  if(!offline)await ctx.route(origin+'/**',async route=>{
   const request=route.request(),pathname=new URL(request.url()).pathname;
   if(request.method()!=='GET'||pathname.startsWith('/api/')||pathname.startsWith('/.netlify/functions/'))return route.abort('blockedbyclient');
   let filename;try{filename=path.resolve(source,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname));}catch{return route.abort('blockedbyclient');}
   if(!filename.startsWith(source+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile())return route.fulfill({status:404,body:'Not found'});
   return route.fulfill({status:200,contentType:types[path.extname(filename)]||'application/octet-stream',body:fs.readFileSync(filename)});
  });
  await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true,installHint:false}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},state);
  const page=await ctx.newPage(),requests=[];page.on('pageerror',e=>errors.push(e.stack));page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url());});
  await page.goto(url);await page.locator('.modal.home').waitFor();await page.evaluate(()=>document.fonts.ready);
  function check(condition,message){if(!condition)report.failures.push({width,height,message});}
  async function shot(screen){
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const bounds=await page.evaluate(()=>({pageWidth:document.documentElement.scrollWidth,viewport:innerWidth,modal:[...document.querySelectorAll('.modal')].map(el=>({className:el.className,rect:el.getBoundingClientRect().toJSON(),clientWidth:el.clientWidth,scrollWidth:el.scrollWidth})),controls:[...document.querySelectorAll('#end-turn,#confirm,#cancel,#cycle,.close-modal')].filter(el=>el.getClientRects().length&&!el.closest('[hidden]')).map(el=>({id:el.id||el.className,rect:el.getBoundingClientRect().toJSON()}))}));
   if(!baseline){
    check(bounds.pageWidth<=width+1,screen+': no horizontal page overflow');
    for(const m of bounds.modal){check(m.scrollWidth<=m.clientWidth+2,screen+': modal content fits horizontally');check(m.rect.x>=-1&&m.rect.right<=width+1&&m.rect.y>=-1&&m.rect.bottom<=height+1,screen+': modal fits viewport');}
    for(const control of bounds.controls.filter(c=>c.id.includes('close-modal')))check(control.rect.x>=0&&control.rect.y>=0&&control.rect.right<=width+1&&control.rect.bottom<=height+1,screen+': close button reachable');
    if(['match','selected-card','confirm'].includes(screen)){
     const end=await page.locator('#end-turn').boundingBox();check(end.y>=0&&end.y+end.height<=height+1,screen+': End turn reachable');
     check(!intersects(end,await page.locator('#energy').boundingBox()),screen+': energy and End turn remain separate');
     for(const selector of ['#confirm','#cancel','#cycle'])if(await page.locator(selector).isVisible()){
      const r=await page.locator(selector).boundingBox();check(r.y>=0&&r.y+r.height<=height+1,screen+': '+selector+' reachable');
     }
     if(width<700){const b=await page.locator('#board').boundingBox();check(b.x>=-1&&b.x+b.width<=width+1&&b.y>=-1&&b.y+b.height<=height+1,screen+': board fits phone');}
     const cards=await page.locator('#hand .command-card').count();check(cards===5,screen+': five-card hand');
    }
   }
   const name=`${label}-${screen}-${width}x${height}${offline?'-offline':''}.png`;
   await page.screenshot({path:path.join(output,name)});report.screens.push({screen,width,height,file:name,...bounds});console.log(name);
  }
  const close=async()=>{await page.locator('.modal [data-close]').first().click();};
  const saved=()=>page.evaluate(()=>localStorage.getItem('relay.match.v7'));
  async function hold(selector){const before=await saved(),el=page.locator(selector).first();await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();try{await page.locator('.modal').waitFor({timeout:3000});}finally{await page.mouse.up();}assert.equal(await saved(),before,'Inspection preserves the exact match save');}
  await shot('home');await page.locator('#resume').click();await shot('match');
  if(baseline){await ctx.close();continue;}
  if(motionCheck){
   const move=E.legalActions(state).find(a=>a.type==='basic'&&a.action==='step'&&a.actorId==='S:architect'&&a.path?.length===1);assert.ok(move,'One-hex legal animation fixture');
   async function setMotion(value){await page.locator('#menu').click();await page.locator('#setting-motion').setChecked(value);await page.locator('#return-game').click();}
   async function moveThroughControls(){await page.locator('[id="unit-S:architect"] .unit-hit').click();const hex=move.path.at(-1);await page.locator(`[data-hex="${hex.q},${hex.r}"]`).click();await page.locator('#confirm').click();}
   await setMotion(true);await moveThroughControls();
   const moving=await page.evaluate(()=>{const el=document.getElementById('unit-S:architect'),a=el.getAnimations().find(a=>a.effect?.getTiming().iterations!==Infinity);if(!a)return null;a.pause();a.currentTime=a.effect.getTiming().duration/2;return {time:a.currentTime,duration:a.effect.getTiming().duration,frames:a.effect.getKeyframes().length};});
   assert.ok(moving&&moving.frames>=3,'Real movement includes its lifted midpoint');await shot('motion-midstep');
   await page.evaluate(()=>{for(const a of document.getElementById('unit-S:architect').getAnimations())if(a.playState==='paused')a.finish();});
   await page.waitForTimeout(400);assert.deepEqual(JSON.parse(await saved()).state,E.apply(state,move),'Animation preserves real engine movement/payment');await shot('motion-landing');
   await page.locator('#undo').click();await setMotion(false);await moveThroughControls();
   assert.equal(await page.evaluate(()=>document.body.classList.contains('reduced-motion')),true,'Saved motion preference applies');
   assert.equal(await page.evaluate(()=>document.getElementById('unit-S:architect').getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).length),0,'Disabled motion skips movement animation');
   assert.deepEqual(JSON.parse(await saved()).state,E.apply(state,move),'Disabled motion uses the same engine command');await shot('motion-disabled');
   if(offline)assert.deepEqual(requests,[],'Standalone makes no HTTP requests');await ctx.close();continue;
  }
  const unchanged=await saved();
  await page.locator('#hand .command-card').first().click();await shot('selected-card');await page.locator('#cancel').click();
  const move=E.legalActions(state).find(a=>a.type==='basic'&&a.action==='step'&&a.actorId==='S:architect'&&a.path?.length);
  assert.ok(move,'Representative crew has a legal move');await page.locator('[id="unit-S:architect"] .unit-hit').click();const hex=move.path.at(-1);await page.locator(`[data-hex="${hex.q},${hex.r}"]`).click();assert.ok(await page.locator('#confirm').isVisible());await shot('confirm');await page.locator('#cancel').click();
  await page.locator('.return-summary').click();await shot('reserves');await close();
  await hold('[id="unit-S:architect"] .unit-hit');await shot('crew-info');
  if(await page.locator('[data-crew-page="1"]').count()){await page.locator('[data-crew-page="1"]').click();await shot('crew-stats');await page.locator('[data-crew-page="2"]').click();await shot('crew-about');}
  await close();await hold(`[id="unit-${E.general(state,'S').id}"] .unit-hit`);await shot('general-info');await close();
  const building=E.structures(state,'S')[0];await hold(`[id="building-${building.id}"] .building-hit`);await shot('building-info');await close();
  await hold('#hand .command-card');await shot('card-info');await close();
  await page.locator('#menu').click();await shot('pause');await page.locator('#rules-menu').click();await shot('help');
  for(const tab of ['board','factions','keywords']){await page.locator(`[data-help-tab="${tab}"]`).click();await shot('help-'+tab);}
  const keyword=page.locator('.modal [data-kw]').first();if(await keyword.count()){
   const style=await keyword.evaluate(el=>{const s=getComputedStyle(el);return {weight:parseFloat(s.fontWeight),border:s.borderBottomStyle,textDecoration:s.textDecorationLine};});check(style.weight>=600&&style.border!=='dotted'&&style.textDecoration==='none','Keyword links remain bold without dotted underlines');
   await keyword.click();await page.locator('#kw-pop:not([hidden])').waitFor();await shot('keyword');await page.locator('#kw-close').click();
  }
  await close();assert.equal(await saved(),unchanged,'Visual inspection/navigation preserve the exact match save');
  await page.locator('#menu').click();await page.locator('#main-menu').click();await page.locator('[data-home-tab="factions"]').click();await shot('factions');
  await page.locator('[data-open-faction="frost"]').click();await shot('faction-crew');await page.locator('[data-unit-info="permafrost"]').click();await shot('faction-info');await page.locator('#back-factions').click();
  await page.locator('[data-home-tab="decks"]').click();await shot('decks');await page.locator('[data-copy-deck="assault_circuit_foundry"]').click();await shot('deck-builder');await close();
  await page.locator('[data-home-tab="battle"]').click();await page.locator('#quick-play').click();await shot('custom-match');await close();
  await page.locator('#resume').click();await page.locator('#menu').click();await page.locator('#concede').click();await page.locator('.modal.result').waitFor();await shot('result');
  if(offline)assert.deepEqual(requests,[],'Standalone makes no HTTP requests');
  await ctx.close();
 }}finally{await browser.close();fs.writeFileSync(path.join(output,`${label}${offline?'-offline':''}-report.json`),JSON.stringify({...report,errors},null,2)+'\n');}
 assert.deepEqual(errors,[],'No browser page errors');assert.deepEqual(report.failures,[],'Visual geometry checks pass');console.log(`${label}: ${report.screens.length} captures; no page errors${baseline?'; historical geometry recorded only':' or geometry failures'}.`);
})().catch(error=>{console.error(error);process.exit(1);});
