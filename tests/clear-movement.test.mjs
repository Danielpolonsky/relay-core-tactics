import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';
import * as E from '../dist/engine.js';import * as T from '../dist/training.js';import {walked,crossings} from '../dist/ferry/combat.js';
E.configureClient(createRequire(import.meta.url)('../dist/content.json'));
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n'),K='S:zip';
// Tutorial 1, turn two: Kiro can walk three hexes and stands beside the rival general.
function position(steps=99){
 let run=T.createTraining(1,21);
 for(let i=0;i<steps&&run.step!=='finish';i++){const {s,step}=run,{expect,id,actorId,action}=T.current(s,step);
  run=T.advance(s,step,['inspect','next','end'].includes(expect)?{type:expect,...(id?{id}:{})}:E.legalActions(s,{mode:action||expect,actorId}).find(a=>T.allowed(s,step,a)))}
 return run.s
}
const S=position(),go=(command,prev=S)=>({E,command,prev,next:E.apply(prev,command)}),keys=p=>p&&p.map(E.key);

test('every legal walk reports exactly the hexes crossed, starting hex first',()=>{
 const orders=E.legalActions(S,{mode:'step',actorId:K});assert(orders.some(a=>a.path.length===3));
 for(const a of orders)assert.deepEqual(keys(walked(go(a))),[S.units[K].position,...a.path].map(E.key));
});
test('a walk that a rule stops early keeps only the visited prefix',()=>{
 const a=E.legalActions(S,{mode:'step',actorId:K}).find(a=>a.path.length===3),x=go(a);
 x.next.units[K].position={...a.path[1]};
 assert.deepEqual(keys(walked(x)),[S.units[K].position,a.path[0],a.path[1]].map(E.key));
 x.next.units[K].position=null;assert.equal(walked(x),null,'knocked out on the way');
});
test('attacks, turn ends, gates, swaps, blinks, shoves and bare snapshots claim no route',()=>{
 const jab=E.legalActions(S,{mode:'jab',actorId:K})[0];assert.equal(walked(go(jab)),null);
 assert.equal(walked(go({type:'end'})),null);
 const next=structuredClone(S),to=E.cells(S).find(p=>!E.at(S,p)&&E.dist(p,S.units[K].position)===1);next.units[K].position={...to};
 const moved=command=>walked({E,prev:S,next,command:{actorId:K,...command}});
 assert.equal(moved({type:'travel',path:[to]}),null,'gate');
 assert.equal(moved({type:'remote'}),null,'redacted seat');
 assert.equal(moved({type:'play',hex:to}),null,'blink, even to a neighbour');
 assert.equal(walked({E,prev:S,next,command:{type:'play',actorId:'S:sentinel'}}),null,'somebody else was shoved');
 const swap=structuredClone(S),k=S.units[K].position,o=S.units['S:sentinel'].position;swap.units[K].position={...o};swap.units['S:sentinel'].position={...k};
 assert.equal(walked({E,prev:S,next:swap,command:{type:'basic',action:'step',actorId:K,path:[o]}}),null,'swap');
 const far=E.cells(S).find(p=>!E.at(S,p)&&E.dist(p,k)>4),blink=structuredClone(S);blink.units[K].position={...far};
 assert.equal(walked({E,prev:S,next:blink,command:{type:'play',actorId:K,path:[to]}}),null,'landed off the path');
});
test('a reserved Bramble step is one walked hex',()=>{
 const next=structuredClone(S),from=S.units[K].position,to=E.cells(S).find(p=>!E.at(S,p)&&E.dist(p,from)===1);next.units[K].position={...to};
 assert.deepEqual(keys(walked({E,prev:S,next,command:{type:'ownedBrambleMove',actorId:K,k:'retreat',p:to}})),[from,to].map(E.key));
});
test('taking ground from the fallen is a walked step',()=>{
 const next=structuredClone(S),foe=S.units['N:matriarch'].position;next.units['N:matriarch'].position=null;next.units[K].position={...foe};
 assert.deepEqual(keys(walked({E,prev:S,next,command:{type:'basic',action:'jab',actorId:K,targetId:'N:matriarch'}})),[S.units[K].position,foe].map(E.key));
});
test('a hex turns as the unit passes into it',()=>{
 const pts=[{x:0,y:0},{x:76,y:0},{x:38,y:57}],n=40,L=76+Math.hypot(38,57);
 const frames=Array.from({length:n+1},(_,i)=>{const d=i/n*L,[a,b,t]=d<=76?[pts[0],pts[1],d/76]:[pts[1],pts[2],(d-76)/(L-76)];return {offset:i/n,transform:`translate(${(a.x+(b.x-a.x)*t).toFixed(2)}px,${(a.y+(b.y-a.y)*t).toFixed(2)}px)`}});
 const [a,b]=crossings(frames,pts);assert(Math.abs(a-38/L)<.05,a);assert(Math.abs(b-(76+(L-76)/2)/L)<.05,b);
});

