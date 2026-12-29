import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as BE from '../dist/progression/battle-ui.js';
import * as E from '../dist/engine.js';
E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url),'utf8')));
const source=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
const defaults=source.split('\n').find(l=>l.startsWith('let settings='));
const functions=['selfActionSelected','finishSelection','actionFocus','clearSelection','dismissOrder','pickHex'];
// Include the full selection handlers, including multi-line puzzle targeting.
const ui=functions.map(name=>{
 const start=source.indexOf('function '+name+'(');
 assert.ok(start>=0,name);
 const end=source.indexOf('\nfunction ',start);
 assert.ok(end>start,name);
 return source.slice(start,end);
}).join('\n');
function controls(state,options={}){
 return new Function('E','BE','state','options',`
 const matchMedia=()=>({matches:false});
 ${defaults}
 settings={...settings,...options.settings};
 let tutorial=options.tutorial||null,scene=options.scene||null,modalOpen=false,replay=null;
 let cycleMode=false,dropChoice=null,selectedBuilding=null;
 const dismissActionHelp=()=>{};
 let actorId=options.actorId||null,mode=options.mode||'step',selectedCard=options.cardId||null,selectedAction=null,firstBuildHex=null,focused=null;
 const cardDef=id=>E.CA[state.cardInstances[id]?.definitionId],hasSelection=()=>!!selectedCard||mode!=='printed',humanTurn=()=>state.phase==='actions';
 let available=E.legalActions(state,{mode,actorId,cardId:selectedCard}),commits=0,renders=0,toasts=0;
 const render=()=>renders++,toast=()=>toasts++,selectionBlockReason=()=>null,chooseActor=()=>{throw Error('Select the fixture actor first');};
 function commit(action){state=E.apply(state,action);E.invariants(state);commits++;selectedAction=null;available=[];}
 `+ui+`
 return {tap:pickHex,finish:finishSelection,preview:a=>{selectedAction=a;},setConfirm:v=>{settings.confirmActions=v;},
 snapshot:()=>({mode,actorId,state,commits,renders,toasts,selectedAction,firstBuildHex,available})};
 `)(E,BE,state,options);
}
function movement(options={}){
 const s=E.createMatch({objective:'assault',mode:'local'});
 const u=E.alive(s,'S').find(u=>!u.isGeneral&&E.legalActions(s,{mode:'step',actorId:u.id}).length);
 assert.ok(u);return controls(s,{actorId:u.id,...options});
}
function spell(definitionId){
 const s=E.createMatch({objective:'assault',mode:'local'});s.players.S.energy=6;
 const actor=E.alive(s,'S').find(u=>!u.isGeneral),cardId=s.players.S.hand[0];
 s.cardInstances[cardId].definitionId=definitionId;
 return controls(s,{actorId:actor.id,mode:'printed',cardId,settings:{confirmActions:false}});
}
test('Puzzles also spend energy on the target tap without an extra confirmation',()=>{
 const h=movement({scene:{},settings:{confirmActions:true}}),a=h.snapshot().available[0];
 h.tap(a.path.at(-1));
 assert.equal(h.snapshot().commits,1);
});
test('Action confirmation defaults to applying the first legal target tap',()=>{
 const h=movement(),before=h.snapshot(),a=before.available[0],p=a.path.at(-1);h.tap(p);
 assert.equal(h.snapshot().commits,1);
 assert.ok(E.eq(h.snapshot().state.units[a.actorId].position,p));
 assert.equal(h.snapshot().state.players.S.energy,before.state.players.S.energy-1);
});
test('A legacy confirmation preference does not restore the extra tap',()=>{
 const h=movement({settings:{confirmActions:true}}),before=h.snapshot(),a=before.available[0];
 h.tap(a.path.at(-1));
 assert.equal(h.snapshot().commits,1);
 assert.equal(h.snapshot().state.players.S.energy,before.state.players.S.energy-1);
});
test('Direct mode applies the first valid movement target exactly once',()=>{
 const h=movement({settings:{confirmActions:false}}),before=h.snapshot(),a=before.available[0],p=a.path.at(-1);
 h.tap(p);h.tap(p);const after=h.snapshot();
 assert.equal(after.commits,1);assert.ok(E.eq(after.state.units[a.actorId].position,p));
 assert.equal(after.state.players.S.energy,before.state.players.S.energy-1);
});
test('Invalid targets clear the pending order and acting unit without spending energy',()=>{
 const h=movement({settings:{confirmActions:false}}),before=h.snapshot(),a=before.available[0]
 h.preview(a);h.tap({q:99,r:99});h.tap(a.path.at(-1))
 const after=h.snapshot()
 assert.equal(after.commits,0);assert.equal(after.mode,'printed');assert.equal(after.actorId,null)
 assert.deepEqual(after.available,[]);assert.equal(after.selectedAction,null);assert.deepEqual(after.state,before.state)
});
test('The spotlight tutorial applies a target exactly once without a confirm step',()=>{
 const h=movement({settings:{confirmActions:true},tutorial:{}}),a=h.snapshot().available[0];
 h.tap(a.path.at(-1));h.tap(a.path.at(-1));
 assert.equal(h.snapshot().commits,1);
 assert.equal(h.snapshot().selectedAction,null);
});
test('Only a valid target tap spends a pending movement order',()=>{
 const h=movement(),a=h.snapshot().available[0];h.preview(a);h.finish();
 assert.equal(h.snapshot().commits,0);h.tap(a.path.at(-1));assert.equal(h.snapshot().commits,1);
});
test('Direct deployment still uses the chosen home hex and its authored price',()=>{
 const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'local'});s.players.S.energy=6;
 const u=E.units(s).find(u=>u.team==='S'&&!u.isGeneral),h=controls(s,{actorId:u.id,mode:'deploy',settings:{confirmActions:false}});
 const a=h.snapshot().available.at(-1);h.tap(a.hex);const after=h.snapshot();
 assert.equal(after.commits,1);assert.ok(E.eq(after.state.units[u.id].position,a.hex));
 assert.equal(after.state.players.S.energy,6-E.deployCost(s,u));
});
test('Direct Phase Gate placement waits for both distinct target hexes',()=>{
 const h=spell('build_phase_gate'),a=h.snapshot().available[0];assert.equal(a.hexes.length,2);
 h.tap(a.hexes[0]);assert.equal(h.snapshot().commits,0);assert.ok(h.snapshot().firstBuildHex);
 h.tap(a.hexes[1]);assert.equal(h.snapshot().commits,1);
 assert.equal(E.structures(h.snapshot().state,'S').filter(b=>b.kind==='gate').length,2);
});
test('A target-free self spell works without a Confirm button',()=>{const h=spell('fac_vent'),a=h.snapshot().available[0];h.preview(a);h.finish();const after=h.snapshot();assert.equal(after.commits,1);assert.equal(after.state.players.S.energy,5);assert.equal(after.state.players.S.resource,0);});
