import {displayCatalog} from '../progression/battle-ui.js';
import {Account} from '../account.js';
import * as engine from '../engine.js';
import {compileStagingCatalog} from '../progression/release.js';
import {createCabinet} from '../progression/client.js';
import {getRarity} from '../rarity.js';
let open;
export function openCampaignSession(){return open??=openData().catch(e=>{open=null;throw e;});}
async function openData(){
 const [rawContent,data]=await Promise.all(['../content.json','./catalog.private.json'].map(async name=>{const r=await fetch(new URL(name,import.meta.url));if(!r.ok)throw Error('Private Campaign resources are unavailable.');return r.json();}));
 const content=engine.configureClient(rawContent);displayCatalog(data);const {rows,rules,acceptedChoices}=data;
 const rarities=Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)])),catalog=compileStagingCatalog({rows,content,rules,rarities,acceptedChoices});
 const account=new Account(),scopeAtOpen=account.session?.token;let accountScope='guest',legacyDeckSnapshot=null,verifiedAccountProfile=null;
 if(account.signedIn){const {data:p}=await account.request();if(!p.username||!Array.isArray(p.decks))throw Error('Verify your existing Relay account before opening its local Campaign.');accountScope='acct:'+p.username.toLowerCase();legacyDeckSnapshot={owner:accountScope,decks:p.decks,activeDeck:p.activeDeck||{}};verifiedAccountProfile=p;}
 // The unscoped legacy deck key can belong to a prior signed-in account. Do not import it into a guest.
 const cabinet=await createCabinet({engine,content,stagingCatalog:catalog,accountScope,verifiedAccountProfile});
 let stale=false;
 const check=()=>{if(stale||account.read()?.token!==scopeAtOpen){stale=true;throw Error('Relay account changed. Reopen Campaign to use the current collection.');}};
 // A storage event may have fired before the listener was installed.
 try{check();}catch(error){cabinet.close();throw error;}
 const guarded=new Proxy(cabinet,{get:(obj,k)=>typeof obj[k]==='function'&&k!=='close'?((...args)=>{check();return obj[k](...args);}):obj[k]});
 window.addEventListener('storage',e=>{if(e.key==='relay.account.v1'&&account.read()?.token!==scopeAtOpen){stale=true;cabinet.close();location.replace(new URL('./',import.meta.url));}});
 return {cabinet:guarded,content,catalog,engine,accountScope,verifiedDeckSnapshot:legacyDeckSnapshot};
}
