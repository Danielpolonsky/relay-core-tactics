import test from 'node:test';
import assert from 'node:assert/strict';
import {E,fx,go,step,P,end} from './bramble-common-fixtures.mjs';
import * as UI from '../dist/progression/battle-ui.js';
import C from '../dist/content.json' with {type:'json'};

const preview=(s,c)=>UI.orderTargets(s,c,C).rows;
function privateLedger(s){
 const markers=(team,opts)=>UI.battleMarkers(s,team,C,opts);
 const publicRows=markers('S',{allowOwn:false});
 assert.deepEqual(markers('N',{allowOwn:true}),publicRows);
 assert.deepEqual(markers('S',{allowOwn:true,replay:true}),publicRows);
 return markers('S',{allowOwn:true}).filter(m=>m.scope==='own');
}
test('One-Way Trigger names all six incoming origins and only trips for the actual step',()=>{
 const {s,cardId}=fx('sig_burrow_trap.2.b'),destination=P(2,-1);
 const options=UI.battleOrders(E,s,{cardId,actorId:'S:scout'}).filter(c=>c.brambleSpell?.k==='oneWay'&&E.key(c.hex)===E.key(destination));
 const labels=new Set(),publicViews=[];
 assert.equal(options.length,6);
 for(const c of options){
  const d=E.dirs[c.brambleSpell.direction],from=P(destination.q-d.q,destination.r-d.r);
  const origin=preview(s,c).find(r=>r.label==='Entry from')?.text;
  assert.equal(origin,UI.hexText(from));
  labels.add(origin);
  const armed=go(s,c);
  assert.ok(privateLedger(armed).some(m=>m.detail.includes(origin)));
  publicViews.push(UI.battleMarkers(armed,'N',C,{allowOwn:true}));
  const after=go(go(armed,end),step('N:patch',destination));
  const trips=E.key(from)===E.key(s.units['N:patch'].position);
  assert.equal(after.units['N:patch'].health,trips?3:5);
  assert.equal(after.bcFields?.length||0,trips?0:1);
 }
 assert.equal(labels.size,6);
 for(const row of publicViews)assert.deepEqual(row,publicViews[0]);
});
for(const id of ['sig_burrow_trap.1.a','sig_scout_ambush.3.a'])test(id+' shows what happens when an ally steps on the trap',()=>{
 const {s,cardId}=fx(id),dest=P(0,1);
 const choices=UI.battleOrders(E,s,{cardId,actorId:'S:scout'}).filter(c=>c.brambleSpell?.how&&E.key(c.brambleSpell.p||c.hex)===E.key(dest));
 assert.equal(choices.length,2);
 const views=[];
 for(const c of choices){
  const keep=c.brambleSpell.how==='keep',label=keep?'Leaves trap armed':'Disarms trap';
  assert.ok(preview(s,c).some(r=>r.label==='Allied entry'&&r.text===label));
  const armed=go(s,c),after=go(armed,step('S:scout',dest));
  assert.equal(after.units['S:scout'].health,s.units['S:scout'].health);
  assert.equal(after.bcFields?.length||0,keep?1:0);
  assert.ok(privateLedger(armed).some(m=>m.detail.includes(label)));
  views.push(UI.battleMarkers(armed,'N',C,{allowOwn:true}));
 }
 assert.deepEqual(views[0],views[1]);
});
