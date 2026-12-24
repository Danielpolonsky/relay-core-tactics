import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,fixture,hex} from './strict-generals-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'mechanarch.2.a':{remote:hex(-3,0),stock:'S:coil',p:[['S:spark','shield',3,0],['S:spark','power',1,null],['S:coil','shield',0,3]]},
 'matriarch.2.a':{remote:hex(-3,1),stock:'N:patch',p:[['N:zip','spores',2,null],['N:patch','spores',null,2]]},
 'kingbriar.2.a':{remote:hex(-3,0),stock:'S:oak',p:[['S:flint','shield',3,0],['S:flint','basicMoveTurn',null,1],['S:oak','shield',0,3]]},
 'wintermere.2.a':{remote:hex(-1,-2),stock:'N:patch',p:[['N:spark','chill',2,null],['N:patch','chill',null,2]]},
 'wintermere.2.b':{stock:'N:patch',p:[['N:spark','mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null],['N:patch','chill',null,2]]},
};
function prepare(id,on){
 const f=fixture(id,on),{s,g,t,other}=f,{generalEvolution,...plain}=f.action,sp=specs[id];
 if(sp.remote){const target=E.entity(s,t),origin=E.entity(s,other),range=E.CH[s.units[g].characterId].ability.range;
 assert.ok(E.free(s,sp.remote));target.position=sp.remote;
 assert.ok(E.dist(origin.position,target.position)<=range&&E.los(s,origin.position,target.position));assert.ok(E.dist(s.units[g].position,target.position)>range||!E.los(s,s.units[g].position,target.position));}
 // The exact desired ordinary order is illegal, with/without equipped branch; alternative
 // stock general order is legal and has identical paid cost. Same remote resource cannot be
 // altered by the normal command. Prove access causally with both the rejection and actual payload.
 assert.throws(()=>E.apply(s,plain));if(!on)assert.throws(()=>E.apply(s,f.action));
 const stock={type:'general',actorId:g,targetId:sp.stock};assert.ok(E.legalActions(s,{mode:'general',actorId:g}).some(a=>JSON.stringify(a)===JSON.stringify(stock)));
 if(on)assert.ok(E.legalActions(s,{mode:'general',actorId:g}).some(a=>JSON.stringify(a)===JSON.stringify(f.action)));
 return {...f,stock};
}
const cases=Object.entries(specs).map(([id,{p}])=>{
 const probes=p.map(([id,field])=>({pool:'units',id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return [selected&&on?f.action:f.stock]};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
// Delayed Crown: a neighboring enemy's real paid move does not release the reserved Chill;
// then independently execute the original target's move and confirm the reserved dose lands.
const id='wintermere.3.a',end={type:'end'},step=(u,p)=>({type:'basic',action:'step',actorId:u,path:[p]});
function crown(on,selected){
 const f=fixture(id,on),{generalEvolution,...plain}=f.action;
 const list=[on&&selected?f.action:plain,end,step(f.h,hex(0,0))];
 const run=commands=>commands.reduce((s,c)=>{E.invariants(s);const n=E.apply(s,c);assert.deepEqual(n,E.apply(JSON.parse(JSON.stringify(s)),c));E.invariants(n);return n;},f.s);
 if(on&&selected){let before=run(list);assert.equal(before.units[f.t].chill,1);let after=run([...list,step(f.t,hex(1,1))]);assert.equal(after.units[f.t].chill,2);}
 return list;
}
cases.push({id,create:on=>fixture(id,on).s,positive:{commands:(_s,on)=>crown(on,true),probes:[{pool:'units',id:'N:spark',field:'chill'}],active:[1],control:[2]},negative:{commands:(_s,on)=>crown(on,false),probes:[{pool:'units',id:'N:spark',field:'chill'}],active:[2],control:[2]}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
