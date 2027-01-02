import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {createTraining,current,advance,allowed,trainingNames} from '../dist/training.js';

E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));
const K='S:zip', V='S:volt', R='S:ram', S='S:sentinel', G='S:mechanarch';
const foe='N:matriarch';
const seed=21;
const just=(type,id)=>({type,id});
const end={type:'end'};
const jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const card=(s,def)=>s.players.S.hand.find(id=>s.cardInstances[id].definitionId===def);
const cast=(s,def,actorId,targetId)=>({type:'play',mode:'printed',actorId,targetId,cardId:card(s,def)});
const deploy=(unitId,hex)=>({type:'deploy',unitId,hex});
const move=(actorId,path)=>({type:'basic',action:'step',actorId,path});
function take({s,step,version},event){
 const result=advance(s,step,event,version);
 E.invariants(result.s);
 assert.equal(result.s.activeTeam,'S');
 return {...result,version};
}
const specOf=({s,step,version})=>current(s,step,version);
function input(run){
 const {expect,id,actorId,action}=specOf(run);
 if(['inspect','crew','eye','next','actions'].includes(expect))return just(expect,id||V);
 if(expect==='end')return end;
 if(run.step==='cycle')return {type:'cycle',cardId:card(run.s,'sig_slipstream')};
 if(run.step==='finish')return jab(S,foe);
 if(run.step==='angle')return move(R,[{q:-1,r:0}]);
 const mode=action||(expect==='play'?'printed':expect);
 const legal=E.legalActions(run.s,{mode,actorId,cardId:expect==='play'?id:null});
 const command=legal.find(cmd=>allowed(run.s,run.step,cmd,run.version));
 assert.ok(command,run.step+' had no allowed legal order');
 return command;
}
function until(run,key){
 for(let i=0;i<60;i++){
  if(run.step===key)return run;
  assert.notEqual(run.step,null,'did not reach '+key);
  run=take(run,input(run));
 }
 assert.fail('Stuck before '+key);
}
const start=(n,key)=>until(createTraining(n,seed),key);

test('Four paid base-level battles share one real roster, full decks and standard energy',()=>{
 const south=[];
 for(let n=1;n<=4;n++){
  const {s}=createTraining(n,seed);
  assert.equal(E.general(s,'N').health,n*3);
  assert.equal(E.general(s,'S').health,12);
  assert.equal(s.mode,'solo');
  assert.equal(s.difficulty,'easy');
  assert.equal(s.objective,'assault');
  assert.equal(s.deploymentMode,'paid');
  assert.equal(s.players.S.energy,2);
  assert.deepEqual(s.players.S.characterIds,['zip','volt','ram','sentinel']);
  for(const p of Object.values(s.players)){
   assert.equal(p.characterIds.length,4);
   assert.equal(p.hand.length,5);
   assert.equal(p.drawPile.length,9);
   assert.equal(new Set([...p.hand,...p.drawPile]).size,14);
  }
  const p=s.players.S;
  south.push([...p.hand,...p.drawPile].map(id=>s.cardInstances[id].definitionId).sort());
  if(n<4){
   assert.deepEqual(south.at(-1),south[0]);
   assert.equal(s.familyVersion,undefined);
   assert.equal(s.ultimates,undefined);
  }else{
   assert.equal(s.familyVersion,1);
   assert.equal(s.ultimates.ultimate,true);
   for(const t of ['S','N']){
    const p=s.players[t];
    const signatures=[...p.hand,...p.drawPile].map(id=>E.CA[s.cardInstances[id].definitionId]).filter(d=>d.kind==='signature');
    assert.deepEqual(signatures.map(d=>d.actor).sort(),[...p.characterIds].sort());
   }
  }
 }
 const {s}=createTraining(1,seed);
 for(const [id,stat] of [[K,[4,3,1,1]],[S,[4,1,2,2]]]){
  const u=s.units[id];
  assert.deepEqual([u.health,E.moveRange(s,u),E.jabPower(u),E.jabRange(u)],stat);
 }
 assert.equal(E.alive(createTraining(2,seed).s,'S').length,1);
});

