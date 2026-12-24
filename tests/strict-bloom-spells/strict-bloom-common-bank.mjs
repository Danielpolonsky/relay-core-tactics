import {baseFixture,E,S,P,F,G,V,end} from './common-delay-fixture.mjs';
const id='fac_exchange.3.b',extra={'sig_wisp_rift':{level:15,stats:{},evolutions:['sig_wisp_rift.2.a'],hooks:{'bloomSpell.wisp_rift.2.a':{}}}};
function f(on,useBank=true){
 const f=baseFixture(id,on,extra);f.place(F,0,2,{shield:1});const rift=f.hand('sig_wisp_rift');
 // First the real paid Quick-cover Move creates 1 shield above starting 1.
 // Two infected foes fund Communion's 2-shield budget. Ordinary now hits cap3
 // wasting one. Then actual Rift exchange spends 1 on either side, swapping with
 // Leech. The enemy's lawful 1-point Jab consumes ordinary shield directly;
 // the banked 2 shields arrive just before it with enough free capacity.
 const commands=[f.step(F,[P(0,1)]),f.cast(useBank?{kind:'bank'}:null,F),{type:'play',actorId:F,cardId:rift,mode:'printed',hex:P(1,0),bloomSpell:{id:'sig_wisp_rift.2.a',v:G}},end,f.jab(V,F)];
 return {...f,commands};
}
const probes=[{pool:'units',id:F,field:'shield'},{pool:'units',id:F,field:'health'},{pool:'units',id:F,field:'position'}],control=[1,3,P(1,0)];
export default {engine:E,rows:S.rows,rulesId:S.rules.id,cases:[{id,create:on=>f(on).s,positive:{commands:(_s,on)=>f(on).commands,probes,active:[2,3,P(1,0)],control},negative:{commands:(_s,on)=>f(on,false).commands,probes,active:control,control}}],all:false};
