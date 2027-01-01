import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../dist/engine.js';
import {checkSavedBattle} from '../dist/portable-replay.js';
import content from '../dist/content.json' with {type:'json'};

const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
function part(from,to){
 const i=app.indexOf(from),j=app.indexOf(to,i+from.length);
 assert(i>=0&&j>i,from);
 return app.slice(i,j);
}

// Exercise the actual readers, startup failure path, resume and pagehide writer.
// Dynamic imports are inert here. A rejected account request cannot open a collection.
const tab=new Function('E','checkSavedBattle','localStorage',`
 const account={signedIn:false,isCurrent:()=>true,acceptProfile:()=>true,session:{},
  request:async()=>{throw Error('offline')}};
 let collectionUI=null,collectionError=null,savedDecks=[],selectedDecks={},custom=null;
 let state=E.createMatch({objective:'assault'}),initial,log,lastUndo=null,restored=false,setupObjective,pagehide;
 let message="",left=false,hidden=false;const controls={},modal=m=>message=m;
 const noop=()=>{},$=k=>controls[k]??={},toast=noop,drawTiles=noop,clearSelection=noop,render=noop,closeModal=()=>{hidden=false},handover=()=>{hidden=true};
 const standalonePractice=false,trialRequested=false,authAccount=account;
 const starterTrial=null,campaignRun=null,onlineEnabled=false,scene=null,replay=null,tutorial=null;
 const arena={saveMatch:()=>false},document={hidden:true,addEventListener:noop};
 const window={addEventListener:(event,fn)=>{if(event==='pagehide')pagehide=fn}};
 ${part("const SAVE='relay.match.v7'",'\n')}
 ${part('const fixedStatOnly=', '\n')}
 ${part('const scopedKey=', 'let campaignCabinet=')}
 ${part('let practiceKey=SAVE','const arena=createArena(')}
 ${part('const localSaveProblems=', 'const hexPts=')}
 ${part('function resumeMatch()', 'function confirmBattle()')}
 ${part("window.addEventListener('pagehide',save)",'\n')}
 return {
  async offline(){
   account.signedIn=true;
   ${part('try{if(!trialRequested&&!standalonePractice&&account.signedIn)','if(collectionUI){const reconcile=')
    .replace(/import\('[^']+'\)/g,'({})')}
   return collectionError;
  },
  bind(name='fiction',verified=name){
   account.signedIn=true;account.name=name;collectionUI={scope:'acct:'+name};
   scopeCollectionLocal({username:verified,decks:[],activeDeck:{}});
  },
  get saved(){return savedGame},get key(){return practiceKey},
  leave(){leaveAfterSave(()=>{left=true});return message},
  retry(){controls['#retry-save'].onclick();return left},
  resume:resumeMatch,pagehide,get handHidden(){return hidden},
  start(board){initial=state=board;log=[];restored=true},
  move(){state=E.apply(state,{type:'end'})}
 };
`).bind(null,E,checkSavedBattle);

const guest='relay.match.v7',slot=guest+':acct:fiction',other=guest+':acct:second';
function board(objective='assault',opts={}){
 const initial=E.createMatch({objective,mode:'solo',seed:155,...opts});
 return {version:1,state:E.apply(initial,{type:'end'}),initial,log:[]};
}
E.configureClient(content);
const heist=JSON.stringify(board('heist')),assault=JSON.stringify(board());
function store(){
 const data=new Map([[guest,heist],[slot,assault]]),reads=[],writes=[];
 return {data,reads,writes,getItem(k){
  reads.push(k);if(k===this.denied)throw Error('blocked');
  return data.get(k)??null;
 },setItem(k,v){writes.push(k);data.set(k,v)}};
}

test('offline startup and failed verification never read an account slot, verified rebind restores it',async()=>{
 const s=store(),t=tab(s);
 assert.equal(t.saved.state.objective,'heist');
 assert.equal(await t.offline(),'offline');
 assert.equal(t.saved,null);
 t.resume();t.pagehide();
 assert.throws(()=>t.bind('fiction','other'),/Account changed/);
 assert(!s.reads.includes(slot));assert.equal(t.saved,null);
 t.bind();assert.equal(t.key,slot);assert.deepEqual(t.saved,JSON.parse(assault));
 t.resume();t.pagehide();
 assert.equal(s.data.get(slot),assault);assert.equal(s.data.get(guest),heist);
});

