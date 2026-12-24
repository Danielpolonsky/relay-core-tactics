// Independent integrated-engine regression cases. Run against the desired private stage:
// RELAY_STAGE=/absolute/path/to/staging.json node --test tests/progression-cross-lane-audit.test.mjs
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';
import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};
import{compileStagingCatalog}from '../dist/progression/release.js';import{composeMatch}from '../dist/progression/match.js';
import {playerView}from '../server/rooms.mjs';
E.configure(C);const d=JSON.parse(fs.readFileSync(process.env.RELAY_STAGE||new URL('../dist/campaign/catalog.private.json',import.meta.url))),cat=compileStagingCatalog({...d,content:C,rarities:Object.fromEntries(d.rows.map(r=>[r.id,r.rarity]))});
const P=(q,r)=>({q,r}),S=(id)=>'S:'+id,N=(id)=>'N:'+id,eq=(p,q)=>p?.q===q?.q&&p?.r===q?.r,deck=(characters,commonCards=[])=>E.completeDeck({characters,commonCards}),step=(actorId,p)=>({type:'basic',action:'step',actorId,path:[p]}),end={type:'end'};
function play(s,cmd){A.ok(E.invariants(s));const saved=JSON.stringify(s),x=E.apply(s,structuredClone(cmd));A.ok(E.invariants(x));A.deepEqual(x,E.apply(JSON.parse(saved),JSON.parse(JSON.stringify(cmd))));A.equal(saved,JSON.stringify(s));return x;}
function cast(s,cmd){const before=s.players[s.activeTeam].energy,x=play(s,cmd);A.equal(x.players[s.activeTeam].energy,before-E.matchCardDefinition(s,cmd.cardId).energy,'Card paid exactly once');A(!x.players[s.activeTeam].hand.includes(cmd.cardId));return x;}
function fixture(south,north,level,branchSelections,positions){const progression=composeMatch(cat,{kind:'friend-equalized',equalLevel:level,south,north,branchSelections});const s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression});for(const [id,q,r]of positions){let u=s.units[id];u.position=P(q,r);u.health=E.unitMaxHealth(u);u.deployments=1;}s.players.S.energy=6;A.ok(E.invariants(s));return s;}
function hand(s,id,team='S',exclude=null){const k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===id&&k!==exclude);A.ok(k,id);for(const z of ['hand','drawPile','discardPile'])s.players[team][z]=s.players[team][z].filter(x=>x!==k);s.players[team].hand.push(k);return k;}
function next(s){const z=play(s,end);z.players[z.activeTeam].energy=6;return z;}
function op(s,id,a,sel){const cardId=hand(s,id,s.activeTeam),c=E.legalActions(s,{cardId,actorId:a}).find(sel);A.ok(c,id+' option not enumerable');return c;}
test('Briar Brace survives an impossible blocked displacement; then consumes once on a real hostile shove',()=>{
 let s=fixture(deck(['bramble','pip','scout','oak']),deck(['zip','ram','patch','volt'],['cmd_shove','cmd_shove']),5,{S:{sig_bramble_wall:{'sig_bramble_wall.1':'sig_bramble_wall.1.b'}}},[[S('bramble'),-1,0],[S('pip'),1,-1],[N('zip'),0,0],[N('ram'),2,-2]]);
 s=cast(s,op(s,'sig_bramble_wall',S('bramble'),c=>c.bown?.k==='brace'&&c.bown.t===S('pip')));A.ok(s.units[S('pip')].bown.brace);
 s=next(s);const c=hand(s,'cmd_shove','N'),cmd={type:'play',actorId:N('zip'),cardId:c,targetId:S('pip')};const pre=JSON.stringify(s);A.throws(()=>E.apply(s,cmd),'Impossible push is not a real guard trigger, nor a legal paid shove');A.equal(JSON.stringify(s),pre);
 s=play(s,step(N('ram'),P(3,-2)));A.ok(s.units[S('pip')].bown.brace);const blocked=cast(s,cmd);A.deepEqual(blocked.units[S('pip')].position,P(1,-1));A.equal(blocked.units[S('pip')].bown?.brace,undefined);
 const c2=hand(blocked,'cmd_shove','N',c),moved=cast(blocked,{...cmd,cardId:c2});A.deepEqual(moved.units[S('pip')].position,P(2,-2));
});
test('A Rime option cannot be faked on an unrelated printed Shield card in a leveled match',()=>{
 let s=fixture(deck(['zip','patch','volt','spark'],['cmd_guard']),deck(['flurry','drift','rimeguard','sleet']),5,{},[[S('zip'),0,0]]);const cardId=hand(s,'cmd_guard');A.ok(s.collectionRules);const cmd={type:'play',cardId,actorId:S('zip')};for(const x of [{rimeSignature:{id:'forged.invalid'}},{rimeField:{id:'forged.invalid'}},{rimeField:null}]){const pre=JSON.stringify(s);A.throws(()=>E.apply(s,{...cmd,...x}),'Unrelated evolution payload not legal');A.equal(JSON.stringify(s),pre);}
});
test('Hostile Root-on-entry stops a paid multistep Move at first rooted cell',()=>{
 let s=fixture(deck(['scout','pip','oak','flint'],['sig_burrow_trap']),deck(['zip','patch','ram','volt']),10,{S:{sig_burrow_trap:{'sig_burrow_trap.2':'sig_burrow_trap.2.a'}}},[[S('scout'),0,0],[N('zip'),1,-2]]);
 s=cast(s,op(s,'sig_burrow_trap',S('scout'),c=>c.brambleSpell?.k==='rootTrap'&&eq(c.hex,P(1,-1))));s=next(s);const energy=s.players.N.energy,x=play(s,{type:'basic',action:'step',actorId:N('zip'),path:[P(1,-1),P(1,0)]});
 A.deepEqual(x.units[N('zip')].position,P(1,-1));A.ok(x.units[N('zip')].root);A.equal(x.units[N('zip')].basicMoveTurn,x.globalTurn);A.equal(x.players.N.energy,energy-1);A.equal(x.bcFields.length,0);A.throws(()=>E.apply(x,step(N('zip'),P(1,0))));
});
test('Rime cold entry field triggers when hostile Burrow reaches it by genuine paid Tunnel travel',()=>{
 let s=fixture(deck(['flurry','drift','sleet','rimeguard'],['sig_flurry_snowball']),deck(['scout','burrow','pip','oak'],['build_tunnel_entrance','build_tunnel_entrance']),15,{S:{sig_flurry_snowball:{'sig_flurry_snowball.3':'sig_flurry_snowball.3.b'}}},[[S('flurry'),0,0],[N('scout'),1,-1],[N('burrow'),-1,1]]);
 s=next(s);const a=hand(s,'build_tunnel_entrance','N');s=cast(s,{type:'play',cardId:a,actorId:N('burrow'),hex:P(-1,0)});const b=hand(s,'build_tunnel_entrance','N',a);s=cast(s,{type:'play',cardId:b,actorId:N('scout'),hex:P(1,1)});
 s=next(s);s=cast(s,op(s,'sig_flurry_snowball',S('flurry'),c=>c.rimeField?.id==='sig_flurry_snowball.3.b'&&c.targetId===N('scout')&&eq(c.rimeField.hex,P(1,0))));s=next(s);const [entry,exit]=Object.keys(s.buildings),cmd={type:'travel',actorId:N('burrow'),buildingId:entry,exitId:exit,hex:P(1,0)};
 A(E.legalActions(s,{mode:'travel',actorId:N('burrow')}).some(c=>eq(c.hex,P(1,0))));const x=play(s,cmd);A.deepEqual(x.units[N('burrow')].position,P(1,0));A.equal(x.units[N('burrow')].chill,1);A.equal(x.rimeFields.length,0);A.equal(x.players.N.energy,s.players.N.energy-1);A.equal(x.units[N('burrow')].basicMoveTurn,x.globalTurn);
});
test('An evolved one-hex Froststep obeys enemy Bramble directional mine from its actual departure',()=>{
 let s=fixture(deck(['scout','pip','flint','oak'],['sig_burrow_trap']),deck(['flurry','drift','sleet','rimeguard'],['sig_drift_froststep']),10,{S:{sig_burrow_trap:{'sig_burrow_trap.2':'sig_burrow_trap.2.b'}},N:{sig_drift_froststep:{'sig_drift_froststep.1':'sig_drift_froststep.1.b'}}},[[S('scout'),0,0],[N('flurry'),0,-1],[N('drift'),1,-2]]);
 s.units[N('flurry')].shield=3;s.units[N('drift')].chill=1;s=cast(s,op(s,'sig_burrow_trap',S('scout'),c=>c.brambleSpell?.k==='oneWay'&&c.brambleSpell.direction===0&&eq(c.hex,P(1,-1))));A.deepEqual(s.bcFields[0].direction,P(1,0));s=next(s);
 const pre=s.units[N('flurry')],damage=s.bcFields[0].amount,c=op(s,'sig_drift_froststep',N('flurry'),x=>x.rimeField?.id==='sig_drift_froststep.1.b'&&eq(x.hex,P(1,-1))&&x.rimeField.unit===N('drift')),x=cast(s,c),z=x.units[N('flurry')];
 A.equal((pre.health+pre.shield)-(z.health+z.shield),damage);A.equal(x.bcFields.length,0);A.equal(x.units[N('drift')].chill,0);
});

