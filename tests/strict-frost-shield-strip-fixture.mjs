import * as E from '../dist/engine.js';import fs from 'node:fs';E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));
const id='sig_permafrost_fist.1.b',S=E.completeDeck({characters:['permafrost','flurry','sleet','rimeguard'],commonCards:[]}),N=E.completeDeck({characters:['ram','spark','coil','volt'],commonCards:['fac_grid']});
const train=(on)=>({version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{sig_permafrost_fist:{level:15,stats:{},evolutions:on?[id]:[],hooks:on?{['rimeSig.'+id]:{}}:{}}},N:{fac_grid:{level:15,stats:{},evolutions:['fac_grid.2.b'],hooks:{'circuitSupport.fac_grid.reserve':{}}}}}});
function draw(s,d,t){const x=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===t&&s.cardInstances[k].definitionId===d);if(!x)throw Error(d);for(const f of ['drawPile','discardPile','hand'])s.players[t][f]=s.players[t][f].filter(k=>k!==x);s.players[t].hand.push(x);return x}
const pos=(q,r)=>({q,r});
function fixture(on){let s=E.createMatch({south:S,north:N,objective:'assault',mapId:'atrium',deploymentMode:'paid',progression:train(on)});
for(const [id,p] of [['S:permafrost',pos(0,0)],['S:flurry',pos(-1,1)],['S:sleet',pos(-2,1)],['S:rimeguard',pos(-1,0)],['N:ram',pos(1,-1)],['N:spark',pos(0,-1)],['N:coil',pos(2,-1)],['N:volt',pos(0,-2)]]){const u=s.units[id];u.position=p;u.health=E.unitMaxHealth(u);u.shield=0;u.deployments=1;}
s.units['N:ram'].shield=2;s.activeTeam='N';s.players.N.energy=6;s.players.N.turnsStarted=1;const grid=draw(s,'fac_grid','N'),fist=draw(s,'sig_permafrost_fist','S');E.invariants(s);
let n=E.apply(s,{type:'play',actorId:'N:spark',cardId:grid,circuitSupport:{kind:'reserve',unit:'N:ram'}});E.invariants(n);n=E.apply(n,{type:'end'});E.invariants(n);if(n.units['N:ram'].gridGuard?.n!==2||n.units['N:ram'].shield!==3)throw Error('actual deferred Grid and existing shield required');
return {s:n,c:{type:'play',actorId:'S:permafrost',cardId:fist,targetId:'N:ram',...(on?{rimeSignature:{id}}:{})}};
}

export {E,fixture};
