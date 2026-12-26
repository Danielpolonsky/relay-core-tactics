// Real workerd/D1 OAuth round-trip with controlled signed Google responses.
// No real provider account, credentials, or remote writes.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path'),fs=require('node:fs');
// An explicit CF_MODULES can select an existing compatible Wrangler dependency directory.
const deps=process.env.CF_MODULES||path.join(process.cwd(),'node_modules');
const {Miniflare,convertV4MiniflareOptions}=require(path.join(deps,'miniflare'));
const esbuild=require(path.join(deps,'esbuild'));
const prefix='/api/auth/google',origin='https://relay-runtime-fixture.test',clientId='runtime-fixture.apps.googleusercontent.com',secret='fixture-only-secret';
const priv=crypto.generateKeyPairSync('rsa',{modulusLength:2048}),jwk={...priv.publicKey.export({format:'jwk'}),kid:'runtime-fixture',alg:'RS256',use:'sig'};
const hash=v=>crypto.createHash('sha256').update(v).digest('base64url'),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const sign=claims=>{const data=enc({alg:'RS256',kid:jwk.kid})+'.'+enc(claims);return data+'.'+crypto.sign('RSA-SHA256',Buffer.from(data),priv.privateKey).toString('base64url')};
const codes=new Map(),calls=[]; let failOn=null;
(async()=>{
 const bundle=await esbuild.build({entryPoints:[path.join(process.cwd(),'server/cloudflare-worker.mjs')],bundle:true,write:false,platform:'neutral',format:'esm',external:['node:*'],logLevel:'silent'});
 const outbound=async req=>{
  const u=new URL(req.url);calls.push(u.origin+u.pathname);
  assert(!req.url.startsWith('https://attacker.invalid'),'provider credential or key redirect was followed');
  if(failOn===req.url)return new Response(null,{status:302,headers:{Location:'https://attacker.invalid/never-follow'}});
  if(req.url==='https://www.googleapis.com/oauth2/v3/certs')return Response.json({keys:[jwk]},{headers:{'Cache-Control':'public, max-age=180'}});
  assert.equal(req.url,'https://oauth2.googleapis.com/token');const f=new URLSearchParams(await req.text()),c=codes.get(f.get('code'));assert(c&&!c.used);c.used=true;
  assert.equal(f.get('grant_type'),'authorization_code');assert.equal(f.get('client_id'),clientId);assert.equal(f.get('client_secret'),secret);assert.equal(f.get('redirect_uri'),origin+prefix+'/callback');assert.equal(hash(f.get('code_verifier')),c.challenge);
  const now=Math.floor(Date.now()/1000),access='fixture-access-only';
  return Response.json({access_token:access,id_token:sign({iss:'https://accounts.google.com',aud:clientId,azp:clientId,sub:c.sub,nonce:c.nonce,iat:now,exp:now+300,at_hash:crypto.createHash('sha256').update(access).digest().subarray(0,16).toString('base64url')})})
 };
 const old={cf:false,d1Persist:false,modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-10-29',compatibilityFlags:['nodejs_compat'],bindings:{GOOGLE_OAUTH_ORIGIN:origin,GOOGLE_OAUTH_CLIENT_ID:clientId,GOOGLE_OAUTH_CLIENT_SECRET:secret,RELAY_PROGRESSION_ENABLED:'1'},d1Databases:{RELAY_DB:'relay-google-runtime-test'},outboundService:outbound};
 const mf=new Miniflare(convertV4MiniflareOptions?convertV4MiniflareOptions(old):old);
 let start;
 try {
  const db=await mf.getD1Database('RELAY_DB');await db.exec(fs.readFileSync(path.join(process.cwd(),'migrations/0001_relay_records.sql'),'utf8').replace(/\r?\n/g,' '));
  const req=(p,{method='GET',body,cookie,auth}={})=>mf.dispatchFetch(origin+p,{redirect:'manual',method,headers:{...(method==='POST'?{Origin:origin,'Content-Type':'application/json','Sec-Fetch-Site':'same-origin'}:{}),...(cookie?{Cookie:cookie}:{}),...(auth?{Authorization:'Bearer '+auth}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const begin=async(sub='oidc-runtime-subject')=>{
   const r=await req(prefix+'/start',{method:'POST',body:{entry:'campaign'}});assert.equal(r.status,200,await r.clone().text());
   const u=new URL((await r.json()).url),s=u.searchParams,raw=r.headers.getSetCookie();const cookie=raw.find(x=>x.startsWith('__Host-RelayGoogleStart=')).split(';')[0],code='local-runtime-code-'+crypto.randomUUID();codes.set(code,{sub,nonce:s.get('nonce'),challenge:s.get('code_challenge')});
   console.log('start: 200, secure host cookie, correct redirect');return {s,cookie,code}
  };
  const callback=async b=>req(prefix+'/callback?'+new URLSearchParams({state:b.s.get('state'),code:b.code,iss:'https://accounts.google.com'}).toString(),{cookie:b.cookie});
  const r=await req(prefix+'/status');assert.deepEqual(await r.json(),{available:true});
  for(const endpoint of ['https://oauth2.googleapis.com/token','https://www.googleapis.com/oauth2/v3/certs']){
   failOn=endpoint;const b=await begin(),before=calls.length,blocked=await callback(b),hits=calls.slice(before);assert.equal(blocked.headers.get('location'),'/google-auth/?result=failed');assert(hits.includes(endpoint));assert(!blocked.headers.getSetCookie().some(x=>x.startsWith('__Host-RelayGoogleFinish=')&&!x.startsWith('__Host-RelayGoogleFinish=;')));assert(!hits.some(x=>x.includes('attacker.invalid')));console.log('PASS rejected upstream redirect without following',endpoint);failOn=null;
  }
  start=await begin();const c=await callback(start);console.log('callback:',c.status,c.headers.get('location'),'outbound endpoints',calls);assert.equal(c.status,303);assert.equal(c.headers.get('location'),'/google-auth/');const finish=c.headers.getSetCookie().find(x=>x.startsWith('__Host-RelayGoogleFinish=')).split(';')[0];assert(finish.length>30);
  const status=await req(prefix+'/complete',{cookie:finish});assert.deepEqual(await status.json(),{needsUsername:true,entry:'campaign'});
  const done=await req(prefix+'/complete',{method:'POST',cookie:finish,body:{username:'RuntimeSubject'}});assert.equal(done.status,200,await done.clone().text());const j=await done.json();assert.equal(j.profile.username,'RuntimeSubject');assert.equal(j.profile.googleOnly,true);
  const profile=await req('/api/accounts',{auth:j.token});assert.equal(profile.status,200);assert.equal((await profile.json()).username,'RuntimeSubject');
  const b2=await begin(),c2=await callback(b2);assert.equal(c2.headers.get('location'),'/google-auth/');const f2=c2.headers.getSetCookie().find(x=>x.startsWith('__Host-RelayGoogleFinish=')).split(';')[0];const s2=await req(prefix+'/complete',{cookie:f2});assert.equal((await s2.json()).needsUsername,false);
  const d2=await req(prefix+'/complete',{method:'POST',cookie:f2,body:{}});assert.equal(d2.status,200);const j2=await d2.json();assert.equal(j2.profile.username,'RuntimeSubject');assert.notEqual(j.token,j2.token);
  assert.equal((await callback(start)).headers.get('location'),'/google-auth/?result=failed');
  console.log('PASS production Worker + actual workerd crypto, native form POST, D1 CAS, secure cookie, signed OIDC signup, returning user and replay rejection');
 }finally{await mf.dispose()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});

