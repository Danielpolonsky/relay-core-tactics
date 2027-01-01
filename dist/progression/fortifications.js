// Family-only additions. Leave the original design rows and Heist catalog intact.
// Like the original construction cards, hull grows by one at levels 2, 6 and 11.
// Never scale a pulse, a target count, range, energy or a deployment limit.
import {compileCatalog,has,requireRule as need} from './catalog.js';
import {castReaction} from './signature-growth.js';
import {getRarity} from '../rarity.js';

const hull={
 3:[3,4,4,4,4,5,5,5,5,5,6,6,6,6,6],
 4:[4,5,5,5,5,6,6,6,6,6,7,7,7,7,7],
 5:[5,6,6,6,6,7,7,7,7,7,8,8,8,8,8]
};
// Faction, printed hull, then paired choices in milestone order. All adjacency
// is measured from the crew member who paid for the construction order.
const plans={
 signal_press:   ['robots',3,   'guard cover','rescue clear','aid flank'],
 fang_bloom:     ['aliens',4,   'seed cover','flank clear','guard mend'],
 tendril_pit:    ['aliens',3,   'seed guard','mend clear','flank aid'],
 shell_nursery:  ['aliens',4,   'guard mend','rescue cover','aid seed'],
 nut_granary:    ['squirrels',3,'clear cover','guard mend','rescue aid'],
 quill_ballista: ['squirrels',3,'flank guard','cover clear','mend aid'],
 briar_fence:    ['squirrels',4,'cover mend','flank clear','guard aid'],
 rime_spire:     ['frost',3,    'frost guard','mend clear','flank aid'],
 shard_mortar:   ['frost',4,    'flank cover','frost mend','guard aid'],
 hearth_lodge:   ['frost',4,    'clear mend','guard cover','rescue aid'],
 snow_bastion:   ['frost',5,    'guard cover','aid clear','frost mend'],
 weather_station:['frost',3,    'clear guard','rescue mend','aid frost']
};
const builders={weld_station:'solder',brood_lantern:'brood',field_kitchen:'hazel',ice_cairn:'cairn',hail_bell:'whiteout'};
const milestones=[['First Evolution',4],['Second Evolution',8],['Mastery',15]];

function construction(card,b){
 const {id,faction}=card,[expected,hp,...pairs]=plans[b.id];
 need(id==='build_'+b.id&&card.kind==='common'&&!card.legacy&&card.actor==='anyFriendly'&&
  card.effect.handler==='build'&&card.effect.buildingId===b.id&&faction===expected&&faction===b.faction&&
  !b.builderId&&hp===b.maxHealth&&getRarity('card',id)===getRarity('building',b.id),'Invalid construction order '+id);
 return {id,kind:'spell',faction,rarity:getRarity('card',id),fort:true,
  grows:[{path:'building.maxHealth',label:'Constructed '+b.name+' health',values:hull[hp]}],
  milestones:milestones.map(([name,level],i)=>{
   const key=id+'.'+(i+1);
   const choices=pairs[i].split(' ').map((code,j)=>{
    const {name,benefit,params}=castReaction(code);
    return {id:key+(j?'.b':'.a'),name,summary:'After building, '+benefit+'. Once per turn per builder.',
     hook:'battle.reaction',params,requires:[]};
   });
   return {id:key,name,level,choices};
  })};
}

export function fortRows(content,rules){
 const buildings=content.buildings.filter(b=>b.fort===true),cards=content.cards.filter(d=>d.fort===true);
 if(!buildings.length&&!cards.length)return {};
 need(cards.length===12&&buildings.length===17&&rules.maxLevel===15,'Incomplete family construction roster');
 const rows=[];
 for(const b of buildings){
  const rarity=getRarity('building',b.id);
  need(b.isBuilding&&rarity&&has(plans,b.id)!==has(builders,b.id),'Unknown fortification '+b.id);
  const ref={id:b.id,kind:'building',faction:b.faction,rarity,collectible:false,milestones:[],grows:[]};
  if(has(plans,b.id)){
   const card=cards.find(d=>d.effect?.buildingId===b.id);
   need(card,'Missing construction order for '+b.id);
   rows.push(construction(card,b));
   ref.constructionId=card.id;
  }else{
   const u=content.characters.find(u=>u.id===b.builderId);
   need(b.builderId===builders[b.id]&&u?.active&&u.faction===b.faction,'Invalid builder for '+b.id);
   ref.builderId=b.builderId;
  }
  rows.push(ref);
 }
 return compileCatalog({content:{characters:[],cards,buildings},rows,rules,full:true,allowedHooks:new Set(['battle.reaction'])}).byId;
}
