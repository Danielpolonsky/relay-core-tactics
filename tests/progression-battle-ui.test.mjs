import test from 'node:test';import A from 'node:assert/strict';import {E,C,source,drawFixture,basicFixture} from './progression-battle-ui-fixtures.mjs';
import * as B from '../dist/progression/battle-ui.js';
import {playerView,createRoomsHandler} from '../server/rooms.mjs';
import {createHash} from 'node:crypto';
import {B as commonBindings,fx,prove,U} from './bramble-common-fixtures.mjs';
import {bindings as packBindings} from '../dist/progression/bramble-orders.js';
import {bindings as ownedBindings} from '../dist/progression/bramble-owned.js';
const copy=B.indexCatalog(source.rows),room=s=>({id:'ABCDEF1234567890',revision:1,phase:'playing',mapId:s.mapId,objective:s.objective,players:{S:{name:'South'},N:{name:'North'}},state:s});
test('Ordinary battle adapter returns identical legal commands and exposes no added fields',()=>{const s=basicFixture();A.deepEqual(B.battleOrders(E,s,{mode:'step'}),E.legalActions(s,{mode:'step'}));A.deepEqual(B.battleMarkers(s,'S',C,{allowOwn:true}),[]);A.deepEqual(B.availableEvolutionOrders(E,s),[]);});
for(const kind of ['scout','spell','crew','whiteout'])test(kind+' legal draw order is visible, named, exact and owner scoped',()=>{
 const {state,cardId,actorId,branch}=drawFixture(kind),before=JSON.stringify(state),choices=B.battleOrders(E,state,{cardId,actorId}).filter(c=>B.drawChoice(c)?.id===branch);A.ok(choices.length>=2,kind+' choices');
 const c=choices[0],own=B.ownDrawFaces(state,c,'S',{legal:true});A.ok(own);A.equal(own.faces.length,2);A.equal(own.drawIndex,1-own.bottomIndex);A.deepEqual(Object.keys(own.faces[0]).sort(),['definitionId','index']);
 const n=E.apply(state,c);A.ok(E.invariants(n));A.ok(n.players.S.hand.includes(state.players.S.drawPile[own.drawIndex]));A.equal(n.players.S.drawPile.at(-1),state.players.S.drawPile[own.bottomIndex]);A.deepEqual(B.choiceRows(state,c,copy).map(r=>r.id),[branch]);A.equal(JSON.stringify(state),before);
 A.equal(B.ownDrawFaces(state,c,'N',{legal:true}),null);A.equal(B.ownDrawFaces(state,c,'S',{legal:false}),null);A.equal(B.ownDrawFaces(state,c,'S',{legal:true,replay:true}),null);
 const a=playerView(room(state),'S'),b=playerView(room(state),'N'),masked=B.battleOrders(E,a.state,{cardId,actorId}).find(x=>JSON.stringify(x)===JSON.stringify(c));A.ok(masked);
 A.deepEqual(B.ownDrawFaces(a.state,masked,'S',{legal:true,online:true,preview:a.drawPreview}),own);A.equal(B.ownDrawFaces(b.state,c,'N',{legal:true,online:true,preview:b.drawPreview}),null);A.equal(B.ownDrawFaces(b.state,c,'S',{legal:true,online:true,preview:b.drawPreview}),null);
 const targets=B.orderTargets(state,c,C);for(const id of state.players.S.drawPile)A.ok(!JSON.stringify(targets).includes('"'+id+'"'));A.ok(!JSON.stringify(own).includes('"'+state.players.S.drawPile[own.drawIndex]+'"'));
 const preview=B.publicOutcome(E,state,c,C);A.ok(preview);A.equal(preview.cost,state.players.S.energy-n.players.S.energy);
});
test('real owned-only witness markers never serialize opponent private receipt ids',()=>{
 const {state}=drawFixture('scout');state.units['S:scout'].bown={runner:{p:{q:-1,r:0},life:1,until:2,privateId:'INTERNAL-SECRET'},shownTop:{definitionIdAtReveal:'cmd_dash'}};state.units['N:zip'].cfo={departure:{p:{q:0,r:1},life:1,until:100,privateId:'OPPONENT-SECRET'}};
 const pub=B.battleMarkers(state,'S',C,{allowOwn:false,copy}),own=B.battleMarkers(state,'S',C,{allowOwn:true,copy}),replay=B.battleMarkers(state,'S',C,{allowOwn:true,copy,replay:true});
 A.ok(pub.some(r=>r.title==='Revealed card'));A.ok(own.some(r=>r.scope==='own'&&r.title==='Runner witness'));A.ok(own.every(r=>r.scope!=='own'||r.team==='S'));A.ok(replay.every(r=>r.scope==='public'));A.ok(!JSON.stringify(own).includes('SECRET'));
});
const hash=x=>createHash('sha256').update(x).digest('hex'),host='a'.repeat(64),guest='b'.repeat(64);
async function routeCommand(s,c){
 const id='ABCDEF1234567890',r={...room(s),expiresAt:1000000,contentHash:E.CONTENT_HASH,receipts:[],players:{S:{name:'South',tokenHash:hash(host)},N:{name:'North',tokenHash:hash(guest)}}};let current={data:r,etag:'1'};
 const mem={async getWithMetadata(){return structuredClone(current)},async set(k,data){current={data:JSON.parse(data),etag:'2'};return{modified:true}}};
 const handle=createRoomsHandler(mem,{now:()=>100});
 const post=async(token,cmd,revision=1,requestId='test-command-1234567')=>handle(new Request('https://example.test/api/rooms',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify({op:'command',roomId:id,revision,requestId,command:cmd})}));
 A.equal((await post(guest,c)).status,403,'opponent turn cannot spend reservation');const result=await post(host,c);A.equal(result.status,200,await result.clone().text());const expected=E.apply(s,c);A.deepEqual(current.data.state,expected);A.equal((await post(host,c,2,'again-command-1234567')).status,400,'spent receipt cannot repeat');return expected;
}
test('actual withheld Bramble dose becomes legal standalone control and authoritative room accepts once',async()=>{
 const id=Object.keys(commonBindings).find(id=>commonBindings[id].hook.endsWith('.keepDose')),f=fx(id),u=f.s.units[U];f.cmd.targetId=U;u.health-=2;u.mark={sourceTeam:'N',expiresAfterSourceTurn:8};u.spores=1;f.o.how='mark';
 const next=prove(f),c=B.battleOrders(E,next,{mode:'brambleRelease'}).find(x=>x.actorId===U);A.ok(c);A.ok(B.isVariant(c));A.ok(B.availableEvolutionOrders(E,next).some(x=>JSON.stringify(x)===JSON.stringify(c)));A.ok(B.battleMarkers(next,'S',C,{allowOwn:true,copy}).some(v=>v.title==='Withheld dose'));
 await routeCommand(next,c);
});
function reserveBase(card,branch,hook,chars){
 const south=E.completeDeck({characters:chars,commonCards:card.startsWith('fac_')?[card]:[]}),north=E.completeDeck({characters:['zip','ram','patch','volt']});
 const s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:{version:1,rulesId:'qa',kind:'solo',cap:15,teams:{S:{[card]:{level:15,evolutions:[branch],stats:{},hooks:{[hook]:{}}}},N:{}}}});
 const coords=[[0,0],[1,0],[0,1],[-1,1],[1,-1],[0,-2]];for(const [i,id]of [...chars.map(x=>'S:'+x),'N:zip','N:ram'].entries()){const u=s.units[id],p=coords[i];u.position={q:p[0],r:p[1]};u.health=E.unitMaxHealth(u);u.deployments=1;}
 s.players.S.energy=6;const ci=Object.keys(s.cardInstances).find(id=>s.cardInstances[id].owner==='S'&&s.cardInstances[id].definitionId===card);for(const k of ['hand','drawPile','discardPile'])s.players.S[k]=s.players.S[k].filter(i=>i!==ci);s.players.S.hand.push(ci);
 E.invariants(s);return{s,ci};
}
test('genuine paid Rally reserve transfer is a legal standalone UI order and room consumes it once',async()=>{
 const branch=Object.keys(packBindings).find(id=>packBindings[id].hook.endsWith('.handoff')),card=branch.split('.')[0],{s,ci}=reserveBase(card,branch,packBindings[branch].hook,['scout','flint','oak','pip']);
 const t=s.units['S:flint'],a=s.units['S:scout'];t.basicMoveTurn=s.globalTurn;t.basicJabTurn=s.globalTurn;a.basicJabTurn=s.globalTurn;
 const cast=B.battleOrders(E,s,{cardId:ci,actorId:a.id}).find(c=>c.packOrder?.k==='handoff'&&c.packOrder.slot==='step'&&c.targetId===a.id);A.ok(cast);
 const next=E.apply(s,cast),c=B.battleOrders(E,next,{mode:'packTransfer'}).find(x=>x.targetId===t.id);A.ok(c);A.ok(B.availableEvolutionOrders(E,next).some(x=>JSON.stringify(x)===JSON.stringify(c)));A.ok(B.battleMarkers(next,'S',C,{allowOwn:true,copy}).some(v=>v.title==='Reserved basic action'));await routeCommand(next,c);
});
test('genuine paid owned movement reservation is a legal exact UI command and room consumes it once',async()=>{
 const branch=Object.keys(ownedBindings).find(id=>ownedBindings[id].hook.endsWith('.catch')),card=branch.split('.')[0],owner=card.split('_')[1],{s,ci}=reserveBase(card,branch,ownedBindings[branch].hook,[owner,...['dart','scrapper','waykeeper','pip'].filter(x=>x!==owner)].slice(0,4)),a=s.units['S:'+owner];a.shield=0;
 const path=E.legalActions(s,{mode:'step',actorId:a.id}).find(c=>c.path.length===1&&c.path[0].q===-1&&c.path[0].r===0);A.ok(path);const earned=E.apply(s,path);A.ok(earned.units[a.id].bown?.runner);const cast=B.battleOrders(E,earned,{cardId:ci,actorId:a.id}).find(c=>c.bown?.k==='catch');A.ok(cast);const next=E.apply(earned,cast),c=B.battleOrders(E,next,{mode:'ownedBrambleMove'}).find(x=>x.k==='allocatedStep');A.ok(c);A.ok(B.alternativeFocus(next,c).length);A.ok(B.availableEvolutionOrders(E,next).some(x=>JSON.stringify(x)===JSON.stringify(c)));await routeCommand(next,c);
});

