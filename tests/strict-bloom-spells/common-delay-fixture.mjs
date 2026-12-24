import * as E from '../../dist/engine.js';import C from '../../dist/content.json' with {type:'json'};import S from '../../private-progression/strict-stage.json' with {type:'json'};
E.configure(C);export {E,S};export const P=(q,r)=>({q,r}),end={type:'end'};
const A='S:mycel',F='S:wisp',G='S:leech',T='N:patch',V='N:zip',H='N:hook';
export {A,F,G,T,V,H};
const south=E.completeDeck({characters:['mycel','leech','wisp','vesper'],commonCards:['fac_seed','fac_bloom','fac_rupture','fac_tendrils','fac_exchange','fac_miasma','cmd_shove','cmd_bolt']});
const north=E.completeDeck({characters:['patch','zip','hook','ram'],commonCards:['cmd_bolt']});
export function baseFixture(id,on,extra={}){
 const cd=id.split('.')[0],row=S.rows.find(r=>r.id===cd),choice=row.milestones.flatMap(m=>m.choices).find(x=>x.id===id),tr={level:15,stats:{},evolutions:on?[id]:[],hooks:on?{[choice.hook]:choice.params}:{}};
 const s=E.createMatch({south,north,mapId:'atrium',objective:'assault',deploymentMode:'paid',progression:{version:1,kind:'solo',rulesId:'strict-bloom-delays',cap:15,teams:{S:{[cd]:tr,...extra},N:{}}}});
 const unit=id=>s.units[id],place=(id,q,r,props={})=>Object.assign(unit(id),{position:P(q,r),health:E.unitMaxHealth(unit(id)),deployments:1,root:null,shield:0,spores:0,mark:null,...props});
 place(A,0,0);place(F,0,1);place(G,1,0);place('S:vesper',-1,1);place(T,0,-1,{spores:2});place(V,1,-1,{spores:1});place(H,-3,1);place('N:ram',3,-1);
 const card=(c,t='S')=>Object.keys(s.cardInstances).find(k=>s.cardInstances[k].definitionId===c&&s.cardInstances[k].owner===t);
 const hand=(c,t='S')=>{const id=card(c,t);if(!id)throw Error('Missing '+c);for(const z of ['hand','drawPile','discardPile'])s.players[t][z]=s.players[t][z].filter(k=>k!==id);s.players[t].hand.push(id);return id;};
 const ci=hand(cd),shove=hand('cmd_shove');s.players.S.energy=6;
 const base={type:'play',mode:'printed',actorId:A,cardId:ci};
 const cast=(o,target=null)=>({...base,...target&&{targetId:target},...(on&&o?{[cd==='fac_seed'||cd==='fac_exchange'?'colonySpell':cd==='fac_bloom'||cd==='fac_rupture'?'burstOrder':'bloomField']:o}:{})});
 const step=(actor,path)=>({type:'basic',action:'step',actorId:actor,path}),jab=(actor,targetId)=>({type:'basic',action:'jab',actorId:actor,targetId});
 return {s,unit,place,hand,cast,step,jab,base,shove};
}
