import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../dist/progression/structures.js';
const p=(q,r)=>({q,r}),d=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
const byKind={relay_pylon:'pylon',charge_generator:'generator',arc_turret:'turret',phase_gate:'gate',siege_cannon:'cannon',spore_organ:'organ',mycel_root:'root',living_husk:'husk',tunnel_entrance:'tunnel',acorn_cache:'cache',decoy_drey:'decoy'};
const ids=Object.values(X.structureDeltas);
function fixture(kind,idx,enabled){
 const s={players:{S:{turnsStarted:3,energy:3},N:{turnsStarted:2,energy:3}},activeTeam:'S',globalTurn:5,buildings:{},units:{}};
 function piece(id,team,pos,health=5,max=5,props={}){return s.units[id]={id,team,characterId:id,position:pos,health,max,shield:0,spores:0,...props}}
 function building(id,team,pos,characterId){return s.buildings[id]={id,team,position:pos,health:5,max:5,shield:0,spores:0,characterId,kind:byKind[characterId],isBuilding:true,readyAtOwnerTurn:0};}
 let b=building('producer','S',p(0,0),kind),row=ids.filter(r=>r.constructionId===kind)[idx],u=piece('a','S',p(1,0)),v=piece('b','S',p(0,1)),w=piece('z','S',p(-1,1)),e=piece('e','N',p(2,0)),e2=piece('f','N',p(2,-1));
 b.training={hooks:enabled?{[row.hook]:{}}:{},stats:{}};let blockedLos=[],net=[b,u,v,w],carrier=null;
 const c={max:x=>x.max,amount:(x,k,v)=>v,circuit:()=>net,carrier:x=>carrier===x.id,powered:x=>x.notPowered!==true,
 free:h=>!Object.values({...s.units,...s.buildings}).some(x=>x.position&&x.position.q===h.q&&x.position.r===h.r),
 los:(a,h)=>!blockedLos.some(([x,y])=>x.q===a.q&&x.r===a.r&&y.q===h.q&&y.r===h.r),
 shield:(x,n)=>{x.shield=Math.min(3,x.shield+n)},heal:(x,n)=>{x.health=Math.min(x.max,x.health+n)},infect:(x,n)=>{x.spores=Math.min(3,x.spores+n)},mark:(x,t)=>{x.mark={sourceTeam:t}},root:x=>{x.root={untilOwnerTurn:s.players[x.team].turnsStarted+1}},
 hit:(src,t,n)=>{const absorb=Math.min(t.shield,n);t.shield-=absorb;t.health=Math.max(0,t.health-(n-absorb));if(t.health===0){if(t.isBuilding)c.remove(t,'enemy');else t.position=null;}},
 remove:(x,why)=>{if(!s.buildings[x.id])return;X.structureRemoved(s,x,why,c);delete s.buildings[x.id];},log:()=>{}};
 return {s,b,u,v,w,e,e2,c,piece,building,block:(a,h)=>blockedLos.push([a,h]),net:(...x)=>{net=x},carrier:i=>{carrier=i.id},pulse:()=>X.structurePulse(s,b,c),enter:x=>X.structureEnter(s,x,c),
 shot:(x=e,n=kind==='arc_turret'?2:3)=>X.structureShot(s,b,x,n,c),guard:(x,n=2)=>X.structureGuard(s,e,x,n,c),gone:(why='enemy')=>c.remove(b,why),
 travel:(end,printed=kind==='phase_gate'?1:0)=>X.structureTravel(s,b,end,u,p(1,0),printed,c),end:()=>{const x=building('exit','S',p(3,0),kind);u.position=p(3,-1);v.position=p(4,0);w.position=p(0,-1);return x}};
}
// For each choice, prove a concrete state predicate on its effect, its absence with the exact
// same setup/command but no equipped hook, and deterministic results on a fresh identical match.
const checks=new Map();
function group(kind,runs){for(const [i,run] of runs.entries()){const id=ids.filter(r=>r.constructionId===kind)[i].id;checks.set(id,run);
 test(id+' | concrete effect, unequipped negative, repeat determinism',()=>{const exec=active=>{const f=fixture(kind,i,active);let ok=run(f);assert.equal(typeof ok,'boolean');return {ok,state:f.s}};let p=exec(true);assert.ok(p.ok,'equipped effect did not occur');assert.equal(exec(false).ok,false,'effect occurred without the evolution');assert.deepEqual(exec(true),p);});}}
