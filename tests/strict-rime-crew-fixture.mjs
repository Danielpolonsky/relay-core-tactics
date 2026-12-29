import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';import {rimeBindings} from '../dist/progression/rime-crew.js';
const D=structuredClone(legacyFixture);E.configure(D);
const xy=(q,r)=>({q,r}),cp=structuredClone,empty={};const seen=new Set();
function fx(id,more=[],enabled=true){const who=id.split('.')[0],pool=[who,...(who==='drift'?['sleet']:[]),...['glaze','drift','whiteout','sleet','snowcap'].filter(k=>k!==who)].slice(0,4),ds=E.completeDeck({characters:pool,commonCards:['sig_whiteout_veil','sig_drift_froststep']}),dn=E.completeDeck({characters:['ram','coil','patch','volt'],commonCards:[]}),ids=enabled?[id,...more]:[],training={level:15,hooks:Object.fromEntries(ids.map(id=>['rimeCrew.'+id,true])),stats:{},evolutions:ids};
 const s=E.createMatch({objective:'assault',south:ds,north:dn,mapId:'atrium',deploymentMode:'paid',progression:{version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{[who]:training},N:{}}}});
 const [u,h,z,y]=pool.map(k=>s.units['S:'+k]),[t,g]=dn.characters.map(k=>s.units['N:'+k]);
 for(const [v,p] of [[u,xy(0,1)],[h,xy(1,0)],[z,xy(-1,1)],[y,xy(-2,2)],[t,xy(0,0)],[g,xy(-1,0)]]){v.position=p;v.health=E.unitMaxHealth(v);v.deployments=1;v.chill=0;v.frozen=null;}s.players.S.energy=6;s.players.N.energy=6;return {s,u,h,z,y,t,g,id};
}
const paid=(s,c)=>{const old=JSON.stringify(s),next=E.apply(s,c);A.equal(old,JSON.stringify(s));A.deepEqual(next,E.apply(JSON.parse(old),cp(c)));E.invariants(next);return next;};
const set=(s,u,k,data,n=3)=>{(u.rime??={})[k]={...data,until:s.globalTurn+n};};
const ice=(s,t)=>t.frozen={untilOwnerTurn:s.players[t.team].turnsStarted+1};
const freeze=(f)=>ice(f.s,f.t);
function cast(f,def,t){const {s,u}=f,i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===u.team&&s.cardInstances[k].definitionId===def);A.ok(i,def);for(const k of ['hand','drawPile','discardPile'])s.players[u.team][k]=s.players[u.team][k].filter(v=>v!==i);s.players[u.team].hand.push(i);return {type:'play',actorId:u.id,cardId:i,...t&&{targetId:t.id}};}
const jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id}),step=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path});

export {fx,xy,E,ice,freeze,cast,jab,step,set};