const routes={
 1:[
  'objective protect kiro health range passive energy approach covered strike spent refill sentinel comparison finish',
  'reserve crewCost crewStats crewLives deploy pass actions formation shared caster cast forward engage personal owner timing replenish back volt unlock charge counter knocked lives trade cycle exchanged',
  'scout recruit opening enemy frost reach threats command power home restrictions optional ice cold thaw construction build activate links structures obstacle angle options ready gestures utilities release',
  'prove'
 ],
 2:[
  'approach strike spent finish',
  'deploy pass cast forward engage replenish volt charge counter cycle',
  'recruit opening enemy reach command optional thaw build activate angle',
  ''
 ]
};
for(const version of [1,2])test(`v${version} checkpoints resume from seed and events and preserve combat history`,()=>{
 for(const n of [1,2,3,4]){
  const begin=()=>({...createTraining(n,seed,version),version});
  let run=begin();
  const initial=structuredClone(run.s);
  const events=[];
  for(const key of routes[version][n-1].split(' ').filter(Boolean)){
   assert.equal(run.step,key);
   const spec=specOf(run);
   if(spec.independent)assert.equal(spec.hints.length,3);
   if(version===2){
    assert.ok(!['next','crew','actions'].includes(spec.expect));
    assert.ok(spec.tip);
   }
   if(spec.expect==='inspect'){
    assert.throws(()=>take(run,just('next')));
    if(spec.id)assert.equal(take(run,just('inspect',G)).step,run.step);
    else assert.throws(()=>take(run,just('inspect',G)));
   }
   const evt=input(run);
   assert.ok(allowed(run.s,run.step,evt,version));
   const saved=structuredClone(run);
   const next=take(run,evt);
   assert.deepEqual(run,saved,'mutated source on '+key);
   events.push(evt);
   const restored=JSON.parse(JSON.stringify(events)).reduce(take,begin());
   assert.deepEqual(restored.s,next.s,'resume after '+key);
   assert.equal(restored.step,next.step);
   assert.deepEqual(specOf(restored),specOf(next));
   run=next;
  }
  assert.equal(run.step,null);
  assert.equal(specOf(run),null);
  const replayed=run.s.history.reduce((s,c)=>E.apply(s,c),initial);
  assert.deepEqual(replayed.units,run.s.units);
  assert.deepEqual(replayed.players,run.s.players);
  assert.deepEqual(replayed.buildings,run.s.buildings);
 }
});

test('Version 2 checkpoints keep their seven-order route',()=>{
 assert.equal(trainingNames[2],'Battle Tactics');
 assert.throws(()=>createTraining(1,seed,5),/version|Choose/);
 for(const n of [1,2,3,4])assert.deepEqual(createTraining(n,seed),createTraining(n,seed,2));
 const first=createTraining(1,seed);
 assert.throws(()=>current(first.s,'objective'),/checkpoint/);
 assert.throws(()=>take(first,just('next')));
 const orders=[];
 for(const n of [1,2]){
  let run=createTraining(n,seed);
  while(run.step&&run.step!=='forward'){
   const evt=input(run);
   orders.push(evt.type);
   if(run.step==='cast'){
    assert.equal(take(run,just('actions')).step,'cast');
    assert.throws(()=>take(run,cast(run.s,'cmd_dash',K)));
   }
   run=take(run,evt);
  }
  if(n===1)assert.equal(run.s.winner,'S');
  else assert.equal(run.step,'forward');
 }
 assert.deepEqual(orders,['basic','basic','end','basic','deploy','end','play']);
});

