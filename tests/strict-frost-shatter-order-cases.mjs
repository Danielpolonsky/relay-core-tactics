// Resolving damage before Thaw alters the timing of Glaze's genuine Thaw-shield
// passive. No need to invent different numeric damage. Both same-target
// shatter casts are legal; the selected option leaves future shield but costs
// health, whereas stock applies that shield before the damage packet.
import fs from 'node:fs';import {E,fixture} from './strict-frost-shatter-order-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url))),id='sig_hoarfang_fang.2.a';
const probes=['health','shield','chill','warm'].map(field=>({pool:'units',id:'N:glaze',field}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,all:false,cases:[{id,create:on=>fixture(on).s,positive:{commands:(s,on)=>[fixture(on).c],probes,active:[5,1,0,{untilOwnerTurn:1}],control:[6,0,0,{untilOwnerTurn:1}]},negative:{commands:()=>[fixture(false).c],probes,active:[6,0,0,{untilOwnerTurn:1}],control:[6,0,0,{untilOwnerTurn:1}]}}]};
