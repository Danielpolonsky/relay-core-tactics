// IDB read-write transactions are serialized across tabs. Never clear old storage or swallow failed writes.
// Account sync and ranked authority must stay on their own server path, never from this device database.
import {validateCollection,newCollection,applyCommand,viewItem,settleArena,settleSolo} from './collection.js';
import {requireRule as need,copy,safeKey} from './catalog.js';
export function openCollectionDB(factory=globalThis.indexedDB){
 need(factory,'Device collection storage is unavailable');
 return new Promise((resolve,reject)=>{const r=factory.open('relay-card-collection',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('profiles'))r.result.createObjectStore('profiles');};
  r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('A previous Relay tab is holding the collection database open.'));
  r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve({close:()=>db.close(),
    transact:(key,fn)=>new Promise((ok,bad)=>{let result,cause;const tx=db.transaction('profiles','readwrite'),st=tx.objectStore('profiles'),get=st.get(key);
      get.onsuccess=()=>{try{const before=get.result;result=fn(before);if(result!==before)st.put(result,key);}catch(e){cause=e;tx.abort();}};
      tx.oncomplete=()=>ok(result);tx.onabort=()=>bad(cause||tx.error||Error('Collection write aborted'));tx.onerror=()=>{};})});};
 });
}
export async function openProgression({catalog,storage,owner='guest',starters=[],initialize=s=>s,extension=null}){
 need(safeKey(owner),'Invalid collection namespace');const db=storage||await openCollectionDB(),key='v1:'+owner;
 const normalize=raw=>{const firstOpen=raw===undefined;let s=firstOpen?newCollection(catalog,{starters}):validateCollection(raw,catalog);
  // Preserve an earned spell bundle and its receipt; only retire the old noncrew pin.
  if(s.tracked&&catalog.byId[s.tracked]?.kind!=='crew')s={...s,tracked:null,revision:s.revision+1};return initialize(s,{firstOpen});};
 let current=await db.transact(key,normalize);
 const save=async fn=>{const s=await db.transact(key,raw=>fn(normalize(raw)));if(s.revision>=current.revision)current=s;return copy(s);};
 const extra=extension?.({save,snapshot:()=>copy(current)})||{};
 return {...extra,view:id=>viewItem(catalog,current,id),rewardChoices:()=>copy(Object.values(current.pending)),snapshot:()=>copy(current),
  refresh:()=>save(s=>s),dispatch:action=>save(s=>applyCommand(catalog,s,action)),
  settle:outcome=>save(s=>settleArena(catalog,s,outcome)),settleSolo:outcome=>save(s=>settleSolo(catalog,s,outcome)),close:()=>{extra.closeCampaign?.();db.close?.();}};
}
