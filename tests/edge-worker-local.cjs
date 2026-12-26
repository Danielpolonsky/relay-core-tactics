const os=require('node:os'),old=os.networkInterfaces;os.networkInterfaces=()=>{try{return old();}catch{return {lo:[{address:'127.0.0.1',netmask:'255.0.0.0',family:'IPv4',mac:'00:00:00:00:00:00',internal:true,cidr:'127.0.0.1/8'}]};}};
// Optional executable local-runtime regression: npm install / npm ci, then
// node tests/edge-worker-local.cjs. No Cloudflare credentials or real data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),deps=process.env.RELAY_WORKER_TEST_DEPS?require('node:module').createRequire(path.join(process.env.RELAY_WORKER_TEST_DEPS,'package.json')):require;
const {Miniflare,convertV4MiniflareOptions}=deps('miniflare'),{build}=deps('esbuild');
(async()=>{
 const root=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'relay-edge-runtime-')),outfile=path.join(temp,'relay-worker.mjs');
 await build({entryPoints:[path.join(root,'server/cloudflare-worker.mjs')],bundle:true,format:'esm',platform:'neutral',target:'es2022',external:['node:*'],outfile});
 const opts={cf:false,d1Persist:false,modules:true,compatibilityDate:'2026-10-29',compatibilityFlags:['nodejs_compat'],limits:{cpuMs:10}};
 const make=o=>new Miniflare(convertV4MiniflareOptions?convertV4MiniflareOptions(o):o);
 const probe=make({...opts,script:'export default {fetch(){let n=0;for(let i=0;i<8000000;i++) n+=Math.sin(i);return new Response(String(n))}}'});
 try{const t=performance.now(),r=await probe.dispatchFetch('http://localhost/');console.log('CPU sentinel',r.status,Math.round(performance.now()-t),'ms; local budget enforcement:',r.status===200?'NOT enforced':'possibly enforced');await r.text();}finally{await probe.dispose();}
 const mf=make({...opts,script:fs.readFileSync(outfile,'utf8'),bindings:{RELAY_PROGRESSION_ENABLED:'1'},d1Databases:{RELAY_DB:'edge-qa-only'}});
 try{const db=await mf.getD1Database('RELAY_DB');await db.exec(fs.readFileSync(path.join(root,'migrations/0001_relay_records.sql'),'utf8').replaceAll('\n',' '));
 const request=async(path,token,body)=>{const result=await mf.dispatchFetch('http://localhost'+path,{method:body?'POST':'GET',headers:{origin:'http://localhost',...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const text=await result.text();let data;try{data=JSON.parse(text);}catch{throw Error(result.status+': '+text.slice(0,150));}return {code:result.status,...data};};
 const a=await request('/api/accounts',null,{op:'signup',username:'workerdedgeqa',password:'local-fixture-only'});console.log('signup',a.code);assert.equal(a.code,201,JSON.stringify(a));let p=await request('/api/progression',a.token);assert.equal(p.code,200);assert.equal((await request('/api/progression',a.token,{op:'mutate',command:{type:'starter',faction:'robots'},expectedRevision:p.profile.revision,requestId:'local-edge-starter'})).code,200);
 const r=await request('/api/ranked',a.token,{op:'start',mode:'campaign',stageId:'squirrels-stash-keepers',deckId:'assault_robots_easy'});console.log('start',r.code,r.room?.state?.activeTeam);assert.equal(r.code,200,JSON.stringify(r));
 let current=r;if(current.room.state.activeTeam==='S')current=await request('/api/ranked',a.token,{op:'command',matchId:current.room.id,revision:current.room.revision,requestId:'workerd-legal-end',command:{type:'end'}});
 const id=current.room.id,rev=current.room.revision,snap=await request('/api/ranked?snapshot=1',a.token);assert.equal(snap.room.revision,rev);const a1=await request('/api/ranked',a.token,{op:'advance',matchId:id,revision:rev});assert.equal(a1.code,200,JSON.stringify(a1));assert.equal(a1.room.revision,rev+1);const a2=await request('/api/ranked',a.token,{op:'advance',matchId:id,revision:rev});assert.equal(a2.room.revision,rev+1);console.log('PASS Workerd D1 actual auth, snapshot, AI step and stale retry',{id:id.slice(0,12),rev,after:a1.room.revision});
 }finally{await mf.dispose();fs.rmSync(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
