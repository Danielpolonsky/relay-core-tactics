// Hand-authored combat cases covering actual resource/position differences.
// Run: node tools/verify-final-circuit-branches.mjs > final-circuit-branch-receipts.json
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyProgressionCases} from './verify-progression-cases.mjs';
import {fixture,E,D,repulsor,phase,move,P,A,B,T,V} from '../tests/progression-circuit-final-quarantine-fixtures.mjs';
const u=(id,field)=>({pool:'units',id,field}),en={pool:'players',id:'S',field:'energy'};
const repProbes=[u(A,'position'),u(B,'position'),u(T,'position'),u(T,'health'),u(T,'shield'),en],
 repAlt=[P(2,-2),P(0,0),P(1,-1),4,2,5],repNormal=[P(0,0),P(2,-2),P(1,-1),3,0,5];
const phaseProbes=[u(A,'position'),u(B,'position'),u(A,'shield'),u(B,'shield'),u(V,'shield'),en],
 phaseAlt=[P(-1,0),P(0,0),0,3,0,3],phaseNormal=[P(-1,0),P(0,0),3,0,3,3];
const spot=(commands,probes,active,control)=>({commands,probes,active,control});
const cases=[
 {id:'sig_repulsor.3.b',create:enabled=>fixture('sig_repulsor',enabled),
 positive:spot((s,enabled)=>[repulsor(s,enabled)],repProbes,repAlt,repNormal),
 // Equipped alternate doesn't change ordinary card use or give a passive
 // free swap. Same real blocked hit in both equipped and control fixture.
 negative:spot(s=>[repulsor(s,false)],repProbes,repNormal,repNormal)},
 {id:'sig_relay_gate.3.b',create:enabled=>fixture('sig_relay_gate',enabled),
 positive:spot((s,enabled)=>[phase(s,enabled),move(B,P(0,0))],phaseProbes,phaseAlt,phaseNormal),
 // Only the explicit alternate changes the cast. Ordinary printed blink
 // preserves normal arrival shields, and the later paid Move creates no gift.
 negative:spot(s=>[phase(s,false),move(B,P(0,0))],phaseProbes,phaseNormal,phaseNormal)}
];
export const finalCircuitReceipts=()=>verifyProgressionCases({engine:E,rows:D.rows,rulesId:D.rules.id,cases,all:false});
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)process.stdout.write(JSON.stringify(finalCircuitReceipts())+'\n');
