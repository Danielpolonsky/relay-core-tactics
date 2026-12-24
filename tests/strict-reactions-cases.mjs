import fs from 'node:fs';import * as E from '../dist/engine.js';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url),'utf8'));E.configure(content);
const deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['build_relay_pylon','cmd_dash']});
const opts={objective:'assault',south:deck,north:deck,mapId:'atrium'},end={type:'end'};
const choice=id=>stage.rows.flatMap(x=>x.milestones.flatMap(m=>m.choices)).find(x=>x.id===id);
function train(id,on){const c=choice(id);return {level:15,stats:{},hooks:on?{[c.hook]:c.hook==='battle.reaction'?[{id,...c.params}]:true}:{},evolutions:on?[id]:[]};}
const state=(id,on)=>E.createMatch({...opts,progression:{version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{[id.split('.')[0]]:train(id,on)},N:{}}}});
const addHand=(s,id)=>{const k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===id);for(const a of ['hand','drawPile','discardPile'])s.players.S[a]=s.players.S[a].filter(x=>x!==k);s.players.S.hand.push(k);return k;};
const pr=(id,field)=>({pool:'units',id,field});
const patchCase={id:'patch.1.b',create(on){const s=state(this.id,on),p=s.units['S:patch'],r=s.units['S:ram'];r.position=E.cells(s).find(x=>E.dist(x,p.position)===1&&E.free(s,x));r.health=1;return s},
 positive:{commands:[end,end],probes:[pr('S:ram','shield')],active:[1],control:[0]},negative:{commands:[end],probes:[pr('S:ram','shield')],active:[0],control:[0]}};
const cleanCase={id:'sig_patch_up.1.b',create(on){const s=state(this.id,on),p=s.units['S:patch'],r=s.units['S:ram'],z=s.units['S:zip'];p.position={q:0,r:0};r.position={q:0,r:2};z.position={q:-1,r:2};r.health=1;r.root={untilOwnerTurn:999};z.health=1;z.root=null;s.players.S.energy=5;addHand(s,'sig_patch_up');return s;},
 positive:{commands(s){return[{type:'play',cardId:s.players.S.hand.find(x=>s.cardInstances[x].definitionId==='sig_patch_up'),actorId:'S:patch',targetId:'S:ram'}]},probes:[pr('S:ram','root')],active:[null],control:[{untilOwnerTurn:999}]},
 negative:{commands(s){return[{type:'play',cardId:s.players.S.hand.find(x=>s.cardInstances[x].definitionId==='sig_patch_up'),actorId:'S:patch',targetId:'S:zip'}]},probes:[pr('S:zip','root')],active:[null],control:[null]}};
function rubbleState(id,on){const s=state(id,on),r=s.units['S:ram'];const nearby=E.cells(s).filter(x=>E.free(s,x)&&E.dist(x,r.position)===1);const tile=nearby[0],e=s.units['N:ram'];e.position=nearby[1];e.health=1;
const bid=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner==='N'&&s.cardInstances[x].definitionId==='build_relay_pylon');for(const a of ['drawPile','hand','discardPile'])s.players.N[a]=s.players.N[a].filter(x=>x!==bid);
 s.buildings['N:fixture']={id:'N:fixture',characterId:'relay_pylon',team:'N',position:tile,health:1,shield:0,spores:0,kind:'pylon',isBuilding:true,cardId:bid,readyAtOwnerTurn:20};return s;}
const ramJab={type:'basic',action:'jab',actorId:'S:ram',targetId:'N:fixture'};
const ramB={id:'ram.1.b',create:on=>rubbleState('ram.1.b',on),
 positive:{commands:[ramJab],probes:[pr('S:ram','shield')],active:[1],control:[0]},
 negative:{commands:[{...ramJab,targetId:'N:ram'}],probes:[pr('S:ram','shield')],active:[0],control:[0]}};
const ramA0=rubbleState('ram.1.a',false);
const ramA={id:'ram.1.a',create:on=>rubbleState('ram.1.a',on),
 positive:{commands(_s,on){return[on?{...ramJab,rubbleAdvance:true}:ramJab]},probes:[pr('S:ram','position')],active:[ramA0.buildings['N:fixture'].position],control:[ramA0.units['S:ram'].position]},
 negative:{commands:[ramJab],probes:[pr('S:ram','position')],active:[ramA0.units['S:ram'].position],control:[ramA0.units['S:ram'].position]}};
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases:[patchCase,cleanCase,ramA,ramB],all:false};
