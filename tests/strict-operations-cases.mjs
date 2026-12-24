// Strict case evidence for explicit spell-operation substitutions.
// Uses the independently reviewed fixture geometry from progression-operations.test.mjs.
// A positive invokes the selected alternate operation versus the paid ordinary cast,
// and probes the specific material consequence named in the operation. A negative
// uses the ordinary cast with the choice equipped, proving no implicit substitution.
// Numeric expectations below are deliberate literals from the printed budgets and
// initial health/status in the source fixture, not derived from verifier output.
import fs from 'node:fs';
import {fixture,E,OP_SPEC} from './strict-operations-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'N',expiresAfterSourceTurn:9};
const probe=(id,field)=>({pool:'units',id,field});
const specs={
 // Deliberately move the area center; a previously excluded ally is affected.
 'sig_mycel_web.1.a':[['S:leech','health',2,1]],
 'sig_molt_shed.1.a':[['S:mycel','health',3,1]],
 'sig_hazel_feast.1.a':[['S:bramble','health',3,1],['S:bramble','shield',1,0]],
 'sig_willow_rally.1.a':[['S:bramble','health',2,1],['S:bramble','power',1,null]],
 'sig_oak_shelter.1.a':[['S:hazel','shield',2,0]],
 'fac_picnic.1.a':[['S:bramble','health',3,1]],
 'fac_grid.1.a':[['S:loom','shield',2,0]],
 'sig_rimeguard_shell.1.a':[['N:carapace','chill',1,null]],
 'sig_snowcap_blanket.1.a':[['S:rimeguard','shield',1,0]],
 'sig_meltwick_glow.2.a':[['S:rimeguard','shield',1,0],['S:rimeguard','mark',null,mark]],
 'sig_nexus_awakening.1.a':[['S:leech','power',1,null]],
 'fac_picnic.2.b':[['S:hazel','health',1,3],['S:bramble','health',3,1]],
 // Origins shift from arrival to departure; test both affected and spared targets.
 'sig_wisp_rift.1.a':[['N:leech','spores',null,1],['N:carapace','spores',1,null]],
 'sig_flurry_pounce.1.a':[['N:leech','chill',null,1],['N:carapace','chill',1,null]],
 'sig_relay_gate.1.a':[['S:patch','shield',1,2],['S:coil','shield',1,0],['S:spark','shield',1,0]],
 'sig_whiteout_veil.1.a':[['N:leech','chill',null,1],['N:carapace','chill',1,null]],
 // Share one printed payload; no invented budget.
 'sig_sleet_feather.1.a':[['N:leech','chill',1,null],['N:carapace','chill',1,2]],
 'fac_rime_flashfreeze.1.a':[['N:leech','chill',1,null],['N:carapace','chill',1,2]],
 'fac_seed.1.a':[['N:leech','spores',1,null],['N:carapace','spores',1,2]],
 'sig_hazel_harvest.1.a':[['S:bramble','health',2,1]],
 'sig_volt_capacitor.1.a':[['S:volt','shield',2,1],['S:patch','shield',1,2]],
 'sig_nib_volley.1.a':[['N:leech','health',4,5],['N:carapace','health',7,6]],
 'fac_barrage.1.a':[['N:leech','health',4,5],['N:carapace','health',7,6]],
 // Deliberately separate an operation's target from the primary.
 'sig_brood_chorus.1.a':[['N:leech','spores',1,null],['N:carapace','spores',null,1]],
 'sig_sleet_read.1.a':[['N:leech','chill',1,null],['N:carapace','chill',null,1]],
 'fac_rime_icebolt.1.a':[['N:leech','chill',1,null],['N:carapace','chill',null,1]],
 'sig_snowcap_cocoa.1.a':[['S:flurry','health',3,4],['S:sleet','health',4,1]],
 'sig_glaze_compress.1.a':[['S:sleet','health',2,4],['S:rimeguard','health',3,1]],
 'sig_glaze_polish.1.a':[['S:flurry','shield',0,1],['S:sleet','shield',1,0]],
 'sig_rimeguard_shelter.1.a':[['S:sleet','shield',0,1],['S:rimeguard','shield',1,0]],
 'fac_rime_shelter.1.a':[['S:sleet','shield',0,1],['S:rimeguard','shield',1,0]],
 'sig_willow_trail.1.b':[['S:pip','shield',0,1],['S:hazel','shield',1,0]],
 'sig_rimeguard_shelter.2.b':[['S:sleet','chill',1,0],['S:rimeguard','chill',0,1]],
 'sig_wisp_veil.1.a':[['S:mycel','mark',mark,null],['S:leech','mark',null,mark]],
 'sig_maple_pantry.1.a':[['S:hazel','mark',mark,null],['S:bramble','mark',null,mark]],
 'sig_meltwick_trail.1.a':[['S:flurry','basicMoveTurn',1,null],['S:sleet','basicMoveTurn',null,1]],
 'sig_permafrost_fist.1.a':[['N:leech','chill',1,null],['N:carapace','chill',null,1]],
 // Omit one area recipient: prove actual board resource is left unchanged.
 'sig_eclipse_nova.1.a':[['N:leech','health',5,3],['N:leech','spores',1,0]],
 'sig_volt_arc.1.a':[['N:leech','health',5,4]],
 'sig_flint_bomb.1.a':[['N:leech','health',5,4]],
 'fac_vent.1.a':[['N:leech','position',{q:1,r:-1},{q:2,r:-2}]],
 'sig_vesper_bloom.1.a':[['N:leech','spores',1,3]],
 'fac_rime_whiteout.1.a':[['N:leech','chill',null,1]],
 'sig_drift_skate.1.a':[['S:drift','shield',0,1],['S:flurry','shield',1,0]],
 // Consume only one actual spore budget, not all three.
 'sig_leech_harvest.1.a':[['N:carapace','spores',2,0],['S:mycel','health',3,4]],
 'sig_oracle_doom.1.a':[['N:carapace','spores',2,0],['N:carapace','health',6,2]],
 'fac_rupture.1.a':[['N:carapace','spores',2,0],['N:carapace','health',6,4]],
 'sig_vesper_seed.1.b':[['N:leech','spores',1,null],['N:carapace','spores',1,2]]
};
const cases=Object.entries(specs).map(([id,p])=>({
 id,create(on){return fixture(id,on).s},
 positive:{commands(_s,on){const f=fixture(id,on);return [on?{...f.cmd,evolutionOps:[f.choice]}:f.cmd]},probes:p.map(([a,b])=>probe(a,b)),active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(){return [fixture(id,false).cmd]},probes:p.map(([a,b])=>probe(a,b)),active:p.map(x=>x[3]),control:p.map(x=>x[3])}
}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
