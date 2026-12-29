// Signed crew upgrade states at 390x844 and 320x568: real browser, production route
// handlers, throwaway accounts in in-memory SQLite. No request leaves the process.
// Usage: node tests/crew-upgrade-clarity-browser.cjs             39 cases in 3 parallel shards
//        node tests/crew-upgrade-clarity-browser.cjs --fixtures  accounts and server only
// Screenshots go to artifacts/crew-upgrade-clarity, or the folder in RELAY_SHOTS.
const {DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const BASE=path.resolve(__dirname,'..'),origin='https://relay-fixture.test';
const imp=f=>import(pathToFileURL(path.join(BASE,f)));
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
async function start({render=true}={}){
 const [{createProgressionAuthority},{createAccountsHandler},{cloudflareStore},{createRoomsHandler},{releaseProgressionCatalog},{LIVE_REWARD_POLICY},C,{createBot}]=await Promise.all(['server/progression-authority.mjs','server/accounts.mjs','server/cloudflare-store.mjs','server/rooms.mjs','server/progression-catalog.mjs','server/release-economy.mjs','dist/progression/collection.js','dist/bot.js'].map(imp));
 const catalog=releaseProgressionCatalog(),sqlite=new DatabaseSync(':memory:');
 sqlite.exec(fs.readFileSync(path.join(BASE,'migrations/0001_relay_records.sql'),'utf8'));
 const db={withSession(){return this;},prepare(sql){return{bind(...a){return{async first(){return sqlite.prepare(sql).get(...a)||null;}}}}}};
 let at=Date.parse('2026-12-23T16:00:00Z'),n=0;
 const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>at,signupLimit:1000});
 const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog,policy:LIVE_REWARD_POLICY,now:()=>at,rng:()=>0,journalOptions:{bot:createBot(),seedFor:()=>431,firstFor:()=>'S'},matchmakerOptions:{idFor:()=>'browser-'+String(++n).padStart(10,'0'),coin:()=>0}});
 const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
 const handlers={'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,'/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':h.handler,'/api/ranked':h.handler,'/api/chests':h.handler};
 const browser=render?await (({playwright,browserLaunchOptions})=>playwright.chromium.launch({...browserLaunchOptions(),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}))(require('./browser-runtime.cjs')):null;
 // seed(profile,catalog) edits the stored throwaway profile after a real signup and starter pick.
 async function account(faction,seed){
  const username='sample'+String(++n).padStart(4,'0');
  const j=async(p,body,token)=>{at+=1600;const r=await handlers[p](new Request(origin+p,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)}));const d=await r.json();assert(r.status<300,p+' '+r.status+' '+JSON.stringify(d).slice(0,200));return d;};
  const a=await j('/api/accounts',{op:'signup',username,password:'throwaway-fixture-1'}),first=await j('/api/progression',null,a.token);
  await j('/api/progression',{op:'mutate',command:{type:'starter',faction},expectedRevision:first.profile.revision,requestId:'starter-'+username},a.token);
  const row=sqlite.prepare("select key,value from relay_records where namespace='progression'").all().find(r=>{try{return JSON.parse(r.value).owner===username&&JSON.parse(r.value).profile}catch{return false}});
  const rec=JSON.parse(row.value);seed?.(rec.profile,catalog);C.validateCollection(rec.profile,catalog);
  sqlite.prepare("update relay_records set value=?,version=version+1 where namespace='progression' and key=?").run(JSON.stringify(rec),row.key);
  return {username,token:a.token,session:{token:a.token,username:a.profile.username,displayName:a.profile.displayName,revision:a.profile.revision,dirty:false},profile:()=>j('/api/progression',null,a.token).then(d=>d.profile)};
 }
 async function open(acct,{width=390,height=844,tips=false}={}){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[],commands=[];
  await ctx.addInitScript(({s})=>{if(!localStorage.getItem('relay.account.v1'))localStorage.setItem('relay.account.v1',JSON.stringify(s));localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true}));localStorage.setItem('relay.first-visit-tutorial.v1','skip');},{s:acct.session});
  const p=await ctx.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));
  if(!tips)await p.addLocatorHandler(p.locator('#ferry-guide [data-fg-close]').first(),async b=>b.tap());
  await p.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==origin)return route.abort();const hnd=handlers[u.pathname];
   if(hnd){at+=1600;const b=q.postDataBuffer(),r=await hnd(new Request(q.url(),{method:q.method(),headers:q.headers(),...(b?{body:b}:{})}));if(b){const c=JSON.parse(b).command;c&&commands.push({...c,status:r.status});}return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});}
   const name=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;const f=path.join(BASE,'dist',path.normalize(name));
   try{await route.fulfill({contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});}catch{await route.fulfill({status:404,body:''});}});
  await p.goto(origin+'/?tab=factions');
  return {ctx,p,errors,commands};
 }
 async function crew(p,faction,id){
  await p.locator(`[data-open-faction="${faction}"]:visible`).first().tap({timeout:60000});await p.locator(`.gallery [data-unit-info="${id}"]:visible`).first().tap({timeout:30000});
  await p.waitForSelector('.cp-panel');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(700);
 }
 return {browser,catalog,account,open,crew,close:()=>browser?.close(),mutate:(token,command,revision)=>handlers['/api/progression'](new Request(origin+'/api/progression',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op:'mutate',command,expectedRevision:revision,requestId:'fixture-'+String(++n).padStart(8,'0')})}))};
}
// Card ids come from the live catalog, so a renamed linked action needs no edit here.
function states(catalog){
 const row=catalog.byId.patch,linked=row.signatureIds[0],choice=row.milestones[0].choices.find(e=>!e.disabled&&!e.requires?.length).id;
 const set=(level,copies,gold,extra)=>p=>{Object.assign(p.items.patch,{level,copies});p.gold=gold;extra?.(p)};
 return {linked,choice,need:(id,L)=>catalog.rules.costs[catalog.byId[id].rarity][L-1],seeds:{
  locked:p=>{delete p.items.patch;for(const id of Object.keys(p.items))if(catalog.byId[id].ownerId==='patch')delete p.items[id];p.discovery={...p.discovery,patch:5};p.gold=100},
  copies:set(2,1,100),gold:set(2,3,5),both:set(1,0,3),ready:set(2,3,100),wildcard:set(2,1,100,p=>{p.wildcards.robots=4}),
  stat:set(1,2,100),evolve:set(3,0,100),max:set(15,0,100)}};
}
// Same accounts, seeds and server commands without a browser.
async function fixtures(){
 const h=await start({render:false}),{seeds,linked,choice}=states(h.catalog);
 const act=async(state,command)=>{const a=await h.account('robots',seeds[state]),before=await a.profile(),r=await h.mutate(a.token,command,before.revision);assert.equal(r.status,200,state+' '+JSON.stringify(await r.clone().json()).slice(0,200));return a.profile()};
 for(const state of Object.keys(seeds)){const a=await h.account('robots',seeds[state]);assert.equal((await a.profile()).items.patch?.level??0,{locked:0,copies:2,gold:2,both:1,ready:2,wildcard:2,stat:1,evolve:3,max:15}[state],state)}
 let now=await act('ready',{type:'upgrade',id:'patch'});assert.deepEqual([now.items.patch.level,now.items.patch.copies,now.gold,now.items[linked].level],[3,0,80,1]);
 now=await act('wildcard',{type:'upgrade',id:'patch',wildcards:2});assert.deepEqual([now.items.patch.level,now.items.patch.copies,now.gold,now.wildcards.robots],[3,0,80,0]);
 now=await act('evolve',{type:'evolve',id:'patch',evolutionId:choice});assert.deepEqual([now.items.patch.unlockedEvolutions,now.items.patch.copies,now.gold],[[choice],0,100]);
 now=await act('ready',{type:'track',id:'patch'});assert.equal(now.tracked,'patch');
 console.log('PASS '+Object.keys(seeds).length+' signed fixtures and 4 server commands, no browser');
}
const out=process.env.RELAY_SHOTS?path.resolve(process.env.RELAY_SHOTS):path.join(__dirname,'../artifacts/crew-upgrade-clarity'),records=[];let failed=0;
const box=(p,s)=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}});
const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)};
const SHARDS=3,shard=process.env.SHARD,fixturesOnly=process.argv.includes('--fixtures');let seq=0;
fs.mkdirSync(out,{recursive:true});
if(fixturesOnly)fixtures().catch(e=>{console.error(e);process.exit(1)});
else if(shard===undefined){
 const {spawn}=require('node:child_process');
 Promise.all(Array.from({length:SHARDS},(_,i)=>new Promise(done=>{fs.rmSync(path.join(out,`checks-${i}.json`),{force:true});spawn(process.execPath,[__filename],{env:{...process.env,SHARD:String(i)},stdio:'inherit'}).on('exit',done)}))).then(codes=>{
  const all=codes.flatMap((_,i)=>{const f=path.join(out,`checks-${i}.json`);if(!fs.existsSync(f))return [];const r=JSON.parse(fs.readFileSync(f));fs.rmSync(f);return r});
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(all,null,1));const pass=all.filter(r=>r.pass).length;
  console.log(pass+' of '+all.length+' passed, expected 39, shard exits '+codes);process.exitCode=pass===39&&all.length===39&&codes.every(c=>c===0)?0:1;
 });
}else (async()=>{
 const h=await start(),{catalog}=h,{seeds,linked:link,choice,need}=states(catalog);
 const shot=async(p,name)=>{if(!name.startsWith('first-visit')){await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('#ferry-guide [data-fg-close]')?.click())}await p.waitForTimeout(150);await p.screenshot({path:path.join(out,name+'.png')});};
 const test=async(name,fn)=>{if(seq++%SHARDS!==+shard)return;try{const data=await fn();records.push({name,pass:true,data});console.log('PASS',name)}catch(e){failed++;records.push({name,pass:false,error:e.message});console.log('FAIL',name,e.message.split('\n').slice(0,3).join(' | '))}fs.writeFileSync(path.join(out,`checks-${shard}.json`),JSON.stringify(records,null,1))};
 const label=p=>p.locator('[data-cp-action=upgrade]').innerText();
 // The action never sits under the dock, and is reachable by a real tap.
 const clear=async(p,sel='.cp-panel-footer .cp-button')=>{const a=await box(p,sel),d=await box(p,'.garden-dock:visible');assert(a.bottom<=d.top+.5,`action ${a.bottom} under dock ${d.top}`);assert(await p.locator(sel).first().evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),'action is covered');return [a.top,a.bottom,d.top].map(Math.round)};
 const linked=async p=>{const rows=await p.locator('.cp-linked').evaluateAll(es=>es.map(e=>({h:e.getBoundingClientRect().height,bg:getComputedStyle(e).backgroundColor,fit:e.scrollWidth<=e.clientWidth+1,text:[...e.children].map(x=>({t:x.textContent,c:getComputedStyle(x).color,s:parseFloat(getComputedStyle(x).fontSize)}))})));
  for(const r of rows){assert(r.h>=44&&r.fit,'row size');for(const t of r.text){assert(t.s>=13,'text size '+t.s);assert(contrast(t.c,r.bg)>=4.5,'contrast '+t.t)}}return rows.length};
 const flat=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.cp-content *')].every(e=>e.closest('.cp-research-portrait svg')||e.getBoundingClientRect().right<=innerWidth+1)),'sideways overflow');
 try{for(const [width,height] of [[390,844],[320,568]]){
  const T=name=>name+'-'+width,on=async(s,fn,opts={})=>{const acct=await h.account('robots',seeds[s]),x=await h.open(acct,{width,height,...opts});try{await h.crew(x.p,'robots',opts.crew||'patch');const r=await fn(x.p,acct,x);assert.deepEqual(x.errors,[]);return r}finally{await x.ctx.close()}};
  const top=async p=>{await p.locator('[data-cp-tab=upgrade]').tap();await p.waitForTimeout(150)};
  await test(T('first-visit'),()=>on('ready',async p=>{
   await p.waitForSelector('#ferry-guide');await p.waitForTimeout(200);await shot(p,T('first-visit'));
   const g=await box(p,'#ferry-guide'),c=await box(p,'.cp-costs'),a=await clear(p);assert(g.bottom<=c.top||g.top>=c.bottom,'tip covers the costs it explains');assert(g.bottom<=a[0]||g.top>=a[1],'tip covers Upgrade');assert(c.bottom<=a[0]+1,'costs under footer');
   await p.locator('#ferry-guide [data-fg-close]').tap();await p.waitForSelector('#ferry-guide',{state:'detached'});return {tip:g,costs:c}},{tips:true}));
  await test(T('first-visit-locked'),()=>on('locked',async p=>{await p.waitForSelector('#ferry-guide');await p.waitForTimeout(200);await shot(p,T('first-visit-locked'));const g=await box(p,'#ferry-guide'),c=await box(p,'.cp-unlock');assert(g.bottom<=c.top||g.top>=c.bottom,'tip covers unlock steps')},{tips:true}));
  const text={copies:'Need 2 more copies',gold:'Need 15 more Gold',both:'Need copies and Gold',ready:'Upgrade · 20 Gold',wildcard:'Upgrade · 2 wildcards · 20 Gold',stat:null,max:'Max Level'};
  for(const s of Object.keys(text))await test(T(s),()=>on(s,async p=>{
   if(width===390)await clear(p); // visible the moment the page opens
   await shot(p,T(s)+'-open');await top(p);await flat(p);const pos=await clear(p);if(text[s])assert.equal(await label(p),text[s]);
   const rows=await linked(p);assert(rows>=1);if(s==='wildcard')assert.match(await p.locator('.cp-costs').innerText(),/Use 2 Circuit wildcard copies with 1 owned copy\./);assert.equal(await p.locator('.cp-costs').count(),s==='max'?0:1);assert.equal(await p.locator('[data-cp-action=upgrade]').isDisabled(),['copies','gold','both','max'].includes(s));
   await shot(p,T(s));
   await p.locator('.cp-linked').last().scrollIntoViewIfNeeded();const l=await box(p,'.cp-linked >> nth=-1'),f=await box(p,'.cp-panel-footer');await shot(p,T(s)+'-end');return {pos,rows,last:[l.bottom,f.top]}}));
  await test(T('end-of-list'),()=>on('ready',async p=>{await top(p);await p.locator('.gallery-list').first().evaluate(e=>e.scrollTop=e.scrollHeight);const l=await box(p,'.cp-linked >> nth=-1'),f=await box(p,'.cp-panel-footer');assert(l.bottom<=f.top+1,`last row ${l.bottom} hidden by footer ${f.top}`);await clear(p)}));
  await test(T('locked'),()=>on('locked',async p=>{await shot(p,T('locked')+'-open');await top(p);await flat(p);await clear(p);const t=await p.locator('.cp-panel').innerText();assert.match(t,/First, unlock\..*12 Patch copies.*You have 5\. No Gold needed/s);assert.match(t,/Unlocks with Patch/);await linked(p);await shot(p,T('locked'))}));
  await test(T('upgrade-tap'),()=>on('ready',async(p,acct,x)=>{await p.locator('[data-cp-action=upgrade]').tap();await p.locator('.cp-notice',{hasText:'Upgraded.'}).waitFor();const now=await acct.profile();assert.deepEqual([now.items.patch.level,now.items.patch.copies,now.gold,now.items[link].level],[3,0,80,1]);assert.equal(x.commands.filter(c=>c.type==='upgrade').length,1);assert.match(await p.locator('.cp-evo-ready').innerText(),/no copies or Gold/);await clear(p);await shot(p,T('upgraded'))}));
  await test(T('wildcard-tap'),()=>on('wildcard',async(p,acct)=>{await p.locator('[data-cp-action=upgrade]').tap();await p.locator('.cp-notice',{hasText:'Upgraded.'}).waitFor();const now=await acct.profile();assert.deepEqual([now.items.patch.level,now.items.patch.copies,now.gold,now.wildcards.robots],[3,0,80,0])}));
  await test(T('evolve-tap'),()=>on('evolve',async(p,acct)=>{await p.locator('.cp-evo-ready').tap();await p.waitForSelector('.cp-evolution');assert.match(await p.locator('.cp-evo-cost').innerText(),/Free to choose/);await clear(p);await shot(p,T('evolution'));await p.locator(`[data-cp-choice="${choice}"]`).tap();await p.locator('[data-cp-action=evolve]').tap();await p.locator('.cp-notice',{hasText:'Evolution updated.'}).waitFor();const now=await acct.profile();assert.deepEqual([now.items.patch.unlockedEvolutions,now.items.patch.copies,now.gold],[[choice],0,100])}));
  await test(T('evolution-early'),()=>on('ready',async p=>{await p.locator('.cp-linked[data-cp-open=evolution]').tap();await p.waitForSelector('.cp-evolution');assert.match(await p.locator('.cp-evo-cost').innerText(),/Upgrade Patch to Lv 3 first/);await clear(p);await shot(p,T('evolution-early'))}));
  await test(T('research-pin'),()=>on('ready',async(p,acct)=>{const deck=(await acct.profile());await p.locator('[data-cp-tab=research]').tap();assert.match(await p.locator('.rp-research').innerText(),/Pinning is free and leaves your deck alone/);await clear(p);await flat(p);await shot(p,T('research'));await p.locator('[data-cp-action=track]').tap();await p.locator('.cp-notice',{hasText:'Research updated.'}).waitFor();const now=await acct.profile();assert.equal(now.tracked,'patch');assert.deepEqual([now.gold,now.items],[deck.gold,deck.items])}));
  await test(T('linked-tap'),()=>on('ready',async p=>{await p.locator(`.cp-linked[data-cp-card=${link}]`).tap();await p.waitForSelector('.spell-progression-page, .fc-detail');await shot(p,T('linked-card'))}));
  await test(T('passive'),()=>on('ready',async p=>{await p.locator('.cp-passive').tap();await p.waitForSelector('.cp-expanded');await p.locator('[data-cp-action=close-passive]').tap();await p.waitForSelector('.cp-costs')}));
  await test(T('general'),()=>on('ready',async p=>{await flat(p);assert.equal(await p.locator('.cp-costs').count(),0);await shot(p,T('general'))},{crew:'mechanarch'}));
 }
  const wisp=await h.account('aliens',p=>{const blank=Object.values(p.items)[0];for(const id of ['wisp',...catalog.byId.wisp.signatureIds]){p.items[id]??={...structuredClone(blank),level:1,copies:0,unlockedEvolutions:[]};delete p.discovery?.[id]}Object.assign(p.items.wisp,{level:2,copies:need('wisp',2)});p.gold=100});
  await test('wisp-390',async()=>{const x=await h.open(wisp);try{await h.crew(x.p,'aliens','wisp');await clear(x.p);await linked(x.p);await flat(x.p);assert.match(await label(x.p),/^Upgrade · 20 Gold/);await shot(x.p,'wisp-390');for(const t of ['evolution','research']){await x.p.locator(`[data-cp-tab=${t}]`).tap();await clear(x.p);await shot(x.p,'wisp-'+t+'-390')}assert.deepEqual(x.errors,[])}finally{await x.ctx.close()}});
 }finally{await h.close()}
 console.log(records.length-failed+' of '+records.length+' passed');process.exitCode=failed?1:0;
})().catch(e=>{console.error(e);process.exit(1)});
