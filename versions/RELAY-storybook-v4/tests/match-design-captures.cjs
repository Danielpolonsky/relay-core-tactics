// Reproducible visual review of the same legal mid-match position before/after the UI pass.
// node tests/match-design-captures.cjs before|after [--offline]
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const phase=process.argv[2]||'after',offline=process.argv.includes('--offline'),heist=process.argv.includes('--heist');
assert.ok(['before','after'].includes(phase));
const url=offline?pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:process.env.RELAY_TEST_URL||'http://127.0.0.1:4173';
const destination=path.resolve(__dirname,'../docs/screenshots/match-redesign');fs.mkdirSync(destination,{recursive:true});
const sourceDirectory=process.env.RELAY_CAPTURE_SOURCE?path.resolve(process.env.RELAY_CAPTURE_SOURCE):path.resolve(__dirname,'../dist');
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/content.json'))));
 const deck=E.C.assaultPresets.find(d=>d.id==='assault_circuit_foundry');
 function fixture(){
  if(heist){const s=E.createMatch({objective:'heist',mode:'local',deploymentMode:'paid',seed:314159});s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;E.invariants(s);return s;}
  let s=E.createMatch({objective:'assault',mode:'local',south:deck,north:deck,seed:314159});
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;
  s.units['S:architect'].position={q:0,r:0};s.units['S:volt'].position={q:-2,r:2};s.units['S:ram'].position={q:0,r:2};s.units['S:sentinel'].position={q:-1,r:2};s.units['N:ram'].position={q:1,r:-1};
  const card=[...s.players.S.hand,...s.players.S.drawPile].find(id=>s.cardInstances[id].definitionId==='build_relay_pylon');
  s.players.S.hand=s.players.S.hand.filter(id=>id!==card);s.players.S.drawPile=s.players.S.drawPile.filter(id=>id!==card);s.players.S.hand.push(card);
  s=E.apply(s,{type:'play',cardId:card,actorId:'S:architect',hex:{q:1,r:0}});
  // Keep one visible reserve in each army, retaining the same midgame for all captures.
  s.deploymentMode='paid';for(const u of E.units(s).filter(u=>!u.isGeneral)){u.deployments=1;u.deployAvailableOwnerTurn=0;u.respawnAtOwnerTurn=null;}
  for(const team of ['S','N'])Object.assign(s.units[team+':sentinel'],{position:null,health:0,deployments:0});
  s.players.S.energy=6;s.history=[];s.events=[];E.invariants(s);return s;
 }
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(const [width,height]of [[390,844],[1365,950]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<700,isMobile:width<700,serviceWorkers:'block',offline});
  if(process.env.RELAY_CAPTURE_LOCAL_ROUTE==='1')await ctx.route('http://127.0.0.1:4173/**',async route=>{const pathname=new URL(route.request().url()).pathname,file=path.resolve(sourceDirectory,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(sourceDirectory+path.sep))return route.abort();const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png'};if(!fs.existsSync(file))return route.fulfill({status:404,body:''});return route.fulfill({status:200,contentType:types[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});});
  await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},fixture());
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.stack));await page.goto(url);await page.locator('#resume').click();await page.evaluate(()=>document.fonts.ready);
  async function shot(screen){
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   if(phase==='after'){
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,screen+': no horizontal page overflow');
    const sheet=page.locator('.modal.match-sheet');
    if(await sheet.count()){
     const rect=await sheet.boundingBox();assert.ok(rect.x>=-1&&rect.x+rect.width<=width+1&&rect.y>=-1&&rect.y+rect.height<=height+1,screen+': sheet fits viewport');
     assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),screen+': no horizontal sheet overflow');
     if(width<700){assert.ok(Math.abs(rect.y+rect.height-height)<=1,screen+': phone sheet anchored to bottom');if(await sheet.evaluate(el=>el.classList.contains('page-sheet')))assert.ok(rect.y<=1,screen+': phone info page fills screen');}
     const close=sheet.locator('.close-modal');if(await close.count()){const r=await close.boundingBox();assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,screen+': close control stays reachable');}
    }
    if(width<700&&['match','confirm'].includes(screen)){const end=await page.locator('#end-turn').boundingBox();assert.ok(end.y>=0&&end.y+end.height<=height,screen+': End turn reachable');const board=await page.locator('#board').boundingBox();assert.ok(board.x>=-1&&board.x+board.width<=width+1&&board.y>=0&&board.y+board.height<=height,screen+': board fits phone');}
    if(width>=700&&screen==='match'){const cards=await page.locator('#hand').boundingBox();assert.ok(cards.y>=0&&cards.y+cards.height<=height+1,'Desktop hand stays fully inside screen');const energy=await page.locator('#energy').boundingBox(),end=await page.locator('#end-turn').boundingBox();assert.ok(!(energy.x<end.x+end.width&&energy.x+energy.width>end.x&&energy.y<end.y+end.height&&energy.y+energy.height>end.y),'Desktop energy and End turn stay separate');}
   }
   await page.screenshot({path:path.join(destination,`${phase}-${screen}-${width}x${height}${offline?'-offline':''}.png`)});console.log(`${phase}: ${screen} ${width}x${height}`);
  }
  async function hold(selector){const el=page.locator(selector).first();await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.locator('.modal h2').waitFor({timeout:3000});await page.mouse.up();}
  if(heist){
   await shot('heist-match');await page.locator('#help').click();await shot('heist-how-to-play');await page.locator('[data-close]').click();
   await page.locator('.return-summary').click();await page.locator('[data-deploy]:enabled').first().click();await page.locator('[data-wrap].available').first().click({force:true});if(await page.locator('#confirm').isVisible())await page.locator('#confirm').click();
   const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state),move=E.legalActions(s).find(a=>a.type==='basic'&&a.action==='step'&&a.path?.length);assert.ok(move,'Heist crew has a legal move after deployment');
   await page.locator('[id="unit-'+move.actorId+'"] .unit-hit').click();await page.locator('[data-basic="step"]').click();const hex=move.path.at(-1);await page.locator('[data-hex="'+hex.q+','+hex.r+'"]').click();assert.ok(await page.locator('#confirm').isVisible());await shot('heist-confirm');await page.locator('#cancel').click();
   await page.locator('#menu').click();await page.locator('#concede').click();await page.locator('#confirm-concede').click();await page.locator('.modal.result').waitFor();await shot('heist-result');await ctx.close();continue;
  }
  if(process.argv.includes('--only-help-tabs')){await page.locator('#help').click();for(const tab of ['board','factions','keywords']){await page.locator('[data-help-tab="'+tab+'"]').click();await shot('how-to-play-'+tab);}await ctx.close();continue;}
  await shot('match');
  await page.locator('[id="unit-S:architect"] .unit-hit').click();await page.locator('[data-hex="0,1"]').click();assert.ok(await page.locator('#confirm').isVisible());await shot('confirm');await page.locator('#cancel').click();
  await page.locator('#menu').click();await shot('pause');await page.locator('#rules-menu').click();await shot('how-to-play');for(const tab of ['board','factions','keywords']){await page.locator('[data-help-tab="'+tab+'"]').click();await shot('how-to-play-'+tab);}await page.locator('[data-close]').click();
  await hold('[id="unit-S:architect"] .unit-hit');await shot('unit-info');await page.locator('[data-close]').click();
  await hold('[id="unit-S:mechanarch"] .unit-hit');await shot('general-info');await page.locator('[data-close]').click();
  const building=E.structures(fixture(),'S')[0];await hold('[id="building-'+building.id+'"] .building-hit');await shot('building-info');await page.locator('[data-close]').click();
  await page.locator('.return-summary').click();await shot('reserves');await page.locator('[data-close]').click();
  await hold('#hand .command-card');await shot('card-info');await page.locator('[data-close]').click();
  await page.locator('#help').click();await page.locator('#guided-tutorial').click();await page.locator('#tutorial-next').click();await shot('tutorial');await page.locator('#tutorial-pause').click();await shot('tutorial-pause');await page.locator('#exit-tutorial').click();
  if(await page.locator('#resume').isVisible())await page.locator('#resume').click();
  await page.locator('#menu').click();await page.locator('#concede').click();await page.locator('#confirm-concede').click();await page.locator('.modal.result').waitFor();await shot('result');
  await ctx.close();
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
