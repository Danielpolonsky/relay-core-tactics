// Exercise the iPhone Home Screen launch path. Playwright supplies the viewport,
// and we substitute WebKit's safe-area values while serving the real CSS.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const engine=process.env.RELAY_TEST_BROWSER==='webkit'?'webkit':'chromium';
const origin='http://127.0.0.1:4173/';
const cases=[[390,844,47,34],[393,852,59,34],[390,797,0,34,844],[390,797,47,34,844],[393,793,59,34,852],[375,667,20,0],[430,932,59,34]];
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
    const body=fs.readFileSync(file,'utf8').replace(/env\(safe-area-inset-(top|bottom)(?:,\s*0px)?\)/g,(_,side)=>(side==='top'?top:bottom)+'px');
    return route.fulfill({contentType:'text/css',body});
   });
   await page.goto(origin);
   assert.equal(await page.locator('meta[name=apple-mobile-web-app-status-bar-style]').getAttribute('content'),'black-translucent');
   await page.locator('#battle').tap();
   await page.locator('html.standalone body.illustrated #art-north').waitFor();
   async function check(h,hand){
    await page.waitForFunction(value=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-h'))===value,h);
    const layout=await page.evaluate(()=>{
     const root=getComputedStyle(document.documentElement);
     const stage=document.querySelector('#app');
     const rect=document.body.getBoundingClientRect();
     return [rect.top,rect.bottom,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-h')),root.backgroundImage.includes('brook.webp'),root.backgroundSize.split(',')[0].trim(),getComputedStyle(document.body).backgroundImage,getComputedStyle(stage).backgroundImage];
    });
    const gap=physical-h;
    const artHeight=h+(gap>0&&gap<=80?Math.min(top,gap):0);
    assert.deepEqual(layout,[0,h,h,true,'100% '+artHeight+'px','none','none']);
    for(const sel of ['#art-north','#threat-toggle','#menu','#art-south','#end-turn',hand]){
     const r=await page.locator(sel).boundingBox();
     assert.ok(r&&r.width>0&&r.height>0&&r.y>=top-1&&r.y+r.height<=h-bottom+1&&r.x>=-1&&r.x+r.width<=width+1,sel+' '+JSON.stringify(r));
    }
   }
   await page.waitForTimeout(1700);
   await check(height,'#hand');
   const shot=await page.screenshot({path:path.join(artifacts,'installed-'+engine+'-'+width+'-'+height+'-'+top+'.png')});
   if(top && physical>height){
    // When iOS clips the page here, the last painted row must meet the
    // fallback colour without a visible seam, including below the flowers.
    const delta=await page.evaluate(async data=>{
     const img=new Image();
     img.src='data:image/png;base64,'+data;
     await img.decode();
     const canvas=document.createElement('canvas');
     canvas.width=img.width;
     const ctx=canvas.getContext('2d');
     ctx.drawImage(img,0,1-img.height);
     const row=ctx.getImageData(0,0,img.width,1).data;
     return row.reduce((max,v,i)=>Math.max(max,Math.abs(v-[56,108,37,255][i%4])),0);
    },shot.toString('base64'));
    assert.ok(delta<6,'Bottom edge colour mismatch: '+delta);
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