const owner={view:'S',allowOwn:true};
const privateContexts=[{}, {view:'N',allowOwn:true}, {...owner,replay:true}, {view:'S',allowOwn:false}];
test('Long Lead previews the actual wrench holder only for the acting player',()=>{
 const {s,ci}=reserveBase('sig_patch_up','patch.3.a','patch.longLead',['patch','zip','coil','ram']);
 const patch=s.units['S:patch'],holder=s.units['S:zip'],target=s.units['S:coil'];
 patch.training={level:15,stats:{},hooks:{'patch.longLead':{}},evolutions:['patch.3.a']};
 patch.menderSocket={patient:holder.id,turn:s.globalTurn,depth:0};
 target.health--;
 const options=B.battleOrders(E,s,{cardId:ci,actorId:patch.id}).filter(c=>c.targetId===target.id);
 const direct=options.find(c=>!c.medicalOriginId),via=options.find(c=>c.medicalOriginId===holder.id);
 A.ok(direct&&via);
 const before=JSON.stringify(s);
 const marker=(state,opts)=>B.battleMarkers(state,opts.view,C,opts).find(m=>m.title==='Mender wrench');
 for(const [command,patient,word] of [[direct,holder,'stays'],[via,target,'moves']]){
  const n=E.apply(s,command),name=C.characters.find(x=>x.id===patient.characterId).name;
  A.equal(n.units[patch.id].menderSocket.patient,patient.id);
  const text=B.publicOutcome(E,s,command,C,owner).rows.filter(x=>x.includes('wrench'));
  A.equal(text.length,1);
  A.ok(text[0].includes(word)&&text[0].includes(name));
  A.ok(marker(n,owner).detail.includes(name));
  for(const ctx of privateContexts){
   A.equal(marker(n,ctx),undefined);
   A.ok(!JSON.stringify(B.publicOutcome(E,s,command,C,ctx)).includes('wrench'));
  }
 }
 A.equal(JSON.stringify(s),before);
});
test('Standby names the reserved basic action on orders and in the owner ledger',()=>{
 const {s,ci}=reserveBase('fac_reboot','fac_reboot.3.a','circuitSupport.fac_reboot.bank',['patch','spark','zip','volt']);
 s.units['S:spark'].spores=1;
 const choices=B.battleOrders(E,s,{cardId:ci,actorId:'S:zip'}).filter(c=>c.targetId==='S:spark'&&c.circuitSupport?.kind==='bank');
 A.equal(choices.length,2);
 for(const c of choices){
  const label=c.circuitSupport.action==='step'?'Move':'Attack',next=E.apply(s,c);
  A.equal(next.units[c.targetId].resetBank.action,c.circuitSupport.action);
  A.ok(B.orderTargets(s,c,C).rows.some(r=>r.label==='Reserve'&&r.text===label));
  const marker=ctx=>B.battleMarkers(next,ctx.view,C,ctx).find(m=>m.title==='Banked reset');
  A.ok(marker(owner).detail.includes(label));
  A.ok(B.publicOutcome(E,s,c,C,owner).rows.some(x=>x.includes(label)));
  for(const ctx of privateContexts){
   A.equal(marker(ctx),undefined);
   A.ok(!JSON.stringify(B.publicOutcome(E,s,c,C,ctx)).includes('Banked reset'));
  }
 }
 const malformed=structuredClone(choices[0]);malformed.circuitSupport.action='private-key';
 A.ok(!JSON.stringify(B.orderTargets(s,malformed,C)).includes('private-key'));
});
