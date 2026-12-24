// Strict case receipts for 18 opted-in printed passive substitutions.
// The fixture logic is derived from tests/progression-passive-trades.test.mjs,
// whose independently authored cases assert legality, cost/one-use, locked
// denial and actual changed resources. These checks bind the same mechanics
// to the current catalog definition and the official strict verifier.
// Expected values are explicit review assertions, never learned in verifier.
import fs from 'node:fs';
import {setup,E,PASSIVE_SPEC} from './strict-passive-fixture.mjs';
const stages=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const markN={sourceTeam:'N',expiresAfterSourceTurn:99},markS={sourceTeam:'S',expiresAfterSourceTurn:2};
const probe=(id,field)=>({pool:'units',id,field});
// In each case the positive comparison is the same paid ordinary operation
// with vs without explicitly arming the printed passive trade. The negative
// deliberately omits arming the choice on the very same eligible board, i.e.
// merely equipping a trade must not replace the printed passive implicitly.
const specs={
 'coil.1.b':[['S:patch','mark',null,markN],['S:patch','shield',0,1]], // cleanse instead of the actual shield
 'relay.2.b':[['S:patch','mark',null,markN],['S:patch','shield',0,1]],
 'volt.1.b':[['S:volt','spores',0,1],['S:volt','shield',1,2]], // substitute one start shield
 'zip.1.b':[['S:zip','mark',null,markN],['S:zip','shield',0,1]], // substitute Runner shield
 'fuse.1.b':[['S:fuse','shield',1,0],['N:leech','health',5,4]], // forgo counterfire damage
 'glint.1.b':[['S:patch','shield',1,0],['N:leech','health',5,4]],
 'spark.2.a':[['S:spark','mark',null,markN],['N:leech','health',5,4]], // marked + shield catches attack
 'spark.1.b':[['N:leech','mark',markS,null]], // hit removes shield instead of dealing ordinary counterfire health damage; Mark added
 'icicle.1.b':[['N:leech','health',5,4]], // trade icebreaker damage for peeling one existing shield
 'hoarfang.1.b':[['N:leech','mark',markS,null],['N:leech','health',5,4],['N:leech','shield',1,0]],
 'snowcap.1.b':[['S:flurry','mark',null,markN]], // thawed actual target, cleanse not automatic
 'meltwick.1.b':[['S:flurry','mark',null,markN],['S:flurry','health',2,3]], // cleanse instead of one healing
 'glaze.1.b':[['S:glaze','shield',0,1],['S:flurry','shield',1,0]],
 'whiteout.1.b':[['N:leech','mark',markS,null],['S:whiteout','shield',0,1]],
 'flurry.1.b':[['S:flurry','shield',1,0]], // warm target triggers armed alternative
 'hail.2.b':[['S:flurry','shield',1,0]],
 'permafrost.2.b':[['S:permafrost','chill',0,1]], // starts with two chill; natural thaw and armed mitigation remove one additional
 'coil.1.a':[['S:patch','shield',0,1],['S:loom','shield',1,0]]
};
const cases=Object.entries(specs).map(([id,p])=>({
 id, create(on){return setup(id,on).s},
 positive:{commands(_s,on){const f=setup(id,on);return on?[f.arm,...f.ops]:f.ops},probes:p.map(([a,b])=>probe(a,b)),active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(){return setup(id,false).ops},probes:p.map(([a,b])=>probe(a,b)),active:p.map(x=>x[3]),control:p.map(x=>x[3])}
}));
export default {engine:E,rows:stages.rows,rulesId:stages.rules.id,cases,all:false};
