// Buildings on the living board: a small player with the same handles as the game's Puppet, so the crew stage can sort, light, strike and
// dissolve them like anybody else. One coat, one view; the body never turns. rigs.js loads each kind when a match can build it.
import {skinned} from './actor.js'
import {bodies,body,isBuilding,sheetOf} from './rigs.js'
const {abs,min,max,hypot}=Math
export const isModel=isBuilding
// Clip names as the stage knows them. After a collapse the rubble lies a moment and then dissolves.
const CLIPS={act:{length:1.35,beat:.5,events:[]},hit:{length:.62,beat:0,events:[]},spawn:{length:1.25,land:.74,events:[[.74,'land']]},leave:{length:1.25,events:[]},die:{length:2.5,melt:[1.75,2.4],events:[[.62,'thud']]}}
const SAY={act:['act',1.35],hit:['hit',.62],spawn:['build',1.25],leave:['leave',1.25],die:['destroyed',1.75]}
export const buildingLib={clips:CLIPS,pace:0}
export class Model{
 constructor(id,texture,{seed=1}={}){
  this.id=id;this.home='front';this.seed=seed;this.lib=buildingLib;this.rig={texture,actor:{id,view:'front',face:1,building:true},marks:{}}
  this.body=bodies[id].make({seed});this.quads=new Float32Array(bodies[id].MAX*5);this.quadCount=0;this.runs=[]
  this.pos=[0,0];this.scale=1;this.flip=1;this.aim=[1,0];this.power=1;this.clip=null;this.at=0;this.rate=1;this.stop=0;this.move=null;this.points={};this.width=1
  this.look={flash:0,flashTone:[1,.98,.9],dissolve:0,ice:0,water:0,alpha:1,edge:[.09,.2,.24]};this.fidget=1e9;this.update(0)
 }
 skin(){skinned(this.body,this)}
 get(){return 0}
 along(){return [0,0]}
 place(x,y){return [this.pos[0]+x*this.scale,this.pos[1]+y*this.scale]}
 world(n){const q=this.body.points()[n==='tip'?'tip':'head'];return this.place(q[0],q[1])}
 // The body stays as it stands; only where a barrel points, or a blow comes from, follows.
 face(view,flip){if(flip)this.flip=flip}
 toward(dx,dy){const d=hypot(dx,dy)||1;this.aim=[abs(dx)/d,dy/d];if(abs(dx)>1)this.flip=dx<0?-1:1}
 release(){this.done?.('cut');this.clip=null;this.hold=false}
 play(name,{aim,events={},hold=false,rate=1}={}){
  const c=CLIPS[name];if(!c)return Promise.resolve('none')
  this.done?.('cut');if(aim)this.aim=aim
  this.clip=c;this.playing=name;this.at=0;this.rate=rate;this.hold=hold||name==='die'||name==='leave';this.fresh=true
  this.queue=c.events.map(([t,k])=>[t,()=>events[k]?.(k)])
  return new Promise(ok=>{this.done=r=>{this.done=null;ok(r)}})
 }
 update(dt){
  if(this.stop>0){this.stop-=dt;dt*=.06}
  if(this.clip){
   this.at+=dt*this.rate
   while(this.queue.length&&this.queue[0][0]<=this.at)this.queue.shift()[1]()
   if(this.clip&&this.at>=this.clip.length){if(!this.hold)this.clip=null;this.done?.('end')}
  }
  const [act,length]=this.clip?SAY[this.playing]:['idle',0]
  this.body.update(min(dt,.05),{act,fresh:!!this.fresh,at:this.clip?this.at:0,length,beat:act==='act'?.5:0,land:act==='build'?.74:0,melt:act==='destroyed'?1.32:0,aim:this.aim,flip:this.flip,view:'front',home:'front',power:this.power});this.fresh=false
  const s=this.body.shown();this.mime={shown:[act,'front',this.flip,0,1],busy:s.busy}
 }
}
// One texture per kind of building and stage. Null until its files are here; whoever fails keeps the drawn piece.
const kept=new WeakMap()
const coats=stage=>{let mine=kept.get(stage);if(!mine)kept.set(stage,mine=new Map());return mine}
export function coat(stage,id,then){
 const mine=coats(stage);if(mine.has(id))return mine.get(id)||null
 mine.set(id,null)
 body(id).then(()=>sheetOf(id)).then(image=>{if(mine.get(id)===null)mine.set(id,stage.texture(image));then?.()}).catch(e=>{console.warn(e);if(mine.get(id)===null)mine.set(id,undefined);then?.()})
 return null
}
export const coated=(stage,id)=>coats(stage).has(id)
export function keepCoats(stage,ids){
 const mine=coats(stage)
 for(const [id,texture] of mine)if(texture!==null&&(!texture||!ids.has(id))){if(texture)stage.gl.deleteTexture(texture);mine.delete(id)}
}
