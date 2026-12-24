import * as E from '../../dist/engine.js';import C from '../../dist/content.json' with {type:'json'};import S from '../../private-progression/strict-stage.json' with {type:'json'};
E.configure(C);export {E,S};export const P=(q,r)=>({q,r});
export function make(id,on){
 const ci=id.split('.')[0],d=E.CA[ci],row=S.rows.find(x=>x.id===ci),choice=row.milestones.flatMap(m=>m.choices).find(x=>x.id===id);
 const north=E.completeDeck({characters:['patch','zip','hook','ram'],commonCards:['cmd_bolt']}),south=E.completeDeck({characters:['grafter','vesper','mycel','thorn'],commonCards:d.kind==='common'?[ci,'build_spore_organ','build_mycel_root']:['build_spore_organ','build_mycel_root']});
 const tr={level:15,stats:Object.fromEntries(row.grows.map(g=>[g.path,g.values[14]])),evolutions:on?[id]:[],hooks:on?{[choice.hook]:choice.params}:{}};
 const s=E.createMatch({south,north,objective:'assault',mapId:'atrium',deploymentMode:'paid',progression:{version:1,kind:'solo',rulesId:'bloom-strict-build',cap:15,teams:{S:{[ci]:tr},N:{}}}});
 const card=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===ci);
 for(const z of ['hand','drawPile','discardPile'])s.players.S[z]=s.players.S[z].filter(k=>k!==card);s.players.S.hand.push(card);s.players.S.energy=6;
 const unit=id=>s.units[id],place=(id,q,r,changes={})=>Object.assign(unit(id),{position:P(q,r),health:E.unitMaxHealth(unit(id)),deployments:1,root:null,mark:null,shield:0,spores:0,...changes});
 place('S:grafter',0,1);place('S:vesper',-1,1);place('S:mycel',1,1);place('S:thorn',0,2);place('N:patch',0,-1);place('N:zip',1,-1);place('N:hook',-1,0);place('N:ram',1,-2);
 const build={type:'play',mode:'printed',cardId:card,actorId:'S:grafter',hex:P(0,0)};
 return {s,unit,place,card,build,row,choice};
}
export const end={type:'end'};
