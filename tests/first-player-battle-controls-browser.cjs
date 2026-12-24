const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))));
 let s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'local',seed:20261224,firstTeam:'S'});
 // Legal engine setup: deploy every own non-general over successive turns.
 for(let turn=0;turn<30&&E.units(s).some(u=>u.team==='S'&&!u.isGeneral&&!u.position);turn++){
   if(s.activeTeam==='S'){const choices=E.units(s).filter(u=>u.team==='S'&&E.canDeploy(s,u));for(const u of choices){
     if(!E.canDeploy(s,s.units[u.id]))continue;s=E.apply(s,{type:'deploy',unitId:u.id,hex:E.deploymentHexes(s,s.units[u.id])[0]});}}
   if(E.units(s).some(u=>u.team==='S'&&!u.isGeneral&&!u.position))s=E.apply(s,{type:'end'});
 }
 A(E.units(s).every(u=>u.team!=='S'||u.isGeneral||u.position));
 while(s.activeTeam!=='S'||s.players.S.energy<1)s=E.apply(s,{type:'end'});
 // Explicit synthetic cold-state fixture; all commands after this are real user clicks.
 const cold=E.alive(s,'S').find(u=>!u.isGeneral);cold.chill=1;cold.spores=1;E.invariants(s);
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errs=[];
 try{for(const [width,height] of [[390,759],[320,568]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   await ctx.addInitScript(s=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state:s,initial:s,log:[]}));},s);
   const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.stack));await p.goto('http://127.0.0.1:4173');await p.locator('#resume').evaluate(e=>e.click());await p.locator('#art-south').waitFor({state:'visible'});await p.locator('#battle-entry').waitFor({state:'hidden'});
   const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state);
   // Return from an empty crew tab without a dead end, actual action card hand restored.
   if(!(await p.locator('#return-status').isVisible()))await p.locator('#hand-view-toggle').click();
   await p.locator('.deploy-back-actions').waitFor({state:'visible'});await p.screenshot({path:path.join(artifacts,'empty-reserves-'+width+'.png')});await p.locator('.deploy-back-actions').click();A(await p.locator('#hand').isVisible());
   await p.locator('#thaw-command').waitFor({state:'visible'});await p.screenshot({path:path.join(artifacts,'thaw-ready-'+width+'.png')});
   const r=await p.locator('#thaw-command').boundingBox();A(r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1);const overlaps=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;for(const sel of ['#art-north','#battle-seat-north','#battle-seat-south','#rival-chip .side-chip','#cycle-side']){const el=p.locator(sel);if(await el.isVisible())A(!overlaps(r,await el.boundingBox()),'Thaw overlaps '+sel);}const tileRects=await p.locator('#tiles [data-hex]').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().toJSON()));console.log(JSON.stringify(await p.locator('#thaw-command').evaluate(e=>({style:e.getAttribute('style'),selector:e.matches('html.sb:not(#_):not(#__):not(#___) body.illustrated:not(.board-focus) #app#app#app #thaw-command:not([hidden])'),mq:matchMedia('(orientation:portrait) and (max-width:700px)').matches,rect:e.getBoundingClientRect().toJSON(),top:getComputedStyle(e).top,left:getComputedStyle(e).left,body:document.body.className}))));console.log('overlap tiles '+JSON.stringify(tileRects.filter(t=>overlaps(r,t))));A(!tileRects.some(t=>overlaps(r,t)),'Thaw overlaps board tile');const counter=await p.locator('#rival-chip .side-chip').boundingBox();A(counter.x>=0&&counter.x+counter.width<=width&& !tileRects.some(t=>overlaps(counter,t)),'counter overlaps tile or cropped: '+JSON.stringify(counter));console.log(JSON.stringify({width,thaw:r,tiles:tileRects.length,rivalCounter:await p.locator('#rival-chip .side-chip').isVisible()}));
   await p.locator('#thaw-command').click();await p.locator('[id="unit-'+cold.id+'"] .unit-hit').click();await p.locator('#confirm').waitFor({state:'visible'});await p.locator('#confirm').click();
   await p.waitForFunction(id=>JSON.parse(localStorage.getItem('relay.match.v7')).state.units[id].chill===0,cold.id);A.equal((await state()).players.S.energy,s.players.S.energy-1);
   console.log('PASS '+width+' empty reserves → action hand, Thaw legal confirmation');await ctx.close();
 }}finally{await browser.close()}A.deepEqual(errs,[]);
})().catch(e=>{console.error(e);process.exitCode=1});




