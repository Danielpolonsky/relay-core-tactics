import {game,E,pt,co,duel,spreadMap,host,loss,end} from './strict-bloom-completion-fixture.mjs';
export const ids=['brood.2.a','oracle.1.a','prism.1.a','prism.3.a','eclipse.1.a','eclipse.2.a','eclipse.3.a','grafter.2.a','grafter.3.b','stalker.2.a','thorn.1.a','thorn.3.a'];
export function prepare(id,on){
 let opts,run;
 switch(id){
 case 'brood.2.a':opts={coords:{a:[0,0],v:[0,-1]},cards:['sig_brood_pool'],prep(f){f.u('v').spores=1}};run=(f,k)=>{k.cast('a','sig_brood_pool',[1,-1]);k.order();k.jab('a','v')};break;
 case 'oracle.1.a':opts={coords:spreadMap,cards:['sig_oracle_vision'],prep(f){f.u('v').spores=1}};run=(f,k)=>{k.jab('a','v');k.cast('a','sig_oracle_vision','v',{index:1})};break;
 case 'prism.1.a':case 'prism.3.a':opts={coords:{a:[0,1],v:[0,0],z:[1,0],w:[2,-1],y:[3,-1]},cards:['sig_prism_ray'],prep(f){f.u('v').spores=1;f.u('w').spores=1;f.u('y').spores=1}};run=(f,k)=>{k.jab('a','v');if(id==='prism.1.a')k.cast('a','sig_prism_ray','v',{});else k.cast('a','sig_prism_ray','z',{targetId:f.aliases.w})};break;
 case 'eclipse.1.a':case 'eclipse.2.a':case 'eclipse.3.a':opts={coords:{a:[0,1],v:[0,0],z:[1,0],w:[2,-1],y:[3,-1],b:[1,-1]},cards:['sig_eclipse_nova'],prep(f){f.u('v').spores=1;f.u('y').spores=1;if(id==='eclipse.2.a')f.u('z').health=1;}};run=(f,k)=>{k.jab('a','v');if(id==='eclipse.2.a')k.jab('b','z');k.cast('a','sig_eclipse_nova',null,{})};break;
 case 'grafter.2.a':case 'grafter.3.b':opts={coords:{a:[0,0],b:[0,1],v:[1,-1]},cards:['sig_grafter_husk'],prep(f){f.host=host(f,'husk',[1,0],{wound:1,until:id==='grafter.3.b'?7:9});loss(f,'b',2)}};run=(f,k)=>{k.order(f.host);k.round();if(id==='grafter.2.a'){k.round();k.round()}};break;
 case 'stalker.2.a':opts={coords:{a:[0,0],v:[0,-1],z:[1,-1]},rosterN:['maw','wisp']};run=(f,k)=>{k.jab('a','v');k.round();k.order();k.jab('a','v');k.end();k.move('v',[0,-2]);k.move('z',[0,-1])};break;
 case 'thorn.1.a':case 'thorn.3.a':opts={coords:{a:[0,0],v:[0,-1],z:[1,-1],w:[-1,0]},cards:['sig_thorn_snare']};run=(f,k)=>{k.end();k.jab('v','a');k.end();if(id==='thorn.3.a')k.cast('a','sig_thorn_snare','v',{targetId:f.aliases.z});else k.cast('a','sig_thorn_snare','z',{})};break;
 }
 const f=game(id,{...opts,on});
 function commands(selected){
 const f=game(id,{...opts,on}),cmds=[];
 const add=c=>{cmds.push(c);f.cmd(c);};
 const k={end:()=>add(end),round(){this.end();this.end()},jab:(a,t)=>add({type:'basic',action:'jab',actorId:f.aliases[a],targetId:f.aliases[t]||t}),move:(a,...ps)=>add({type:'basic',action:'step',actorId:f.aliases[a],path:ps.map(co)}),order:t=>{if(selected)add({type:'bloomOrder',actorId:f.aliases.a,choiceId:id,...t&&{targetId:f.aliases[t]||t}})},cast:(a,d,t,arg,raw={})=>{const cardId=f.card(d);add({type:'play',actorId:f.aliases[a],cardId,mode:'printed',...(Array.isArray(t)?{hex:co(t)}:t?{targetId:f.aliases[t]||t}:{}),...selected&&arg&&{bloomCrew:{id,...arg}},...raw})}};
 run(f,k);return cmds;
 }
 return {...f,commands};
}
