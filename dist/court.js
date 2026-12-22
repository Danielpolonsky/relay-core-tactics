// Full poses in independently seekable 3.2s blocks. The base track carries
// alternate poses, so a 60 Hz phone needn't transfer or decode the other half.
const samples=192,blocks=31,loop=blocks*samples;
const codec={codec:'avc1.420020',codedWidth:360,codedHeight:656,optimizeForLatency:true};
function parse(bytes){
 const data=new DataView(bytes),frames=[];
 let offset=0;
 while(offset<bytes.byteLength){
  const len=data.getUint32(offset,true);offset+=4;
  frames.push(new Uint8Array(bytes,offset,len));offset+=len
 }
 if(frames.length!==samples)throw Error('Incomplete animation');
 return frames
}
function track(channel,fail){
 const files=new Map(),ready=new Map();
 let decoder=null,sent=-1,active=true;
 const load=i=>{
  const key=i%blocks;
  if(!files.has(key)){
   const entry={};files.set(key,entry);
   fetch('lagoon/court-'+key+'-'+channel+'.bin').then(response=>{
    if(!response.ok)throw Error('Animation unavailable');
    return response.arrayBuffer()
   }).then(buf=>entry.frames=parse(buf)).catch(()=>{
    if(!active)return;
    setTimeout(()=>{if(files.get(key)===entry)files.delete(key)},1250)
   })
  }
  return files.get(key).frames
 };
 function reset(at){
  sent=Math.floor(at/samples)*samples;
  decoder=new VideoDecoder({
   output:frame=>{
    if(!active){frame.close();return}
    ready.set(Math.round(frame.timestamp*60/1e6),frame)
   },error:fail
  });
  decoder.configure(codec)
 }
 function pump(at){
  if(!decoder)reset(at);
  const block=Math.floor(at/samples),here=block%blocks;
  load(block);load(block+1);
  if(at%samples>30)load(block+2);
  for(const key of files.keys())if((key+blocks-here)%blocks>2)files.delete(key);
  for(const [n,frame] of ready)if(n<at){frame.close();ready.delete(n)}
  while(sent<at+8&&decoder.decodeQueueSize<12){
   const i=sent%samples,frames=load(Math.floor(sent/samples));
   if(!frames)return;
   decoder.decode(new EncodedVideoChunk({type:i?'delta':'key',timestamp:Math.round(sent*1e6/60),data:frames[i]}));
   sent++
  }
 }
 function close(){
  active=false;
  if(decoder&&decoder.state!=='closed')decoder.close();
  for(const frame of ready.values())frame.close();
  ready.clear();files.clear()
 }
 return {pump,close,get:n=>ready.get(n)}
}
// Recombine the matte on the GPU. The source color is already premultiplied.
// This avoids full-size canvas readback and keeps the sprite independent of the water.
function painter(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true});
 if(!gl){
  const out=canvas.getContext('2d');
  const scratch=typeof OffscreenCanvas==='function'?new OffscreenCanvas(360,656):document.createElement('canvas');scratch.width=360;scratch.height=656;
  const ctx=scratch.getContext('2d',{willReadFrequently:true});
  return frame=>{
   ctx.drawImage(frame,0,0);
   const pixels=ctx.getImageData(0,0,360,656),b=pixels.data,m=360*328*4;
   for(let i=0;i<m;i+=4){
    const a=b[m+i];
    if(a<11){b[i+3]=0;continue}
    if(a<245){
     b[i]=b[i]*255/a;b[i+1]=b[i+1]*255/a;b[i+2]=b[i+2]*255/a;b[i+3]=a
    }
   }
   out.putImageData(pixels,0,0,0,0,360,328)
  }
 }
 const program=gl.createProgram();
 for(const [type,code] of [
  [gl.VERTEX_SHADER,'attribute vec2 xy;varying vec2 uv;void main(){uv=vec2(xy.x*.5+.5,.25-xy.y*.25);gl_Position=vec4(xy,0.,1.);}'],
  [gl.FRAGMENT_SHADER,'precision highp float;varying vec2 uv;uniform sampler2D tex;void main(){vec3 c=texture2D(tex,uv).rgb;float a=texture2D(tex,uv+vec2(0.,.5)).r;a=clamp((a-.025)/.95,0.,1.);gl_FragColor=vec4(min(c,vec3(a)),a);}']
 ]){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Sprite shader unavailable');
 gl.useProgram(program);
 const pos=gl.getAttribLocation(program,'xy');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 return frame=>{
  if(gl.isContextLost())throw Error('Lost sprite surface');
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame);
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
function performer(canvas,onFail){
 let base,extra,draw,disabled=false,failed=false,extraFailed=false,started=false;
 let elapsed=8*samples,last=-1,high=0,stall=0;
 function close(){
  base?.close();extra?.close();base=extra=null;
  started=false;stall=high=0;last=-1
 }
 function unavailable(){
  close();disabled=true;onFail()
 }
 function tick(dt){
  if(disabled)return -1;
  if(failed||!globalThis.VideoDecoder){unavailable();return -1}
  try{
   if(!draw)draw=painter(canvas);
   if(!base)base=track(0,()=>{failed=true});
   if(extraFailed&&extra){extra.close();extra=null}
   if(dt>0&&dt<.013)high++;else high=Math.max(0,high-1);
   // Timestamp quantisation around the refresh boundary must not repeat
   // one pose and skip the next (16.6,16.7,16.7 ms on mobile).
   const target=elapsed+(started?Math.min(dt,.05)*60:0);
   const stride=extra?1:2;
   const nearest=stride*Math.round(target*2/stride);
   // Keep the next sequential pose on small changes in callback latency.
   // Rejoin wall time after a missed vsync or a change in refresh rate.
   const next=last+stride;
   const pose=last>=0&&next%stride===0&&Math.abs(target*2-next)<.78*stride?next:nearest;
   const n=Math.floor(pose/2);
   base.pump(n);
   if(!extraFailed&&high>14&&!extra&&n%samples<4)extra=track(1,()=>{extraFailed=true});
   if(extra)extra.pump(n);
   const odd=pose%2&&extra?.get(n);
   const frame=odd||base.get(n);
   if(!frame){
    stall+=dt;if(stall>3)unavailable();
    return last<0?-1:last%(2*loop)
   }
   stall=0;started=true;elapsed=target;
   const id=2*n+(odd?1:0);
   if(id!==last){draw(frame);last=id}
   return id%(2*loop)
  }catch{unavailable();return -1}
 }
 return {tick,close}
}

// Give the character its own compositor surface and frame clock. A slow
// paint of the water, menus or card UI mustn't block the next pose.
if(typeof document==='undefined'){
 let player,raf=0,last=0,pose=-1;
 function pause(){
  if(raf)cancelAnimationFrame(raf);
  last=raf=0;pose=-1
 }
 function draw(now){
  raf=requestAnimationFrame(draw);
  const id=player.tick(last?Math.min(.064,(now-last)*.001):0);
  last=now;
  if(id>=0&&id!==pose){
   pose=id;postMessage([id,performance.now()])
  }
 }
 onmessage=({data})=>{
  if(data.canvas)player=performer(data.canvas,()=>{pause();postMessage(null)});
  if(data==='pause'||data==='close'){
   pause();if(data==='close')player.close()
  }else if(!raf)raf=requestAnimationFrame(draw)
 }
}
export function createPlayer(surface,fail,onPose){
 let worker,local,timer=0,active=false,current=-1,canvas=surface;
 const stop=()=>{
  clearTimeout(timer);worker?.terminate();worker=null;
  if(canvas!==surface)return;
  const fresh=canvas.cloneNode();
  canvas.replaceWith(fresh);canvas=fresh;
  local=performer(canvas,fail);current=-1
 };
 function start(){
  if(!surface.transferControlToOffscreen||!globalThis.VideoDecoder||!globalThis.Worker){
   local=performer(surface,fail);return
  }
  try{
   worker=new Worker(import.meta.url,{type:'module'});
   worker.onerror=stop;
   worker.onmessage=({data})=>{
    if(!data){stop();return}
    if(!active)return;
    clearTimeout(timer);current=data[0];onPose(current,data[1])
   };
   const off=surface.transferControlToOffscreen();
   worker.postMessage({canvas:off},[off])
  }catch{stop()}
 }
 return {
  get surface(){return canvas},
  get threaded(){return !!worker},
  tick(dt){
   if(!local&&!worker)start();
   if(local){
    const id=local.tick(dt);
    if(id>=0&&id!==current){current=id;onPose(id,performance.now())}
    return id
   }
   if(!active){
    active=true;
    worker.postMessage('play');
    timer=setTimeout(stop,6000)
   }
   return current
  },
  pause(){clearTimeout(timer);active=false;worker?.postMessage('pause')},
  close(){current=-1;worker?.postMessage('close');local?.close()}
 }
}