test('a damaged or foreign slot never offers a prior board or becomes writable',()=>{
 const bad=[
  '', 'null', '{"version":', {version:0},{version:2},{initial:null},{log:{}},
  {state:{...board().state,contentHash:'unknown'}},
  {initial:{...board().initial,contentHash:'unknown'}},
  {initial:{...board().initial,familyVersion:2}},
  {state:{...board().state,familyVersion:2}},
  {state:{...board().state,players:{...board().state.players,S:{...board().state.players.S,faction:'neutral'}}}},
  {initial:{...board().initial,cabinetOwner:'acct:other'}},
  {state:{...board().state,cabinetOwner:'acct:other'}},
  {state:{...board().state,players:{}}},{initial:{...board().initial,players:{}}}
 ];
 for(const target of [guest,slot])for(const fault of bad){
  const s=store(),bytes=typeof fault==='string'?fault:JSON.stringify({...board(),...fault});
  s.data.set(target,bytes);
  const t=tab(s);
  if(target===slot)t.bind();
  assert.equal(t.key,target);assert.equal(t.saved,null);
  t.resume();t.pagehide();t.start(board().initial);
  assert.equal(t.pagehide()?.status,'Not saved');
  assert(!s.writes.includes(target));assert.equal(s.data.get(target),bytes);
  assert.equal(s.data.get(target===slot?guest:slot),target===slot?heist:assault);
 }
});

test('a denied read stays protected after access returns, while a missing slot accepts a fresh match',()=>{
 const s=store();s.data.delete(slot);s.denied=slot;
 const t=tab(s);t.bind();s.denied=null;
 assert.equal(t.saved,null);t.start(board().initial);assert.equal(t.pagehide()?.status,'Not saved');
 assert(!s.data.has(slot));
 t.bind();assert.equal(t.saved,null);t.pagehide();assert(!s.data.has(slot));
 t.start(board().initial);assert(!t.pagehide());assert.equal(s.data.get(guest),heist);
 assert.equal(JSON.parse(s.data.get(slot)).state.objective,'assault');
});

test('rebinding disarms a live board even with corrupt custom data, stale siblings cannot overwrite',()=>{
 const s=store(),t=tab(s);
 s.data.set('relay.crew.v1:acct:fiction','{');
 t.resume();t.bind();t.pagehide();
 assert.equal(s.data.get(slot),assault);assert.deepEqual(t.saved,JSON.parse(assault));
 const sibling=tab(s);sibling.bind();sibling.resume();
 t.resume();t.move();assert(!t.pagehide());
 const moved=s.data.get(slot);assert.notEqual(moved,assault);
 assert.equal(sibling.pagehide()?.status,'Save changed');assert.equal(s.data.get(slot),moved);
 s.data.set(other,'{');t.bind('second');assert.equal(t.saved,null);t.pagehide();
 assert.equal(s.data.get(other),'{');assert.equal(s.data.get(guest),heist);
});

test('original three-map classic boards and current boards continue in both slots',()=>{
 const original={...content,maps:content.maps.filter(m=>['atrium','depot','crosscut'].includes(m.id))};
 E.configureClient(original);
 const legacy=original.maps.map(({id})=>board('heist',{mapId:id,deploymentMode:'classic'}));
 E.configureClient(content);assert.notEqual(legacy[0].state.contentHash,E.CONTENT_HASH);
 for(const target of [guest,slot])for(const b of [...legacy,board(),board('heist',{mode:'local'})]){
  const s=store(),bytes=JSON.stringify(b);s.data.set(target,bytes);
  const t=tab(s);if(target===slot)t.bind();
  assert.deepEqual(t.saved,JSON.parse(bytes));t.resume();assert(!t.pagehide());
  assert.equal(t.handHidden,b.state.mode==='local');
  assert.equal(s.data.get(target),bytes);
  t.move();assert(!t.pagehide());
  assert.deepEqual(JSON.parse(s.data.get(target)).state,E.apply(JSON.parse(bytes).state,{type:'end'}));
  assert.equal(s.data.get(target===slot?guest:slot),target===slot?heist:assault);
 }
});

test('a fresh practice needs explicit consent to save separately and resume beside unreadable bytes',()=>{
 for(const target of [guest,slot]){
  const s=store(),original='{',alternate='relay.recovery.'+target;
  const open=()=>{const t=tab(s);if(target===slot)t.bind();return t};
  s.data.set(target,original);
  const a=open(),stale=open();
  for(const t of [a,stale]){
   t.start(board().initial);
   assert.match(t.leave(),/Save separately/);
   assert.equal(s.data.has(alternate),false);
  }
  assert.equal(a.retry(),true);
  const bytes=s.data.get(alternate);
  assert.equal(s.data.get(target),original);
  assert.equal(open().saved.state.globalTurn,1);
  stale.move();
  assert.equal(stale.retry(),false);
  assert.equal(s.data.get(alternate),bytes);
  const b=open();b.resume();b.move();b.pagehide();
  assert.equal(open().saved.state.globalTurn,2);
  assert.equal(s.data.get(target),original);
 }
});
test('save separately refuses a changed primary or unreadable recovery copy',()=>{
 const s=store();s.data.set(guest,'{');
 const a=tab(s);a.start(board().initial);assert.match(a.leave(),/Save separately/);
 s.data.set(guest,heist);assert.equal(a.retry(),false);assert.equal(s.writes.length,0);
 s.data.set(guest,'{');s.data.set('relay.recovery.'+guest,'{');
 const b=tab(s);b.start(board().initial);assert.doesNotMatch(b.leave(),/Save separately/);
 assert.equal(b.retry(),false);assert.equal(s.writes.length,0);
});
