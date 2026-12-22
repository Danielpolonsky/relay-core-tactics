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
   page.setDefaultTimeout(9000);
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
    if(name==='/lagoon.css'&&physical>height&&top)body=body.replace(/\b100vh\b/g,physical+'px');
    return route.fulfill({contentType:'text/css',body});
   });
   await page.goto(origin);
   assert.equal(await page.locator('meta[name=apple-mobile-web-app-status-bar-style]').count(),0);
   assert.match(await page.locator('meta[name=viewport]').getAttribute('content'),/viewport-fit=cover/);
   async function checkHeader(){
    const props=await page.locator('body > header.ios-status-strip').evaluate(el=>{
     const s=getComputedStyle(el), r=el.getBoundingClientRect();
     return [el.childNodes.length,r.x,r.y,r.width,r.height,s.position,s.opacity,
       s.pointerEvents,s.backgroundClip,s.backgroundImage,s.filter,s.backgroundColor];
    });
    assert.deepEqual(props,[0,0,0,width,44,'fixed','1','none','text','none','none','rgb(22, 41, 7)']);
   }
   const largeViewport=physical>height&&top?physical:0;
   // A continuous strip of painted canopy must meet the header without
   // shifting the touch targets, even on launches reporting no top inset.
   for (const tab of ['battle','decks','factions','learn','battle']) {
    if (!await page.locator('[data-home-tab="'+tab+'"][aria-current="page"]').count())
     await page.locator('[data-home-tab="'+tab+'"]').tap();
    const hero=page.locator(tab==='decks'?'.dc-hero':'.home-art-plane');
    await hero.waitFor();
    const geometry=await page.evaluate(()=>{
     const view=document.querySelector('.home-art-plane,.relay-deck-catalog');
     const header=document.querySelector('.home-art-plane,.dc-hero');
     const art=getComputedStyle(view,'::before');
     const rect=header.getBoundingClientRect();
     return [rect.top,parseFloat(art.height),art.backgroundImage,art.filter];
    });
    const [y,extension,image,filter]=geometry;
    const label=tab+' '+width+'x'+height+' inset '+top;
    await checkHeader();
    assert.ok(y>=top && extension>0 && Math.abs(y-extension)<1,label+' artwork gap '+JSON.stringify(geometry));
    assert.ok(image.includes((['decks','factions'].includes(tab)?tab:'home')+'-canopy.webp'),label+' wrong art');
    assert.equal(filter,'none',label+' filtered canopy');
    if(width===390 && (height===844 || top===0))
     await page.screenshot({path:path.join(artifacts,'canopy-'+engine+'-'+top+'-'+tab+'.png')});
   }
   assert.equal(await page.evaluate(()=>Math.round(document.documentElement.getBoundingClientRect().height)),largeViewport||height);
   await page.locator('#battle').tap();
   await page.locator('html.standalone body.illustrated #art-north').waitFor();
   async function check(h,hand){
    // Headless WebKit may defer its resize event until the next paint
    // when the root keeps the same large height across a window resize.
    if(engine==='webkit'&&largeViewport)await page.screenshot();
    await page.waitForFunction(value=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-h'))===value,h);
    const layout=await page.evaluate(()=>{
     const root=getComputedStyle(document.documentElement);
     const stage=document.querySelector('#app');
     const rect=document.body.getBoundingClientRect();
     return [rect.top,Math.round(rect.bottom),Math.round(document.documentElement.getBoundingClientRect().height),
      root.backgroundImage.includes('brook.webp'),root.backgroundImage.includes('gradient'),
      root.backgroundSize.replace(/[\d.]+px$/,v=>Math.round(parseFloat(v))+'px'),getComputedStyle(document.body).backgroundImage,
      getComputedStyle(stage).backgroundImage];
    });
    const pageHeight=largeViewport||h;
    const artHeight=Math.round(pageHeight+top*.7);
    assert.deepEqual(layout,[0,pageHeight,pageHeight,true,false,'100% '+artHeight+'px','none','none']);
    await checkHeader();
    for(const sel of ['#art-north','#threat-toggle','#menu','#art-south','#end-turn',hand]){
     const r=await page.locator(sel).boundingBox();
     assert.ok(r&&r.width>0&&r.height>0&&r.y>=top-1&&r.y+r.height<=h-bottom+1&&r.x>=-1&&r.x+r.width<=width+1,sel+' '+JSON.stringify(r));
    }
   }
   await page.waitForTimeout(1700);
   await check(height,'#hand');
   async function checkArt(h){
    // The inner pool rim runs from 12.3% to 69% of the illustration.
    // Check the actual tile faces rather than the SVG's padded viewBox.
    const bounds=await page.locator('#tiles [data-hex]').evaluateAll(tiles=>{
     const boxes=tiles.map(tile=>tile.getBoundingClientRect());
     return [Math.min(...boxes.map(b=>b.left)),Math.max(...boxes.map(b=>b.right)),
      Math.min(...boxes.map(b=>b.top)),Math.max(...boxes.map(b=>b.bottom))];
    });
    const [left,right,north,south]=bounds;
    assert.ok(left>width*.035&&Math.abs(left+right-width)<2,'Water margin '+bounds);
    if(!largeViewport||h===largeViewport){
     const pondHeight=h+top*.7;
     assert.ok(north>pondHeight*.123&&south<pondHeight*.69,'Pool bounds '+bounds);
     assert.ok(Math.abs((north+south)/2-pondHeight*.407)<h*.02,'Pool centre '+bounds);
    }
    const shot=await page.screenshot({path:path.join(artifacts,'installed-'+engine+'-'+width+'-'+h+'-'+top+'.png')});
    // Compare the rendered outer rows with the illustration itself. A
    // matching solid colour or a faded/repeated strip must fail this test.
    const errors=await page.evaluate(async ([data,artHeight])=>{
     const shot=new Image(),art=new Image();
     shot.src='data:image/png;base64,'+data;
     art.src='lagoon/brook.webp';
     await Promise.all([shot.decode(),art.decode()]);
     const canvas=document.createElement('canvas');
     canvas.width=shot.width;canvas.height=shot.height;
     const ctx=canvas.getContext('2d');
     ctx.drawImage(shot,0,0);
     const pixels=ctx.getImageData(0,0,shot.width,shot.height).data;
     ctx.drawImage(art,0,0,shot.width,artHeight);
     const expected=ctx.getImageData(0,0,shot.width,shot.height).data;
     return [0,shot.height-8].map(y=>{
      const start=y*shot.width*4,count=8*shot.width*4;
      let total=0;
      for(let i=start;i<start+count;i++)total+=Math.abs(pixels[i]-expected[i]);
      return total/(count*.75);
     });
    },[shot.toString('base64'),Math.round((largeViewport||h)+top*.7)]);
    assert.ok(errors.every(e=>e<8),'Art error at top/bottom: '+errors.join(', '));
   }
   await checkArt(height);
   if(largeViewport){
    await page.setViewportSize({width,height:physical});
    await check(physical,'#hand');
    await checkArt(physical);
    await page.setViewportSize({width,height});
    await check(height,'#hand');
   }
   await page.locator('#hand-view-toggle').tap();
   await check(height,'#return-status');
   await page.setViewportSize({width,height:height-50});
   await check(height-50,'#return-status');
   await page.setViewportSize({width,height});
   await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
   await check(height,'#return-status');
   console.log(engine,width,height,top,bottom,'passed');
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
