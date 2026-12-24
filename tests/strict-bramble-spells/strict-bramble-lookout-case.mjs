import fs from 'node:fs';import assert from 'node:assert/strict';import {fx,E,P,O,U,V,J,A,W,step,end,go} from './bramble-common-fixtures.mjs';
const id='sig_burrow_trap.3.b',stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url))),anchor=P(-1,-3);
function setup(on){
 const f=fx(id,on),s=f.s;f.a.position=P(0,-2);f.u.position=P(-1,-2);f.t.position=P(0,-3);f.t.health=1;s.units[W].position=P(-3,1);
 delete f.cmd.targetId;f.cmd.hex=anchor;
 const shot=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner==='S'&&s.cardInstances[x].definitionId==='sig_flint_slingshot');for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==shot);s.players.S.hand.push(shot);f.shot=shot;return f;
}
function commands(on,yes){const f=setup(on),active=on&&yes,c={...f.cmd};if(!active)delete c.brambleSpell;const seq=[c,end,step(A,anchor),end];let r=f.s;for(const a of seq)r=go(r,a);assert.equal(r.units[A].position,null);const shot={type:'play',actorId:U,cardId:f.shot,targetId:W};assert.throws(()=>E.apply(r,shot),'lookout is necessary');if(active)seq.push({...shot,brambleLookout:anchor});else seq.push(end);return seq;}
const probes=[{pool:'units',id:W,field:'health'},{pool:'units',id:A,field:'health'}];
const cases=[{id,create:on=>setup(on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active:[3,0],control:[4,0]},negative:{commands:(_s,on)=>commands(on,false),probes,active:[4,0],control:[4,0]}}];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
