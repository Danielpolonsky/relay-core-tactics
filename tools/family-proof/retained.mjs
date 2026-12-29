// Hand-authored family combat comparisons. No receipt imports, engine
// substitutions, snapshot mutation after setup or expected-value sampling.
import assert from 'node:assert/strict';
const xy=(q,r)=>({q,r}),end={type:'end'};
const jab=(a,v)=>({type:'basic',action:'jab',actorId:a.id,targetId:v.id});
const step=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path});
const markN={sourceTeam:'N',expiresAfterSourceTurn:3};
const core={
 robots:['volt','patch','architect','coil'],
 aliens:['brood','cordyx','oracle','nexus'],
 squirrels:['teasel','kingnut','hazel','nib'],
 frost:['hail','flurry','cairn','sextant']
};
const extras={
 robots:['build_relay_pylon','build_charge_generator'],
 aliens:['build_mycel_root','build_spore_organ'],
 squirrels:['build_tunnel_entrance','build_tunnel_entrance'],
 frost:['cmd_guard','cmd_dash']
};
const deck=(f,characters)=>({faction:f,characters,commonCards:['cmd_guard','cmd_shove','cmd_swap','cmd_cleanse','cmd_dash','cmd_strike','cmd_strike','cmd_cleanse',...extras[f]]});
function setup({E,catalog:c,composeMatch},id,enabled){
 const who=id.split('.')[0],row=c.byId[who],f=row.access==='neutral'?'robots':row.access;
 const south=deck(f,[who,...core[f].filter(x=>x!==who)].slice(0,4));
 if(id==='ram.3.a')south.characters[1]='glint';
 if(id==='maw.2.b')south.commonCards[6]='cmd_bolt';
 const north=id==='scrapper.2.a'?deck('aliens',['oracle','barnacle','brood','cordyx']):deck('robots',['coil','volt','bastion','architect']);
 E.validateDeck(south);E.validateDeck(north);
 const profile={items:{[who]:{level:15,copies:0,unlockedEvolutions:enabled?[id]:[]}}};
 if(id==='zip.2.a')profile.items.cmd_dash={level:c.byId.cmd_dash.milestones[0].level,copies:0,unlockedEvolutions:['cmd_dash.1.a']};
 const progression=composeMatch(c,{kind:'solo',south,north,profiles:{S:profile},allOwned:true});
 const s=E.createMatch({objective:'assault',mapId:'atrium',south,north,deploymentMode:'paid',progression});
 assert.equal(s.familyVersion,1);s.players.S.energy=s.players.N.energy=6;
 const [u,h,z,y]=south.characters.map(k=>s.units['S:'+k]),[t,g,b,n]=north.characters.map(k=>s.units['N:'+k]);
 assert.deepEqual(u.training.evolutions,enabled?[id]:[]);
 const place=(a,q,r)=>{Object.assign(a,{position:xy(q,r),health:E.unitMaxHealth(a),deployments:1,shield:0,spores:0,chill:0,m:{seq:++s.mantle.sequence,once:{}}});return a};
 place(u,0,1);place(h,1,0);place(t,0,0);
 const zone=(owner,def,inHand=true)=>{
  const p=s.players[owner],k=[...p.drawPile,...p.hand,...p.discardPile].find(k=>s.cardInstances[k].definitionId===def);
  assert.ok(k,'card missing '+def);
  for(const zone of ['hand','drawPile','discardPile'])p[zone]=p[zone].filter(x=>x!==k);
  if(inHand)p.hand.push(k);return k;
 };
 const play=(a,def,fields={})=>({type:'play',cardId:zone(a.team,def),actorId:a.id,...fields});
 const building=(owner,def,q,r,hp)=>{
  const cardId=zone(owner,def,false),k=E.CA[def].effect.buildingId,d=E.CH[k];
  const id=owner+':b'+(80+Object.keys(s.buildings).length);
  return s.buildings[id]={id,characterId:k,kind:d.kind,isBuilding:true,team:owner,position:xy(q,r),health:hp??d.maxHealth,shield:0,spores:0,mark:null,cardId,readyAtOwnerTurn:0};
 };
 // A negative is a legal, unmodified order from this same board in both
 // arms. For variants also require rejection if sent without training.
 const circuit=(c,opts={})=>({...c,circuit:{id,ownerId:u.id,...opts}});
 const guard=(p={})=>({...end,circuitOrder:{id,ownerId:u.id,...p}});
 const crew=(c,p={})=>({...c,crewEvolution:{id,...p}});
 const rime=(c,p={})=>({...c,rime:{id,...p}});
 const order=(v,type='bloomOrder')=>({type,actorId:u.id,choiceId:id,...v&&{targetId:v.id}});
 const pick=(...events)=>events.flat();
 const pair=(on,off,probes,neg=off,rest=null)=>({s,on:pick(on),off:pick(off),probes,neg:pick(neg),rest});
 const position=(unit,a,b)=>[unit,'position',a,b];
 const hp=(unit,a,b)=>[unit,'health',a,b],sh=(unit,a,b)=>[unit,'shield',a,b];
 switch(id){
 case 'coil.2.b':{
  u.shield=3;const p=play(u,'cmd_guard');
  return pair(circuit(p,{targetId:h.id}),jab(u,t),[sh(u,2,3),sh(h,1,0)]);
 }
 case 'glint.3.b':{
  t.shield=1;place(g,-1,0);const j=jab(u,t);
  return pair(circuit(j,{targetId:g.id}),j,[hp(t,7,6),hp(g,3,4)]);
 }
 case 'zip.2.a':{
  const dash=play(u,'cmd_dash',{path:[h.position,xy(2,-1)]});
  const follow=step(u,xy(1,-1),xy(0,-1));
  return pair([circuit(dash,{targetId:h.id}),follow],[dash,follow],[sh(h,1,0),sh(u,0,1)]);
 }
 case 'zip.2.b':{
  u.shield=1;const p=play(u,'cmd_swap',{targetId:h.id});
  return pair(circuit(p),p,[sh(u,0,1),sh(h,1,0)]);
 }
 case 'loom.2.b':{
  h.health=1;u.shield=1;const j=jab(t,h);
  return pair([guard({targetId:h.id}),j],[end,j],[hp(h,1,0),sh(u,0,1)]);
 }
 case 'bastion.3.b':{
  u.shield=1;u.health=1;const j=jab(t,u);
  return pair([guard(),j],[end,j],[hp(u,1,0)]);
 }
 case 'hook.3.b':{
  place(t,1,-1);const push=play(t,'cmd_shove',{targetId:h.id});
  return pair([guard(),push,end,step(u,h.position,xy(2,-1))],[end,push,end,step(u,xy(0,0))],[position(u,xy(2,-1),xy(0,0))]);
 }
 case 'rook.1.a':case 'rook.1.b':case 'rook.2.a':case 'rook.2.b':case 'rook.3.b':{
  t.health=1;const j=jab(u,t),k=circuit(j,id==='rook.3.b'?{targetId:h.id}:{});
  if(id==='rook.1.a')return pair(k,j,[position(u,xy(0,1),xy(0,0))]);
  if(id==='rook.1.b'||id==='rook.2.a'){
   if(id==='rook.2.a')u.root={untilOwnerTurn:2};
   return pair([k,step(h,t.position)],[j,step(h,xy(1,1))],[sh(h,1,0)]);
  }
  if(id==='rook.2.b')return pair([k,step(h,t.position)],[j,step(h,xy(1,1))],[position(u,xy(0,1),xy(0,0)),position(h,xy(0,0),xy(1,1))]);
  return pair(k,j,[position(u,xy(0,1),xy(0,0)),position(h,xy(0,0),xy(1,0))]);
 }
 case 'ram.1.a':case 'ram.1.b':case 'ram.3.a':case 'ram.3.b':{
  const v=building('N','build_charge_generator',1,1,1),j=jab(u,v);
  if(id==='ram.1.a')return pair({...j,rubbleAdvance:true},j,[position(u,v.position,u.position)]);
  if(id==='ram.1.b')return pair(j,j,[sh(u,1,0)],jab(u,t),[0]);
  if(id==='ram.3.a'){place(h,-1,1);return pair([j,circuit(step(h,u.position,v.position))],[j,step(h,xy(-1,2))],[position(h,v.position,xy(-1,2))]);}
  place(h,-1,-1);const p=play(h,'build_relay_pylon');
  return pair([j,circuit({...p,hex:xy(2,1)})],[j,{...p,hex:xy(-1,0)}],[position({id:'S:b1',isBuilding:true},xy(2,1),xy(-1,0))]);
 }
 case 'ram.2.b':{
  const ally=building('S','build_relay_pylon',1,1),foe=building('N','build_charge_generator',2,1,4);
  return pair(circuit(jab(u,foe),{targetId:ally.id}),jab(u,t),[hp(foe,1,4),hp(t,7,4)]);
 }
 case 'architect.1.b':{
  h.health--;const p=play(u,'build_relay_pylon',{hex:xy(-1,1)});
  return pair(circuit(p),p,[sh(h,1,0)]);
 }
 case 'architect.2.a':case 'architect.3.b':{
  place(u,-2,-1);place(h,1,1);place(t,1,-1);
  if(id==='architect.2.a')u.cx={plan:{hex:xy(-1,-1),until:2}};
  else {place(h,-1,-1);u.cx={emergency:{hex:xy(1,1),until:2,seq:s.nextCommandSequence}};}
  const p=play(u,'build_relay_pylon');
  return pair(circuit({...p,hex:xy(0,0)},id==='architect.3.b'?{targetId:h.id}:{}),{...p,hex:xy(-1,-3)},[position({id:'S:b0',isBuilding:true},xy(0,0),xy(-1,-3))]);
 }
 case 'loom.3.b':{
  place(u,1,1);place(h,0,1);h.shield=1;place(z,-3,1);z.mark=markN;
  const p=play(u,'cmd_cleanse',{targetId:z.id}),j=jab(t,h);
  return pair([end,j,end,circuit(p)],[end,j,end,{...p,targetId:h.id}],[[z,'mark',null,markN]]);
 }
 case 'zip.1.a':case 'zip.1.b':case 'zip.3.b':
 case 'pip.1.a':case 'pip.1.b':case 'pip.2.a':case 'pip.2.b':case 'pip.3.b':{
  place(u,0,2);place(t,1,-1);place(h,1,0);
  const m=step(u,xy(0,1),xy(0,0));
  if(id==='zip.1.a')return pair(circuit(m,{targetId:h.id}),m,[sh(h,1,0),sh(u,0,1)]);
  if(id==='pip.1.a')return pair(crew(m,{targetId:h.id}),m,[sh(h,1,0),sh(u,0,1)]);
  if(id.endsWith('.1.b')){u.mark=markN;return pair(id==='pip.1.b'?crew(m):[order(null,'passiveOrder'),m],m,[[u,'mark',null,markN],sh(u,0,1)]);}
  if(id==='zip.3.b'){place(h,1,1);return pair(circuit(m,{targetId:h.id,hex:xy(1,2)}),m,[position(h,xy(1,2),h.position)]);}
  if(id==='pip.2.a'){place(h,1,1);const follow=step(h,xy(0,2));return pair([crew(m),follow],[m,follow],[sh(h,1,0),sh(u,0,1)]);}
  if(id==='pip.2.b'){place(z,-1,1);z.shield=1;return pair(crew(m,{sourceId:z.id,targetId:h.id}),m,[sh(h,1,0),sh(z,0,1)]);}
  const attack=jab(t,u);return pair([crew(m),end,attack],[m,end,attack],[position(u,xy(0,1),xy(0,0))]);
 }
 case 'drift.3.b':{
  const m=step(u,xy(1,1));return pair(rime(m,{targetId:h.id,hex:xy(1,-1)}),m,[position(h,xy(1,-1),h.position)]);
 }
 case 'vesper.1.b':case 'vesper.2.a':case 'vesper.2.b':case 'vesper.3.b':{
  const j=jab(u,t);
  if(id==='vesper.1.b'){u.spores=1;return pair([order(),j],j,[[u,'spores',0,1],[t,'spores',0,1]]);}
  if(id==='vesper.2.b'){h.spores=1;return pair([order(h),j],j,[[h,'spores',0,1],[t,'spores',1,1]]);}
  place(g,-1,0);
  if(id==='vesper.2.a')return pair([order(g),j],j,[[g,'spores',1,0],[t,'spores',0,1]]);
  t.spores=3;g.spores=1;return pair([order(g),j],j,[[g,'mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null]]);
 }
 case 'mycel.1.a':case 'mycel.1.b':case 'mycel.2.a':case 'mycel.2.b':case 'mycel.3.b':{
  h.health--;const turn=[end,end];
  if(id==='mycel.1.a'){
   place(z,-1,1);z.health--;return pair([order(z),...turn],turn,[hp(z,5,4),hp(h,5,6)]);
  }
  if(id==='mycel.1.b'){h.spores=1;return pair([order(),...turn],turn,[hp(h,5,6),[h,'spores',0,1]]);}
  if(id==='mycel.2.b'){u.shield=1;building('S','build_spore_organ',1,1);return pair([order(),...turn],turn,[sh(h,1,0),sh(u,0,1),hp(h,5,6)]);}
  const root=id==='mycel.3.b',v=building('S',root?'build_mycel_root':'build_spore_organ',-1,1);
  place(z,-2,1);z.health=1;
  return pair([order(v),...turn],turn,[hp(z,root?4:2,root?3:1),hp(h,5,6)]);
 }
 case 'leech.1.a':case 'leech.1.b':case 'leech.2.a':{
  const j=jab(u,t);
  if(id==='leech.1.a')return pair([order(),j,end,jab(t,u)],[j,end,jab(t,u)],[hp(u,7,6)]);
  u.health--;
  if(id==='leech.1.b'){place(g,-1,1);g.shield=1;return pair([order(g),j],j,[sh(g,0,1),hp(u,7,8)]);}
  h.spores=1;return pair([order(h),j],j,[[h,'spores',0,1],hp(u,7,8)]);
 }
 case 'leech.3.b':{
  t.health=1;h.health-=2;const act=[jab(u,t),step(h,t.position)];
  return pair([order(),...act],act,[hp(h,5,4)]);
 }
 case 'maw.2.b':{
  place(u,-1,-2);place(t,0,-2);place(g,-2,1);
  const j=jab(u,t),p=play(u,'cmd_bolt');
  return pair([j,{...p,targetId:g.id,bloomSight:{id,source:u.id}}],[j,{...p,targetId:t.id}],[hp(t,4,2),hp(g,2,4)]);
 }
 case 'thorn.2.b':{
  u.mark=markN;t.root={untilOwnerTurn:1};
  const a=[end,end,play(u,'cmd_shove',{targetId:t.id}),step(u,t.position)];
  return pair(a,a,[[u,'mark',null,markN]],step(u,xy(-1,1)),[markN]);
 }
 case 'oak.3.b':{
  u.shield=2;const j=jab(t,h);
  return pair([{...end,brambleOrders:[{actorId:u.id,choice:{id,targetId:h.id}}]},j],[end,j],[sh(u,0,2),hp(h,4,2)]);
 }
 case 'flint.1.a':case 'flint.2.a':case 'flint.3.b':{
  place(u,-2,-1);place(t,-2,1);place(h,-1,id==='flint.2.a'?-1:0);place(g,-1,-2);
  if(id==='flint.2.a')u.root={untilOwnerTurn:2};
  const p={helperId:h.id},before=[];
  if(id==='flint.3.b'){
   place(z,-1,1);p.sourceId=z.id;
   before.push(step(z,xy(0,0)));
  }
  assert.ok(!E.los(s,u.position,t.position));
  return pair([...before,crew(jab(u,t),p)],[...before,jab(u,g)],[hp(t,5,7),hp(g,4,2)]);
 }
 case 'tuck.1.b':case 'tuck.2.a':case 'tuck.2.b':case 'tuck.3.b':{
  if(id==='tuck.3.b'){const m=step(u,xy(0,2));return pair(crew(m,{targetId:h.id}),m,[position(u,h.position,xy(0,2)),position(h,u.position,h.position)]);}
  t.health=1;const j=jab(u,t);
  if(id==='tuck.1.b')return pair(crew(j),j,[position(u,xy(0,2),u.position)]);
  t.shield=1;h.health--;
  if(id==='tuck.2.b')return pair(crew(j),j,[sh(h,1,0)]);
  const follow=step(h,t.position);return pair([crew(j),follow],[j,follow],[sh(h,1,0)]);
 }
 case 'burrow.2.b':case 'burrow.3.b':case 'waykeeper.3.b':{
  const a=building('S','build_tunnel_entrance',1,1),v=building('S','build_tunnel_entrance',-2,1);
  const trip={type:'travel',buildingId:a.id,exitId:v.id,actorId:u.id,hex:xy(-1,1)};
  if(id==='burrow.2.b'){u.shield=1;return pair(crew(trip,{targetId:h.id}),trip,[sh(u,0,1),sh(h,1,0)]);}
  if(id==='waykeeper.3.b'){
   h.health--;place(z,-2,2);z.shield=1;
   return pair(crew(trip,{targetId:h.id,sourceId:z.id}),trip,[sh(z,0,1),sh(h,1,0)]);
  }
  const back={type:'travel',buildingId:v.id,exitId:a.id,actorId:u.id,hex:xy(0,1)};
  return pair([trip,end,end,crew({...back,hex:xy(-2,2)})],[trip,end,end,back],[position(u,xy(-2,2),xy(0,1))]);
 }
 case 'scrapper.1.a':case 'scrapper.1.b':case 'scrapper.2.a':case 'scrapper.2.b':case 'scrapper.3.a':case 'scrapper.3.b':{
  const j=jab(u,t),p={helperId:h.id},k=crew(j,p);
  if(id==='scrapper.1.a')return pair([k,jab(h,t)],[j,jab(h,t)],[hp(t,1,2)]);
  if(id==='scrapper.1.b')return pair(k,j,[hp(t,4,3),sh(h,1,0)]);
  if(id==='scrapper.2.a'){
   t.shield=3;place(g,-1,1);place(z,-1,2);
   const hit=jab(z,g),follow=jab(h,t);
   return pair([k,hit,follow],[j,hit,follow],[hp(t,1,2)]);
  }
  if(id==='scrapper.2.b'){p.hex=xy(1,1);return pair(crew(j,p),j,[position(h,xy(1,1),h.position),hp(t,4,3)]);}
  if(id==='scrapper.3.a')return pair(k,j,[position(u,h.position,u.position),position(h,u.position,h.position)]);
  t.health=1;place(z,-1,1);z.shield=1;p.targetId=z.id;place(g,0,2);
  return pair([crew(j,p),end,jab(g,u)],[j,end,jab(g,u)],[sh(z,0,1),hp(u,8,7)]);
 }
 case 'sleet.1.b':case 'sleet.3.b':{
  place(h,-2,-1);place(t,-2,1);place(u,-1,-1);place(g,-1,-2);
  if(id==='sleet.1.b')t.warm={untilOwnerTurn:2};
  const j=jab(u,t),k=id==='sleet.1.b'?rime(j):j;
  return pair([k,{...jab(h,t),rimeSight:u.id}],[j,jab(h,g)],[hp(t,3,5),hp(g,4,2)]);
 }
 case 'sleet.2.a':case 'sleet.2.b':{
  const j=jab(u,t);
  if(id==='sleet.2.a'){
   t.warm={untilOwnerTurn:2};return pair(rime(j),j,[[t,'mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null]]);
  }
  u.shield=1;return pair(rime(j,{targetId:h.id}),j,[sh(u,0,1),sh(h,1,0),[t,'chill',1,1]]);
 }
 case 'icicle.2.a':case 'icicle.2.b':case 'icicle.3.b':{
  t.frozen={untilOwnerTurn:2};const j=jab(u,t);
  if(id==='icicle.2.a')return pair(rime(j),j,[position(t,xy(0,-1),t.position),hp(t,4,3)]);
  if(id==='icicle.2.b'){h.chill=1;return pair(rime(j,{targetId:h.id}),j,[[h,'chill',0,1],hp(t,4,3)]);}
  place(g,-1,0);g.chill=1;return pair(rime(j,{targetId:g.id}),j,[hp(g,3,4),hp(t,4,3)]);
 }
 default:throw Error('Missing retained native case '+id);
 }
}
export function retainedCases(ctx){
 const ids=Object.values(ctx.catalog.byId).filter(r=>r.kind==='crew'&&!r.legacy).flatMap(r=>r.milestones.flatMap(m=>m.choices.filter(e=>!e.replaces).map(e=>e.id)));
 return ids.map(id=>{
  const {on,off,probes:spec,neg,rest}=setup(ctx,id,true);
  const probes=spec.map(([v,field])=>({pool:v.isBuilding?'buildings':'units',id:v.id,field}));
  const control=spec.map(x=>x[3]),active=spec.map(x=>x[2]);
  return {id,create:enabled=>setup(ctx,id,enabled).s,
   positive:{commands:(_,enabled)=>structuredClone(enabled?on:off),probes,active,control},
   negative:{commands:neg,probes,active:rest||control,control:rest||control}};
 });
}