test('First Battle accepts alternative moves and stationary tactical solutions, never strands a learner',()=>{
 const entry=start(1,'approach');
 const spec=specOf(entry);
 assert.ok(spec.hexes.length>=2);
 const moves=E.legalActions(entry.s,{mode:'step',actorId:K});
 assert.throws(()=>take(entry,moves.find(a=>!allowed(entry.s,entry.step,a))));
 const valid=moves.filter(a=>allowed(entry.s,entry.step,a));
 assert.equal(valid.length,4);
 assert.ok(valid.some(a=>a.path.length<3));
 for(const cmd of valid){
  const moved=take(entry,cmd);
  assert.equal(moved.s.units[K].shield,1);
  assert.equal(moved.s.players.S.energy,1);
  const spent=until(moved,'spent');
  assert.equal(spent.s.players.S.energy,0);
  assert.equal(E.general(spent.s,'N').health,2);
  const finish=until(spent,'finish');
  assert.equal(finish.s.players.S.energy,3);
  assert.equal(E.dist(finish.s.units[S].position,E.general(finish.s,'N').position),2);
  assert.throws(()=>take(finish,end),/this turn/);
  assert.throws(()=>take(finish,{type:'concede',team:'N'}));
  assert.throws(()=>take(finish,E.legalActions(finish.s,{actorId:K,mode:'step'})[0]));
  assert.equal(take(finish,jab(S,foe)).s.winner,'S');
  assert.equal(take(take(finish,jab(K,foe)),jab(S,foe)).s.winner,'S');
  const hits=E.legalActions(finish.s,{mode:'printed'}).filter(a=>a.targetId===foe);
  assert.ok(hits.some(a=>a.actorId===S&&a.cardId===card(finish.s,'cmd_bolt')));
  for(const order of hits){
   assert.equal(take(finish,order).s.winner,'S');
  }
 }
});

test('Every Kiro landing and highlighted Volt landing supports the shared cast, personal cast, knockout and free trade',()=>{
 const entry=start(2,'deploy');
 let combinations=0;
 const shields=new Set();
 const landings=E.deploymentHexes(entry.s,entry.s.units[K]);
 assert.equal(landings.length,10);
 for(const hex of landings){
  const castNow=until(take(entry,deploy(K,hex)),'cast');
  const forward=take(castNow,cast(castNow.s,'cmd_guard',K));
  assert.equal(forward.step,'forward');
  assert.match(specOf(forward).title,new RegExp(forward.s.units[K].shield+' shield'));
  shields.add(forward.s.units[K].shield);
  assert.equal(forward.s.players.S.energy,2);
  assert.notEqual(forward.s.units[K].basicMoveTurn,forward.s.globalTurn);
  assert.notEqual(forward.s.units[K].basicJabTurn,forward.s.globalTurn);
  assert.ok(specOf(forward).hexes.length);
  for(const p of specOf(forward).hexes){
   const path=E.paths(forward.s,forward.s.units[K],3).find(path=>E.eq(path.at(-1),p));
   const refill=until(take(forward,move(K,path)),'replenish');
   assert.equal(refill.s.players.S.energy,0);
   assert.equal(refill.s.units[V].position,null);
   assert.equal(refill.s.players.S.hand.length,4);
   assert.ok(refill.s.players.S.discardPile.includes(card(castNow.s,'cmd_guard')));
   const volt=take(refill,end);
   assert.equal(volt.s.players.S.hand.length,5);
   assert.ok(specOf(volt).hexes.length);
   for(const cell of specOf(volt).hexes){
    const before=take(volt,deploy(V,cell));
    assert.equal(before.step,'charge');
    assert.equal(specOf(before).actorId,V);
    assert.equal(specOf(before).targetId,K);
    assert.equal(specOf(before).id,card(before.s,'sig_volt_capacitor'));
    assert.equal(before.s.players.S.energy,2);
    assert.throws(()=>take(before,cast(before.s,'sig_volt_capacitor',V,V)));
    const charged=take(before,cast(before.s,'sig_volt_capacitor',V,K));
    assert.equal(charged.s.units[K].shield,2);
    assert.equal(charged.s.units[V].shield,0);
    const down=take(charged,end);
    assert.ok(down.s.events.some(e=>e.type==='ko'&&e.unitId===K));
    assert.ok(E.canDeploy(down.s,down.s.units[K]));
    assert.equal(down.step,'cycle');
    assert.throws(()=>take(down,{type:'cycle',cardId:card(down.s,'cmd_dash')}),/Kiro/);
    const slip=card(down.s,'sig_slipstream');
    const done=take(down,{type:'cycle',cardId:slip});
    assert.equal(done.s.players.S.drawPile.at(-1),slip);
    assert.equal(done.s.players.S.hand.at(-1),down.s.players.S.drawPile[0]);
    assert.equal(done.s.players.S.energy,down.s.players.S.energy);
    assert.equal(done.s.players.S.cyclesUsed,1);
    assert.equal(done.step,null);
    combinations++;
   }
  }
 }
 assert.equal(combinations,160);
 assert.deepEqual(shields,new Set([1,2]));
});

