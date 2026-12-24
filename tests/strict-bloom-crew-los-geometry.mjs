import assert from 'node:assert/strict';
import {game,E,pt,co,duel,spreadMap,host,loss,end} from './strict-bloom-completion-fixture.mjs';
export const ids=['oracle.3.a','oracle.3.b','eclipse.3.b','wisp.3.a','brood.3.a','maw.2.b','nexus.1.a','stalker.1.a'];
export function prepare(id,on){
 let opts,run,finish;
 switch(id){
 case 'oracle.3.a':opts={coords:{a:[0,0],v:[1,-1],z:[2,-1]},cards:['sig_oracle_vision','cmd_dash'],prep(f){f.u('v').spores=1}};run=(f,k)=>{k.jab('a','v');k.move('a',[-1,0]);k.cast('a','cmd_dash',null,null,{path:[pt(-1,1),pt(-2,1)]})};finish=(f)=>({type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('sig_oracle_vision'),targetId:f.aliases.z,bloomCrew:{id}});break;
 case 'oracle.3.b':case 'eclipse.3.b':opts={coords:{a:[-1,-2],v:[0,-2],z:[-1,-1],w:[-2,1],b:[-2,-1]},roster:['vesper'],prep(f){f.u('v').spores=1}};run=(f,k)=>{id==='oracle.3.b'?k.order('z'):k.order();k.jab('a','v')};finish=f=>E.legalActions(f.s,{mode:'jab',actorId:f.aliases.b,includeCrewEvolutions:true}).find(q=>q.targetId===f.aliases.w&&q.bloomSight?.id===id)||{type:'basic',action:'jab',actorId:f.aliases.b,targetId:f.aliases.w,bloomSight:{id,ownerId:f.aliases.a}};break;
 case 'wisp.3.a':opts={coords:{a:[0,0],b:[0,1],v:[-1,0]},cards:['sig_wisp_rift','cmd_dash']};run=(f,k)=>{k.move('a',[1,0],[1,-1]);k.cast('a','cmd_dash',null,null,{path:[pt(2,-2),pt(2,-3),pt(3,-4)]})};finish=f=>({type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('sig_wisp_rift'),hex:pt(0,0),bloomCrew:{id}});break;
 case 'brood.3.a':opts={coords:{a:[0,0],v:[0,-1],b:[1,-1],z:[0,-4]},cards:['sig_brood_pool'],prep(f){f.u('v').health=3}};run=(f,k)=>{k.jab('a','v');k.jab('b','v')};finish=f=>({type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('sig_brood_pool'),hex:pt(0,-3),bloomCrew:{id}});break;
 case 'maw.2.b':opts={coords:{a:[-1,-2],v:[0,-2],z:[-2,1]},cards:['cmd_bolt']};run=(f,k)=>k.jab('a','v');finish=f=>E.legalActions(f.s,{actorId:f.aliases.a,cardId:f.card('cmd_bolt'),includeCrewEvolutions:true}).find(q=>q.targetId===f.aliases.z&&q.bloomSight?.id===id)||{type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('cmd_bolt'),targetId:f.aliases.z,bloomSight:{id,ownerId:f.aliases.a}};break;
 case 'nexus.1.a':opts={coords:{a:[-1,-2],b:[-2,-1],h:[0,-2]},cards:['sig_nexus_fold']};opts.prep=f=>loss(f,'b',2);run=(f,k)=>{k.round();k.move('b',[-3,0],[-3,1])};finish=f=>({type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('sig_nexus_fold'),targetId:f.aliases.b,bloomCrew:{id}});break;
 case 'stalker.1.a':opts={coords:{a:[-1,-2],v:[-2,-1],z:[0,-2]},rosterN:['wisp'],cards:['cmd_bolt']};run=(f,k)=>{k.jab('a','v');k.end();k.move('v',[-3,0],[-3,1]);k.end()};finish=f=>E.legalActions(f.s,{actorId:f.aliases.a,cardId:f.card('cmd_bolt'),includeCrewEvolutions:true}).find(q=>q.targetId===f.aliases.v&&q.bloomSight?.id===id)||{type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('cmd_bolt'),targetId:f.aliases.v,bloomSight:{id,ownerId:f.aliases.a}};break;
 }
 const f0=game(id,{...opts,on});
 const simulate=selected=>{
 const f=game(id,{...opts,on}),cmds=[];
 const add=c=>{cmds.push(c);f.cmd(c);};
 const k={end:()=>add(end),round(){this.end();this.end()},jab:(a,t)=>add({type:'basic',action:'jab',actorId:f.aliases[a],targetId:f.aliases[t]||t}),move:(a,...ps)=>add({type:'basic',action:'step',actorId:f.aliases[a],path:ps.map(co)}),order:t=>{if(selected)add({type:'bloomOrder',actorId:f.aliases.a,choiceId:id,...t&&{targetId:f.aliases[t]||t}})},cast:(a,d,t,arg,raw={})=>{const cardId=f.card(d);add({type:'play',actorId:f.aliases[a],cardId,mode:'printed',...(Array.isArray(t)?{hex:co(t)}:t?{targetId:f.aliases[t]||t}:{}),...selected&&arg&&{bloomCrew:{id,...arg}},...raw})}};
 run(f,k);const intended=finish(f),plain={...intended};delete plain.bloomCrew;delete plain.bloomSight;
 assert.throws(()=>E.apply(f.s,plain));if(!on)assert.throws(()=>E.apply(f.s,intended));
 const alternatives=E.legalActions(f.s,{actorId:intended.actorId,...intended.cardId?{cardId:intended.cardId}:{mode:'jab'}}).filter(a=>!a.bloomCrew&&!a.bloomSight);
 return {f,cmds,intended,alternatives};
 };
 return {...f0,simulate};
}
