// Review fixtures for the strict combat verifier. Same deployments, printed
// stats, hand and level on both sides of each branch comparison.
import {E,setup,deal} from './mantle-fixture.mjs'
export const branches=['1a','1b','2a','2b','3a','3b']
export const end={type:'end'}
export const jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id})
export const move=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path})
export function scenario(choice,on){
 const [owner,n,b]=choice.split('.'),key=n+b,spell=E.CA[owner],id=spell?.actor||owner
 const peers=spell?({solder:['sentinel','volt','zip'],caisson:['sentinel','volt','zip'],ohm:key==='2b'?['volt']:[],crossbar:['zip','spark','coil'],hickory:['scout'],juniper:['scout'],cairn:['drift','sleet','skiff']}[id]||[]):crewPeers(id,key)
 const rivals=!spell&&(id==='solder'||id==='breakwater')&&key==='3a'?['maple','pip','nib','scout']:!spell&&id==='tusk'&&key==='2b'?['vesper','mycel','leech','oracle']:!spell&&(['tallow','tusk','aurora'].includes(id)||id==='breakwater'&&key==='2b')?['sleet','flurry','icicle','drift']:['zip','patch','spark','volt']
 const fixtureChoices=id==='parallax'&&key==='2b'&&!spell?['parallax.1.a']:choice==='tamarack.2.b'?['sig_tamarack_acorn.1.a']:[]
 const f=setup(id,'S',on?[...fixtureChoices,choice]:fixtureChoices,peers,rivals)
 const {s,p,a,v,w,x,t,y,z,h,cardId}=f
 if(!on){
  // Removing the hook must not change either max HP or trained card stats.
  const other=setup(id,'S',[...fixtureChoices,choice],peers,rivals)
  s.collectionRules=other.s.collectionRules
  const dst=spell?s.cardInstances[cardId]:a,src=spell?other.s.cardInstances[cardId]:other.a
  dst.training={...src.training,hooks:dst.training?.hooks||{},evolutions:dst.training?.evolutions||[]}
  if(!spell)a.health=E.unitMaxHealth(a)
 }
 const put=(u,q,r)=>{u.position=p(q,r)}
 const place=(owner,kind,tiles,extra={})=>s.mantle.fields.push({owner:owner.id,team:owner.team,kind,tiles,expires:3,...extra})
 const card=(u,def,target,fields={})=>{
  const who=u.team,player=s.players[who]
  let k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===who&&s.cardInstances[k].definitionId===def)
  if(!k){k=player.drawPile.find(k=>E.CA[s.cardInstances[k].definitionId].kind==='common');s.cardInstances[k].definitionId=def}
  if(player.hand.at(-1)===cardId)player.hand.unshift(player.hand.pop())
  return {type:'play',mode:'printed',actorId:u.id,cardId:deal(s,who,def),...target&&{targetId:target.id},...fields}
 }
 Object.assign(f,{put,place,card,key,owner,id,spell})
 for(const u of [a,v,w,x,t,y,z,h])u.m.plan='first'
 if(spell)signatureBoard(f)
 else crewBoard(f)
 E.invariants(s)
 return f
}
function signatureBoard(f){
 const {id,key:k,p,put,place,s,a,v,w,x,t,y,z,h}=f
 if(id==='tappet'){
  put(z,0,-2)
  if(k==='2a'){put(z,-1,-2);put(v,0,-2)}
  if(k==='2b')put(y,0,-3)
 }
 if(id==='gantry'){
  if(k==='3a')v.root={untilOwnerTurn:2}
  if(k==='3b')v.mark={sourceTeam:'N',expiresAfterSourceTurn:2}
  if(k==='1a')put(v,0,3)
 }
 if(id==='fresnel'){
  put(z,0,-1);put(t,0,-2);put(y,0,-3)
  if(k==='3a')put(y,1,-2)
  if(k==='2b'){put(y,1,-2);put(z,1,-1);put(v,0,-1)}
  if(k==='3b'){put(y,1,-3);put(z,-1,-1);put(t,1,-1)}
 }
 if(id==='solder'||id==='parallax'){
  if(k==='2b'&&id==='solder')v.shield=0
  if(k==='1b'&&id==='parallax'){
   const ci=s.players.S.drawPile.find(i=>E.CA[s.cardInstances[i].definitionId].kind==='common')
   s.players.S.drawPile=s.players.S.drawPile.filter(k=>k!==ci)
   s.cardInstances[ci].definitionId='build_relay_pylon'
   const id='S:b0';s.buildings[id]={id,team:'S',isBuilding:true,characterId:'relay_pylon',kind:'pylon',position:p(0,-1),health:1,readyAtOwnerTurn:1,cardId:ci}
  }
 }
 if(id==='ohm'){a.health--;a.m.hurt=1;if(k==='2b')put(v,-2,2)}
 if(id==='crossbar'){
  v.shield=1
  f.next=f.card(w,k==='3a'?'cmd_repair':'cmd_bolt',k==='3a'?v:t)
  if(k==='3a'){put(w,0,-3);put(v,0,1)}
  if(k==='2a'){put(t,0,3);put(w,-1,-1);put(v,0,2)}
  if(k==='2b'){put(z,1,-2);put(t,0,-1)}
 }
 if(id==='solder'){
  if(k==='2a'){put(w,0,2);put(v,2,-2);put(x,-2,1)}
  if(k==='3b'){put(v,0,2)}
 }
 if(id==='longcoil'&&k==='2a'){put(t,0,-1)}
 if(id==='cleaver'&&k==='3a')put(v,-2,2)
 if(id==='caisson'){
  if(k==='2b'){put(v,0,-1);put(w,0,-3);put(z,1,-2)}
  if(k==='2a')put(v,0,2)
  if(k==='3a')put(w,1,-2)
 }
 if(id==='cuckoo')f.next=f.card(t,'cmd_guard')
 if(id==='filbert'&&k==='1b')z.health-=2
 if(id==='skiff'&&k==='2b'){put(w,-1,2);put(x,-3,1)}
 if(id==='skiff'&&k==='3a'){put(z,0,-3);z.chill=1}
 if(id==='teasel'&&k==='3b'){put(h,2,-1);put(z,2,-2);put(t,1,0);put(v,1,1);put(w,0,1)}
 if(id==='gyre'&&k==='3b'){put(y,1,-1)}
 if(id==='sumac'&&k==='1b')put(z,0,-3)
 if(id==='pitcher'&&k==='2a')put(z,0,-3)
 if(id==='toll'&&k==='3b'){put(t,0,-1);put(z,1,-2)}
 if(id==='toll'&&k==='2a')f.next=f.card(t,'cmd_guard')
 if(id==='juniper'&&k==='1a'){put(v,0,2);put(w,-2,2)}
 if(id==='tamarack'&&k==='3a')put(z,1,-3)
 if(id==='auger'&&k==='2b'){put(v,0,2);put(w,-2,2)}
 if(id==='pitcher'&&k==='2b')put(z,1,-2)
 if(id==='hickory'&&k==='2a'){put(t,0,-2);put(z,1,-3)}
 if(id==='brume'&&k==='2b')put(y,1,2)
 if(id==='cairn'&&k==='1b')put(x,-1,0)
 if(id==='hickory'&&k==='2b')put(t,0,-2),put(z,-1,-2)
 if(id==='parallax'&&k==='1b')put(v,-1,3),put(w,-2,3),put(x,-3,3)
 if(id==='parallax'&&k==='3a'){
  put(a,-1,0);put(x,0,0);put(t,-3,0);put(v,-1,-1);put(w,-2,-1)
 }
 if(id==='brume'&&k==='3a')put(z,0,-2)
 if(id==='hickory'&&k==='1b'){put(v,0,2);put(w,-2,2);put(t,2,-1)}
 if(id==='outrider'&&k==='1b')place(t,'Trail trap',[p(0,-1)])
 if(id==='brume'||id==='bracken')f.next=f.card(z,'cmd_bolt',id==='brume'?v:a)
 if(id==='tick'){
  if(k==='3a'){t.spores=0;y.spores=1}
  if(k==='3b'){t.spores=3;v.spores=2}
 }
 if(id==='barnacle')v.spores=1
 if(id==='vector'){
  put(t,0,-1);put(z,1,-2)
  if(k==='2a'){put(t,-2,1);put(v,0,-1)}
  if(k==='3a')put(z,0,-3)
 }
 if(id==='lichen'){v.spores=1;if(k==='2b')put(v,0,4)}
 if(id==='gulper'&&k==='2b'){a.m.plan='0,2'}
 if(id==='nightcap'){t.spores=3;y.spores=2;z.spores=1;v.health--}
 if(id==='cleaver'){
  put(t,0,-3);put(z,1,-2);t.m.burr={owner:a.id,expires:3}
  if(k==='1a')put(t,1,-3)
  if(k==='2b')put(y,0,-2)
  if(k==='3b')put(t,0,-4)
 }
 if(id==='teasel'&&k!=='3b'){put(t,0,-1);put(z,-1,-2)}
 if(id==='juniper'&&k==='2b')v.basicMoveTurn=1
 if(id==='bracken'){put(t,0,-2);put(z,1,-2);if(k==='3b')put(z,2,-3);t.health=k==='3b'?1:3;t.shield=k==='2b'?3:0}
 if(id==='sumac'){put(z,0,-3);t.shield=2}
 if(id==='yarrow'&&k!=='3b')place(a,'Double',[p(0,-1)],{end:true})
 if(id==='tamarack'){put(t,0,-1);put(z,1,-2);if(k==='1b'){put(t,0,-2);put(v,0,-1)}}
 if(id==='outrider'){
  put(z,1,-2);a.m.route=[p(0,-2),p(0,-1),p(0,0)]
  a.m.routeEnd=3
 }
 if(id==='tusk'){if(['1b','3a'].includes(k)){put(t,0,-1);put(z,1,-2)}}
 if(id==='sprat'){t.chill=1;w.chill=1;w.frozen=null;if(k==='2a'){v.chill=0;v.frozen={untilOwnerTurn:2}}}
 if(id==='skiff'){put(v,0,-1);v.basicMoveTurn=1;t.chill=1;if(k==='3a')put(v,-1,-1)}
 if(id==='tallow'){v.chill=2;t.chill=1;y.chill=2}
 if(id==='lancet'){
  put(z,1,-2);put(t,0,-2);t.chill=1
  if(k==='2b'||k==='3a'){put(t,0,-3);if(k==='3a')put(v,0,-1)}
 }
 if(id==='cairn'&&k==='3b')put(v,0,-2),put(z,1,-2)
 if(id==='toll')t.shield=0
 if(id==='breakwater'){if(k==='1b')v.chill=1;if(k==='1a'){put(t,0,-1);put(z,1,-2)}}
}
function crewPeers(id,k){return (id==='crossbar'&&k!=='1b'||id==='ohm'&&k!=='1b')?['patch','volt']:[]}
function crewBoard(f){
 const {id,key:k,p,put,place,s,a,v,w,x,t,y,z,h}=f
 if(id==='tappet'){
  if(k==='1b'){put(x,-1,-1);f.plan=[move(a,p(0,-1)),jab(a,y)]}
  else if(k==='3a'){put(z,0,-3);f.plan=[move(a,p(0,-1),p(0,-2)),end,end,jab(a,z)]}
  else {a.m.wheel=1;if(k==='1a')put(t,2,1),put(y,1,0),f.plan=[jab(a,y)]
   if(k==='3b')put(x,-2,1)}
 }
 if(id==='fresnel'){
  if(k!=='1a')put(t,0,-2),put(z,0,-3)
  if(k==='1b')t.shield=0
  if(k==='2b')t.shield=2
 }
 if(id==='longcoil'&&k!=='3a'){put(t,0,-2),put(z,0,-3);if(k!=='1b')put(x,-2,1)}
 if(id==='auger'){t.chill=2;a.health--;if(k==='1a'){t.chill=0;t.frozen={untilOwnerTurn:2}}}
 if(id==='barnacle'){a.health--;w.health--;if(k==='1b')put(t,0,-2),put(z,0,-3)}
 if(id==='cordyx'&&k!=='1a')t.spores=3
 if(id==='pitcher'&&k==='3a'){t.spores=3;a.health-=2}
 if(id==='sprat'){put(x,-2,1);if(k!=='1a')put(w,-1,2);if(k==='3a')a.shield=1}
 const dash=(u,...path)=>f.card(u,'cmd_dash',null,{path})
 const shove=(u,b)=>f.card(u,'cmd_shove',b)
 if(id==='gantry'){
  put(v,0,2)
  if(k==='2a'){v.shield=3;a.mark={sourceTeam:'N',expiresAfterSourceTurn:2}}
  f.plan=[dash(v,p(0,1))]
  if(k==='2b'){put(v,0,3);f.plan=[dash(v,p(0,2))]}
  if(k==='3a'){put(v,0,-2);put(z,0,-3);f.plan=[end,shove(z,v)]}
 }
 if(id==='fresnel'&&k==='3b')f.plan=[jab(a,t),end,f.card(t,'cmd_guard')]
 if(id==='crossbar'){
  if(k==='1a')put(x,-2,1)
  if(k==='2a')a.mark={sourceTeam:'N',expiresAfterSourceTurn:2}
  if(k==='2b')v.shield=1
  f.plan=[f.card(v,'cmd_guard')]
 }
 if(id==='ohm'){
  if(k==='1a'){put(v,-1,2);put(h,0,2)}
  if(k==='3a')f.plan=[end,f.card(h,'cmd_strike',v)]
 }
 if(id==='solder'||id==='breakwater'||id==='caisson'&&k==='2a'){
  put(x,-2,1)
  if(k==='1b')put(w,-1,2)
  if(k==='2a')a.shield=1
  f.plan=[end,shove(t,a),end,move(a,p(0,-1))]
 }
 if(id==='tick'){
  a.m.latch={who:y.id,expires:3}
  f.plan=k==='3a'?[end,end]:[end,move(y,p(0,-1))]
 }
 if(id==='pitcher'){
  f.plan=[end,move(y,p(0,-1))]
  if(k==='2a')f.plan=[end,move(y,p(1,-2))]
  if(k==='2b')f.plan=[end,move(h,p(0,2))]
 }
 if(id==='cuckoo'){y.shield=1;t.shield=k==='3b'?0:2}
 if(id==='gulper'&&k[0]==='2'){t.health=1;t.shield=0}
 if(id==='sextant'&&k[0]!=='1'){put(t,0,-2);put(z,0,-3);t.shield=2}
 if(id==='juniper'){
  a.m.rations=2;a.health--;v.mark={sourceTeam:'N',expiresAfterSourceTurn:2}
  put(v,-1,-1);put(w,0,-2);put(z,0,-3);w.health--
 }
 if(id==='hush'&&k==='1a')t.shield=3
 if(id==='lancet'){a.m.lancet=1;put(t,0,-1);put(v,0,2)}
 const retreat=move(y,p(1,-2)),cold=(u,who=t)=>f.card(who,'fac_rime_flashfreeze',u)
 if(id==='hickory'){
  f.plan=[end,retreat,move(t,p(1,-1),p(2,-1))]
  if(k==='3a')f.plan=[end,move(z,p(0,-3))]
 }
 if(id==='toll'){
  t.chill=2
  if(k==='1a')put(t,0,-4)
  if(k==='2a')put(v,0,2)
  if(k==='3b')put(t,0,-1),put(z,0,-3)
  f.plan=[end,{type:'thaw',targetId:t.id}]
 }
 if(id==='tallow'){
  if(k==='1a')put(v,0,2)
  if(k==='1b')a.chill=2
  f.plan=[end,k==='3b'?f.card(h,'cmd_mark',null,{targetIds:[v.id]}):cold(v,h)]
 }
 if(id==='tusk'||id==='breakwater'&&k==='2b'){
  if(k==='1a')a.health=2
  f.plan=[end,k==='1b'?cold(v,h):cold(a)]
 }
 if(id==='aurora'){
  const step=move(v,p(0,2))
  if(k==='1a')put(v,0,2),step.path=[p(0,1)]
  f.plan=[k==='1b'?dash(v,p(0,2)):step,end,k==='2b'?cold(a):cold(v,h)]
 }
 if(id==='puffball'||id==='juniper'&&k==='3b'||id==='teasel'&&k==='3b'){
  a.health=1;t.spores=0
  f.plan=[end,jab(t,a),move(y,p(0,0),p(0,-1))]
 }
 if(id==='cleaver'){
  t.shield=3;put(t,0,-1);put(z,0,-3)
  f.plan=[jab(a,t),end,move(t,p(0,-2))]
  if(k==='3b')f.plan=[jab(a,t),{type:'mantleOrder',actorId:a.id,kind:'Burr'}]
 }
 if(id==='cairn'){
  if(k!=='3a')place(a,'Ridge',[p(0,1)])
  else a.health=3
  f.plan=[end,f.card(z,'cmd_bolt',a)]
 }
 if(id==='yarrow'){
  if(k[0]==='3'||k==='2b')place(a,'Double',[p(0,-1)],{end:true})
  else f.plan=[move(a,p(0,-1)),end,move(y,p(0,0))]
 }
 if(id==='lichen'){
  if(k==='1b'){t.spores=3;a.health-=2}
  if(k==='3a')a.basicMoveTurn=1
 }
 if(id==='gyre'){
  put(t,0,-1);put(z,0,-3)
  f.plan=k==='2a'?[dash(v,p(0,2))]:[shove(a,t),jab(a,t)]
 }
 if(id==='tamarack'){
  put(t,0,-1)
  if(k==='3b'){put(z,0,-3);put(v,0,-2)}
  f.plan=[shove(a,t)]
 }
 if(id==='solder'||id==='breakwater'&&k!=='2b'||id==='tusk'&&k==='3a'||id==='hickory'&&k==='2b'||id==='cairn'&&k==='2a'){
  put(t,0,-1);put(v,0,2)
  if(id==='solder'&&k!=='1b')put(x,-1,0)
  f.plan=[end,shove(t,a),end,move(a,p(0,1))]
 }
 if(id==='lancet'&&k==='2b')t.shield=2
 if(id==='longcoil'&&k==='2a')put(z,1,-2)
 if(id==='crossbar'&&k==='1a')put(x,-1,2),put(v,0,-1)
 if(id==='tick'&&k==='2a')a.shield=1
 if(id==='tick'&&k==='3b')f.plan=[end,end,end,retreat]
 if(id==='skiff'){put(v,-1,-1);if(k==='3a'){v.chill=0;v.frozen={untilOwnerTurn:2}}}
 const repel=(u,target)=>f.card(u,'sig_repulsor',target)
 if(id==='solder'&&k!=='1a'||id==='breakwater'&&k!=='2b'||id==='cairn'&&k==='2a'){
  put(t,0,-1);put(v,0,2)
  if(id==='solder'&&k==='1b')put(x,-1,0)
  f.plan=[end,repel(t,a),end,move(a,p(0,1))]
  if(id==='breakwater'&&k==='2a')f.plan=[end,repel(t,a),shove(y,a)]
 }
 if(id==='tamarack'){t.shield=2;f.cast=true}
 if(id==='tick'&&k==='3b')f.plan=[end,end,move(a,p(0,-1))]
 if(id==='bracken'){
  if(k==='2a'){a.health--;a.shield=1}
  if(k==='1a')f.plan=[move(a,p(0,-1)),end,f.card(h,'cmd_bolt',a)]
 }
 if(id==='lichen'&&k!=='1a'){t.shield=0;if(k==='3a'){put(w,0,-3);put(z,0,-4)}}
 if(id==='tallow'&&k==='1b'){a.chill=2;v.chill=0;a.m.lastMove=true;f.plan=[move(a,p(0,-1)),end,cold(v,h)]}
 if(id==='skiff'&&k==='2a')put(v,0,1)
 if(id==='juniper'&&k==='2a')put(v,0,1)
 if(id==='juniper'&&k==='3b'){put(v,0,1);w.health--}
 if(id==='filbert'){
  if(k==='2b')a.shield=1
  if(k==='3b')a.m.plan=null
  if(k==='3a')f.plan=[end,jab(z,a),f.card(h,'cmd_bolt',a)]
 }
 if(id==='nightcap'){
  if(k==='3b')f.plan=[end,end,move(a,p(1,-1),p(2,-1))]
  if(k==='1b'){put(z,0,-3);put(v,0,-1);put(h,0,2);f.plan=[end,f.card(h,'cmd_bolt',v)]}
  if(k==='3a'){a.m.damage=1;put(z,0,-3);f.plan=[end,f.card(z,'cmd_bolt',a)]}
 }
 if(id==='sextant'&&k==='3b'){put(t,1,0);f.plan=[end,end,jab(a,t)]}
 if(id==='brume'){
  if(k==='3b')f.plan=[end,f.card(z,'cmd_bolt',a)]
  if(k==='1b'){put(z,0,-3);f.plan=[end,f.card(z,'cmd_bolt',a)]}
  if(k==='3a'){put(z,0,-3);f.plan=[f.card(a,'cmd_bolt',z)]}
 }
 if(id==='parallax'||id==='fresnel'&&k==='3a'){
  put(t,0,-2);put(z,0,-3)
  if(k==='3b')v.basicJabTurn=1
  if(k==='1a'){put(v,1,-2);put(w,-1,3);put(x,-1,2)}
  if(k==='3a'||k==='1a')place(a,'Ridge',[p(0,-1)],{opaque:true})
 }
 if(id==='outrider'){
  a.basicJabTurn=0;a.m.route=[p(0,-2),p(0,-1),p(0,0)];a.m.routeEnd=1
  if(k==='1a'){delete a.m.route;f.plan=[end,end,move(a,p(0,-1)),jab(a,y)]}
  if(k==='2a'){put(y,0,-1);put(z,0,-3);f.plan=[end,end,move(a,p(0,-1),p(0,-2))]}
  if(k==='3b')f.plan=[end,end,jab(a,t)]
 }
 if(id==='cuckoo'&&k==='3b'){put(t,0,-1);put(z,0,-3)}
 if(id==='longcoil'&&k==='2b'){put(v,0,2)}
 if(id==='lancet'&&k==='3a')f.plan=[jab(a,t),end,jab(y,a)]
 if(id==='teasel'){
  put(z,0,-3)
  if(k!=='3b')f.plan=[move(a,p(0,-1),p(0,-2)),end,move(y,p(0,0))]
  else f.plan=[end,jab(t,a),move(y,p(0,0))]
 }
 if(id==='cleaver'&&k==='2b')f.plan=[jab(a,t),end,end,end,move(t,p(0,-2))]
 if(id==='barnacle'&&k==='3a'){put(t,0,-2);put(z,0,-3);f.plan=[move(a,p(0,-1)),end]}
 if(id==='gyre'&&k==='1a'){put(t,0,-2);put(z,0,-4);put(v,0,-1);f.plan=[shove(v,t)]}
 if(id==='yarrow'&&k==='2a')f.plan=[move(a,p(0,-1))]
 const cycle={type:'cycle',cardId:s.players.S.hand.find(i=>i!==f.cardId)}
 if(id==='solder'&&k==='3a'||id==='breakwater'&&k==='3a')f.plan=[end,f.card(t,'sig_maple_trade',a)]
 if(id==='tusk'&&k==='2b')f.plan=[end,f.card(t,'fac_seed',a)]
 if(id==='puffball'&&k==='3b'||id==='sumac'&&k==='3a'){
  s.deploymentMode='paid'
  for(const u of Object.values(s.units))if(!u.isGeneral){u.deployments=1;u.deployAvailableOwnerTurn=0}
  a.health=1
  f.plan=[end,jab(t,a),end,{type:'deploy',unitId:a.id,hex:p(0,3)}]
 }
 if(id==='tick'&&k==='3b'){delete a.m.latch;t.shield=0;f.plan=[jab(a,t),end,end,move(a,p(0,-1))]}
 if(id==='puffball'&&k==='2a'){put(t,0,-1);f.plan=[end,jab(y,a),move(t,p(0,0),p(1,0))]}
 if(id==='teasel'&&k==='2b')f.plan=[move(a,p(0,-1),p(0,-2)),end,end,end,move(y,p(0,0))]
 if(id==='teasel'&&k==='3a')f.plan=[move(a,p(0,-1),p(0,-2)),end,end,move(a,p(0,-1),p(0,0))]
 if(id==='vector'&&k==='3a'){f.cast=true;put(z,1,-2)}
 if(id==='vector'&&k==='2a'){put(t,0,-1);put(z,0,-3);put(x,-3,0);f.plan=[cycle,move(a,p(-1,0),p(-1,-1),p(0,-2))]}
 if(id==='yarrow'&&k==='2a')f.plan=[move(a,p(0,-1)),jab(a,y)]
 if(id==='brume'&&k==='3a'){put(z,0,-4);f.plan=[cycle,f.card(a,'cmd_bolt',z)]}
 if(id==='filbert'&&k==='2b'){put(y,1,-2);a.shield=1}
 if(id==='filbert'&&k==='3a'){put(y,1,-2);f.plan=[end,jab(z,a),jab(y,a)]}
 if(id==='juniper'&&k==='3b'){for(const u of [v,w,x])u.health--}
 if(id==='outrider'&&k!=='3b'){
  a.m.routeEnd=3
  if(k==='2a'){put(x,-2,1);f.plan=[cycle,move(a,p(0,-1),p(0,-2))]}
  if(k==='3a'){put(v,0,-1);f.plan=[end,end,jab(a,t)]}
 }
 if(id==='cairn'&&k==='1a')place(a,'Ridge',[p(-1,0)])
 if(id==='crossbar'&&k==='1a'){put(x,0,2);put(w,-1,0);put(v,0,-1)}
 if(id==='lancet'&&k==='3b'){put(t,0,-3);put(z,1,-2);delete a.m.lancet;f.cast=true}
 if(id==='lancet'&&k==='1a'){put(t,0,-3);put(z,1,-2);delete a.m.lancet;f.plan=[move(a,p(0,-1),p(-1,-1)),jab(a,z)]}
 if(id==='lancet'&&k==='1b')put(z,1,-2)
 if(id==='parallax'&&k==='1a'||id==='fresnel'&&k==='3a')f.plan=[cycle,jab(a,t)]
 if(id==='parallax'&&k==='2b'){put(x,-2,1);put(v,0,-1);put(w,-2,2)}
 if(id==='ohm'&&k==='3b'){put(x,-2,1);f.plan=[end,f.card(h,'cmd_strike',v)]}
 if(id==='gyre'&&k==='3b'){put(z,1,-2);t.shield=3}
 if(id==='gulper'&&k==='1b'){put(t,0,-2);put(z,0,-4);put(y,1,0);put(h,1,1);f.plan=[cycle,jab(a,t)]}
 if(id==='parallax'&&k==='2b')put(v,1,-2)
 if(id==='yarrow'&&k==='2a')put(x,-2,1)
 if(id==='gyre'&&k==='3b')f.plan=[shove(a,t),move(a,p(0,-1)),jab(a,t)]
 if(id==='lancet'&&k==='1a'){put(z,-1,-2);f.plan=[move(a,p(0,-1),p(-1,-1)),jab(a,z)]}
 if(id==='lancet'&&k==='3b')put(v,0,1)
 if(id==='filbert'&&k==='2b'){put(x,-2,1);put(v,0,2);put(w,-2,2);f.plan=[end,f.card(z,'cmd_bolt',a)]}
 if(id==='filbert'&&k==='3a'){put(y,3,-2);f.plan=[end,jab(z,a),jab(y,a)]}
 if(id==='sprat'&&k==='3b'){put(a,-1,3);put(v,1,2);put(w,-3,1)}
 if(id==='outrider'&&k==='1a'){put(z,0,-3);f.plan=[end,end,move(a,p(0,-1),p(0,-2)),jab(a,z)]}
 if(id==='sumac'&&k==='3a'){put(h,1,2);f.plan.push(end,end)}
 if(id==='tallow'&&k==='1b'){
  Object.assign(s,E.apply(s,end));s.units[a.id].chill=2
  f.plan=[f.plan.at(-1)]
 }
 if(id==='lichen'&&k==='3a'){
  put(v,1,2);put(h,1,1);put(t,0,2);v.health--;f.plan=[jab(v,t)]
 }
 if(id==='lichen'&&k==='2a'){
  v.health=E.unitMaxHealth(v);y.spores=2
  f.plan=[jab(a,t),end,jab(h,v),end,jab(a,t),jab(v,t)]
 }
 if(id==='tamarack'){
  if(k==='1a'){
   put(z,0,-3)
   const cardId=s.players.N.drawPile.find(i=>E.CA[s.cardInstances[i].definitionId].kind==='common')
   s.players.N.drawPile=s.players.N.drawPile.filter(i=>i!==cardId)
   s.cardInstances[cardId].definitionId='build_relay_pylon'
   s.buildings={'N:b1':{cardId,id:'N:b1',characterId:'relay_pylon',kind:'pylon',isBuilding:true,team:'N',position:p(0,-2),health:4,shield:0,spores:0,mark:null,readyAtOwnerTurn:1}}}
  if(k==='3a')f.plan=[{type:'play',actorId:a.id,cardId:f.cardId,mode:'printed',hex:p(0,-1)}]
 }
 if(id==='breakwater'&&k==='2a'){
  const [_,c,d]=f.plan,player=s.players.N
  for(const cmd of [c,d])if(!player.hand.includes(cmd.cardId)){
   const pile=player.drawPile.includes(cmd.cardId)?player.drawPile:player.discardPile
   const j=player.hand.findIndex(i=>i!==d.cardId&&i!==c.cardId)
   pile[pile.indexOf(cmd.cardId)]=player.hand[j];player.hand[j]=cmd.cardId
  }
  put(x,-2,1)
 }
 if(id==='tamarack'&&k==='2b'){put(t,0,-3);put(z,1,-2)}
 if(id==='filbert'&&k==='2b')a.shield=3
 if(id==='filbert'&&k==='3a'){put(h,1,1);f.plan=[end,jab(z,a),jab(h,a)]}
 if(id==='lichen'&&k==='2a'){
  v.health=E.unitMaxHealth(v);t.health=E.unitMaxHealth(t);h.spores=2
  f.plan=[jab(a,t),end,f.card(t,'cmd_strike',v),end,jab(a,t),jab(v,t)]
 }
 if(id==='breakwater'&&k==='2a')put(w,-1,2)
 if(id==='lancet'&&k==='3b'){
  f.plan=[cycle,{type:'play',mode:'printed',actorId:a.id,cardId:f.cardId,hex:p(0,-2),mantle:[2,1]}]
 }
}
