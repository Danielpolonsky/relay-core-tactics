import test from 'node:test';import A from 'node:assert/strict';import * as E from '../dist/engine.js';
import {stage} from '../tools/private-progression-checkpoint.mjs';import {composeMatch} from '../dist/progression/match.js';
const {catalog,content}=stage();E.configure(content);
const j=x=>JSON.parse(JSON.stringify(x)),xy=(q,r)=>({q,r});
const legalDeck=(f,cards)=>E.completeDeck({characters:content.assaultPresets.find(x=>x.id==='assault_'+f+'_easy').characters,generalId:content.generals.find(x=>x.faction===f).id,commonCards:cards});
function fixture({f='frost',n='robots',dense=true,legacy=false}={}){const cards={
 frost:['fac_rime_flashfreeze','sig_hoarfang_howl','fac_rime_whiteout','sig_snowcap_blanket','sig_glaze_compress'],
 robots:['fac_rail','sig_relay_gate','sig_bastion_siege','fac_grid','sig_volt_arc'],
 aliens:['sig_brood_chorus','sig_oracle_doom','fac_bloom','sig_mycel_grow','fac_exchange'],
 squirrels:['sig_bramble_stampede','sig_hazel_feast','sig_oak_ram','sig_maple_pantry','fac_pincer']};
 const S=legalDeck(f,cards[f]),N=legalDeck(n,cards[n]);const progression=legacy?null:composeMatch(catalog,{kind:'friend-equalized',equalLevel:15,south:S,north:N});
 const s=E.createMatch({south:S,north:N,objective:'assault',mapId:'atrium',deploymentMode:'paid',progression,seed:441});
 if(dense){for(const [t,spots]of [['S',[[0,0],[-1,1],[0,1],[-1,0]]],['N',[[1,0],[1,-1],[0,-1],[-1,-1]]]])for(let i=0;i<4;i++){const u=s.units[t+':'+s.players[t].characterIds[i]],p=spots[i];Object.assign(u,{position:xy(...p),health:E.unitMaxHealth(u),shield:i%2,chill:i%3,deployments:1,mark:i===1?{sourceTeam:E.other(t),expiresAfterSourceTurn:3}:null});}
 const p=s.players.S;p.energy=6;for(const k of Object.keys(s.cardInstances).filter(id=>s.cardInstances[id].owner==='S'&&cards[f].includes(s.cardInstances[id].definitionId))){for(const a of ['drawPile','hand','discardPile'])p[a]=p[a].filter(x=>x!==k);p.hand.unshift(k);}while(p.hand.length>5)p.drawPile.push(p.hand.pop());}
 E.invariants(s);return s;
}
function budget({work=Infinity,attempt=Infinity}={}){let accepted=0,attempted=0,denials=0,kinds={};return {take(kind,units){if(accepted+units>work||kind==='attempt'&&attempted+units>attempt){denials++;return false;}accepted+=units;if(kind==='attempt')attempted+=units;kinds[kind]=(kinds[kind]||0)+units;return true;},stats:()=>({work:accepted,attempted,denials,kinds})};}
test('no-budget ordinary and opt-in unlimited have exactly the same ordered successor arrays across all factions',()=>{
 for(const [f,n]of [['frost','robots'],['robots','aliens'],['aliens','squirrels'],['squirrels','frost']]){const s=fixture({f,n}),before=j(s),opt={withStates:true,includeCrewEvolutions:true};const full=E.legalActions(s,opt),b=budget();A.deepEqual(E.legalActions(s,{...opt,searchBudget:b}),full,f);A.deepEqual(s,before);A.ok(b.stats().attempted>=full.length);A.ok(b.stats().work>b.stats().attempted);}
});
test('arbitrary work and rejected-attempt caps return deterministic valid prefixes, never mutate caller',()=>{
 const s=fixture(),before=j(s),opt={withStates:true,includeCrewEvolutions:true,cardId:s.players.S.hand[0],actorId:'S:flurry'},full=E.legalActions(s,opt),all=budget();A.ok(full.length);A.deepEqual(E.legalActions(s,{...opt,searchBudget:all}),full);
 for(const work of [0,1,10,80,240,600,1500]){const a=budget({work}),rows=E.legalActions(s,{...opt,searchBudget:a}),b=budget({work});A.deepEqual(rows,full.slice(0,rows.length));A.deepEqual(rows,E.legalActions(s,{...opt,searchBudget:b}));A.deepEqual(a.stats(),b.stats());A.ok(a.stats().work<=work);A.deepEqual(s,before);}
 for(const n of [0,1,2,8]){const a=budget({attempt:n});const rows=E.legalActions(s,{...opt,searchBudget:a});A.ok(a.stats().attempted<=n);A.deepEqual(rows,full.slice(0,rows.length));for(const x of rows)A.deepEqual(x.state,E.apply(s,x.action,{record:false}));}
 A.ok(all.stats().attempted>=full.length);
});
test('true nested generation stops early, even if almost all examined choices reject',()=>{
 const s=fixture();const k=s.players.S.hand.find(id=>s.cardInstances[id].definitionId==='fac_rime_flashfreeze');const opt={cardId:k,actorId:'S:flurry',withStates:true,includeCrewEvolutions:true},fullBudget=budget(),full=E.legalActions(s,{...opt,searchBudget:fullBudget}),small=budget({work:100,attempt:100});const rows=E.legalActions(s,{...opt,searchBudget:small});A.deepEqual(rows,full.slice(0,rows.length));A.equal(small.stats().denials,1);A.ok(small.stats().work<fullBudget.stats().work);A.ok(small.stats().attempted<fullBudget.stats().attempted);A.ok(small.stats().kinds.scan>0);A.ok(fullBudget.stats().attempted>full.length,'rejected candidates counted');
});
test('bounded shortest-first streaming preserves path ordering and dynamic route distinctions',()=>{
 const s=fixture();s.units['S:flurry'].position=xy(-2,1);E.invariants(s);const opt={mode:'step',actorId:'S:flurry',withStates:true,includeCrewEvolutions:true};const full=E.legalActions(s,opt);A.ok(full.length);
 for(const work of [150,500,2000]){const small=budget({work});const rows=E.legalActions(s,{...opt,searchBudget:small});A.deepEqual(rows,full.slice(0,rows.length));}
 A.deepEqual(E.legalActions(s,{...opt,searchBudget:budget()}),full);
});
test('zero budget exits before any candidate attempt; callback errors propagate; ordinary API still works after interrupted scope',()=>{
 const s=fixture({legacy:true}),before=j(s),opt={withStates:true};let attempted=0;
 A.deepEqual(E.legalActions(s,{...opt,searchBudget:{take(kind){if(kind==='attempt')attempted++;return false;}}}),[]);A.equal(attempted,0);
 A.throws(()=>E.legalActions(s,{...opt,searchBudget:{take(){throw Error('test callback failure')}}}),/test callback failure/);
 A.deepEqual(E.legalActions(s,{...opt,searchBudget:budget()}),E.legalActions(s,opt));A.deepEqual(s,before);
});
test('shared caller quota survives actor/card partitions; exact state not truncated for returned actions',()=>{
 const s=fixture(),b=budget({work:1000,attempt:20}),rows=[];for(const k of s.players.S.hand)rows.push(...E.legalActions(s,{cardId:k,actorId:'S:flurry',withStates:true,includeCrewEvolutions:true,searchBudget:b}));A.ok(b.stats().work<=1000);A.ok(b.stats().attempted<=20);for(const x of rows){A.deepEqual(x.state,E.apply(s,x.action,{record:false}));E.invariants(x.state);}
});
