// In tools/angler, build fisher.cpp with a C++17 compiler, e.g.
// cl /O2 /fp:fast /std:c++17 /EHsc fisher.cpp
// Then run node pack.cjs with sharp installed. Optional arguments are
// sheet numbers (0..63). Copy the resulting crop boxes into living-garden.js.
const sharp=require('sharp'),fs=require('fs'),exec=require('util').promisify(require('child_process').execFile);
const path=require('node:path'),os=require('node:os');
const out=path.resolve(__dirname,'../../dist/lagoon')+'/',w=360,h=328;
const frame=t=>sharp(fs.readFileSync(t+'.raw'),{raw:{width:3*w,height:3*h,channels:4}});
const exe=path.join(__dirname,process.platform==='win32'?'fisher.exe':'fisher');
const boxes=[];
async function make(page){
 let x1=w,y1=h,x2=0,y2=0;
 let frames=[];
 for(let i=0;i<48;i+=12){
  let times=Array.from({length:12},(_,k)=>((48*page+i+k)/60).toFixed(5));
  await exec(exe,times);
  for(const t of times){
   let raw=await frame(t).resize(w,h).raw().toBuffer();
   fs.unlinkSync(t+'.raw');
   frames.push(raw);
   for(let k=3;k<raw.length;k+=4)if(raw[k]>8){
    let x=(k>>2)%w,y=Math.floor((k>>2)/w);
    x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
   }
  }
 }
 if(!x1||!y1||x2>=w-1||y2>=h-1)throw Error('clip '+page+': '+[x1,x2,y1,y2]);
 let left=Math.max(0,x1-3),top=Math.max(0,y1-3),width=Math.min(w-left,x2-left+4),height=Math.min(h-top,y2-top+4);
 if(width%2){if(left+width===w)left--;width++}if(height%2){if(top+height===h)top--;height++}
 let tiles=[];
 for(let [i,input] of frames.entries()){
  const img=await sharp(input,{raw:{width:w,height:h,channels:4}}).extract({left,top,width,height}).raw().toBuffer();
  tiles.push({input:img,raw:{width,height,channels:4},left:i%6*width,top:Math.floor(i/6)*height});
 }
 let file=out+'royal-'+page+'.webp';
 await sharp({create:{width:6*width,height:8*height,channels:4,background:'#0000'}}).composite(tiles).webp({quality:79,alphaQuality:88,effort:3,smartSubsample:true}).toFile(file);
 console.log(page,left,top,width,height,fs.statSync(file).size);
 boxes[page]=[left,top,width,height];
}
let queue=process.argv.slice(2).map(Number);
if(!queue.length)queue=Array.from({length:64},(_,i)=>i);
if(queue.some(i=>!Number.isInteger(i)||i<0||i>63)||new Set(queue).size!==queue.length)throw Error('Specify distinct sheet numbers 0..63');
const cwd=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'relay-angler-'));
process.chdir(tmp);
async function run(){while(queue.length)await make(queue.shift())}
Promise.all(Array.from({length:4},()=>run())).then(()=>{process.chdir(cwd);fs.rmdirSync(tmp);console.log(JSON.stringify(boxes))}).catch(e=>{console.error(e);process.exitCode=1});
