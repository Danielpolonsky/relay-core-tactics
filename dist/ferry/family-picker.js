// Deck editor rules for family crews and neutrals. Pure: no DOM, engine or storage.
// Content opts in per unit: `family` names its group, and a neutral unit has no
// faction (or faction 'neutral'). Without those fields the editor behaves as before.
export const NEUTRAL_LIMIT=2;
export const isNeutral=c=>!!c&&(!c.faction||String(c.faction).toLowerCase()==='neutral');
export const neutralCount=(ids,units)=>ids.filter(id=>isNeutral(units[id])).length;
// A neutral in the first slot must not decide the deck's faction.
export const deckFaction=(draft,units,fallback)=>draft.characters.map(id=>units[id]).find(c=>c&&!isNeutral(c))?.faction||draft.faction||fallback;
export function familyGroups(list){
 const groups=new Map();
 for(const c of list){const name=c.family||'';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(c);}
 return [...groups].map(([name,members])=>({name,members}));
}
// What tapping an unpicked unit does: fill an open slot, or replace one of `targets`.
export function pickPlan(ids,id,units,size){
 const capped=isNeutral(units[id])&&neutralCount(ids,units)>=NEUTRAL_LIMIT,full=ids.length>=size;
 if(!capped&&!full)return {type:'add'};
 const targets=capped?ids.filter(x=>isNeutral(units[x])):[...ids];
 return {type:'swap',targets,reason:capped?'Neutral limit '+NEUTRAL_LIMIT+'/'+NEUTRAL_LIMIT+'. Replace a neutral.':'Crew full. Replace one unit.'};
}
export const swapUnit=(ids,out,id)=>ids.map(x=>x===out?id:x);
export function signatureChange(before,after,units,cards){
 const sigs=ids=>ids.flatMap(id=>units[id]?.signatureCardIds||[]),a=sigs(before),b=sigs(after);
 const names=list=>list.map(id=>cards[id]?.name||id).join(', ');
 const lost=a.filter(id=>!b.includes(id)),gained=b.filter(id=>!a.includes(id));
 return [gained.length?'Adds '+names(gained)+'.':'',lost.length?'Removes '+names(lost)+'.':''].filter(Boolean).join(' ');
}
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
// Every reason the deck cannot be saved, most actionable first.
export function deckProblems(draft,{units,cards,size,slots,faction,owned=()=>true}){
 const out=[],ids=draft.characters,shared=draft.commonCards;
 if(ids.length<size)out.push('Pick '+plural(size-ids.length,'more unit'));
 if(ids.length>size)out.push('Remove '+plural(ids.length-size,'unit'));
 if(new Set(ids).size!==ids.length)out.push('Choose different crew units');
 if(ids.some(id=>!units[id]||units[id].legacy||units[id].active===false))out.push('Remove unavailable crew');
 if(shared.some(id=>!cards[id]||cards[id].legacy||cards[id].kind&&cards[id].kind!=='common'))out.push('Choose shared cards only');
 const extra=neutralCount(ids,units)-NEUTRAL_LIMIT;
 if(extra>0)out.push('Remove '+plural(extra,'neutral unit'));
 if(ids.some(id=>units[id]&&!isNeutral(units[id])&&units[id].faction!==faction))out.push('Use crew from one faction');
 if(shared.length>slots)out.push('Remove '+plural(shared.length-slots,'shared card'));
 if(shared.length<slots)out.push('Add '+plural(slots-shared.length,'shared card'));
 if(shared.some(id=>cards[id]&&!isNeutral(cards[id])&&cards[id].faction!==faction))out.push('Remove cards from another faction');
 if(shared.some(id=>shared.filter(x=>x===id).length>2))out.push('Keep at most 2 copies of a card');
 if([...ids,...shared].some(id=>!owned(id)))out.push('Remove locked units or cards');
 return out;
}
// Collection canBuild describes the active catalog. Heist still uses the
// original crew affiliations, including already earned reserve units.
export function canPick(policy,id,legacyCrew){
 if(legacyCrew&&policy?.owns)return policy.owns(id)&&policy.canUseFaction(legacyCrew.faction);
 return !!policy?.canBuild(id);
}
