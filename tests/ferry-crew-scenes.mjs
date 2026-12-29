import legacyFixture from './legacy-content.mjs';
// Staged board positions with one order each, for the crew's browser test and the motion lab.
import {readFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
const c=structuredClone(legacyFixture);E.configure(c)
const side=id=>c.characters.find(x=>x.id===id).faction
// who: [crew, q, r, extra]. The first of ours acts unless `actor` says otherwise.
export const S={
 shoot:{us:[['dart',0,2]],them:[['patch',0,0]],basic:'jab'},
 snipe:{us:[['flint',-1,2]],them:[['coil',0,0]],basic:'jab'},
 bolt:{us:[['spark',0,2]],them:[['hazel',0,0]],basic:'jab'},
 heavy:{us:[['rook',0,1]],them:[['bramble',0,0]],basic:'jab'},
 ko:{us:[['icicle',0,1]],them:[['vesper',0,0,{health:1}]],basic:'jab'},
 brace:{us:[['coil',0,1],['patch',1,1]],them:[['hazel',0,-1]],card:'sig_brace'},
 grapple:{us:[['hook',0,2]],them:[['pip',0,0]],card:'sig_grapple'},
 shove:{us:[['patch',0,1]],them:[['hazel',0,0]],card:'cmd_shove'},
 swap:{us:[['zip',0,2],['rook',1,0]],them:[['hazel',-1,-1]],card:'cmd_swap'},
 dash:{us:[['zip',0,2]],them:[['hazel',0,-2]],card:'cmd_dash'},
 bloom:{us:[['vesper',0,2]],them:[['patch',0,0,{spore:2}],['coil',1,0]],card:'fac_seed'},
 barrage:{us:[['oak',0,2]],them:[['patch',0,0],['coil',1,0]],card:'fac_barrage'},
 snowball:{us:[['flurry',0,2]],them:[['patch',0,0]],card:'sig_flurry_snowball'},
 repair:{us:[['patch',0,1],['rook',1,1,{health:2}]],them:[['hazel',0,-1]],card:'cmd_repair'},
 freeze:{us:[['sleet',0,2]],them:[['patch',0,0,{chill:2}]],card:'fac_rime_frostbite'},
 deploy:{us:[['rook',0,1]],them:[['hazel',0,-1]],type:'deploy',bench:'zip'},
 step:{us:[['stalker',0,2]],them:[['hazel',0,-1]],basic:'step'},
 royal:{us:[['patch',0,1]],them:[['hazel',0,-1]],type:'general'},
}
const decks=(f,first)=>{const p=c.assaultPresets.find(p=>p.faction===f),ids=[...new Set([...first,...p.characters])].slice(0,4);return E.completeDeck({...structuredClone(p),characters:ids})}
export function build(name,map='atrium'){
 const scene=typeof name==='string'?S[name]:name
 const f=side(scene.us[0][0]),e=side(scene.them[0][0]),d=decks(f,[...scene.us.map(x=>x[0]),...scene.bench?[scene.bench]:[]]);if(scene.card&&!d.commonCards.includes(scene.card)&&E.CA[scene.card].kind==='common')d.commonCards[0]=scene.card
 const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId:map,south:E.completeDeck(d),north:decks(e,scene.them.map(x=>x[0])),firstTeam:'S',seed:11,difficulty:'easy'})
 s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6;s.players.S.resource=3
 for(const [t,list] of [['S',scene.us],['N',scene.them]])for(const [id,q,r,more={}] of list)Object.assign(s.units[t+':'+id],{position:{q,r},deployments:1,health:E.CH[id].maxHealth,...more})
 if(scene.card){const id=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===scene.card);if(!id)throw Error('no '+scene.card);const p=s.players.S;for(const k of ['hand','drawPile','discardPile'])p[k]=p[k].filter(x=>x!==id);p.hand.unshift(id)}
 E.invariants(s);const legal=E.legalActions(s),actor='S:'+scene.us[0][0],foe=scene.them.map(x=>'N:'+x[0])
 let list=legal.filter(a=>scene.card?a.type==='play'&&s.cardInstances[a.cardId].definitionId===scene.card:scene.basic?a.type==='basic'&&a.action===scene.basic:a.type===scene.type)
 list=[...list.filter(a=>a.actorId===actor),...list.filter(a=>a.actorId!==actor)]
 const score=a=>{let v=0;try{const n=E.apply(s,a);v=n.events.length;if(foe.includes(a.targetId))v+=5;v+=(a.path?.length||0)}catch{v=-1}return v},best=list.map(a=>[score(a)+(a.actorId===actor?20:0),a]).sort((a,b)=>b[0]-a[0])[0]?.[1]
 if(!best)throw Error('no such order; legal: '+[...new Set(legal.map(a=>a.type+':'+(a.action||s.cardInstances[a.cardId]?.definitionId||'')))].join(' '))
 return {initial:s,commands:[best],state:E.apply(s,best)}
}
