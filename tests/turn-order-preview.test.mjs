import test from 'node:test';
import assert from 'node:assert/strict';
import {E,C,catalog,source,endFixture} from './progression-battle-ui-fixtures.mjs';
import {composeMatch} from '../dist/progression/match.js';
import {fixture} from './bloom-final-fixture.mjs';
import * as UI from '../dist/progression/battle-ui.js';

const copy=UI.indexCatalog(UI.displayCatalog(structuredClone(source)).rows);
const end={type:'end'};
function deploy(characters,choices,ids){
 const south=E.completeDeck({characters}),north=E.completeDeck({characters:['oracle','vesper','leech','mycel']});
 const S={};
 for(const id of choices)(S[id.split('.')[0]]??={})[id.slice(0,-2)]=id;
 const progression=composeMatch(catalog,{kind:'friend-equalized',equalLevel:15,south,north,branchSelections:{S}});
 let s=E.createMatch({south,north,objective:'assault',mode:'local',deploymentMode:'paid',progression});
 for(const id of ids){
  let c;
  for(let i=0;i<8&&!c;i++){
   c=E.legalActions(s,{mode:'deploy',actorId:'S:'+id})[0];
   if(!c)s=E.apply(E.apply(s,end),end);
  }
  assert.ok(c,id);
  s=E.apply(s,c);
 }
 E.invariants(s);
 return s;
}

test('Volt has distinct responses before the catalog loads, with the same engine consequences',()=>{
 const s=deploy(['spark','bastion','patch','volt'],['volt.1.a','volt.2.a'],['volt']);
 const orders=UI.endOrders(E,s);
 assert.deepEqual(orders.map(c=>UI.orderTitle(s,c,C)),['End turn normally','Charge bank','Shield Transfer']);
 const turns=orders.map(c=>E.apply(E.apply(s,c),end).units['S:volt']);
 assert.deepEqual(turns.map(u=>u.shield),[2,2,0]);
 assert.equal(turns[2].cx.cell.n,2);
});

for(const [team,choices] of [
 [['oak','willow','hazel','pip'],['oak.1.b','willow.1.b','oak.2.a','hazel.1.a']],
 [['spark','bastion','patch','volt'],['spark.2.b','bastion.1.a','patch.3.b','volt.2.a']],
 [['rimeguard','permafrost','whiteout','drift'],['rimeguard.1.a','permafrost.2.a']]
])test(team[0]+' team end responses stay distinct when the catalog is offline',()=>{
 const s=deploy(team,choices,team),before=structuredClone(s),orders=UI.endOrders(E,s);
 assert.ok(orders.length>2);
 const labels=orders.map(c=>{
  const title=UI.orderTitle(s,c,C);
  assert.equal(title,UI.orderTitle(s,c,C,copy));
  assert.equal(title==='End turn normally',!UI.isVariant(c));
  if(c.bankMender&&c.circuitOrder)assert.equal(title,copy[c.circuitOrder.id].name+' + Night Shift');
  return JSON.stringify([title,UI.orderTargets(s,c,C).rows]);
 });
 assert.equal(new Set(labels).size,orders.length);
 assert.deepEqual(s,before);
});

test('Night Shift shows readiness, consumption and expiry only to the owner',()=>{
 const s=endFixture(),ally=s.units['S:ram'],enemy=s.units['N:leech'];
 for(const [u,near] of [[ally,s.units['S:patch']],[enemy,ally]]){
  u.position=E.cells(s).find(p=>E.free(s,p)&&E.dist(p,near.position)===1);u.deployments=1;u.health=E.unitMaxHealth(u);
 }
 E.invariants(s);
 const bank=UI.endOrders(E,s).find(c=>c.bankMender);
 const rows=scope=>UI.publicOutcome(E,s,bank,C,scope).rows.join(' ');
 const own={allowOwn:true,view:'S'};
 assert.match(rows(own),/Night Shift pending.*Ready/);
 for(const scope of [{},{...own,view:'N'},{...own,replay:true}])assert.doesNotMatch(rows(scope),/Night Shift/);
 function marker(state){
  const find=(seat,opts)=>UI.battleMarkers(state,seat,C,opts).find(m=>m.title==='Night Shift');
  assert.equal(find('N',own),undefined);
  assert.equal(find('S',{allowOwn:false}),undefined);
  assert.equal(find('S',{...own,replay:true}),undefined);
  return find('S',own);
 }
 assert.equal(marker(E.apply(s,end)),undefined);
 const reserved=E.apply(s,bank);
 assert.match(marker(reserved).detail,/Ready/);
 assert.equal(marker(reserved).scope,'own');
 assert.equal(marker(E.apply(reserved,end)),undefined);
 const spent=E.apply(reserved,{type:'basic',action:'jab',actorId:enemy.id,targetId:ally.id});
 assert.equal(spent.units['S:patch'].nightShift.used,true);
 assert.match(marker(spent).detail,/Spent/);
 assert.equal(marker(E.apply(spent,end)),undefined);
});

for(const id of ['sig_nexus_awakening.1.b','sig_wisp_veil.1.b','sig_brood_chorus.3.a'])test(id+' shows which effect is selected',()=>{
 const {s,card}=fixture(id),orders=UI.battleOrders(E,s,{cardId:card,actorId:'S:vesper'}).filter(c=>c.bloomSpell?.id===id);
 const rows=c=>UI.orderTargets(s,c,C).rows;
 assert.ok(orders.length>1);
 for(const c of orders){
  const {st,hold}=c.bloomSpell;
  assert.ok(rows(c).some(r=>st?r.label==='Clear'&&r.text.toLowerCase()===st:r.label==='On entry'&&r.text===(hold==='hit'?'Damage':'Spores')));
  const fake={...c,bloomSpell:{...c.bloomSpell,hold:'unknown-value',st:'unknown-value'}};
  assert.doesNotMatch(JSON.stringify(rows(fake)),/unknown-value/);
 }
});

test('Bramble selections combine only supplied choices for distinct owners in either menu',()=>{
 const s=deploy(['oak','willow','hazel','pip'],['oak.1.b','willow.1.b','oak.2.a','hazel.1.a'],['oak','willow','hazel','pip']);
 for(const orders of [UI.endOrders(E,s),UI.availableEvolutionOrders(E,s)]){
  const before=structuredClone(orders);
  const index=id=>orders.findIndex(c=>c.brambleOrders?.[0]?.choice.id===id);
  const oak=index('oak.1.b'),willow=index('willow.1.b'),otherWillow=index('willow.2.a');
  assert.ok([oak,willow,otherWillow].every(i=>i>=0));
  const single=UI.bramblePlan(orders,[oak]);
  assert.equal(single.command,orders[oak]);
  assert.equal(single.groups.flat().length,orders.filter(o=>o.brambleOrders).length);
  assert.ok(single.groups.some(g=>g.includes(willow)&&g.includes(otherWillow)));
  for(const selection of [[oak,willow],[willow,oak]]){
   const {command}=UI.bramblePlan(orders,selection);
   assert.deepEqual(command,{type:'end',brambleOrders:selection.map(i=>orders[i].brambleOrders[0])});
   const next=E.apply(s,command);
   for(const o of command.brambleOrders)assert.deepEqual(next.units[o.actorId].bramble.order.p,o.choice);
  }
  assert.throws(()=>UI.bramblePlan(orders,[willow,otherWillow]),/one order/);
  assert.equal(UI.bramblePlan(orders,[]),null);
  assert.equal(UI.bramblePlan([{type:'end'}],[0]),null);
  assert.deepEqual(before,orders);
 }
});