test('Battle Tactics accepts all affordable reserves, War targets and angles across both enemy responses',()=>{
 let combinations=0;
 const entry=start(3,'recruit');
 const deploys=E.legalActions(entry.s,{mode:'deploy'});
 assert.equal(new Set(deploys.map(c=>c.unitId)).size,3);
 for(const choice of deploys){
  const first=until(take(entry,choice),'enemy');
  assert.equal(first.s.units[R].chill,1);
  assert.equal(specOf(first).id,'N:sleet');
  const reach=take(first,just('inspect','N:sleet'));
  assert.equal(reach.step,'reach');
  assert.match(specOf(reach).text,/estimate/);
  const war=take(reach,just('eye'));
  assert.equal(war.step,'command');
  assert.throws(()=>take(war,end));
  const commands=E.legalActions(war.s,{mode:'general'});
  assert.equal(commands.length,2);
  for(const cmd of commands){
   const buff=until(take(war,cmd),'optional');
   assert.equal(buff.s.players.S.energy,1);
   assert.equal(buff.s.units[cmd.targetId].power,1);
   const attack=jab(R,'N:sleet');
   assert.ok(allowed(buff.s,buff.step,attack));
   const attacked=take(buff,attack);
   assert.deepEqual(specOf(attacked).hints,[]);
   assert.match(specOf(attacked).text,/Tap End Turn/);
   assert.ok(!allowed(attacked.s,attacked.step,attack));
   for(const turn of [buff,attacked]){
    combinations++;
    const chilled=take(turn,end);
    assert.ok(E.frozen(chilled.s,chilled.s.units[R]));
    const thaw=until(chilled,'thaw');
    assert.throws(()=>take(thaw,end));
    const build=until(take(thaw,{type:'thaw',targetId:R}),'build');
    assert.equal(build.s.players.S.energy,3);
    assert.ok(E.warmed(build.s,build.s.units[R]));
    const placed=take(build,input(build));
    const b=E.structures(placed.s)[0];
    assert.ok(!E.buildingActive(placed.s,b));
    const ready=take(placed,end);
    assert.ok(E.buildingActive(ready.s,E.structures(ready.s)[0]));
    assert.ok(E.powered(ready.s,E.structures(ready.s)[0]));
    assert.ok(ready.s.events.some(e=>e.type==='shield'&&e.unitId===R));
    const angle=until(ready,'angle');
    const shoot=s=>cast(s,'cmd_bolt',R,'N:snowcap');
    assert.throws(()=>E.apply(angle.s,shoot(angle.s)));
    assert.ok(!allowed(angle.s,'angle',move(R,[{q:-3,r:2}])));
    assert.throws(()=>take(angle,move(R,[{q:-3,r:2}])));
    for(const target of [{q:-1,r:0},{q:-3,r:1}]){
     assert.ok(allowed(angle.s,'angle',move(R,[target])));
     const im=take(angle,move(R,[target]));
     assert.equal(im.step,null);
     assert.equal(E.apply(im.s,shoot(im.s)).units['N:snowcap'].health,3);
    }
   }
  }
 }
 assert.equal(combinations,120);
});

test('Proving Ground starts immediately with shuffled hands and current rules, while v1 keeps Begin',()=>{
 const run=createTraining(4,seed);
 assert.equal(run.step,null);
 assert.equal(E.alive(run.s).length,2);
 assert.deepEqual(run,createTraining(4,seed));
 assert.notDeepEqual(run.s.players.S.hand,createTraining(4,seed+1).s.players.S.hand);
 assert.ok(E.legalActions(run.s).every(a=>allowed(run.s,null,a)));
 assert.equal(E.apply(run.s,end).activeTeam,'N');
 const old=createTraining(4,seed,1);
 assert.equal(old.s.familyVersion,undefined);
 assert.equal(old.s.ultimates,undefined);
 assert.equal(old.step,'prove');
 assert.deepEqual(advance(old.s,old.step,just('next'),1),{s:old.s,step:null});
});
