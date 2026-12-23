import test from 'node:test';
import A from 'node:assert/strict';
import {LEAF_PIGMENT,pigmentChannel,gradeLeafAtlas,leafPigmentFilter,standingGenerals,boardPoint,currentGeneralPose,updateGeneralCenters,boundedPadDisplacement,ambienceAvailable} from '../dist/pond-visual.js';
test('Pigment grade keeps light dewdrop endpoints and darkens ordinary green without gray',()=>{
 const old=[178,187,44],grade=[pigmentChannel(old[0],LEAF_PIGMENT.R),pigmentChannel(old[1],LEAF_PIGMENT.G),pigmentChannel(old[2],LEAF_PIGMENT.B)];
 A.ok(grade[0]<old[0]&&grade[1]<old[1]&&grade[1]>grade[0]&&grade[0]>grade[2]);A.ok(grade[1]/old[1]>.82&&grade[1]/old[1]<.99);A.ok(grade[1]-grade[0]>old[1]-old[0]);
 for(const c of Object.values(LEAF_PIGMENT)){A.equal(pigmentChannel(0,c),0);A.equal(pigmentChannel(255,c),255);}
 A.match(leafPigmentFilter(),/pond-olive/);
});
test('Atlas grading preserves crystal and transparent pixels exactly, only ordinary leaf RGB changes',()=>{
 const width=7*4,height=7*3,data=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<data.length;i+=4)data.set([178,187,44,241],i);
 data.set([99,116,77,0],4);const original=data.slice();A.ok(gradeLeafAtlas(data,width,height,{cols:7,cellWidth:4,cellHeight:3}));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4,k=Math.floor(y/3)*7+Math.floor(x/4);A.equal(data[i+3],original[i+3]);if([16,19,20,28,29,32].includes(k)||!original[i+3])A.deepEqual(data.slice(i,i+4),original.slice(i,i+4));else A.notDeepEqual(data.slice(i,i+3),original.slice(i,i+3));}
});
test('Only real living generals ever emit environmental effects (including no-general Heist)',()=>{
 const unit=(id,characterId,isGeneral,health=12,position={q:0,r:0})=>({id,characterId,isGeneral,health,position,team:id[0]});
 const units=new Map([['a',unit('S:mechanarch','mechanarch',true)],['b',unit('N:wintermere','wintermere',true)],['c',unit('N:zip','zip',false)],['d',unit('S:kingbriar','kingbriar',true,0)],['e',unit('S:matriarch','matriarch',true,12,null)]]);
 A.deepEqual(standingGenerals(units),[{id:'S:mechanarch',characterId:'mechanarch',team:'S'},{id:'N:wintermere',characterId:'wintermere',team:'N'}]);
 A.deepEqual(standingGenerals(new Map([['crew',units.get('c')]])),[]);
});
test('General ambient centers track actual affine animated position under scaling, North mirror and zoom; removed source fades',()=>{
 const board={a:.5,b:0,c:0,d:.42,e:17,f:52},north={a:-.8,b:.2,c:.1,d:-.7,e:400,f:300};
 const project=(m,p)=>({e:m.a*p.x+m.c*p.y+m.e,f:m.b*p.x+m.d*p.y+m.f});
 for(const m of [board,north,{a:1.8,b:0,c:0,d:1.7,e:4,f:-30}]){const p={x:370,y:401},q=boardPoint(m,project(m,p));A.ok(Math.abs(q.x-p.x)<1e-9&&Math.abs(q.y-p.y)<1e-9);}
 const roster=[{id:'S:mechanarch',characterId:'mechanarch',team:'S'}],cache=new Map();let p={x:370,y:401};
 for(let i=0;i<5;i++)updateGeneralCenters(roster,cache,board,()=>({matrix:project(board,p),opacity:1}),.065);
 A.equal(cache.get(roster[0].id).opacity,1);p={x:410,y:430};const moving=updateGeneralCenters(roster,cache,board,()=>({matrix:project(board,p),opacity:.5}),.04)[0];A.ok(Math.abs(moving.x-p.x)<1e-9&&Math.abs(moving.y-p.y)<1e-9);A.equal(moving.opacity,.5);
 const fade=updateGeneralCenters([],cache,board,()=>null,.04)[0];A.ok(fade.opacity<moving.opacity&&fade.opacity>0,'removed effect never flashes brighter');
 for(let i=0;i<7;i++)updateGeneralCenters([],cache,board,()=>null,.065);A.equal(cache.size,0);
 A.equal(boardPoint({a:0,b:0,c:0,d:0,e:0,f:0},{e:1,f:2}),null);
});
test('Ripple displacement cannot alter crystal, structure/core, active legal-highlight or base coordinates',()=>{
 const v={dx:44,dy:-44,tilt:5},p={x:20,y:30,key:'0,0'};
 A.deepEqual(boundedPadDisplacement(p,v),{dx:2.6,dy:-2.8,tilt:.025});
 A.deepEqual(boundedPadDisplacement({...p,occupied:true,busy:true},v),{dx:0,dy:-1.5,tilt:0});
 for(const q of [{rock:true},{base:true},{busy:true},{color:'aqua',occupied:true},{color:'coral'},{color:'pearl'}])A.deepEqual(boundedPadDisplacement({...p,...q},v),{dx:0,dy:0,tilt:0});
 A.deepEqual(boundedPadDisplacement(p,{dx:Infinity,dy:NaN,tilt:undefined}),{dx:0,dy:0,tilt:0});A.deepEqual(p,{x:20,y:30,key:'0,0'});
});
test('Capability gate honors old viewers, reduced-motion preference, and pause/hidden page',()=>{
 const doc=()=>({defaultView:{CSS:{supports:()=>true},CanvasRenderingContext2D:class{},Path2D:class{},matchMedia:()=>({matches:false})},hidden:false,body:{classList:{contains:()=>false}}});
 const d=doc();A.equal(ambienceAvailable(d),true);d.hidden=true;A.equal(ambienceAvailable(d),false);
 const r=doc();r.body.classList.contains=()=>true;A.equal(ambienceAvailable(r),false);
 const old=doc();old.defaultView.CSS.supports=()=>false;A.equal(ambienceAvailable(old),false);
 const pref=doc();pref.defaultView.matchMedia=()=>({matches:true});A.equal(ambienceAvailable(pref),false);
});

test('Reused pose follows visual interpolation and opacity; stale or absent pose only uses real board pad',()=>{
 const pad={x:110,y:90},point={x:101,y:88},sample={point,opacity:.35,stamp:100};
 A.equal(currentGeneralPose(sample,pad,116),sample);A.deepEqual(currentGeneralPose(sample,pad,500),{point:pad,opacity:1});
 A.equal(currentGeneralPose({point:{x:NaN,y:12},stamp:100},null,116),null);
 const roster=[{id:'S:g',characterId:'mechanarch',team:'S'}],cache=new Map();
 for(let i=0;i<5;i++)updateGeneralCenters(roster,cache,null,()=>currentGeneralPose(sample,pad,116),.065);
 A.equal(cache.get('S:g').x,101);A.equal(cache.get('S:g').opacity,.35);
 A.equal(updateGeneralCenters(roster,cache,null,()=>currentGeneralPose(sample,pad,500),.065)[0].x,110);
});
