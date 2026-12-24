import * as E from '../../dist/engine.js';import C from '../../dist/content.json' with {type:'json'};import lay from './bloom-final-layout.json' with {type:'json'};import S from '../../private-progression/strict-stage.json' with {type:'json'}; const types=Object.fromEntries(S.rows.flatMap(r=>r.milestones.flatMap(m=>m.choices.map(c=>[c.id,c])))); const binds=types;
E.configure(C);export {E,lay,binds};export const P=(q,r)=>({q,r}),eq=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r;
export function fixture(id,{variant=0,on=true,layout=0}={}){
 const ci=id.split('.')[0],d=C.cards.find(c=>c.id===ci),owner=d.kind==='signature'?d.actor:'vesper',sc=[...new Set([owner,'vesper','thorn','prism','wisp','leech'])].slice(0,4),south=E.completeDeck({characters:sc,commonCards:[...(d.kind==='common'?[ci]:[]),'build_spore_organ','cmd_shove']}),nc=['patch','zip','hook','ram'],north=E.completeDeck({characters:nc});
 const growth=Object.fromEntries(S.rows.find(r=>r.id===ci).grows.map(g=>[g.path,g.values[14]])),tr={level:15,stats:variant>=8?{}:growth,evolutions:on?[id]:[],hooks:on?{[binds[id].hook]:{}}:{}};
 const s=E.createMatch({south,north,mapId:'atrium',objective:'assault',progression:{version:1,kind:'solo',rulesId:'bloom-test',cap:15,teams:{S:{[ci]:tr},N:{}}}}),crew=(k,t)=>s.units[t+':'+k],A=crew(owner,'S'),[F,G,Q]=sc.slice(1).map(k=>crew(k,'S')),[T,V,W,J]=nc.map(k=>crew(k,'N'));
 const pos=layout===0?[[0,0],[1,0],[-1,1],[0,2],[0,-1],[1,-1],[-1,0],[1,-2]]:layout===1?[[0,0],[0,2],[1,-1],[1,2],[0,-2],[-1,0],[1,-2],[2,-2]]:[[0,0],[0,-2],[1,0],[0,3],[1,-2],[1,-1],[-1,-1],[2,-2]];
 for(const [i,u]of [A,F,G,Q,T,V,W,J].entries()){u.position=P(...pos[i]);u.health=1+((i+variant)%Math.max(1,E.unitMaxHealth(u)));u.shield=(i+variant)%4;u.spores=(2*i+variant)%4;u.mark=i%2===0?{sourceTeam:u.team==='S'?'N':'S',expiresAfterSourceTurn:10}:null;u.root=(i+variant)%4===0?{untilOwnerTurn:8}:null;}
 if(d.kind==='signature'){
 // Legitimate pre-command board snapshots. Trace provenance is separately checked through paid passive commands.
 A.bloomSpellTrace={infected:{target:T.id,turn:s.globalTurn},witness:{target:V.id,hex:{...V.position},turn:s.globalTurn},mender:{target:F.id,turn:s.globalTurn},runner:{amount:1,hex:{q:2,r:-1},turn:s.globalTurn},lifesteal:{amount:1,turn:s.globalTurn},counter:{target:T.id,turn:s.globalTurn},armor:{amount:1,turn:s.globalTurn},expiredPool:{hex:{q:2,r:0},turn:s.globalTurn-1}};
 if(variant%4===0)A.bloomSpellTrace.witness={hex:{q:0,r:-2},dead:true,turn:s.globalTurn};
 const unused=P(2,-1),shell=P(-2,2);A.bloomMemory={trail:{hex:unused,until:s.globalTurn},shadow:{hex:unused,until:s.globalTurn+1},shell:{hex:shell,until:s.globalTurn+1},prism:{target:V.id,until:s.globalTurn+1},patient:{target:F.id,until:s.globalTurn},husk:{hex:unused,until:s.globalTurn+1},nucleus:variant%4===0?{kind:'emptyNucleus',hex:{q:0,r:-2},until:s.globalTurn}:{target:T.id,until:s.globalTurn}};
 A.bloomLeechBank=1;A.root=null;F.root=null;G.root=null;Q.root=null;
 if(ci==='sig_nexus_fold')T.root=null;
 if(ci==='sig_molt_shed'&&layout===2)Q.position=P(2,0),F.position=P(1,0),G.position=P(-1,1);
 if(ci==='sig_brood_pool'&&layout===0)F.position=P(1,0),T.position=P(0,-1);
 if(ci==='sig_thorn_snare'&&layout===0){T.root={untilOwnerTurn:8};T.shield=2;T.health=E.unitMaxHealth(T);}
 if(ci==='sig_maw_bite'&&layout===0)F.root={untilOwnerTurn:8};
 if(ci==='sig_wisp_rift'&&layout===0)W.position=P(-2,0);
 }
 if(ci==='sig_maw_tug'&&layout===1){T.position=P(0,-2); G.position=P(1,-2); W.position=P(2,-1);G.health=2;G.shield=0;}
 const find=k=>Object.values(s.cardInstances).find(x=>x.definitionId===k&&x.owner==='S')?.id||Object.keys(s.cardInstances).find(x=>s.cardInstances[x].definitionId===k&&s.cardInstances[x].owner==='S'),card=find(ci),buildingCard=find('build_spore_organ'),p=s.players.S;
 for(const z of ['hand','drawPile','discardPile'])p[z]=p[z].filter(i=>i!==card&&i!==buildingCard);p.hand.push(card);p.energy=6;
 const b={id:'S:test-organ',characterId:'spore_organ',kind:'organ',isBuilding:true,position:layout===1?P(-1,1):P(-1,-0+ (layout===0? -0+1:1)),team:'S',health:3,shield:0,spores:0,readyAtOwnerTurn:0,cardId:buildingCard};if(layout===0)b.position=P(-1,0),W.position=P(-1,-1);s.buildings[b.id]=b;
 return {s,A,F,G,Q,T,V,W,J,b,card,d};}
export const targets=(f)=>{const {s,d,A,card}=f,base={type:'play',mode:'printed',actorId:A.id,cardId:card},e=d.effect;return e.target==='self'?[base]:e.target==='hex'?E.cells(s).filter(h=>E.dist(A.position,h)<=e.range).map(hex=>({...base,hex})):Object.values(s.units).filter(u=>u.position&&E.dist(u.position,A.position)<=e.range).map(u=>({...base,targetId:u.id}));};
export const metrics=s=>({units:Object.fromEntries(Object.entries(s.units).map(([i,u])=>[i,[u.position,u.health,u.shield,u.spores,u.root,u.mark,u.power]])),escrow:s.bloomEscrows||[],hand:s.players.S.hand,draw:s.players.S.drawPile});

