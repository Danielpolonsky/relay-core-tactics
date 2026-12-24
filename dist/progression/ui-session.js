// Device-local trained play only. Account deck synchronization is not collection
// synchronization, and ranked play cannot be enabled by writing browser storage.
import {openCampaignSession} from '../campaign/session.js';
import {composeMatch} from './match.js';
let session;
export function openCollectionUI(){return session??=openCampaignSession().then(({content,catalog,cabinet,engine,accountScope,verifiedDeckSnapshot})=>{
 const listeners=new Set();
 const changed=async txn=>{const before=cabinet.snapshot().revision,result=await txn;if(result?.revision!==before)for(const cb of listeners){try{cb(result);}catch{}}return result;};
 const api={subscribe:cb=>{listeners.add(cb);return ()=>listeners.delete(cb);},content,catalog,engine,scope:accountScope,verifiedDeckSnapshot,
  view:id=>catalog.byId[id]?cabinet.view(id):null,snapshot:()=>cabinet.snapshot(),campaign:()=>cabinet.campaign(),refresh:()=>changed(cabinet.refresh()),
  upgrade:(id,wildcards=0)=>changed(cabinet.dispatch({type:'upgrade',id,wildcards})),
  evolve:(id,evolutionId)=>changed(cabinet.dispatch({type:'evolve',id,evolutionId})),
  track:id=>changed(cabinet.dispatch({type:'track',id})),claim:(grantId,choiceId)=>changed(cabinet.dispatch({type:'claim',grantId,choiceId})),
  rewardChoices:()=>cabinet.rewardChoices(),toCampaign:(view='')=>{location.href=new URL('../campaign/'+(view?'#'+view:''),import.meta.url)},
  policy:()=>cabinet.ownershipPolicy(),
  newBattle(options){
   const d=structuredClone(options.south);engine.validateDeck(d);if(!api.policy().canPlay(d,{practice:false}))throw Error('This deck contains cards you have not unlocked.');
   // An exact legacy reference remains playable as explicitly fixed-stat practice,
   // but only a genuinely owned collection receives the reward-bearing run.
   if([...d.characters,...d.commonCards].some(id=>!cabinet.snapshot().items[id]))throw Error('This deck is available in fixed-stat practice. Unlock its cards to earn collection rewards.');
   const runId='solo:'+globalThis.crypto.randomUUID();
   const state=cabinet.createTrainingMatch({...options,south:d},{train:true,runId});state.cabinetOwner=accountScope;return state;
  },
  async finish(initial,state){if(initial.cabinetOwner!==accountScope)throw Error('Match belongs to a different collection.');if(!initial?.cabinetRun||state.phase!=='ended')return null;return changed(cabinet.finish({initial,log:state.history}));},
  practice(options,{useCollection=false}={}){
   if(!useCollection)return engine.createMatch(options);
   if(options.mode!=='local')throw Error('Collection toggles are only available in authenticated play or this device’s pass-and-play');
   const south=engine.completeDeck(options.south),north=engine.completeDeck(options.north);
   if(!api.policy().canPlay(south)||!api.policy().canPlay(north))throw Error('Both local crews must be unlocked.');
   const p=cabinet.snapshot(),withGeneral=d=>{if(options.objective==='assault')d.generalId=content.generals.find(x=>x.faction===engine.factionOf(d)).id;return d;};
   withGeneral(south);withGeneral(north);return engine.createMatch({...options,south,north,progression:composeMatch(catalog,{kind:'friend-collection',south,north,profiles:{S:p,N:p}})});
  }
 };return api;
}).catch(e=>{session=null;throw e;});}
