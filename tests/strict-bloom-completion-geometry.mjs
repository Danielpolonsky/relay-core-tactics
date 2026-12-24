import {game,E,pt,co,duel,spreadMap,host,loss,end} from './strict-bloom-completion-fixture.mjs';
export const ids=['brood.2.b','brood.3.b','vesper.1.a','vesper.3.a','wisp.3.b','wisp.2.a','mycel.3.a','mycel.3.b','nexus.3.b','nexus.3.a','leech.3.a','leech.3.b','maw.3.a','prism.1.b','prism.2.a','prism.3.b','grafter.1.a','grafter.3.a','molt.1.a','molt.3.a','carapace.3.b','molt.3.b','stalker.3.b','stalker.3.a','thorn.2.b'];
export function prepare(id,on){
 let opts,run;
 switch(id){
 case 'brood.2.b':case 'brood.3.b':opts={coords:{a:[0,0],b:[1,-1],v:[-1,0],z:[-1,-1]},cards:['sig_brood_pool'],cardsN:['cmd_dash']};run=(f,k)=>{k.cast('a','sig_brood_pool',[0,-1]);k.order();k.end();k.move('v',[0,-1]);if(id==='brood.3.b'){k.cast('v','cmd_dash',null,null,{path:[pt(1,-2)]});k.move('z',[0,-1]);}};break;
 case 'vesper.1.a':case 'vesper.3.a':opts={coords:{a:[0,0],v:[0,-1],b:[1,0],h:[0,1],z:[-1,-2]},rosterN:['wisp'],cards:['sig_vesper_seed','cmd_shove']};run=(f,k)=>{k.jab('a','v');k.end();k.move('v',[0,-2],[1,-2]);k.end();k.cast('a','sig_vesper_seed','v',{});if(id==='vesper.1.a'){k.end();k.move('z',[0,-2]);}};break;
 case 'wisp.3.b':case 'wisp.2.a':opts={coords:{a:[0,0],b:[0,1],v:[-1,0]},cards:['sig_wisp_rift','cmd_dash'],prep(f){if(id==='wisp.3.b')f.u('a').shield=2;}};run=(f,k)=>{if(id==='wisp.3.b')k.cast('a','sig_wisp_rift',[1,0],{targetId:f.aliases.b});else{k.order();k.move('a',[1,0],[1,-1]);k.move('b',[0,0]);}};break;
 case 'mycel.3.a':opts={coords:{a:[0,0],b:[0,1],h:[0,3]},cards:['sig_mycel_web'],prep(f){loss(f,'b',2);loss(f,'h',2)}};run=(f,k)=>{k.round();k.cast('a','sig_mycel_web',null,{})};break;
 case 'mycel.3.b':opts={coords:{a:[0,0],b:[0,3],h:[-1,3]},roster:['brood','vesper'],cards:['build_mycel_root'],prep(f){f.host=host(f,'root',[0,1]);loss(f,'b',4);loss(f,'h',2)}};run=(f,k)=>{k.order(f.host);k.round()};break;
 case 'nexus.3.b':opts={coords:{a:[0,0],b:[0,1],h:[0,2]},prep(f){loss(f,'h',2)}};run=(f,k)=>{k.order('b');k.round()};break;
 case 'nexus.3.a':opts={coords:{a:[0,0],b:[0,1],h:[0,2]},cards:['sig_nexus_fold'],prep(f){loss(f,'b',2)}};run=(f,k)=>{k.round();k.cast('a','sig_nexus_fold','h',{})};break;
 case 'leech.3.a':opts={coords:duel,cards:['sig_leech_drain'],prep(f){loss(f,'b',2)}};run=(f,k)=>{k.jab('a','v');k.cast('a','sig_leech_drain','v',{targetId:f.aliases.b})};break;
 case 'leech.3.b':opts={coords:{a:[0,0],v:[0,-1],b:[1,-1]},prep(f){f.u('v').health=1;loss(f,'b',2)}};run=(f,k)=>{k.order();k.jab('a','v');k.move('b',[0,-1])};break;
 case 'maw.3.a':opts={coords:duel,cards:['sig_maw_bite'],prep(f){loss(f,'b',2);loss(f,'a',4)}};run=(f,k)=>{k.jab('a','v');k.cast('a','sig_maw_bite','v',{targetId:f.aliases.b})};break;
 case 'prism.1.b':case 'prism.2.a':opts={coords:{a:[0,1],v:[0,0],z:[1,0],w:[-1,0],y:[1,-1]},prep(f){f.u('v').spores=1}};run=(f,k)=>{k.order('z');k.jab('a','v')};break;
 case 'prism.3.b':opts={coords:duel,cards:['sig_prism_ray'],prep(f){f.u('a').shield=2;f.u('z').spores=1}};run=(f,k)=>{k.end();k.jab('v','a');k.end();k.cast('a','sig_prism_ray','v',{targetId:f.aliases.b})};break;
 case 'grafter.1.a':case 'grafter.3.a':opts={coords:{a:[0,0],b:[0,1],v:[1,-1]},cards:['sig_grafter_husk'],prep(f){f.host=host(f,'husk',[1,0],{wound:1,until:9});loss(f,'b',2)}};run=(f,k)=>{k.order(f.host);k.round();k.end();k.jab('v',f.host)};break;
 case 'molt.1.a':case 'molt.3.a':case 'carapace.3.b':opts={coords:{a:[0,0],b:[0,1],v:[0,-1],h:[-2,1]},cards:id==='molt.3.a'?['sig_molt_shed']:[],prep(f){f.u('b').mark={sourceTeam:'N',expiresAfterSourceTurn:20};loss(f,'h',2)}};run=(f,k)=>{if(id==='carapace.3.b')k.order();k.end();k.jab('v','a');k.end();k.move('a',[1,0]);if(id==='molt.3.a')k.cast('a','sig_molt_shed',null,{});else{k.move('b',[0,0]);if(id==='carapace.3.b'){k.end();k.jab('v','b')}}};break;
 case 'molt.3.b':opts={coords:duel,cardsN:['cmd_shove'],prep(f){f.u('b').position=pt(1,0);f.u('h').position=pt(0,2);loss(f,'b',2)}};run=(f,k)=>{k.order();k.end();k.jab('v','a');k.cast('v','cmd_shove','a');k.end();k.move('b',[0,0])};break;
 case 'stalker.3.b':case 'stalker.3.a':opts={coords:{a:[0,0],v:[0,-1],z:[1,-1]},rosterN:['maw','wisp']};run=(f,k)=>{if(id==='stalker.3.b')k.order();k.jab('a','v');k.end();k.move('v',[0,-2]);if(id==='stalker.3.b')k.move('z',[0,-1]);else{k.end();k.move('a',[0,-1])}};break;
 case 'thorn.2.b':opts={coords:{a:[0,0],v:[0,-1]},cards:['sig_thorn_snare','cmd_shove'],prep(f){f.u('a').mark={sourceTeam:'N',expiresAfterSourceTurn:99}}};run=(f,k)=>{k.cast('a','sig_thorn_snare','v');k.round();k.cast('a','cmd_shove','v');k.move('a',[0,-1])};break;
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
