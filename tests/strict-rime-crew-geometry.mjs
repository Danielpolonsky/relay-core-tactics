import {fx,xy,E,ice,freeze,cast,jab,step,set} from './strict-rime-crew-fixture.mjs';
export const jabs=['flurry.3.b','sleet.2.a','sleet.2.b','icicle.2.a','icicle.2.b','icicle.3.b','hoarfang.2.b'];
export const casts=['snowcap.1.a','snowcap.2.a','snowcap.3.a','snowcap.3.b','meltwick.3.a','meltwick.3.b'];
export const thaws=['glaze.2.a','glaze.2.b','glaze.1.a'];
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let p={},c;
 if(jabs.includes(id)){
 if(['flurry.3.b','icicle.3.b'].includes(id))t.chill=1;
 if(id==='flurry.3.b'){ice(s,h);p.targetId=h.id;}if(id==='sleet.2.a')t.warm={untilOwnerTurn:5};if(id==='sleet.2.b'){p.targetId=h.id;u.shield=1;}
 if(['icicle.2.a','icicle.2.b','hoarfang.2.b'].includes(id))freeze(f);if(id==='icicle.2.b'){h.chill=1;p.targetId=h.id;}if(id==='icicle.3.b'){g.chill=1;p.targetId=g.id;}if(id==='hoarfang.2.b')t.shield=2;
 c=jab(u,t);
 }else if(casts.includes(id)){h.chill=1;c=cast(f,id.startsWith('snowcap')?'sig_snowcap_cocoa':'sig_meltwick_trail',h);p={targetId:z.id};if(id==='snowcap.1.a'){h.health--;z.health--;}
 if(['snowcap.2.a','snowcap.3.b','meltwick.3.a','meltwick.3.b'].includes(id)){z.position=xy(2,-1);z.health--;}
 if(id==='snowcap.3.a'){z.health--;y.position=xy(2,-1);y.health--;p.helperId=y.id;}
 if(id==='meltwick.3.a'){set(s,u,'bearer',{id:h.id,hex:h.position,seq:s.nextCommandSequence-1});z.basicMoveTurn=s.globalTurn;}
 if(id==='meltwick.3.b')h.health--;
 } else if(thaws.includes(id)){u.chill=1;c={type:'thaw',targetId:u.id};if(id==='glaze.2.b')h.spores=1;p={targetId:h.id};}
 return {...f,c:{...c,rime:{id,...p}}};
}
