// Phone player pass through Decks → All cards with real touch drags.
// Serves the working dist on a free port; a guest past training, no API.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const out=process.env.RELAY_DECK_EVIDENCE||path.join(artifacts,'deck-catalog');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf'};
const serve=()=>new Promise(ok=>{const s=http.createServer((q,r)=>{let f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(f===root)f=path.join(root,'index.html');
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end();}
  r.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f));});s.listen(4202,'127.0.0.1',()=>ok(s));});

(async()=>{
 const server=await serve(),browser=await playwright.chromium.launch(browserLaunchOptions()),summary=[];
 try{
  for(const [width,height] of [[320,568],[390,844]]){
   const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
   ctx.setDefaultTimeout(10000);
   // A returning guest who finished First Battle and Formation, so Decks is unlocked.
   await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,tutorialComplete:true}));localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['battle:1','battle:2','training:ready']}));});
   const page=await ctx.newPage(),errors=[],size=width+'x'+height;page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   await page.locator('[data-home-tab="decks"]').first().tap();
   await page.locator('[data-catalog-tab="catalog"]').waitFor();
   if(await page.locator('[data-fg-close]').isVisible())await page.locator('[data-fg-close]').tap();
   await page.locator('[data-catalog-tab="catalog"]').tap();
   const region=page.locator('.dc-scroll');await region.waitFor();
   await page.evaluate(()=>document.fonts.ready);
   const cdp=await ctx.newCDPSession(page);
   const settle=()=>page.evaluate(()=>new Promise(done=>{let last='',same=0;const tick=()=>{const now=[...document.querySelectorAll('.dc-scroll,.dl-row')].map(e=>e.scrollTop+':'+e.scrollLeft).join();same=now===last?same+1:0;last=now;same>5?done():requestAnimationFrame(tick);};tick();}));
   const drag=async(x,y,dx,dy)=>{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await page.waitForTimeout(16);}
    // Hold before lifting so the gesture stops where the finger did.
    await page.waitForTimeout(120);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settle();
   };
   const position=()=>region.evaluate(e=>({top:Math.round(e.scrollTop),max:e.scrollHeight-e.clientHeight}));
   const seen=new Set(),all=new Set();let checked=0,states=0;
   // Every catalog order keeps a number; every seal a player can see is painted.
   async function audit(label){
    const geo=await page.evaluate(()=>{
     const box=document.querySelector('.dc-scroll').getBoundingClientRect(),bad=[],visible=[],ids=[];
     for(const card of document.querySelectorAll('.dc-scroll .dl-row .ferry-card')){
      if(!card.checkVisibility())continue;
      const button=card.closest('button'),id=button.dataset.defInfo||button.dataset.lineupInfo,seal=card.querySelector(':scope>.ferry-card-cost');
      ids.push(id);
      if(!seal||!seal.textContent.trim()||seal.textContent!==card.dataset.cost){bad.push({id,text:seal?.textContent??null});continue;}
      const r=seal.getBoundingClientRect(),row=card.closest('.dl-row').getBoundingClientRect();
      if(r.top<Math.max(0,box.top)||r.bottom>Math.min(innerHeight,box.bottom)||r.left<Math.max(box.left,row.left)||r.right>Math.min(box.right,row.right))continue;
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      // A shelf header may pass over a card; that is scrolling, not a lost cost.
      if(hit?.closest('.dl-board'))continue;
      if(!button.contains(hit)){bad.push({id,coveredBy:hit?.className});continue;}
      visible.push({id,x:r.x,y:r.y,w:r.width,h:r.height});
     }
     return {bad,visible,ids};
    });
    const shot=await page.screenshot();
    const paint=await page.evaluate(async({src,seals})=>{
     const img=new Image();img.src=src;await img.decode();
     const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
     return seals.map(s=>{const d=g.getImageData(Math.round((s.x+s.w*.2)*2),Math.round((s.y+s.h*.2)*2),Math.round(s.w*1.2),Math.round(s.h*1.2)).data;
      let disc=0,ink=0;for(let i=0;i<d.length;i+=4){const r=d[i],gr=d[i+1],b=d[i+2];if(r>200&&gr>160&&b<170)disc++;else if(r<110&&gr<130&&b<140)ink++;}
      return {id:s.id,disc:disc/(d.length/4),ink:ink/(d.length/4)};});
    },{src:'data:image/png;base64,'+shot.toString('base64'),seals:geo.visible});
    const blank=paint.filter(p=>p.disc<.25||p.ink<.05);
    if(geo.bad.length||blank.length){fs.writeFileSync(path.join(out,'fail-'+size+'.png'),shot);assert.fail(size+' '+label+' cost seal: '+JSON.stringify({dom:geo.bad,pixels:blank}));}
    geo.ids.forEach(id=>all.add(id));geo.visible.forEach(s=>seen.add(s.id));checked+=geo.visible.length;states++;
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,size+' no sideways page scroll');
   }
   async function traverse(label,direction){
    const box=await region.boundingBox(),step=Math.round(box.height*.45);
    for(let i=0;i<120;i++){
     await audit(label);
     const before=await position();
     if(direction>0?before.top>=before.max-1:before.top<=0)return;
     await drag(box.x+box.width/2,box.y+box.height*(direction>0?.75:.3),0,-direction*step);
     assert.equal(await page.locator('.fc-detail-portrait').count(),0,size+' a scroll drag must not open a card');
     const after=await position();
     assert.ok(direction>0?after.top>before.top:after.top<before.top,size+' '+label+' drag moves the list: '+JSON.stringify({before,after}));
    }
    assert.fail(size+' '+label+' never reached the end');
   }
   await page.screenshot({path:path.join(out,'top-'+size+'.png')});
   await traverse('down',1);
   await page.screenshot({path:path.join(out,'bottom-'+size+'.png')});
   const end=await page.evaluate(()=>{const r=document.querySelector('.dc-scroll'),last=[...r.querySelectorAll('.dl-shelf')].filter(s=>s.checkVisibility()).at(-1);return {shelf:last.getBoundingClientRect().bottom,region:r.getBoundingClientRect().bottom,height:innerHeight};});
   assert.ok(end.shelf<=end.region+8&&end.region<=end.height+1,size+' last shelf is fully reachable: '+JSON.stringify(end));
   await traverse('up',-1);

   // Sideways swipe on the first shelf that overflows moves the row only.
   const row=page.locator('.dl-shelf[data-shelf$="-orders"] .dl-row').first();await row.scrollIntoViewIfNeeded();await settle();
   let box=await row.boundingBox();const top=(await position()).top,left=await row.evaluate(e=>e.scrollLeft);
   await drag(box.x+box.width*.8,box.y+box.height/2,-box.width*.6,0);
   assert.ok(await row.evaluate(e=>e.scrollLeft)>left,size+' shelf row swipes sideways');
   assert.equal((await position()).top,top,size+' sideways swipe keeps the vertical position');
   await audit('row swipe');

   // Open a card from a scrolled place and come back to the same place.
   const card=await page.evaluate(()=>{const box=document.querySelector('.dc-scroll').getBoundingClientRect();for(const b of document.querySelectorAll('.dc-scroll [data-def-info]')){const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(y>box.top&&y<box.bottom&&x>box.left&&x<box.right&&b.contains(document.elementFromPoint(x,y)))return {x,y,id:b.dataset.defInfo};}});
   assert.ok(card,size+' a card is on screen to inspect');
   const place=(await position()).top,rowLeft=await row.evaluate(e=>e.scrollLeft);
   await page.touchscreen.tap(card.x,card.y);
   const close=page.locator('#modal-root [data-close]:visible,#modal-root .close-x:visible,#modal-root [aria-label^="Close"]:visible,#modal-root [aria-label^="Back"]:visible').first();
   await close.waitFor();await page.screenshot({path:path.join(out,'detail-'+size+'.png')});await close.tap();
   await region.waitFor();await settle();
   assert.ok(Math.abs((await position()).top-place)<=2,size+' closing a card keeps the list position: '+place+' → '+(await position()).top);
   assert.ok(Math.abs(await row.evaluate(e=>e.scrollLeft)-rowLeft)<=2,size+' closing a card keeps the row position: '+rowLeft+' → '+await row.evaluate(e=>e.scrollLeft));
   await page.locator('[data-catalog-tab="my"]').tap();await page.locator('[data-catalog-tab="catalog"]').tap();await settle();
   assert.ok(Math.abs((await position()).top-place)<=2,size+' My decks and back keeps the list position: '+place+' → '+(await position()).top);
   await audit('returned');

   // Expanded shelf: the long grid scrolls to its end and back with every cost intact.
   await region.evaluate(e=>{e.scrollTop=0;});
   const open=page.locator('.dl-shelf[data-shelf$="-orders"] [data-shelf-all]').first();await open.scrollIntoViewIfNeeded();await open.tap();await settle();
   assert.equal(await open.getAttribute('aria-expanded'),'true');
   await traverse('expanded down',1);await traverse('expanded up',-1);

   // Every faction filter starts at the top and keeps costs.
   const select=page.locator('select[aria-label="Filter cards by faction"]');
   for(const faction of ['neutral','robots','aliens','squirrels','frost','all']){
    await select.selectOption(faction);await settle();
    assert.equal((await position()).top,0,size+' filter '+faction+' starts at the top');
    await audit('filter '+faction);
   }
   assert.deepEqual(errors,[]);
   summary.push({size,states,sealChecks:checked,uniqueCardsPainted:seen.size,cardsInDom:all.size});
   console.log(JSON.stringify(summary.at(-1)));
   await ctx.close();
  }
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,1));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e.message||e);process.exitCode=1;});
