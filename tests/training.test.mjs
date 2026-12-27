import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {createTraining,current,advance,allowed} from '../dist/training.js';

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
function take({s,step},event){
 const result=advance(s,step,event);
 E.invariants(result.s);
 assert.equal(result.s.activeTeam,'S');
 return result;
}
const specOf=({s,step})=>current(s,step);
function input(run){
 const {expect,id,actorId,action}=specOf(run);
 if(['inspect','crew','eye','next','actions'].includes(expect))return just(expect,id||V);
 if(expect==='end')return end;
 if(run.step==='cycle')return {type:'cycle',cardId:card(run.s,'sig_slipstream')};
 if(run.step==='finish')return jab(S,foe);
 if(run.step==='angle')return move(R,[{q:-1,r:0}]);
 const mode=action||(expect==='play'?'printed':expect);
 const legal=E.legalActions(run.s,{mode,actorId,cardId:expect==='play'?id:null});
 const command=legal.find(cmd=>allowed(run.s,run.step,cmd));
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
  assert.deepEqual(south.at(-1),south[0]);
 }
 const {s}=createTraining(1,seed);
 for(const [id,stat] of [[K,[4,3,1,1]],[S,[4,1,2,2]]]){
  const u=s.units[id];
  assert.deepEqual([u.health,E.moveRange(s,u),E.jabPower(u),E.jabRange(u)],stat);
 }
 assert.equal(E.alive(createTraining(2,seed).s,'S').length,1);
});

test('Every serialized checkpoint can resume, with real inspections and no preview-only skips',()=>{
 const visited=new Set();
 for(const n of [1,2,3,4]){
  let run=createTraining(n,seed);
  const initial=structuredClone(run.s);
  while(run.step){
   const spec=specOf(run);
   assert.ok(!visited.has(run.step));
   visited.add(run.step);
   if(spec.independent)assert.equal(spec.hints.length,3);
   const saved=JSON.parse(JSON.stringify(run));
   assert.deepEqual(specOf(saved),spec);
   if(spec.expect==='inspect'){
    assert.throws(()=>take(saved,just('next')));
    if(spec.id)assert.equal(take(saved,just('inspect',G)).step,run.step);
    else assert.throws(()=>take(saved,just('inspect',G)));
   }
   const evt=input(run);
   assert.ok(allowed(run.s,run.step,evt));
   const next=take(saved,evt);
   assert.deepEqual(JSON.parse(JSON.stringify(run)),saved,'mutated source on '+run.step);
   run=next;
  }
  assert.equal(specOf(run),null);
  // Combat history alone must reproduce every staged enemy and player order.
  const replayed=run.s.history.reduce((s,c)=>E.apply(s,c),initial);
  assert.deepEqual(replayed.units,run.s.units);
  assert.deepEqual(replayed.players,run.s.players);
  assert.deepEqual(replayed.buildings,run.s.buildings);
 }
});

test('First Strike accepts alternative moves and stationary tactical solutions, never strands a learner',()=>{
 const entry=start(1,'approach');
 const spec=specOf(entry);
 assert.ok(spec.hexes.length>=2);
 const moves=E.legalActions(entry.s,{mode:'step',actorId:K});
 assert.throws(()=>take(entry,moves.find(a=>!allowed(entry.s,entry.step,a))));
 const valid=moves.filter(a=>allowed(entry.s,entry.step,a));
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
  assert.throws(()=>take(finish,end));
  assert.throws(()=>take(finish,E.legalActions(finish.s,{actorId:K,mode:'step'})[0]));
  assert.equal(take(finish,jab(S,foe)).s.winner,'S');
  assert.equal(take(take(finish,jab(K,foe)),jab(S,foe)).s.winner,'S');
  assert.equal(take(finish,cast(finish.s,'cmd_bolt',S,foe)).s.winner,'S');
 }
});

