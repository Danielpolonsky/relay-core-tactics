import * as E from '../../dist/engine.js';import * as cross from './crossfire-fixture.mjs';import * as emp from './emp-fixture.mjs';import * as field from './field-orders-fixture.mjs';import * as repair from './field-repair-fixture.mjs';import * as overload from './overload-fixture.mjs';import * as purge from './purge-fixture.mjs';import * as swap from './swap-fixture.mjs';import * as guard from './formation-fixture.mjs';
const mods={'cmd_strike':cross,'cmd_jam':emp,'cmd_shove':field,'cmd_mark':field,'cmd_repair':repair,'cmd_bolt':overload,'cmd_cleanse':purge,'cmd_swap':swap,'cmd_guard':guard};
const P=(q,r)=>({q,r});
function fixture(id,on){
 const card=id.split('.')[0],m=mods[card],bindings=card==='cmd_shove'?m.SH:card==='cmd_mark'?m.MK:card==='cmd_guard'?m.F:m.B,k=bindings[id].hook.split('.')[1],ids=on?[id]:[];
 const f=card==='cmd_shove'||card==='cmd_mark'?m.start(card,ids,k):card==='cmd_guard'?m.setup(ids):m.start(ids,k);
 if(card==='cmd_shove'||card==='cmd_mark'){if(k==='anchor')f.s.units['S:spark'].position=P(-1,0);if(k==='sticky'||k==='flag'){f.s.units['S:zip'].position=P(1,0);f.s.units['N:zip'].position=P(0,1)}}
 return {s:f.s,k,c:card==='cmd_guard'?m.play(f,k):m.cast(f,k),b:card==='cmd_guard'?{type:'play',cardId:f.card,actorId:f.a}:m.cast(f)};
}
export {fixture};
