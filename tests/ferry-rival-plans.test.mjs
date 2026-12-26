// Plans run the real ranked resolver but never simulate games or touch accounts.
import test from 'node:test';
import assert from 'node:assert/strict';
// These serial cases share the catalog import in this file's isolated test
// process. Each fresh tool instance still parses its own actual CLI arguments.
let invocation=0;
async function plan(...args){
 const argv=process.argv,log=console.log,rows=[];
 try{
  process.argv=[argv[0],'ferry-rivals.mjs','--plan','--limit=1',...args];
  console.log=line=>rows.push(JSON.parse(line));
  await import(`../tools/ferry-rivals.mjs?plan=${++invocation}`);
 }finally{
  process.argv=argv;
  console.log=log;
 }
 assert.deepEqual(rows.map(r=>r.first),['S','N']);
 assert.deepEqual({...rows[0],first:'N'},rows[1]);
 return rows[0];
}

test('default pair retains its exact original JSON including property order',async()=>{
 const old={round:1,seed:73129,map:'atrium',first:'S',starter:'robots',deck:'assault_robots_easy',
  crew:['patch','zip','ram','sentinel'],rival:'copper-rush',rivalFaction:'robots',difficulty:'easy',
  level:1,swap:null,replyEnergy:false};
 assert.equal(JSON.stringify(await plan()),JSON.stringify(old));
});

test('ranked opening adds one shield without changing the energy-only schedule',async()=>{
 const energy=await plan('--reply-energy');
 assert.ok(energy.replyEnergy);
 assert.deepEqual(await plan('--ranked-opening'),{...energy,rankedOpening:true});
});

test('arena caps and numeric-only rival floors preserve the pair schedule',async()=>{
 for(const [arena,cap,floor] of [['lily-pool',4,1],['mushroom-grotto',6,2],['tool-shed',10,4],['old-oak',15,6],['beacon-sound',15,8]]){
  const low=await plan('--arena='+arena),high=await plan('--arena='+arena,'--level=15','--evolved');
  assert.deepEqual([low.level,low.rivalLevel,low.starterEvolutions],[1,floor,0]);
  assert.deepEqual([high.arena,high.arenaCap,high.requestedLevel,high.level,high.rivalLevel],[arena,cap,15,cap,cap]);
  assert.ok(high.evolved&&high.starterEvolutions>0);
  assert.equal(low.seed,73129);
  assert.equal(high.seed,low.seed);
  assert.equal(high.difficulty,cap===4?'easy':'standard');
 }
});

test('an override only changes training, never the draw seed or Frost recipe',async()=>{
 const args=['--focus=frost','--seed-offset=97','--reply-energy','--arena=beacon-sound','--level=7'];
 const plain=await plan(...args),evolved=await plan(...args,'--evolved');
 assert.deepEqual([plain.deck,plain.level,plain.rivalLevel,plain.seed],['assault_frost_hail',7,8,73129+97+60*197]);
 assert.equal(plain.starterEvolutions,0);
 assert.ok(evolved.starterEvolutions>0);
 assert.deepEqual({...evolved,evolved:false,starterEvolutions:0},plain);
});

test('unrecognized arenas and out-of-range or fractional levels are rejected',async()=>{
 for(const arg of ['--arena=constructor','--level=0','--level=16','--level=3.5']){
  await assert.rejects(plan(arg),new RegExp(arg.split('=')[0]));
 }
});
