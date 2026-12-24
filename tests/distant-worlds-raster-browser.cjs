// Real Chromium raster proof of all current card pixels against exact
// previously public Pocket Gardens. The two white cutout repairs have explicit
// additional original-white pixel masks, not an expanded general allowance.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const dist=path.resolve(__dirname,'../dist'),manifest=JSON.parse(fs.readFileSync(path.join(dist,'foliage-atmosphere/manifest.json'))),out=process.env.RELAY_ART_QA_OUT||'/tmp/relay-distant-worlds-final-ui',oldCommit='f79609d7b705a7afd02985d721ccd69d3a402740',origin='https://relay-raster-audit.test';fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(origin+'/**',async route=>{const u=new URL(route.request().url());if(u.pathname==='/')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><body></body>'});const m=u.pathname.match(/^\/(old|new|source)\/([a-z0-9_]+)$/);if(!m)return route.fulfill({status:404,body:'Not found'});const [_,mode,id]=m;if(!manifest[id])return route.fulfill({status:404,body:'Unknown card'});let data;if(mode==='old')data=execFileSync('git',['show',oldCommit+':dist/foliage-atmosphere/'+id+'.svg'],{maxBuffer:8e6});else data=fs.readFileSync(path.join(dist,mode==='source'?'foliage/'+id+'.webp':'foliage-atmosphere/'+id+'.svg'));return route.fulfill({status:200,contentType:mode==='source'?'image/webp':'image/svg+xml',body:data});});
 await p.goto(origin);const result=await p.evaluate(async manifest=>{
 const canvas=document.createElement('canvas');canvas.width=330;canvas.height=490;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const load=async url=>{const i=new Image();i.src=url;await i.decode();ctx.clearRect(0,0,330,490);ctx.drawImage(i,0,0);return ctx.getImageData(0,0,330,490).data};
 const markup=paths=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="330" height="490">'+paths+'</svg>');
 const output=[];
 for(const [id,record] of Object.entries(manifest)){
  const old=await load('/old/'+id),next=await load('/new/'+id),svg=await(await fetch('/new/'+id)).text();
  const core=svg.match(/<path d="([^"]+)" fill="url\(#candidate\)" fill-rule="evenodd" opacity="\.96"\/>/),extra=svg.match(/<path data-cutout-repair="legacy-white-hole" d="([^"]+)" fill="url\(#candidate\)" opacity="1"\/>/);if(!core)throw Error(id+' no immutable mask');
  const first='<path d="'+core[1]+'" fill="white" fill-rule="evenodd"/>';
  const add=extra?'<path d="'+extra[1]+'" fill="white"/>':'';
  const mask=await load(markup(first+add));let addedPixels=0,nonWhite=0;
  if(extra){const addMask=await load(markup(add)),original=await load('/source/'+id);for(let i=0;i<addMask.length;i+=4)if(addMask[i+3]>0){addedPixels++;let [r,g,b]=original.slice(i,i+3),lo=Math.min(r,g,b),hi=Math.max(r,g,b);if(!(lo>160&&hi-lo<60))nonWhite++;}}
  let bad=0,near=0,inside=0,protectedPixels=0;
  for(let i=0;i<old.length;i+=4){let diff=Math.max(Math.abs(old[i]-next[i]),Math.abs(old[i+1]-next[i+1]),Math.abs(old[i+2]-next[i+2]),Math.abs(old[i+3]-next[i+3]));if(mask[i+3]>0){if(diff)inside++;continue;}protectedPixels++;if(!diff)continue;const pt=i/4,x=pt%330,y=~~(pt/330);let boundary=false;for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++)if(x+xx>=0&&x+xx<330&&y+yy>=0&&y+yy<490&&mask[(pt+yy*330+xx)*4+3]>0)boundary=true;if(boundary&&diff<=1)near++;else bad++;}
  output.push({id,bad,near,inside,protectedPixels,addedPixels,nonWhite});
 }
 return output;
 },manifest);
 assert.equal(result.length,143);for(const r of result){assert.equal(r.bad,0,JSON.stringify(r));assert(r.inside>18000,JSON.stringify(r));assert.equal(r.nonWhite,0,JSON.stringify(r));assert.equal(r.addedPixels,manifest[r.id].distantWorlds.legacyWhiteCutoutRepair?.pixels||0,r.id);}
 assert.deepEqual(errors,[]);const totals=result.reduce((a,r)=>({protectedPixels:a.protectedPixels+r.protectedPixels,nonBoundaryChanges:a.nonBoundaryChanges+r.bad,legacyWhiteCutoutPixels:a.legacyWhiteCutoutPixels+r.addedPixels}),{protectedPixels:0,nonBoundaryChanges:0,legacyWhiteCutoutPixels:0});
 fs.writeFileSync(path.join(out,'raster-proof.json'),JSON.stringify({predecessor:oldCommit,totals,records:result},null,2));console.log('PASS 143 actual full card SVG raster proofs',totals);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
