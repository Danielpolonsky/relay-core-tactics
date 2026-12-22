// Offline full-body sprite encoder. From work/frames, run ../../tools/angler/fisher.exe batch 0 11904 at 120 Hz.
// The first track plays independently at 60 Hz. Interleave the second for 120 Hz screens.
// Usage: node encode.cjs 0 31. Requires Playwright and a Chromium build with AVC.
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
const base=path.resolve(__dirname,'../../work/frames'),dest=path.resolve(__dirname,'../../dist/lagoon');
const [start,end,only]=process.argv.slice(2).map(Number);
const server=http.createServer(async(req,res)=>{
 const match=/^\/(\d+)$/.exec(req.url);
 if(!match){res.end('<!doctype html><title>Offline sprite baker</title>');return}
 try{
 const b=await fs.promises.readFile(path.join(base,match[1]+'.rgb'));
 res.setHeader('Content-Type','application/octet-stream');res.end(b);
 }catch{res.writeHead(404);res.end()}
});
(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_BIN?{executablePath:process.env.BROWSER_BIN}:{}),args:['--disable-gpu']});
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const p=await browser.newPage();p.on('console',m=>console.log(m.text().slice(0,150)));await p.goto('http://127.0.0.1:'+server.address().port);
 for(let block=start;block<end;block++)for(const track of (only==null?[0,1]:[only])){
 const data=await p.evaluate(async ({block,track})=>{
  const out=[];let problem;
  const enc=new VideoEncoder({output(c){
   const frame=new Uint8Array(c.byteLength+4);new DataView(frame.buffer).setUint32(0,c.byteLength,true);c.copyTo(frame.subarray(4));
   out.push({timestamp:c.timestamp,frame,type:c.type});
  },error:e=>problem=e});
  const config={codec:'avc1.420020',avc:{format:'annexb'},width:360,height:656,framerate:60,bitrate:1150000,latencyMode:'quality',hardwareAcceleration:'prefer-software'};
  enc.configure(config);
  for(let i=0;i<192;i+=6){
    const buffers=await Promise.all(Array.from({length:6},async(_,k)=>{
     const r=await fetch('/'+(block*384+2*(i+k)+track));if(!r.ok)throw Error('Missing frame '+i);return r.arrayBuffer()
    }));
    for(const [k,b] of buffers.entries()){
     if(problem)throw problem;
     const frame=new VideoFrame(b,{format:'RGBA',codedWidth:360,codedHeight:656,timestamp:Math.round((i+k)*1e6/60)});
     enc.encode(frame,{keyFrame:i+k===0});frame.close();
    }
    while(enc.encodeQueueSize>10)await new Promise(r=>setTimeout(r,4));
  }
  await enc.flush();enc.close();
  if(out.length!==192||out[0].type!=='key'||out.some((v,i)=>v.timestamp!==Math.round(i*1e6/60)))throw Error('Incorrect output '+out.length);
  const bytes=new Uint8Array(await new Blob(out.map(x=>x.frame)).arrayBuffer());let result='';
  for(let j=0;j<bytes.length;j+=20000)result+=String.fromCharCode(...bytes.subarray(j,j+20000));return btoa(result)
 },{block,track});
 const b=Buffer.from(data,'base64');
 fs.writeFileSync(path.join(dest,'court-'+block+'-'+track+'.bin'),b);console.log(block,track,b.length);
 }
 }finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});