import * as E from '../dist/engine.js';import fs from 'node:fs';E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));
const id='sig_hoarfang_fang.2.a',S=E.completeDeck({characters:['hoarfang','flurry','sleet','rimeguard'],commonCards:[]}),N=E.completeDeck({characters:['glaze','flurry','sleet','rimeguard'],commonCards:[]});
const train=(on)=>({version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{sig_hoarfang_fang:{level:15,stats:{},evolutions:on?[id]:[],hooks:on?{['rimeSig.'+id]:{}}:{}},hoarfang:{level:15,stats:{},evolutions:[],hooks:{}}},N:{}}});
function draw(s,d,t){const x=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===t&&s.cardInstances[k].definitionId===d);if(!x)throw Error(d);for(const f of ['drawPile','discardPile','hand'])s.players[t][f]=s.players[t][f].filter(k=>k!==x);s.players[t].hand.push(x);return x}
const pos=(q,r)=>({q,r});
function fixture(on){let s=E.createMatch({south:S,north:N,objective:'assault',mapId:'atrium',deploymentMode:'paid',progression:train(on)});
for(const [id,p] of [['S:hoarfang',pos(0,0)],['S:flurry',pos(-1,1)],['S:sleet',pos(-2,1)],['S:rimeguard',pos(-1,0)],['N:glaze',pos(1,-1)],['N:flurry',pos(0,-1)],['N:sleet',pos(2,-1)],['N:rimeguard',pos(0,-2)]]){const u=s.units[id];u.position=p;u.health=E.unitMaxHealth(u);u.shield=0;u.deployments=1;}
s.units['N:glaze'].shield=1;s.units['N:glaze'].chill=1;s.units['N:flurry'].chill=1;s.units['N:flurry'].shield=2;s.players.S.energy=6;const key=draw(s,'sig_hoarfang_fang','S');E.invariants(s);
let n=E.apply(s,{type:'basic',action:'jab',actorId:'S:hoarfang',targetId:'N:flurry'});E.invariants(n);if(n.units['S:hoarfang'].rimeSigFacts?.coldBonus?.targetId!=='N:flurry')throw Error('actual cold bonus receipt required');
return {s:n,c:{type:'play',actorId:'S:hoarfang',cardId:key,targetId:'N:glaze',...(on?{rimeSignature:{id}}:{})}};
}

export {E,fixture};
