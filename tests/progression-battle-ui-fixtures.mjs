import fs from 'node:fs';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
export {E,C};
E.configure(C);
export const source=JSON.parse(fs.readFileSync(new URL('../dist/campaign/catalog.private.json',import.meta.url)));
export const catalog=compileStagingCatalog({...source,content:C,rarities:Object.fromEntries(source.rows.map(r=>[r.id,r.rarity]))});
const P=(q,r)=>({q,r}),D=characters=>E.completeDeck({characters}),S=id=>'S:'+id,N=id=>'N:'+id;
export function drawFixture(kind='scout'){
 const owner=kind==='scout'?'scout':kind==='whiteout'?'whiteout':'oracle',def=owner==='scout'?'sig_scout_signal':owner==='whiteout'?'sig_whiteout_deepfreeze':'sig_oracle_vision',branch=kind==='scout'?'sig_scout_signal.1.a':kind==='whiteout'?'sig_whiteout_deepfreeze.2.b':kind==='crew'?'oracle.1.a':'sig_oracle_vision.1.a';
 const south=D(kind==='scout'?['scout','pip','oak','flint']:kind==='whiteout'?['whiteout','drift','flurry','permafrost']:['oracle','vesper','leech','mycel']),north=D(['zip','ram','patch','volt']);
 const pick=(id,m,c)=>({[id]:{[m]:c}}),branchSelections={S:kind==='scout'?pick(def,def+'.1',branch):kind==='whiteout'?pick(def,def+'.2',branch):kind==='crew'?{...pick(def,def+'.1','sig_oracle_vision.1.b'),...pick('oracle','oracle.1',branch)}:{...pick(def,def+'.1',branch),...pick('oracle','oracle.1','oracle.1.b')}};
 const s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',mode:'solo',progression:composeMatch(catalog,{kind:'friend-equalized',equalLevel:kind==='whiteout'?15:5,south,north,branchSelections})});
 for(const [id,q,r]of[[S(owner),0,0],[N('zip'),1,-1],[N('ram'),1,0]]){const u=s.units[id];u.position=P(q,r);u.health=E.unitMaxHealth(u);u.deployments=1;}
 s.players.S.energy=6;s.units[N('zip')].spores=kind==='crew'?1:0;
 if(kind==='whiteout'){s.units[N('zip')].chill=2;s.units[N('ram')].chill=2;}
 const cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===def);
 for(const zone of ['hand','drawPile','discardPile'])s.players.S[zone]=s.players.S[zone].filter(i=>i!==cardId);s.players.S.hand.push(cardId);
 let snap=s;if(kind==='crew')snap=E.apply(s,{type:'basic',action:'jab',actorId:S(owner),targetId:N('zip')});
 E.invariants(snap);return{state:snap,cardId,actorId:S(owner),branch,def};
}
export function basicFixture(){const s=E.createMatch({objective:'assault',mode:'solo'});s.players.S.energy=4;return s;}
export function endFixture(){
 const south=D(['patch','ram','zip','coil']),north=D(['oracle','vesper','leech','mycel']),progression=composeMatch(catalog,{kind:'friend-equalized',equalLevel:15,south,north,branchSelections:{S:{patch:{'patch.3':'patch.3.b'}}}});
 const s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',mode:'local',progression});const u=s.units['S:patch'];u.position=P(0,0);u.health=E.unitMaxHealth(u);u.deployments=1;s.players.S.energy=4;E.invariants(s);return s;
}
export function brambleEndFixture(){
 const south=D(['oak','willow','hazel','pip']),north=D(['oracle','vesper','leech','mycel']);
 const progression=composeMatch(catalog,{kind:'friend-equalized',equalLevel:5,south,north,branchSelections:{S:{oak:{'oak.1':'oak.1.b'},willow:{'willow.1':'willow.1.b'}}}});
 const s=E.createMatch({south,north,objective:'assault',mode:'local',deploymentMode:'paid',progression});
 for(const [id,q] of [['oak',0],['willow',-1]]){
  const u=s.units['S:'+id];u.position=P(q,3);u.deployments=1;u.health=E.unitMaxHealth(u);
 }
 E.invariants(s);return s;
}
