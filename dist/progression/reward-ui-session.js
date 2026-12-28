// Private opt-in presentation bridge: no local collection or match mutation.
// A caller MUST provide authenticated server reads and ID-only commands.
// Nothing automatically installs this into the ordinary device-local cabinet.
import {validateCollection,viewItem} from './collection.js';
import {copy,requireRule as need,safeKey} from './catalog.js';
import {readArenaView} from './arena-route-view.js';
import {normalizeChestInventory} from '../chest-ui.js';
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const noSecrets=value=>{
 if(!value||typeof value!=='object')return true;
 return Object.entries(value).every(([k,v])=>!['sealedDrops','serverSnapshot','authorizationId','rngByTeam','matchJournal','sessionToken'].includes(k)&&noSecrets(v));
};
const unavailable=()=>{throw Error('This authoritative mutation is not enabled for this private reward session.');};
export async function openRewardUI({owner,content,catalog,read,command,onCampaign=()=>{},onChange=()=>{}}={}){
 need(typeof owner==='string'&&owner.length>0&&content&&catalog&&typeof read==='function'&&typeof command==='function','Authenticated reward session required');
 let latest=null,epoch=0;
 const accept=data=>{
  need(data?.owner===owner&&noSecrets(data),'Reward snapshot belongs to a different account or contains private server data');
  const {profile,inventory,campaign,arena}=data;validateCollection(profile,catalog);
  const inv=normalizeChestInventory(inventory),r=inventory?.research;
  need(inv.revision===profile.revision&&r&&r.tracked===profile.tracked&&r.points===profile.stamps&&r.goal===catalog.rules.stampCost,'Inconsistent authority snapshot');
  need(inv.chests.every(c=>c.status==='opened'||!Object.hasOwn(c,'reveal')&&!Object.hasOwn(c,'openedAt')),'Unopened reward leaked');
  if(latest&&profile.revision<latest.profile.revision)return false;
  const av=readArenaView(arena);
  latest=copy({profile,inventory,campaign,arena:{...av,pendingUnlock:av.pendingUnlock?{...av.pendingUnlock,eligible:true}:null}});return true;
 };
 async function refresh(){
  const tag=++epoch,data=await read();
  // Always validate ownership/secret contract, even on delayed reads.
  const before=latest?.profile.revision;accept(data);
  if(latest?.profile.revision!==before&&tag<=epoch)onChange(copy(latest.profile));
  return copy(latest.profile);
 }
 async function execute(payload){
  const result=await command(copy(payload));
  need(result&&nat(result.revision)&&noSecrets(result),'Invalid reward authority response');
  await refresh();
  need(latest.profile.revision>=result.revision,'Reward settlement is not yet reflected in the authoritative profile. Refresh.');
  return copy(result);
 }
 const api={
  scope:'acct:'+owner,content,catalog,
  snapshot:()=>copy(latest.profile),view:id=>Object.hasOwn(catalog.byId,id)?viewItem(catalog,latest.profile,id):null,
  refresh,campaign:()=>copy(latest.campaign),researchSnapshot:()=>copy(latest.inventory.research),
  getArenaView:()=>copy(latest.arena),toCampaign:onCampaign,
  async getChests(){await refresh();return copy(latest.inventory);},
  async openChest(id){need(safeKey(id),'Invalid chest ID');const r=await execute({op:'open',chestId:id});need(r.chest?.id===id&&r.receipt?.chestId===id&&r.chest.status==='opened','Chest receipt mismatch');return r;},
  async track(id){need(id===null||safeKey(id)&&['crew','spell'].includes(catalog.byId[id]?.kind),'Only crew and action cards can be researched');return execute({op:'track',crewId:id});},
  async recoverMatch(id){need(safeKey(id),'Invalid canonical match ID');const r=await execute({op:'settle',matchId:id});need(r.receipt?.matchId===id,'Match settlement mismatch');return r;},
  upgrade:unavailable,evolve:unavailable,claim:unavailable
 };
 await refresh();
 return Object.freeze(api);
}
