// Preserve designer IDs for continuity/diffing; resolve explicitly implemented intents with a manual mapping.
// Never register a 'bespoke.*' string just because it occurs in an asset.
import {CHOICE_BINDINGS} from './implemented.js';
import {getRarity} from '../rarity.js';
export function normalizeDesign(doc,content,overrides=CHOICE_BINDINGS,{gates=[],patches=[]}={}){
 const depends=new Map(gates.map(g=>[g.choiceId,g])),edits=new Map(patches.map(p=>[p.id,p]));
 if(!['relay.progression-design/3','relay.progression-design/3.1','relay.progression.design/v3.2'].includes(doc?.schema)||!Array.isArray(doc.rows)||!Array.isArray(doc.structures))throw Error('Unrecognized progression design document');
 const rows=doc.rows.map(r=>({id:r.id,kind:r.kind,ownerId:r.ownerId||null,faction:r.faction,rarity:r.rarity,grows:r.grows.map(g=>({path:g.path,label:g.label,values:g.values})),milestones:r.milestones.map(m=>({...m,choices:m.choices.map(ch=>{
 const spec=overrides[ch.id],fix=edits.get(ch.id),link=depends.get(ch.id);if(link&&(link.ownId!==r.id||link.ownLevel!==m.level))throw Error('Mismatched companion threshold: '+ch.id);return {id:ch.id,name:spec?.name||fix?.name||ch.name,summary:spec?.summary||fix?.summary||ch.summary,hook:spec?.hook||ch.hook,params:spec?.params||ch.params||{},requires:link?.requires||ch.requires||[],linkReason:link?.reason||ch.linkReason||null};})}))}));
 const structures=new Map(content.buildings.map(b=>[b.id,b]));for(const sd of doc.structures){const b=structures.get(sd.id),s=content.cards.find(x=>x.id===sd.cardId);
 if(!b||s?.effect?.buildingId!==sd.id)throw Error('Orphan source building '+sd.id);
 rows.push({id:sd.id,kind:'building',faction:b.faction,rarity:getRarity('unit',sd.id),collectible:false,constructionId:sd.cardId,milestones:[],grows:[]});}
 return rows;
}
