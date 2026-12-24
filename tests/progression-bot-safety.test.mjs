import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};import {chooseAction,createBot,createSearchState,searchPositionKey,botVisibleKey} from '../dist/bot.js';
E.configure(C);const P=(q,r)=>({q,r}),train=(id,hook)=>({level:15,stats:{},hooks:{[hook]:{}},evolutions:[id]}),deck=(characters,commonCards=[])=>E.completeDeck({characters,commonCards}),u=(s,id)=>s.units[id],clone=structuredClone;
function fixture(south,north,teams){const s=E.createMatch({objective:'assault',mapId:'atrium',south,north,deploymentMode:'paid',progression:{version:1,kind:'solo',rulesId:'bot-progression',cap:15,teams}});for(const x of Object.values(s.units))if(!x.isGeneral){x.health=0;x.position=null;x.deployments=2;}else{x.basicMoveTurn=s.globalTurn;x.basicJabTurn=s.globalTurn;x.generalAbilityTurn=s.globalTurn;}
 for(const p of Object.values(s.players)){p.energy=1;p.discardPile.push(...p.hand.splice(0));p.cyclesUsed=1;}return s;}
function place(s,id,p,h=null){Object.assign(u(s,id),{position:p,health:h??E.unitMaxHealth(u(s,id)),deployments:1,basicMoveTurn:s.globalTurn,basicJabTurn:null});return u(s,id);}
function take(s,team,def,hand=false){const id=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner===team&&s.cardInstances[x].definitionId===def);assert.ok(id,def);for(const zone of ['hand','drawPile','discardPile'])s.players[team][zone]=s.players[team][zone].filter(x=>x!==id);if(hand)s.players[team].hand.push(id);return id;}
function build(s,team,id,def,p,h){const cd=E.CA[def].effect.buildingId,b=s.buildings[id]={id,isBuilding:true,team,position:p,health:h??E.CH[cd].maxHealth,characterId:cd,kind:E.CH[cd].kind,shield:0,spores:0,readyAtOwnerTurn:0,cardId:take(s,team,def)};return b;}
function real(s,command){const prev=JSON.stringify(s),r=E.apply(s,command);E.invariants(r);assert.equal(JSON.stringify(s),prev);assert.deepEqual(r,E.apply(JSON.parse(prev),JSON.parse(JSON.stringify(command))));return r;}
function ramPosition(){const id='ram.2.b',s=fixture(deck(['ram','zip','volt','patch'],['build_relay_pylon']),deck(['sentinel','glint','loom','bastion'],['build_charge_generator']),{S:{ram:train(id,'circuitCrew.'+id)},N:{}});place(s,'S:ram',P(0,1));build(s,'S','S:pylon','build_relay_pylon',P(1,1));build(s,'N','N:generator','build_charge_generator',P(2,1),1);E.invariants(s);return s;}
test('Bot actually pays for an evolved crew-only winning demolition that ordinary enumeration misses',()=>{
 const s=ramPosition();assert.ok(!E.legalActions(s).some(a=>a.targetId==='N:generator'));
 const branch=E.legalActions(s,{includeCrewEvolutions:true}).find(a=>a.circuit?.id==='ram.2.b'&&a.targetId==='N:generator');assert.ok(branch);
 const decision=chooseAction(s,{difficulty:'easy'});assert.deepEqual(decision,branch);const r=real(s,decision);assert.equal(r.buildings['N:generator'],undefined);assert.equal(r.players.S.energy,0);assert.ok(r.events.some(x=>x.type==='circuitEvolution'&&x.choice==='ram.2.b'));
});
test('Bot state and plan keys distinguish every visible evolved field and spent guard from the same plain board',()=>{
 const s=ramPosition();for(const key of ['circuitParcels','circuitFields','rimeFields','rimeSigTickets','bloomEscrows','bownFields','bcFields','structureFields','supplyCrates','stickyPosts','circuitSpent','rimeSpent','cfoSpent']){const changed=clone(s);changed[key]=[{kind:'qa',team:'S',hex:P(1,0),used:true}];assert.notEqual(searchPositionKey(s),searchPositionKey(changed),key);assert.notEqual(botVisibleKey(s),botVisibleKey(changed),key);}
 const hidden=clone(s);hidden.history=[{private:'x'}];hidden.events=[{private:'x'}];assert.equal(searchPositionKey(s),searchPositionKey(hidden));
});
test('Hidden enemy card definitions, training and dormant passive receipts cannot change the root private world or decision',()=>{
 const s=fixture(deck(['ram','zip','volt','patch'],['build_relay_pylon']),deck(['scout','pip','oak','flint']),{S:{ram:train('ram.2.b','circuitCrew.ram.2.b')},N:{}});place(s,'S:ram',P(0,1));place(s,'N:pip',P(1,0),1);
 const h=clone(s);for(const id of [...h.players.N.hand,...h.players.N.drawPile]){h.cardInstances[id].definitionId='sig_pip_scamper';h.cardInstances[id].training=train('sig_pip_scamper.3.a','brambleOwned.sig_pip_scamper.catch');}u(h,'N:pip').bownTracked=true;u(h,'N:pip').bown={runner:{p:P(2,-1),until:h.globalTurn,life:1},lastPack:{id:"private-witness",until:h.globalTurn,life:1}};u(h,'N:pip').cfo={counter:{turn:h.globalTurn,ref:'secret-id'}};h.players.N.drawPile.reverse();h.players.S.drawPile.reverse();h.rngByTeam={S:42,N:17};h.history=[{cardId:'secret-private',chosen:'x'}];h.events=[{type:'draw',private:'x'}];
 for(let i=0;i<3;i++)assert.deepEqual(createSearchState(s,i),createSearchState(h,i));assert.equal(botVisibleKey(s),botVisibleKey(h));assert.deepEqual(chooseAction(s,{difficulty:'easy'}),chooseAction(h,{difficulty:'easy'}));
});
function whiteout(){const id='sig_whiteout_deepfreeze.2.b',s=fixture(deck(['whiteout','flurry','sleet','drift'],['cmd_dash','cmd_bolt']),deck(['ram','zip','volt','patch']),{S:{sig_whiteout_deepfreeze:train(id,'rimeSig.'+id)},N:{}});place(s,'S:whiteout',P(0,0));u(s,'S:whiteout').basicJabTurn=s.globalTurn;place(s,'N:ram',P(1,0));u(s,'N:ram').chill=1;const card=take(s,'S','sig_whiteout_deepfreeze',true);s.players.S.energy=2;const a=take(s,'S','cmd_dash'),b=take(s,'S','sig_flurry_pounce');s.players.S.drawPile.unshift(a,b);return{s,card,a,b};}
test('Real eligible Whiteout top-two preview is preserved in every sample, unseen tail reshuffled, and paid AI selects the actual useful card',()=>{
 const {s,card,a,b}=whiteout();assert.ok(E.legalActions(s,{cardId:card,actorId:'S:whiteout'}).some(x=>x.rimeSignature?.bottom===a));const original=JSON.stringify(s),alter=clone(s);alter.players.S.drawPile=[a,b,...alter.players.S.drawPile.slice(2).reverse()];for(let sample=0;sample<3;sample++){assert.deepEqual(createSearchState(s,sample).players.S.drawPile.slice(0,2),[a,b]);assert.deepEqual(createSearchState(s,sample),createSearchState(alter,sample));}
 const choice=chooseAction(s,{difficulty:'easy'});assert.equal(choice.rimeSignature?.id,'sig_whiteout_deepfreeze.2.b');assert.equal(choice.rimeSignature.bottom,b);const r=real(s,choice);assert.ok(r.players.S.hand.includes(a));assert.equal(r.players.S.drawPile.at(-1),b);assert.equal(r.players.S.energy,0);assert.equal(JSON.stringify(s),original);
});
test('Whiteout without legal preview cannot read next faces; reserve, no energy, frozen, out-of-range and unequipped',()=>{
 const {s,card}=whiteout();for(const condition of ['frozen','reserve','far','lowEnergy','unequipped']){const x=clone(s);if(condition==='frozen')u(x,'S:whiteout').frozen={untilOwnerTurn:2};if(condition==='reserve'){u(x,'S:whiteout').position=null;u(x,'S:whiteout').health=0;u(x,'S:whiteout').deployments=2;}if(condition==='far')u(x,'N:ram').position=P(3,-1);if(condition==='lowEnergy')x.players.S.energy=1;if(condition==='unequipped')delete x.cardInstances[card].training;const y=clone(x);y.players.S.drawPile.reverse();assert.deepEqual(createSearchState(x,0),createSearchState(y,0),condition);assert.equal(botVisibleKey(x),botVisibleKey(y),condition);}
});
test('Dense evolved paid position: first actual easy bot choice legal, records wall clock without concurrent selfplay',()=>{
 const south=deck(['ram','coil','rook','zip']),north=deck(['sentinel','volt','patch','spark']),teams={S:{},N:{}};for(const [who,id] of Object.entries({ram:'ram.2.b',coil:'coil.2.a',rook:'rook.3.b',zip:'zip.1.a'}))teams.S[who]=train(id,'circuitCrew.'+id);for(const [who,id] of Object.entries({sentinel:'sentinel.3.b',volt:'volt.1.a',spark:'spark.3.a'}))teams.N[who]=train(id,'circuitCrew.'+id);
 const s=E.createMatch({objective:'assault',south,north,progression:{version:1,kind:'solo',rulesId:'bot-dense',cap:15,teams}});s.players.S.energy=2;const now=performance.now(),cmd=chooseAction(s,{difficulty:'easy'});const ms=performance.now()-now;const r=real(s,cmd);assert.ok(r);console.log('dense evolved easy chosen in',Math.round(ms),'ms',JSON.stringify(cmd));
});