test('Beacon reveals a definition to both seats while never exposing raw unrevealed draw-instance ID',()=>{
 let s=fixture(deck(['scout','pip','flint','oak']),deck(['zip','patch','ram','volt']),10,{S:{sig_scout_signal:{'sig_scout_signal.2':'sig_scout_signal.2.b'}}},[[S('scout'),0,0],[S('pip'),1,0],[N('zip'),1,-1]]);
 s.units[N('zip')].mark={sourceTeam:'S',expiresAfterSourceTurn:3};const c=op(s,'sig_scout_signal',S('scout'),x=>x.bown?.k==='beacon'&&x.bown.t===N('zip')&&x.bown.v===S('pip')),top=s.players.S.drawPile[0],definition=s.cardInstances[top].definitionId,x=cast(s,c);
 for(const seat of ['S','N']){const view=playerView({id:'fixture',phase:'battle',players:{S:{name:'S'},N:{name:'N'}},state:x},seat).state,shown=view.units[S('scout')].bown.shownTop;A.equal(shown.definitionIdAtReveal,definition);A.equal(shown.id,undefined,'face-up card must not expose its hidden draw-instance ID');A(!JSON.stringify(view).includes('"'+top+'"'),'raw hidden card instance ID escaped its masked draw pile');}
});

test('AI and player legal-action menus retain both a clear route and a route through a real enemy Snowball field to the same hex',()=>{
 let s=fixture(deck(['flurry','drift','sleet','rimeguard'],['sig_flurry_snowball']),deck(['zip','ram','patch','volt']),15,{S:{sig_flurry_snowball:{'sig_flurry_snowball.3':'sig_flurry_snowball.3.b'}}},[[S('flurry'),0,0],[N('ram'),1,-1],[N('zip'),0,1]]);
 s=cast(s,op(s,'sig_flurry_snowball',S('flurry'),c=>c.rimeField?.id==='sig_flurry_snowball.3.b'&&c.targetId===N('ram')&&eq(c.rimeField.hex,P(1,0))));s=next(s);
 const actor=N('zip'),x=E.legalActions(s,{mode:'step',actorId:actor,withStates:true}),possible=E.paths(s,s.units[actor],2),bucket=()=>new Map(),expected=bucket(),enumerated=bucket();
 const record=(m,p,chill)=>{let k=JSON.stringify(p);if(!m.has(k))m.set(k,new Set());m.get(k).add(chill);};
 for(const path of possible.filter(x=>x.length===2)){const z=play(s,{type:'basic',action:'step',actorId:actor,path});record(expected,path.at(-1),z.units[actor].chill);}
 for(const {action,state} of x)if(action.path?.length===2)record(enumerated,action.path.at(-1),state.units[actor].chill);
 const crossings=[...expected].filter(([p,v])=>v.size===2);A(crossings.length>0,'fixture contains both legitimate routes');for(const [end,exp] of crossings)A.deepEqual(enumerated.get(end),exp,'choice of exposure vanishes at '+end);
});