// The painted board, reduced to what the route touches.
async function field(){
 const tile=k=>({dataset:{wrap:k},classList:{contains:()=>false,toggle(){}}}),layer={children:[]};
 const board={dataset:{},viewBox:{baseVal:{x:0,y:0,width:700,height:900}},classList:{add(){},remove(){},toggle(){}},style:{setProperty(){},getPropertyValue:()=>""},setAttribute(){},getAttribute:()=>null,getBoundingClientRect:()=>({width:390,height:600}),querySelectorAll:()=>[],closest:()=>null,parentElement:null,
  querySelector:q=>q==='#tiles'?layer:{style:{setProperty(){},getPropertyValue:()=>""},classList:{add(){},remove(){},toggle(){}},setAttribute(){},removeAttribute(){},getAttribute:()=>null,querySelector:()=>null,querySelectorAll:()=>[],set innerHTML(_){} }};
 globalThis.document??={body:{classList:{contains:c=>c==='ferry-ui'}},querySelector:()=>board,querySelectorAll:()=>[],getElementById:id=>id==='board'?board:id==='ff-forecast'?null:{children:[],querySelectorAll:()=>[]}};
 globalThis.ResizeObserver??=class{observe(){}};globalThis.matchMedia??=()=>({matches:false});globalThis.innerWidth??=390;globalThis.innerHeight??=844;
 const F=await import('../dist/ferry/field.js'),cells=E.cells(S);
 const draw=()=>{layer.children=cells.map(p=>tile(E.key(p)));F.draw({state:S,cells,map:{blocked:[]},xy:p=>({x:p.q*76+p.r*38,y:p.r*57}),viewTeam:'S',homeOf:()=>null,assault:true})};draw();
 return {F,draw,lit:()=>Object.fromEntries(layer.children.filter(t=>t.dataset.walk).map(t=>[t.dataset.wrap,t.dataset.walk]))};
}
test('planned hexes turn one by one, and stale or replaced walks never repaint',async()=>{
 const {F,draw,lit}=await field(),a=E.legalActions(S,{mode:'step',actorId:K}).find(a=>a.path.length===3),path=[S.units[K].position,...a.path],k=path.map(E.key),next=E.apply(S,a);
 F.aim(a.path);assert.deepEqual(lit(),{[k[1]]:'plan',[k[2]]:'plan',[k[3]]:'plan'});
 F.aim();assert.deepEqual(lit(),{},'cancel');
 F.aim(a.path);const w=F.depart(K,path);assert.deepEqual(lit(),{[k[0]]:'trail',[k[1]]:'plan',[k[2]]:'plan',[k[3]]:'plan'});
 w.reach(1);w.reach(2);w.reach(1);assert.deepEqual(lit(),{[k[0]]:'trail',[k[1]]:'trail',[k[2]]:'trail',[k[3]]:'plan'});
 F.highlight(new Map(),next);assert.equal(Object.keys(lit()).length,4,'a redraw at the destination keeps the trail');
 w.halt();w.reach(3);assert.deepEqual(lit(),{[k[0]]:'trail',[k[1]]:'trail',[k[2]]:'trail'},'interrupted');
 F.highlight(new Map(),S);assert.deepEqual(lit(),{},'undo or resync');
 const old=F.depart(K,path),now=F.depart('S:sentinel',path.slice(0,2));old.reach(Infinity);old.halt();assert.deepEqual(lit(),{[k[0]]:'trail',[k[1]]:'plan'});
 now.reach(Infinity);assert.deepEqual(lit(),{[k[0]]:'trail',[k[1]]:'trail'},'without motion the whole trail shows at once');
 F.aim(a.path);assert.deepEqual(lit(),{[k[1]]:'plan',[k[2]]:'plan',[k[3]]:'plan'},'the next aim replaces the trail');
 F.depart(K,path);draw();assert.deepEqual(lit(),{},'a new board starts clean');
});
test('the accepted Clear Tiles washes, without outlines, arrows or changed tap areas',()=>{
 const css=read('ferry/field.css'),app=read('app.js'),fill=(s,c,o)=>assert(css.includes(s+' .ff-cell{fill:'+c+';fill-opacity:'+o+'}'),s);
 fill('.hex-wrap:is([data-signal=aqua],.available,.ff-drop)','#f1fff8','.34');fill('.hex-wrap:is([data-signal=amber],.chosen,.origin,.ff-over)','#fff','.8');
 fill('.hex-wrap.ff-focus','#fff','.62');fill('.hex-wrap[data-signal=coral]','#f4553d','.86');
 fill('.hex-wrap[data-walk=plan]','#cdb6ff','.86');fill('.hex-wrap[data-walk=trail]','#6d35e8','.95');
 assert.doesNotMatch(css,/--ff-target|#fff3b0|#ffe57c/);assert.doesNotMatch(app,/lightPath|class="trail-arrow"/);
 assert.match(css,/\.hex-wrap \.hex\{fill:transparent!important;stroke:none!important[^}]*pointer-events:fill!important/);
});