test('With zero energy and no cycle, AI arms a real evolved end guard, ends only its own turn, and saves Bastion on the paid reply',()=>{
 const id='bastion.3.b',s=fixture(deck(['bastion','zip','volt','patch']),deck(['ram','zip','volt','patch']),{S:{bastion:train(id,'circuitCrew.'+id)},N:{}});
 place(s,'S:bastion',P(0,0),1);u(s,'S:bastion').shield=1;place(s,'N:ram',P(1,0));u(s,'N:ram').power=2;s.players.S.energy=0;
 const cmd=chooseAction(s,{difficulty:'standard'});assert.equal(cmd.type,'end');assert.equal(cmd.circuitOrder?.id,id);
 const r=real(s,cmd);assert.equal(r.activeTeam,'N');assert.equal(r.globalTurn,s.globalTurn+1);assert.equal(r.units['S:bastion'].cx.intent.p.id,id);
 const jab={type:'basic',action:'jab',actorId:'N:ram',targetId:'S:bastion'},safe=real(r,jab);assert.equal(u(safe,'S:bastion').health,1);assert.ok(safe.events.some(x=>x.type==='circuitEvolution'&&x.choice===id));const ordinary=real(real(s,{type:'end'}),jab);assert.equal(u(ordinary,'S:bastion').position,null);
});

test('Hypothetical opponent projection retains a visible paid Circuit field and revealed training',()=>{
 const spell='sig_bastion_siege',id=spell+'.2.b',s=fixture(deck(['rook','zip','volt','patch']),deck(['ram','zip','volt','patch'],[spell]),{S:{},N:{[spell]:train(id,'circuitFinal.'+spell+'.2b')}});
 place(s,'S:zip',P(1,0));place(s,'N:ram',P(0,0));const n=real(s,{type:'end'}),card=take(n,'N',spell,true);n.players.N.energy=2;
 const c=E.legalActions(n,{cardId:card,actorId:'N:ram'}).find(a=>a.circuitVariant?.k==='2b'&&a.targetId==='S:zip'&&a.circuitVariant.hex.q===1&&a.circuitVariant.hex.r===-1);assert.ok(c);
 const cast=real(n,c),after=real(cast,{type:'end'});assert.ok(after.circuitParcels?.some(p=>p.slot==='rootCell'));const model=createSearchState(after);assert.deepEqual(model.circuitParcels,after.circuitParcels);assert.deepEqual(model.cardInstances[card],after.cardInstances[card]);E.invariants(model);
});
