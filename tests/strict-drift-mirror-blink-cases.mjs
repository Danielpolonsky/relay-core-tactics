// Literal origin geometry, not a stock-equivalent cast. The desired third
// hex is unavailable in ordinary play; control uses closest ordinary landing.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const id='sig_drift_froststep.2.a',actor='S:rimeguard',partner='S:drift';
function fixture(on){const f=fx(id);f.s=structuredClone(f.s);if(!on){const t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook];}return f;}
function commands(on){
 const {s,c}=fixture(true),control=fixture(false).s;
 const plain=structuredClone(c);delete plain.rimeField;
 assert.throws(()=>E.apply(s,plain),'third-hex ordinary cast was accepted');assert.throws(()=>E.apply(control,c),'unequipped Mirror Blink was accepted');
 assert.ok(!E.legalActions(control,{actorId:actor,cardId:c.cardId}).some(a=>E.eq(a.hex,c.hex)),'stock legal enumeration reaches third hex');
 assert.ok(E.legalActions(s,{actorId:actor,cardId:c.cardId}).some(a=>a.rimeField?.id===id&&E.eq(a.hex,c.hex)&&E.eq(a.rimeField.origin,c.rimeField.origin)&&a.rimeField.unit===partner),'real legal enumeration omitted Mirror Blink');
 const fallback={...plain,hex:{q:1,r:1}};return [on?c:fallback];
}
const probes=[{pool:'units',id:actor,field:'position'},{pool:'units',id:partner,field:'position'},{pool:'units',id:actor,field:'warm'}],
 active=[{q:2,r:1},{q:0,r:1},{untilOwnerTurn:2}],control=[{q:1,r:1},{q:0,r:1},{untilOwnerTurn:2}];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,all:false,cases:[{id,create:on=>fixture(on).s,positive:{commands:(_,on)=>commands(on),probes,active,control},negative:{commands:()=>commands(false),probes,active:control,control}}]};
