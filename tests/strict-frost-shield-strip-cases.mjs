// Glacial Fist pre-hit strip trades one damage for one shield removed. On a
// normal shield-only target the results are equivalent; with an earned
// deferred Shield Grid the timing is materially different. The actual N cast
// sets up the grid, then both S variants are real paid attacks.
import fs from 'node:fs';import {E,fixture} from './strict-frost-shield-strip-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url))),id='sig_permafrost_fist.1.b';
const probes=[{pool:'units',id:'N:ram',field:'shield'},{pool:'units',id:'N:ram',field:'health'},{pool:'units',id:'N:ram',field:'chill'}];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,all:false,cases:[{id,create:on=>fixture(on).s,positive:{commands:(s,on)=>[fixture(on).c],probes,active:[1,7,1],control:[0,7,1]},negative:{commands:()=>[fixture(false).c],probes,active:[0,7,1],control:[0,7,1]}}]};
