import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url),'utf8')));
const source=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
const defaults=source.split('\n').find(l=>l.startsWith('let settings='));
const functions=['needsConfirmation','selfActionSelected','finishSelection','actionFocus','pickHex'];
const ui=functions.map(name=>{const line=source.split('\n').find(l=>l.startsWith('function '+name+'('));assert.ok(line,name);return line;}).join('\n');
function controls(state,options={}){
 return new Function('E','state','options',`
 const matchMedia=()=>({matches:false});
 ${defaults}
 settings={...settings,...options.settings};
 let tutorial=options.tutorial||null,scene=options.scene||null,modalOpen=false,replay=null;
 let actorId=options.actorId||null,mode=options.mode||'step',selectedCard=options.cardId||null,selectedAction=null,firstBuildHex=null,focused=null;
 const cardDef=id=>E.CA[state.cardInstances[id]?.definitionId],hasSelection=()=>!!selectedCard||mode!=='printed',humanTurn=()=>state.phase==='actions';
 let available=E.legalActions(state,{mode,actorId,cardId:selectedCard}),commits=0,renders=0,toasts=0;
 const render=()=>renders++,toast=()=>toasts++,selectionBlockReason=()=>null,chooseActor=()=>{throw Error('Select the fixture actor first');};
 function commit(action){state=E.apply(state,action);E.invariants(state);commits++;selectedAction=null;available=[];}
 `+ui+`
 return {tap:pickHex,finish:finishSelection,needs:needsConfirmation,preview:a=>{selectedAction=a;},setConfirm:v=>{settings.confirmActions=v;},
 snapshot:()=>({state,commits,renders,toasts,selectedAction,firstBuildHex,available})};
 `)(E,state,options);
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
test('Puzzle moves remain confirmable when a hint supplies the first legal target',()=>{
 const h=movement({scene:{},settings:{confirmActions:false}}),before=h.snapshot(),a=before.available[0];
 h.tap(a.path.at(-1));
 assert.equal(h.needs(),true);
 assert.deepEqual(h.snapshot().selectedAction,a);
 assert.equal(h.snapshot().commits,0);
 assert.deepEqual(h.snapshot().state,before.state);
});
test('Action confirmation defaults to applying the first legal target tap',()=>{
 const h=movement(),before=h.snapshot(),a=before.available[0],p=a.path.at(-1);h.tap(p);
 assert.equal(h.needs(),false);assert.equal(h.snapshot().commits,1);
 assert.ok(E.eq(h.snapshot().state.units[a.actorId].position,p));
 assert.equal(h.snapshot().state.players.S.energy,before.state.players.S.energy-1);
});
test('A saved confirmation preference keeps previews without spending energy',()=>{
 const h=movement({settings:{confirmActions:true}}),before=h.snapshot(),a=before.available[0];h.tap(a.path.at(-1));
 assert.equal(h.needs(),true);assert.equal(h.snapshot().commits,0);assert.deepEqual(h.snapshot().selectedAction,a);
 assert.equal(h.snapshot().state.players.S.energy,before.state.players.S.energy);
});
test('Direct mode applies the first valid movement target exactly once',()=>{
 const h=movement({settings:{confirmActions:false}}),before=h.snapshot(),a=before.available[0],p=a.path.at(-1);
 h.tap(p);h.tap(p);const after=h.snapshot();
 assert.equal(after.commits,1);assert.ok(E.eq(after.state.units[a.actorId].position,p));
 assert.equal(after.state.players.S.energy,before.state.players.S.energy-1);
});
test('Invalid targets never submit a direct order',()=>{
 const h=movement({settings:{confirmActions:false}}),before=h.snapshot().state;h.tap({q:99,r:99});
 assert.equal(h.snapshot().commits,0);assert.equal(h.snapshot().toasts,1);assert.deepEqual(h.snapshot().state,before);
});
test('The spotlight tutorial keeps confirmation even with the preference off',()=>{
 const h=movement({settings:{confirmActions:false},tutorial:{}}),a=h.snapshot().available[0];h.tap(a.path.at(-1));
 assert.equal(h.needs(),true);assert.equal(h.snapshot().commits,0);assert.deepEqual(h.snapshot().selectedAction,a);
});
test('Turning confirmation off preserves a pending order until another target tap',()=>{
 const h=movement({settings:{confirmActions:true}}),a=h.snapshot().available[0];h.tap(a.path.at(-1));h.setConfirm(false);
 assert.equal(h.snapshot().commits,0);assert.deepEqual(h.snapshot().selectedAction,a);h.tap(a.path.at(-1));assert.equal(h.snapshot().commits,1);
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