group('relay_pylon',[
 f=>{f.u.health=4;f.v.health=1;f.v.shield=1;f.pulse();return f.v.shield===2},
 f=>{f.v.mark={};f.pulse();return f.v.mark===null&&f.v.shield===0},
 f=>{f.carrier(f.v);f.pulse();return f.v.shield===1},
 f=>{f.pulse();return f.u.shield===0&&f.guard(f.u)===1&&f.guard(f.u)===2},
 f=>{f.net(f.b);f.u.position=p(2,0);f.pulse();return f.u.shield===1},
 f=>{f.u.shield=1;return f.guard(f.b)===1&&f.u.shield===0&&f.guard(f.b)===2}
]);
group('charge_generator',[
 f=>{const gun=f.building('gun','S',p(2,0),'arc_turret');return X.structurePower(f.s,gun,[gun],false,f.c)&&!X.structurePower(f.s,f.u,[f.b,f.u],true,f.c)},
 f=>{const gun=f.building('gun','S',p(0,-1),'arc_turret');gun.health=3;f.pulse();return gun.health===4&&f.b.health===4},
 f=>{const gun=f.building('gun','S',p(0,-1),'arc_turret');f.gone();const out=X.structurePower(f.s,gun,[gun],false,f.c);f.s.players.S.turnsStarted+=2;return out&&!X.structurePower(f.s,gun,[gun],false,f.c)},
 f=>{f.u.health=1;f.pulse();return f.u.shield===1&&f.b.health===4},
 f=>{const gun=f.building('gun','S',p(0,-1),'arc_turret');return f.guard(gun)===1&&f.b.health===4&&f.guard(gun)===2},
 f=>{f.v.shield=1;return f.guard(f.b)===1&&f.v.shield===0&&f.guard(f.b)===2}
]);
group('arc_turret',[
 f=>{f.block(f.b.position,f.e.position);return f.shot()&&f.e.health===4},
 f=>{f.shot();return f.e.health===4&&f.e.mark?.sourceTeam==='S'},
 f=>{f.e.shield=2;f.shot();return f.e.shield===0&&f.e.health===4&&!f.e.mark},
 f=>{f.shot();return f.e.health===4&&f.e2.health===4},
 f=>{X.structureReserve(f.s,f.b,f.c);f.s.globalTurn++;f.s.activeTeam='N';f.enter(f.e);f.enter(f.e);return f.s.players.S.energy===2&&f.e.health===3&&f.b.evoReserve===undefined},
 f=>{f.u.shield=1;f.v.health=2;f.v.position=p(1,-1);f.shot();return f.v.shield===1&&f.u.shield===0&&f.e.health===4}
]);
group('phase_gate',[
 f=>{const end=f.end();f.u.mark={};f.travel(end);return f.u.mark===null&&f.u.shield===0},
 f=>{const end=f.end();f.travel(end);f.w.position=p(1,0);f.enter(f.w);return f.w.shield===1&&f.u.shield===0},
 f=>{f.travel(f.end());return f.v.shield===1&&f.u.shield===0},
 f=>{f.u.health=2;f.travel(f.end());return f.u.health===3&&f.u.shield===0},
 f=>{const end=f.end();f.u.shield=3;f.v.spores=1;f.travel(end);return f.v.spores===0},
 f=>{const end=f.end();f.u.shield=1;f.v.health=2;f.travel(end);return f.u.shield===0&&f.v.shield===1}
]);
group('siege_cannon',[
 f=>{const gun=f.building('target','N',p(2,0),'arc_turret');f.shot(gun);return gun.health===1},
 f=>{f.u.characterId='architect';f.block(f.b.position,f.e.position);return f.shot()&&f.e.health===3},
 f=>{const gun=f.building('target','N',p(3,-1),'arc_turret');gun.fireUsedTurn=4;f.e2.shield=1;f.shot(gun);return gun.health===3&&f.e2.shield===0},
 f=>{f.e.shield=3;f.u.health=3;f.shot();return f.e.shield===0&&f.e.health===5&&f.u.shield===1},
 f=>{f.gone();f.u.position=p(0,0);f.enter(f.u);return f.u.shield===1&&f.s.structureFields.length===0},
 f=>{const gun=f.building('target','N',p(2,0),'arc_turret');X.structureReserve(f.s,f.b,f.c);f.s.globalTurn++;f.s.activeTeam='N';X.beforeGunFire(f.s,gun,f.c);X.beforeGunFire(f.s,gun,f.c);return gun.health===2&&f.s.players.S.energy===2}
]);
group('spore_organ',[
 f=>{f.e.position=p(3,0);f.e2.position=p(1,1);f.pulse();return f.e.spores===1&&f.e2.spores===0},
 f=>{f.e.position=p(4,0);f.e2.position=p(5,0);f.pulse();const cell=f.s.structureFields?.[0]?.pos;if(!cell)return false;f.e.position=cell;f.enter(f.e);f.enter(f.e);return f.e.spores===1},
 f=>{f.u.spores=1;f.pulse();return f.u.spores===0&&f.e.spores===0&&f.e2.spores===1},
 f=>{f.u.mark={};f.pulse();return f.u.mark===null&&f.e.spores===0&&f.e2.spores===1},
 f=>{f.e.position=p(4,0);f.e2.position=p(5,0);f.pulse();f.e.position=p(2,0);f.enter(f.e);f.enter(f.e);return f.e.spores===1},
 f=>{f.e.spores=f.e2.spores=3;const z=f.piece('zfoe','N',p(-1,0));f.pulse();return f.e.spores===2&&f.e2.spores===3&&z.spores===1}
]);
group('mycel_root',[
 f=>{f.u.health=f.v.health=1;f.u.shield=1;f.pulse();return f.v.health===3&&f.u.health===1},
 f=>{f.u.health=3;f.pulse();f.u.health--;X.structureAfterHealthLoss(f.s,f.u,f.c);return f.u.health===4&&f.b.evoBank===undefined},
 f=>{f.u.health=2;f.pulse();return f.guard(f.u,3)===1&&f.guard(f.u,3)===3},
 f=>{const g=f.building('g','S',p(-1,0),'spore_organ');g.health=2;f.pulse();return g.health===4},
 f=>{f.u.health=2;f.v.health=4;f.v.position=p(2,0);f.pulse();f.u.position=p(3,0);f.enter(f.u);return f.b.evoBank?.target===f.v.id},
 f=>{f.u.health=2;f.pulse();f.gone();f.v.health=3;f.v.position=p(0,0);f.enter(f.v);return f.v.health===4}
]);
group('living_husk',[
 f=>{const g=f.building('g','S',p(-1,0),'spore_organ');return f.guard(g)===1&&f.b.health===4&&f.guard(g)===2},
 f=>{f.gone('wither');f.v.health=2;f.v.position=p(0,0);f.enter(f.v);return f.v.health===3},
 f=>{f.e.position=p(-1,0);f.enter(f.e);return !f.s.buildings[f.b.id]},
 f=>{f.u.mark={};f.e.position=p(3,0);return f.guard(f.u)===1&&f.b.health===4&&f.guard(f.u)===2},
 f=>{const g=f.building('g','S',p(-1,0),'spore_organ');f.u.health=3;g.health=0;f.c.remove(g,'enemy');return !f.s.buildings[f.b.id]&&f.u.health===4},
 f=>{f.e.position=p(-1,0);f.gone();return f.e.spores===1}
]);
group('tunnel_entrance',[
 f=>{const end=f.end();f.u.mark={};f.travel(end);return f.u.mark===null},
 f=>{const end=f.end();f.u.shield=2;f.travel(end);f.w.position=p(1,0);f.enter(f.w);return f.u.shield===1&&f.w.shield===1},
 f=>{const end=f.end();f.u.shield=1;f.travel(end);return f.u.shield===0&&f.w.shield===1},
 f=>{const end=f.end();f.u.health=3;f.v.shield=1;f.travel(end);return f.u.shield===1&&f.v.shield===0},
 f=>{const end=f.end();f.u.shield=1;f.v.spores=2;f.travel(end);return f.u.shield===0&&f.v.spores===1},
 f=>{const end=f.end();f.v.health=1;f.gone();return f.v.shield===1&&!f.s.buildings[end.id]}
]);
group('acorn_cache',[
 f=>{f.u.health=f.v.health=1;f.u.shield=1;f.pulse();return f.v.health===2&&f.u.health===1},
 f=>{f.u.health=1;f.u.mark={};f.pulse();return f.u.mark===null&&f.u.health===1},
 f=>{const n=X.structureMoveBonus(f.s,f.u,f.c);X.afterBasicStep(f.s,f.u,f.u.position,f.c);X.afterBasicStep(f.s,f.v,f.v.position,f.c);return n===0&&f.u.shield===1&&f.v.shield===0},
 f=>{f.pulse();f.u.position=p(3,0);return X.structureMoveBonus(f.s,f.u,f.c)===1&&X.structureMoveBonus(f.s,f.v,f.c)===0},
 f=>{f.pulse();f.u.health=2;f.enter(f.u);f.enter(f.u);return f.u.health===3},
 f=>{X.afterBasicStep(f.s,f.u,f.u.position,f.c);f.s.players.S.turnsStarted++;f.u.position=p(4,0);f.u.health=3;f.pulse();return f.u.health===4}
]);
group('decoy_drey',[
 f=>{f.e.position=p(0,-1);X.structureDecoy(f.s,f.b,f.e,f.c);return !!f.e.root&&f.e.health===4&&!f.s.buildings[f.b.id]},
 f=>{f.e.position=p(0,-1);X.structureDecoy(f.s,f.b,f.e,f.c);return f.e.mark?.sourceTeam==='S'&&f.e.health===5},
 f=>{f.e.position=p(0,1);if(!X.structureDecoy(f.s,f.b,f.e,f.c))return false;if(!f.s.buildings[f.b.id]||f.e.health!==5)return false;f.e.position=p(0,-1);X.structureDecoy(f.s,f.b,f.e,f.c);return f.e.health===2},
 f=>{f.enter(f.u);return f.u.shield===1&&!f.s.buildings[f.b.id]},
 f=>{f.carrier(f.u);f.enter(f.u);return f.u.shield===1&&!f.s.buildings[f.b.id]},
 f=>{const a=f.building('entry','S',p(-2,0),'tunnel_entrance'),z=f.building('exit','S',p(2,0),'tunnel_entrance');f.gone();return X.structureGuide(f.s,a,z,p(0,0),true)&&!X.structureGuide(f.s,a,z,p(0,0),true)}
]);
test('all eleven actual construction IDs have six unique branch cases',()=>{assert.equal(ids.length,66);assert.equal(checks.size,66);assert.equal(new Set(ids.map(x=>x.constructionId)).size,11);assert.deepEqual([...checks.keys()].sort(),ids.map(x=>x.id).sort());});
test('Spore Seed + Held Breath converts an existing seed instead of laying two traps',()=>{
 const f=fixture('spore_organ',1,true);const mastery=ids.find(r=>r.id==='build_spore_organ.3.a');f.b.training.hooks[mastery.hook]={};f.e.position=p(4,0);f.e2.position=p(5,0);f.pulse();assert.equal(f.s.structureFields.length,1);assert.equal(f.b.evoBreath,undefined);f.s.players.S.turnsStarted++;f.pulse();assert.equal(f.s.structureFields.length,0);f.e.position=p(2,0);f.enter(f.e);f.enter(f.e);assert.equal(f.e.spores,1);
});
test('Damage-bank guards cannot revive a dead patient or pay a second hit',()=>{
 const f=fixture('mycel_root',1,true);f.u.health=1;f.pulse();f.u.health=0;f.u.position=null;X.structureAfterHealthLoss(f.s,f.u,f.c);assert.equal(f.u.health,0);
 const z=fixture('mycel_root',2,true);z.u.health=1;z.pulse();z.s.players.S.turnsStarted++;assert.equal(z.guard(z.u,4),4);
});
