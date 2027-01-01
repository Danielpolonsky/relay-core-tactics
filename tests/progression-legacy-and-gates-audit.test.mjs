// Independent parity and canonical gate checks. Pass a fresh stage and the original c2b1599 engine directory:
// RELAY_STAGE=/path/staging.json RELAY_LEGACY_ENGINE=/path/engine.js node --test tests/progression-legacy-and-gates-audit.test.mjs
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import{pathToFileURL}from 'node:url';import * as E from '../dist/engine.js';import C from './legacy-content.mjs';
import{compileStagingCatalog}from '../dist/progression/release.js';import {composeMatch,previewEffectiveBranches}from '../dist/progression/match.js';import{CHOICE_BINDINGS}from '../dist/progression/implemented.js';
const OE=await import(process.env.RELAY_LEGACY_ENGINE?pathToFileURL(process.env.RELAY_LEGACY_ENGINE):new URL('../private-progression/audit/legacy-engine.js',import.meta.url));E.configure(C);OE.configure(C);
const raw=JSON.parse(fs.readFileSync(process.env.RELAY_STAGE||new URL('../dist/campaign/catalog.private.json',import.meta.url))),cat=compileStagingCatalog({...raw,content:C,rarities:Object.fromEntries(raw.rows.map(r=>[r.id,r.rarity]))});
// A published historical multi-target command accidentally left an own
// targetId:undefined key in the in-memory history. JSON removed that key on
// reload, causing non-identical playback.
// The old Link Line also emitted +1 even when max health prevented healing.
// Exclude only that impossible receipt from the old event list. All health,
// shield, turn and history values must still match exactly.
function normalizeLegacy(s,before,cmd){
 const n=structuredClone(s);
 for(const h of n.history)if(Array.isArray(h.targetIds)&&Object.hasOwn(h,'targetId')&&h.targetId===undefined)delete h.targetId;
 if(cmd.type==='play'&&before.cardInstances[cmd.cardId]?.definitionId==='sig_link_line'){
  n.events=n.events.filter(e=>{
   if(e.type!=='heal'||e.amount!==1||!cmd.targetIds?.includes(e.unitId))return true;
   const unit=before.units[e.unitId];
   return !(unit.shield>0&&unit.health===E.CH[unit.characterId].maxHealth&&unit.health===s.units[e.unitId].health);
  });
 }
 return n;
}
const clans=['robots','aliens','squirrels','frost'],players=(f,n,required=[])=>E.completeDeck({characters:[...new Set([...required,...C.characters.filter(u=>u.faction===f).map(u=>u.id)])].slice(0,n),commonCards:[]}),key=x=>JSON.stringify(x),keys=xs=>xs.map(key).sort();
for(let i=0;i<16;i++){const f=clans[Math.floor(i/4)],g=clans[i%4],objective=i%2?'assault':'heist',deploymentMode=i%3?'classic':'paid',size=objective==='assault'?4:3;test('legacy parity '+f+'/'+g+' '+objective+' '+deploymentMode,()=>{
// Preserve the pre-ultimate rule set when comparing to the archived engine.
const opts={ultimates:false,south:players(f,size),north:players(g,size),objective,deploymentMode,seed:83947+i},pr=composeMatch(cat,{...opts,kind:'friend-equalized',equalLevel:1});let a=E.createMatch(opts),b=OE.createMatch(opts),c=E.createMatch({...opts,progression:pr});
A.equal(a.turnRulesVersion,2);A.deepEqual(a,c);
// Replay pre-versioned opening positions through both paths, including their original event timing.
delete a.turnRulesVersion;delete c.turnRulesVersion;
A.deepEqual(a,b);A.deepEqual(a,c);
let seed=8431+i;for(let j=0;j<26&&a.phase==='actions';j++){
 const acts=E.legalActions(a,{includeCycle:true}),old=OE.legalActions(b,{includeCycle:true}),equal=E.legalActions(c,{includeCycle:true});A.deepEqual(keys(acts),keys(old),'legacy action-set mismatch at '+j);A.deepEqual(keys(acts),keys(equal),'level-one action-set mismatch at '+j);seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 let pool=acts.filter(v=>v.type==='deploy'||v.type==='play'&&v.targetId||v.type==='basic'&&v.action==='jab');if(!pool.length||seed%3===0)pool=acts.filter(v=>v.type!=='cycle');const cmd=pool.length?pool[seed%pool.length]:{type:'end'};
 const previous=b; a=E.apply(a,cmd);b=OE.apply(b,cmd);c=E.apply(c,cmd);A.deepEqual(a,normalizeLegacy(b,previous,cmd),'legacy resolved mismatch '+JSON.stringify(cmd));A.deepEqual(a,c,'equalized level one mismatch');A.ok(E.invariants(a));A.ok(OE.invariants(b));
}
});}
test('all staged IDs canonical, independently computed gap and implementation registrations',()=>{
 const all=new Set(raw.rows.flatMap(r=>r.milestones.flatMap(m=>m.choices.map(e=>e.id)))),allowed=new Set(cat.stageReport.enabled),missing=new Set(cat.stageReport.disabled);
 A.equal(all.size,1740);A.equal(allowed.size,raw.acceptedChoices.length);A.equal(allowed.size+missing.size,1740);for(const id of allowed){A(all.has(id));A(!missing.has(id));const existing={'patch.1.a':'patch.fieldMedic','patch.1.b':'battle.reaction','patch.2.a':'patch.menderTriageTarget','patch.2.b':'patch.reserveMenderOnMove','patch.3.a':'patch.longLead','patch.3.b':'patch.nightShift','ram.1.b':'battle.reaction','sig_patch_up.1.a':'patch.triage','sig_patch_up.1.b':'battle.reaction'};const row=cat.byId[id.split('.')[0]],choice=row.milestones.flatMap(m=>m.choices).find(e=>e.id===id);A(choice);A(CHOICE_BINDINGS[id]?.hook===choice.hook||existing[id]===choice.hook,'registered exact ID '+id);}
 const mapped=Object.keys(CHOICE_BINDINGS).filter(id=>all.has(id)),registeredButNotAccepted=mapped.filter(id=>!allowed.has(id));const pendingByGroup={};for(const r of raw.rows)for(const m of r.milestones)for(const e of m.choices)if(missing.has(e.id)){const group=r.kind+'/'+r.faction;pendingByGroup[group]=(pendingByGroup[group]||0)+1;}console.log(JSON.stringify({schema:'independent-stage-gap/v1',all:all.size,enabled:allowed.size,missing:missing.size,registeredButNotAccepted,pendingByGroup}));
});
test('every staged paired gate survives independent ranked/capped/owner checks using actual match snapshots',()=>{
 let n=0;for(const row of Object.values(cat.byId))for(const m of row.milestones)for(const ch of m.choices.filter(e=>!e.disabled&&(e.requires||[]).length)){
  const req=ch.requires;const owner=row.kind==='crew'?row.id:row.ownerId;const south=players(row.faction,4,[owner,...req.filter(x=>cat.byId[x.id].kind==='crew').map(x=>x.id)].filter(Boolean)),north=players(row.faction,4,[owner,...req.filter(x=>cat.byId[x.id].kind==='crew').map(x=>x.id)].filter(Boolean));
  const p={items:{[row.id]:{level:m.level,unlockedEvolutions:[ch.id]}}};for(const g of req)p.items[g.id]={level:g.level,unlockedEvolutions:[]};const o={south,north,kind:'ranked',arenaId:'audit',arenaCaps:{audit:15},allOwned:true,profiles:{S:p,N:structuredClone(p)}},has=(m,t='S')=>!!m.teams[t][row.id]?.evolutions.includes(ch.id);
  const above=composeMatch(cat,o);A.ok(has(above),ch.id+' at exact paired threshold');A.ok(has(above,'N'),ch.id+' N eligibility');const cap=Math.max(m.level,...req.map(g=>g.level))-1,capped=composeMatch(cat,{...o,arenaCaps:{audit:cap}});A(!has(capped)&&!has(capped,'N'),ch.id+' below cap');
  for(const g of req){const q=structuredClone(p);q.items[g.id].level=g.level-1;const below=composeMatch(cat,{...o,profiles:{S:q,N:p}});A(!has(below),ch.id+' partner one below');A(has(below,'N'),ch.id+' unrelated seat remains eligible');const pv=previewEffectiveBranches(cat,row.id,{profile:q,cap:15});A.equal(pv.milestones.flatMap(x=>x.options).find(x=>x.id===ch.id).eligible,false);}
  const q=structuredClone(p);q.items[row.id].level=m.level-1;A(!has(composeMatch(cat,{...o,profiles:{S:q,N:p}})),ch.id+' card one below');const s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:above});const item=row.kind==='crew'?s.units['S:'+row.id]:Object.values(s.cardInstances).find(c=>c.owner==='S'&&c.definitionId===row.id);A(item?.training?.evolutions.includes(ch.id),ch.id+' persisted on actual game entity/card');n++;
 }console.log('Independent paired gates checked: '+n);A(n>0);
});
