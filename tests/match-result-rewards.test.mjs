import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountChestUI} from '../dist/chest-ui.js';
import {chestPicture} from '../dist/ferry/progression.js';

const source=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
function part(from,to){
 const a=source.indexOf(from),b=source.indexOf(to,a+from.length);
 assert.ok(a>=0&&b>a,from);
 return source.slice(a,b);
}
const noop=()=>{};
// Exercise the actual app handlers without booting the board or using a network.
function sheet(overrides={}){
 const buttons={},calls=[],ctx={
  state:{winner:'S',globalTurn:8},CH:{mechanarch:{name:'Mechanarch'}},
  E:{general:()=>({characterId:'mechanarch'}),other:()=> 'N'},
  harborMark:noop,insignia:noop,Field:{crewPortrait:noop},chestPicture,
  $:id=>buttons[id]??={isConnected:true},modal:html=>{ctx.html=html;},
  countBattle:(board,id)=>{ctx.counted=id},campaignRun:'run',
  archiveMatch:noop,clearSettledConnectionWarning:noop,closeModal:noop,toast:noop,
  canonicalActive:true,canonicalReleaseBusy:false,presentedReceipt:null,
  canonicalLabel:()=> 'Ranked',earlyDeckSuggestion:noop,showPendingSettlement:()=>calls.push('pending'),
  showChests:(view,id,options)=>calls.push([view,id,options.openNow]),
  finishCanonicalResult:()=>calls.push('leave'),audio:{result:won=>calls.push(won)},
  storyHTML:noop,healthHTML:noop,resultPicture:noop,outcomeReason:noop,esc:String,plural:String,
  location:{replace:url=>calls.push(url)},...overrides
 };
 const api=new Function(...Object.keys(ctx),[
  part('const resultSheet=','function resultPicture('),
  part('async function closeCanonicalView(','function earlyDeckSuggestion('),
  part('function receiptHTML(','async function settleCollectionResult('),
  'return {canonicalResult,campaignResult,closeCanonicalView};'
 ].join('\n'))(...Object.values(ctx));
 return {...api,ctx,buttons,calls,click:id=>buttons[id].onclick({currentTarget:buttons[id]})};
}
const chest={id:'chest:one',name:'Circuit Chest',status:'unopened',faction:'robots'};
const receipt={chestId:chest.id,ranked:{change:30,trophiesAfter:80},generalXP:{generalId:'mechanarch',xpGranted:12},credit:{gold:40}};
const signed=(status='unopened')=>({room:{phase:'ended',kind:'ranked',you:'S'},reward:{receipt,chest:{...chest,status}}});

test('settled account result shows the receipt first and Later leaves the chest sealed',async()=>{
 const s=sheet({canonicalView:signed()});
 await s.canonicalResult();
 assert.match(s.ctx.html,/\+30.*80 total.*\+12.*General XP.*Mechanarch.*\+40.*Gold.*Chest earned.*Circuit Chest/s);
 assert.match(s.ctx.html,/Open chest.*Later.*View final board/);
 assert.deepEqual(s.calls,[]);
 s.click('#online-home');
 assert.deepEqual(s.calls,['leave']);
});

test('pending settlement hides income and actions, opened results request a read-only recap',async()=>{
 const pending=sheet({canonicalView:{...signed(),rewardPending:true}});
 await pending.canonicalResult();
 assert.deepEqual(pending.calls,['pending']);
 assert.equal(pending.ctx.html,undefined);
 for(const status of ['unopened','opened']){
  const s=sheet({canonicalView:signed(status)});
  await s.canonicalResult();
  if(status==='opened')assert.match(s.ctx.html,/Chest opened.*View rewards.*Back to menu/s);
  s.click('#online-chest');
  assert.deepEqual(s.calls,[['victory',chest.id,status==='unopened']]);
 }
});

