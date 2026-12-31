import {drawPainted} from './actor.js'
// WebGL stage. Each puppet is drawn once into its own small canvas-sized
// texture; the board copy, water reflection, ghosts and shards all reuse it.
export const BOX={x:-340,y:-430,w:680,h:590}
const PAINT_V=`#version 300 es
in vec2 p,uv;uniform vec4 box;out vec2 v;void main(){v=uv;vec2 q=(p-box.xy)/box.zw;gl_Position=vec4(q.x*2.-1.,q.y*2.-1.,0,1);}`
const PAINT_F=`#version 300 es
precision mediump float;in vec2 v;uniform sampler2D t;out vec4 o;void main(){o=texture(t,v,-.55);}`
const SHOW_V=`#version 300 es
in vec2 q;in vec2 uv;in float h;uniform vec4 cam;out vec2 v;out float up;void main(){v=uv;up=h;vec2 p=(q-cam.xy)*cam.zw;gl_Position=vec4(p.x-1.,1.-p.y,0,1);}`
const SHOW_F=`#version 300 es
precision highp float;in vec2 v;in float up;uniform sampler2D t;uniform vec4 flash,melt;uniform vec3 edge;uniform float alpha,ice,water,mirror,time,grey;out vec4 o;
float r(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 u=v;
 if(mirror>0.){u.x+=sin(up*.075+time*2.3)*.0045*(1.+up*.02)+sin(up*.19-time*3.1)*.002;}
 vec4 c=texture(t,u);if(c.a<.004)discard;
 vec2 g=v*vec2(680.,590.);
 if(water>0.&&mirror==0.){float line=sin(g.x*.055+time*4.)*3.+sin(g.x*.021-time*2.7)*3.;if(up<line)discard;float rim=(1.-smoothstep(0.,9.,up-line));c.rgb=mix(c.rgb,vec3(.93,.95,.84)*c.a,rim*.75);}
 vec3 k=c.rgb/c.a;float l=dot(k,vec3(.3,.55,.15));
 k=mix(k,mix(vec3(.13,.36,.47),vec3(.93,1.,.99),smoothstep(.05,.8,l)),ice);
 k=mix(k,flash.rgb,flash.a);
 float a=c.a;
 if(melt.x>0.){
  float e=n(g/19.)*.62+n(g/7.)*.24+melt.z*(up/330.)+melt.w*.0;float cut=melt.x*(1.1+abs(melt.z))-.06+min(0.,melt.z);
  float d=e-cut;if(d<0.)discard;k=mix(edge,k,smoothstep(0.,melt.y,d));a*=smoothstep(0.,.012,d);
 }
 // The same grey and dimming the lesson light lays over the board.
 if(grey>0.)k=vec3(dot(k,vec3(.3,.59,.11)))*.44+vec3(.0198,.0307,.0439);
 if(mirror>0.){k=mix(k,vec3(.1,.27,.29),.5);a*=mirror*(1.-smoothstep(0.,235.,up))*step(0.,up);}
 o=vec4(k*a,a)*alpha;
}`
export class Stage{
 constructor(canvas){
  const gl=this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true});this.canvas=canvas
  if(!gl)throw Error('WebGL 2 is not available')
  const make=(v,f)=>{const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o)||'shader');gl.attachShader(p,o)}gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return {p,u}}
  this.paint=make(PAINT_V,PAINT_F);this.show=make(SHOW_V,SHOW_F)
  this.views=new Map()
  this.quad=gl.createVertexArray();this.quadBuffer=gl.createBuffer();gl.bindVertexArray(this.quad);gl.bindBuffer(gl.ARRAY_BUFFER,this.quadBuffer)
  for(const [n,s,o] of [['q',2,0],['uv',2,8],['h',1,16]]){const l=gl.getAttribLocation(this.show.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,20,o)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  this.surfaces=new Map();this.data=new Float32Array(4000)
 }
 texture(image){
  const gl=this.gl,t=gl.createTexture()
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D)
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);return t
 }
 // Geometry is made the first time a view is drawn and kept with its rig.
 geometry(rig){
  const kept=this.views.get(rig);if(kept)return kept
   const gl=this.gl,vao=gl.createVertexArray(),pos=gl.createBuffer(),uv=gl.createBuffer(),ix=gl.createBuffer();gl.bindVertexArray(vao)
   gl.bindBuffer(gl.ARRAY_BUFFER,pos);gl.bufferData(gl.ARRAY_BUFFER,rig.count*8,gl.DYNAMIC_DRAW);const a=gl.getAttribLocation(this.paint.p,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
   gl.bindBuffer(gl.ARRAY_BUFFER,uv);gl.bufferData(gl.ARRAY_BUFFER,rig.uv,gl.STATIC_DRAW);const b=gl.getAttribLocation(this.paint.p,'uv');gl.enableVertexAttribArray(b);gl.vertexAttribPointer(b,2,gl.FLOAT,false,0,0)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,rig.index,gl.STATIC_DRAW)
  const made={vao,pos};this.views.set(rig,made);return made
 }
 surface(key,density){
  const gl=this.gl,w=Math.round(BOX.w*density),h=Math.round(BOX.h*density);let s=this.surfaces.get(key)
  if(!s){s={tex:gl.createTexture(),fbo:gl.createFramebuffer()};this.surfaces.set(key,s)}
  if(s.w!==w){s.w=w;s.h=h;gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
   gl.bindFramebuffer(gl.FRAMEBUFFER,s.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,s.tex,0)}
  return s
 }
 drop(key){const s=this.surfaces.get(key);if(s){this.gl.deleteTexture(s.tex);this.gl.deleteFramebuffer(s.fbo);this.surfaces.delete(key)}}
 draw(puppet,density){
  if(puppet.rig.actor)return drawPainted(this,puppet,this.surface(puppet,density),BOX)
  const gl=this.gl,s=this.surface(puppet,density),v=this.geometry(puppet.rig)
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.fbo);gl.viewport(0,0,s.w,s.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.useProgram(this.paint.p);gl.uniform4f(this.paint.u.box,BOX.x,BOX.y,BOX.w,BOX.h);gl.bindTexture(gl.TEXTURE_2D,puppet.rig.texture)
  gl.bindVertexArray(v.vao);gl.bindBuffer(gl.ARRAY_BUFFER,v.pos);gl.bufferSubData(gl.ARRAY_BUFFER,0,puppet.buffer.subarray(0,puppet.rig.count*2))
  gl.drawElements(gl.TRIANGLES,puppet.rig.index.length,gl.UNSIGNED_SHORT,0)
  return s
 }
 snapshot(puppet,key){
  const gl=this.gl,s=this.surfaces.get(puppet);if(!s)return
  const d=this.surface(key,s.w/BOX.w);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,s.fbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,d.fbo);gl.blitFramebuffer(0,0,s.w,s.h,0,0,d.w,d.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);return d
 }
 begin(cam,time){
  const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.useProgram(this.show.p);gl.uniform4f(this.show.u.cam,cam.x,cam.y,2/cam.w,2/cam.h);gl.uniform1f(this.show.u.time,time);gl.bindVertexArray(this.quad)
 }
 // corners: [boardX, boardY, u, v, height above water] per vertex, as triangles
 blit(key,verts,look,{mirror=0,alpha=1,grey=0}={}){
  const gl=this.gl,s=this.surfaces.get(key),u=this.show.u;if(!s)return
  if(verts.length>this.data.length)this.data=new Float32Array(verts.length*2)
  this.data.set(verts);gl.bindBuffer(gl.ARRAY_BUFFER,this.quadBuffer);gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,verts.length),gl.DYNAMIC_DRAW)
  gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.uniform4f(u.flash,...look.flashTone,look.flash);gl.uniform4f(u.melt,look.dissolve,look.band??.1,look.dir??0,0);gl.uniform3f(u.edge,...look.edge)
  gl.uniform1f(u.alpha,alpha*look.alpha);gl.uniform1f(u.ice,look.ice);gl.uniform1f(u.water,look.water);gl.uniform1f(u.mirror,mirror);gl.uniform1f(u.grey,grey)
  gl.drawArrays(gl.TRIANGLES,0,verts.length/5)
 }
}