test('Every Kiro landing and highlighted Volt landing supports the shared cast, personal cast, knockout and free trade',()=>{
 const entry=start(2,'deploy');
 let routes=0;
 for(const hex of E.deploymentHexes(entry.s,entry.s.units[K])){
  const castNow=until(take(entry,deploy(K,hex)),'cast');
  const forward=take(castNow,cast(castNow.s,'cmd_guard',K));
  assert.equal(forward.s.players.S.energy,2);
  assert.notEqual(forward.s.units[K].basicMoveTurn,forward.s.globalTurn);
  assert.notEqual(forward.s.units[K].basicJabTurn,forward.s.globalTurn);
  assert.ok(specOf(forward).hexes.length);
  for(const p of specOf(forward).hexes){
   const path=E.paths(forward.s,forward.s.units[K],3).find(path=>E.eq(path.at(-1),p));
   const inspect=until(take(forward,move(K,path)),'personal');
   assert.equal(inspect.s.players.S.energy,0);
   assert.equal(inspect.s.units[V].position,null);
   assert.equal(specOf(inspect).id,card(inspect.s,'sig_volt_capacitor'));
   const volt=until(inspect,'volt');
   assert.ok(specOf(volt).hexes.length);
   for(const cell of specOf(volt).hexes){
    const before=until(take(volt,deploy(V,cell)),'charge');
    assert.equal(before.s.players.S.energy,2);
    assert.throws(()=>take(before,cast(before.s,'sig_volt_capacitor',V,V)));
    const charged=take(before,cast(before.s,'sig_volt_capacitor',V,K));
    assert.equal(charged.s.units[K].shield,2);
    assert.equal(charged.s.units[V].shield,0);
    const down=take(charged,end);
    assert.ok(down.s.events.some(e=>e.type==='ko'&&e.unitId===K));
    assert.ok(E.canDeploy(down.s,down.s.units[K]));
    const trade=until(down,'cycle');
    assert.throws(()=>take(trade,{type:'cycle',cardId:card(trade.s,'cmd_dash')}));
    const slip=card(trade.s,'sig_slipstream');
    const done=take(trade,{type:'cycle',cardId:slip});
    assert.equal(done.s.players.S.drawPile.at(-1),slip);
    assert.equal(done.s.players.S.hand.at(-1),trade.s.players.S.drawPile[0]);
    assert.equal(done.s.players.S.energy,trade.s.players.S.energy);
    assert.equal(done.s.players.S.cyclesUsed,1);
    assert.equal(take(done,just('next')).step,null);
    routes++;
   }
  }
 }
 assert.ok(routes>50);
});

test('Full Arsenal accepts all affordable reserves, War targets and angles across both enemy responses',()=>{
 const entry=start(3,'recruit');
 const deploys=E.legalActions(entry.s,{mode:'deploy'});
 assert.equal(new Set(deploys.map(c=>c.unitId)).size,3);
 for(const choice of deploys){
  const first=until(take(entry,choice),'enemy');
  assert.equal(first.s.units[R].chill,1);
  const war=until(first,'command');
  assert.throws(()=>take(war,end));
  const commands=E.legalActions(war.s,{mode:'general'});
  assert.equal(commands.length,2);
  for(const cmd of commands){
   const buff=until(take(war,cmd),'optional');
   assert.equal(buff.s.players.S.energy,1);
   assert.equal(buff.s.units[cmd.targetId].power,1);
   for(const turn of [buff,take(buff,jab(R,'N:sleet'))]){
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
    assert.throws(()=>take(angle,move(R,[{q:-3,r:2}])));
    for(const target of [{q:-1,r:0},{q:-3,r:1}]){
     const im=until(take(angle,move(R,[target])),null);
     assert.equal(E.apply(im.s,shoot(im.s)).units['N:snowcap'].health,3);
    }
   }
  }
 }
});

test('Proving Ground is untouched solo gameplay with shuffled hands and one dismissible introduction',()=>{
 const run=createTraining(4,seed);
 assert.equal(run.step,'prove');
 const opened=take(run,just('next'));
 assert.equal(opened.step,null);
 assert.deepEqual(opened.s,run.s);
 assert.equal(E.alive(opened.s).length,2);
 assert.deepEqual(run,createTraining(4,seed));
 assert.notDeepEqual(run.s.players.S.hand,createTraining(4,seed+1).s.players.S.hand);
 assert.ok(E.legalActions(opened.s).every(a=>allowed(opened.s,null,a)));
 assert.equal(E.apply(opened.s,end).activeTeam,'N');
});