test('Later disables Open chest until a failed release returns the controls',async()=>{
 const leave=Promise.withResolvers();
 const s=sheet({canonicalView:signed(),canonicalTransport:()=>({leave:()=>leave.promise}),
  document:{querySelectorAll:selectors=>selectors.split(',').map(id=>s.buttons[id]).filter(Boolean)}});
 await s.canonicalResult();
 const released=s.closeCanonicalView({leave:true});
 assert.equal(s.buttons['#online-chest'].disabled,true);
 leave.reject(Error('Offline'));
 assert.equal(await released,false);
 assert.equal(s.buttons['#online-chest'].disabled,false);
});

// Minimal host for the chest adapter's inventory, open and recovery transitions.
function mount(api){
 const root={dataset:{},style:{setProperty:noop},getBoundingClientRect:()=>({width:390,height:844}),
  focus:noop,remove:noop,setAttribute:noop,addEventListener:noop,contains:()=>false,querySelector:()=>null};
 const host={classList:{add:noop,remove:noop},replaceChildren:noop,
  ownerDocument:{querySelector:()=>true,createElement:()=>root}};
 const dispose=mountChestUI(host,api,{initialView:'victory',chestId:chest.id,openNow:true,motion:false});
 return {root,dispose};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('one tap opens only the earned chest, and a refreshed opened chest never opens twice',async()=>{
 let current=chest;
 const calls=[],api={getChests:async()=>({chests:[{...chest,id:'other'},current]}),openChest:async id=>{
  calls.push(id);current={...current,status:'opened',reveal:{chestId:id,cards:[]}};
  throw Error('Response lost after save');
 }};
 const first=mount(api);
 await flush();
 assert.equal(first.root.dataset.chestView,'reveal');
 first.dispose();
 const reload=mount(api);
 await flush();
 assert.equal(reload.root.dataset.chestView,'recap');
 reload.dispose();
 assert.deepEqual(calls,[chest.id]);
});

test('a missing chest or a dismissed inventory cannot open another reward',async()=>{
 const calls=[],api={getChests:async()=>({chests:[{...chest,id:'other'}]}),openChest:id=>calls.push(id)};
 const missing=mount(api);
 await flush();
 assert.equal(missing.root.dataset.chestView,'gallery');
 missing.dispose();
 mount({...api,getChests:async()=>({chests:[chest]})}).dispose();
 await flush();
 assert.deepEqual(calls,[]);
});

function guest({winner='S',firstClear=true,revision=12,receipts={run:'solo'},unlockedFaction=null}={}){
 const snapshot=(revision,gold,xp)=>({revision,gold,generals:{mechanarch:{xp}},receipts});
 const s=sheet({state:{winner,globalTurn:6},campaignBefore:snapshot(10,100,20),
  campaignOutcome:{won:winner==='S',runId:'run',opponentId:'rival',firstClear,unlockedFaction},
  campaignCabinet:{snapshot:()=>snapshot(revision,140,32),campaign:()=>({tracks:[]}),
   startCampaign:async id=>s.calls.push(id)}});
 s.campaignResult();
 return s;
}
test('guest Campaign displays only the first clear tied to its own save and routes an unlock',()=>{
 const s=guest({unlockedFaction:'squirrels'});
 assert.equal(s.ctx.counted,'campaign:run');
 assert.match(s.ctx.html,/\+12.*General XP.*\+40.*Gold.*View faction unlock/s);
 s.click('#campaign-continue');
 assert.deepEqual(s.calls,[true,'./campaign/#unlock:squirrels']);
 for(const args of [{firstClear:false},{revision:13},{receipts:{other:'solo'}}]){
  const other=guest(args);
  assert.doesNotMatch(other.ctx.html,/rs-earned|rs-chest/);
  other.click('#campaign-continue');
  assert.deepEqual(other.calls,[true,'./campaign/#campaign']);
 }
});
test('guest losses and draws can retry the same opponent, with no defeat sound on a draw',async()=>{
 for(const winner of ['N',null]){
  const s=guest({winner,firstClear:false});
  assert.match(s.ctx.html,/Try again.*Back to Campaign/);
  assert.doesNotMatch(s.ctx.html,/rs-earned|rs-chest/);
  await s.click('#campaign-retry');
  assert.deepEqual(s.calls,winner===null?['rival']:[false,'rival']);
  assert.equal(s.ctx.location.href,'./?campaign=battle');
 }
});
