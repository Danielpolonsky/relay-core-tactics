const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const proof=process.env.FACTION_PROOF||'/workspace/shared/relay-ui-final/faction-header-proof';fs.mkdirSync(proof,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage'],headless:true});const receipts=[];
for(const [view,w,h] of [['phone',390,844],['compact',320,568],['desktop',1280,850]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,serviceWorkers:'block',hasTouch:view!=='desktop',reducedMotion:'no-preference'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4185/',{waitUntil:'domcontentloaded'});await p.locator('[data-home-tab="factions"]').first().waitFor({timeout:30000});await p.locator('[data-home-tab="factions"]').first().click();await p.locator('[data-open-faction="robots"]').first().waitFor({timeout:30000});
 await p.locator('[data-open-faction="robots"]').first().click();await p.locator('.gallery[data-gallery="robots"]').waitFor();
 for(const faction of ['robots','aliens','squirrels','frost']){
  await p.locator('.gallery[data-gallery="'+faction+'"]').waitFor();
  await p.locator('.gallery-world canvas.scene-air').waitFor({timeout:30000});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);
  const sample=()=>p.evaluate(()=>{const gallery=document.querySelector('.gallery'),world=gallery.querySelector('.gallery-world'),header=gallery.querySelector('.gallery-sign'),list=gallery.querySelector('.gallery-list'),canvas=world.querySelector('canvas'),rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom}};const c=canvas.getContext('2d'),d=c.getImageData(0,0,canvas.width,Math.round(canvas.height*(header.clientHeight/world.clientHeight))).data;let n=0,a=0;for(let i=0;i<d.length;i+=4){n=(n*33+d[i]+d[i+1]+d[i+2]+d[i+3])>>>0;if(d[i+3])a++;}return {world:rect(world),header:rect(header),list:rect(list),title:rect(header.querySelector('h1')),canvas:rect(canvas),clip:getComputedStyle(list).clipPath,mask:getComputedStyle(header,'::before').maskImage.slice(0,55),shadow:getComputedStyle(header).boxShadow,scroll:list.scrollTop,pixels:n,alpha:a};});
  const a=await sample();await p.screenshot({path:path.join(proof,view+'-'+faction+'-top.png')});
  await p.waitForTimeout(350);const motion=await sample();
  assert.equal(a.header.y,a.world.y,'world must extend through header');assert.equal(a.canvas.y,a.world.y);assert(a.mask.includes('data:image/svg+xml'),'header cutout absent');assert.equal(a.shadow,'none');assert(a.alpha>0,'no active animation pixels beneath header');assert.notEqual(a.pixels,motion.pixels,'header scenery did not animate');
  assert(a.list.y>=a.header.bottom-1,'rows overlap fixed header');assert(a.clip.includes('inset'),'scroll viewport clipping absent');
  await p.locator('.gallery-list').evaluate(x=>{x.scrollTop=Math.min(150,x.scrollHeight-x.clientHeight)});await p.waitForTimeout(200);const scrolled=await sample();assert(scrolled.scroll>0,'roster did not scroll');assert.deepEqual(scrolled.header,a.header,'header moved during scroll');assert.deepEqual(scrolled.world,a.world,'scene moved during scroll');assert.deepEqual(scrolled.title,a.title,'fixed title moved');
  if(view==='phone')await p.screenshot({path:path.join(proof,view+'-'+faction+'-scroll.png')});
  receipts.push({view,faction,initial:a,motion,scrolled});
  if(faction!=='frost')await p.locator('.gallery-switch.next').click();
 }
 await p.locator('.gallery-help').click();assert(await p.locator('#realm-rules').isVisible());await p.locator('.gallery-help').click();await p.locator('.gallery-back').click();await p.locator('[data-open-faction="robots"]').first().waitFor();
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(proof,'results.json'),JSON.stringify(receipts,null,2));await ctx.close();
}
await b.close();console.log('PASS: four factions × three viewports; live header pixels, fixed title, same locked scroll clip and functioning navigation/rules.')})().catch(e=>{console.error(e);process.exit(1)})
