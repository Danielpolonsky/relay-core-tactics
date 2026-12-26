// Exercise the iPhone Home Screen launch path. Playwright supplies the viewport,
// and we substitute WebKit's safe-area values while serving the real CSS.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const engine=process.env.RELAY_TEST_BROWSER==='webkit'?'webkit':'chromium';
const origin='http://127.0.0.1:4173/';
const cases=[[390,844,47,34],[393,852,59,34],[390,797,0,34,844],[390,797,47,34,844],[393,793,59,34,852],[375,667,20,0],[430,932,59,34],[430,873,59,34,932]];
(async()=>{
 const browser=await playwright[engine].launch(engine==='webkit'?{}:browserLaunchOptions());
 const errors=[];
 try{
  for(const [width,height,top,bottom,physical=height] of cases){
   const page=await browser.newPage({viewport:{width,height},screen:{width,height:physical},userAgent:playwright.devices["iPhone 13"].userAgent,hasTouch:true,isMobile:true,serviceWorkers:'block'});
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(30000);
   await page.addInitScript(physical=>{
    // setViewportSize also changes Playwright's screen size. A phone's panel stays fixed.
    Object.defineProperty(screen,'height',{get:()=>physical});
    Object.defineProperty(navigator,'standalone',{value:true});
    localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));
   },physical);
   await page.route(origin+'**',route=>{
    const name=new URL(route.request().url()).pathname;
    const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
    if(!name.endsWith('.css'))return route.fulfill({path:file});
    let body=fs.readFileSync(file,'utf8').replace(/env\(safe-area-inset-(top|bottom)(?:,\s*0px)?\)/g,(_,side)=>(side==='top'?top:bottom)+'px');
    // Reproduce launches where 100vh is already the screen height but
    // 100dvh and the fixed viewport are still short.
    if(physical>height&&top)body=body.replace(/\b100vh\b/g,physical+'px');
    return route.fulfill({contentType:'text/css',body});
   });
   await page.goto(origin);
   assert.equal(await page.locator('meta[name=apple-mobile-web-app-status-bar-style]').count(),0);
   assert.match(await page.locator('meta[name=viewport]').getAttribute('content'),/viewport-fit=cover/);
   assert.ok(await page.locator('html.standalone').count(),'Home Screen launch detected');
   const largeViewport=physical>height&&top?physical:0;
   const safe=(r,h)=>r&&r.width>0&&r.height>0&&r.y>=top-1&&r.y+r.height<=h-bottom+1&&r.x>=-1&&r.x+r.width<=width+1;
   // All four tabs retain a usable dock. Ferry paints a vector harbor and
   // crew plates, with a safe-area matte instead of the former bitmap canopy.
   await page.locator('.modal.home').waitFor();
   for(const tab of ['battle','decks','factions','learn','battle']){
    const button=page.locator('[data-home-tab="'+tab+'"]');
    if(!await button.getAttribute('aria-current'))await button.tap();
    await page.locator('[data-home-tab="'+tab+'"][aria-current="page"]').waitFor();
    const surface=page.locator({decks:'.relay-deck-catalog',factions:'.port-factions',learn:'.port-learn',battle:'.home-art-plane'}[tab]);
    const r=await surface.boundingBox(),dock=await page.locator('.port-dock').boundingBox();
    const label=tab+' '+width+'x'+height+' inset '+top;
    assert.ok(safe(r,height)&&safe(dock,height)&&Math.abs(r.y-top)<1&&Math.abs(r.y+r.height-dock.y)<2&&Math.abs(dock.y+dock.height+bottom-height)<2,label+' artwork/dock gap '+JSON.stringify({r,dock}));
    assert.equal(await page.locator('.port-dock button').count(),4);
    for(const control of await page.locator('.port-dock button').all()){
     const c=await control.boundingBox();assert.ok(safe(c,height)&&c.height>=44&&c.width>=44,label+' dock control '+JSON.stringify(c));
    }
    if(tab==='battle'||tab==='learn'){
      const art=await surface.locator('.harbor-view').boundingBox();
      assert.ok(art&&Math.abs(art.y-top)<1&&Math.abs(art.width-r.width)<2&&art.height>r.height*.3,label+' incomplete harbor');
      assert.ok(await surface.locator('.harbor-view path').count()>5,label+' illustrated harbor');
    }else if(tab==='factions'){
      assert.equal(await surface.locator('.port-house [data-unit-info] > svg:visible').count(),4,label+' general portraits');
    }else{
      assert.ok(await surface.locator('.dc-hero').isVisible(),label+' catalog hero');
      const oldCanopy=await surface.evaluate(el=>{
        const art=getComputedStyle(el,'::before');
        return art.display!=='none'&&art.content!=='none'&&art.backgroundImage.includes('decks-canopy.webp');
      });
      assert.equal(oldCanopy,false,label+' legacy artwork leaked into the installed header');
    }
    if(width===390&&(height===844||top===0))await page.screenshot({path:path.join(artifacts,'harbor-'+engine+'-'+top+'-'+tab+'.png')});
   }
   await page.locator('#quick-play').tap();
   await page.locator('[data-seg="mode-select"] [data-val="local"]').tap();
   await page.locator('[data-seg="first-select"] [data-val="S"]').tap();
   await page.locator('#start-match').tap();
   await page.locator('html.standalone body.illustrated .deploy-tray [data-deploy-pick]').first().waitFor();
   await page.waitForFunction(()=>!document.querySelector('#app').inert);
   async function check(h,hand){
    if(engine==='webkit'&&largeViewport)await page.screenshot();
    await page.waitForFunction(([h,top,bottom])=>Math.abs(document.querySelector('#app').getBoundingClientRect().height-(h-top-bottom))<1,[h,top,bottom]);
    const stage=await page.locator('#app').boundingBox();
    assert.ok(safe(stage,h)&&Math.abs(stage.y-top)<1&&Math.abs(stage.x*2+stage.width-width)<1,'Centered safe field '+JSON.stringify(stage));
    assert.equal(await page.locator('.ios-status-strip').isVisible(),false,'No old header across battle art');
    const controls=await page.evaluate(hand=>['#art-north','#threat-toggle','#menu','#art-south','#ferry-reserves','#general-command','#hand-view-toggle','#end-turn',hand].map(sel=>{
     const el=document.querySelector(sel),r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return {sel,r:r.toJSON(),reachable:el.contains(hit)};
    }),hand);
    for(const {sel,r,reachable} of controls){
     assert.ok(safe(r,h)&&r.height>=32&&r.width>=32,sel+' safe touch area '+JSON.stringify(r));
     if(sel!==hand)assert.ok(reachable,sel+' unobstructed');
    }
    const cards=page.locator(hand+(hand==='#hand'?' .command-card':' [data-deploy-pick]'));
    assert.ok(await cards.count()>=4,'Full '+hand);
    for(const card of await cards.all())assert.ok(safe(await card.boundingBox(),h),'All cards fit '+hand);
   }
   async function checkArt(h){
    const bounds=await page.locator('#tiles [data-hex]').evaluateAll(tiles=>{
     const boxes=tiles.map(tile=>tile.getBoundingClientRect());
     return [Math.min(...boxes.map(b=>b.left)),Math.max(...boxes.map(b=>b.right)),Math.min(...boxes.map(b=>b.top)),Math.max(...boxes.map(b=>b.bottom))];
    });
    const [left,right,north,south]=bounds,stage=await page.locator('#app').boundingBox();
    const board=await page.locator('#board').boundingBox(),head=await page.locator('#ferry-head').boundingBox(),dock=await page.locator('#ferry-dock').boundingBox();
    assert.ok(left>=stage.x-1&&Math.abs(left+right-width)<2&&right-left>stage.width*.9,'Board width '+bounds);
    assert.ok(north>top+stage.width*.25&&south<=dock.y+2&&Math.abs((north+south)/2-board.y-board.height*94/153)<board.height*.02,'Field center and card clearance '+bounds);
    assert.ok(Math.abs(head.y-top)<1&&Math.abs(dock.y+dock.height+bottom-h)<1,'Head and dock meet the safe frame');
    assert.ok(await page.locator('#board .ff-land').isVisible(),'Painted arena');
    const shot=await page.screenshot({path:path.join(artifacts,'installed-'+engine+'-'+width+'-'+h+'-'+top+'.png')});
    // A blank head, field or dock with missing vector paint must
    // not pass simply because the DOM boxes still fit.
    const bands=await page.evaluate(async ([data,regions,w,h])=>{
      const shot=new Image();shot.src='data:image/png;base64,'+data;await shot.decode();
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');ctx.drawImage(shot,0,0,w,h);
      return regions.map(({x,y,width,height})=>{
       const pixels=ctx.getImageData(x+2,y+2,width-4,height-4).data,colors=new Set();
       for(let i=0;i<pixels.length;i+=16)colors.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
       return colors.size;
      });
    },[shot.toString('base64'),[head,{x:left,y:north,width:right-left,height:south-north},dock],width,h]);
    assert.ok(bands.every(n=>n>18),'Painted head, field and dock '+bands);
   }
   await check(height,'#return-status');
   await checkArt(height);
   if(largeViewport){
    await page.setViewportSize({width,height:physical});
    await check(physical,'#return-status');
    await checkArt(physical);
    await page.setViewportSize({width,height});
    await check(height,'#return-status');
   }
   await page.locator('#hand-view-toggle').tap();
   await check(height,'#hand');
   await page.setViewportSize({width,height:height-50});
   await check(height-50,'#hand');
   await page.setViewportSize({width,height});
   await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
   await check(height,'#hand');
   console.log(engine,width,height,top,bottom,'passed');
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
