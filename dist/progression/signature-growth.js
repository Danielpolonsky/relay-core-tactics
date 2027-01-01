// Each pair changes only what follows the printed signature. These are card
// reactions, so a common order played by the same crew never borrows a perk.
import {requireRule as need} from './catalog.js';
import {validateReaction} from './reactions.js';

const effects = {
 cover: ['Take Cover','self','shield','gain 1 Shield'],
 mend: ['Second Wind','self','heal','recover 1 health'],
 clear: ['Shake It Off','self','cleanse','clear your Mark, Root, Spores and cold'],
 guard: ['Covering Line','adjacentLowShieldAlly','shield','give 1 Shield to the adjacent crew ally with the least Shield'],
 aid: ['First Aid','adjacentWoundedAlly','heal','heal the adjacent crew ally missing the most health by 1'],
 rescue: ['Clear Passage','adjacentLowShieldAlly','cleanse','clear Mark, Root, Spores and cold from the adjacent crew ally with the least Shield below 3'],
 flank: ['Call the Target','adjacentEnemy','mark','Mark one adjacent enemy crew member'],
 seed: ['Spore Drift','adjacentEnemy','spore','give one adjacent enemy crew member 1 Spore'],
 frost: ['Cold Front','adjacentEnemy','chill','give one adjacent enemy crew member 1 Chill']
};

// A construction order uses the same one-shot reactions around its builder.
// The card supplies the trigger, so the building never repeats it on a pulse.
export function castReaction(code){
 const [name,target,action,benefit]=effects[code];
 const params={after:'cast',target,action,amount:1,limit:'ownerTurn'};
 validateReaction(params);
 return {name,benefit,params};
}

// Slot A at the second and final tiers trains with the owner. Group by the
// printed order's job, including exceptions within the same family. Avoid
// contact perks after Coil's mass push, and never stack Chill onto Sleet's 2.
const paths = [
 ['loom relay crossbar spark architect volt solder', 'guard cover', 'rescue clear', 'aid flank'],
 ['patch bastion mycel willow snowcap hazel aurora', 'guard mend', 'rescue cover', 'aid clear'],
 ['glint gantry gyre cuckoo eclipse nightcap molt', 'cover guard', 'flank clear', 'aid mend'],
 ['hook ram rook cleaver teasel filbert hickory bracken', 'flank guard', 'cover clear', 'mend aid'],
 ['coil ohm bramble carapace thorn', 'mend guard', 'rescue clear', 'aid cover'],
 ['brood oracle vesper puffball prism tick', 'seed cover', 'mend clear', 'flank guard'],
 ['cordyx nexus', 'flank cover', 'seed clear', 'guard mend'],
 ['gulper grafter barnacle leech lichen', 'guard mend', 'rescue clear', 'aid seed'],
 ['burrow waykeeper pip maple tuck zip dart wisp drift outrider skiff', 'clear cover', 'guard mend', 'rescue aid'],
 ['kingnut juniper oak nib tusk sentinel', 'guard mend', 'aid clear', 'rescue cover'],
 ['scout sumac fresnel flint scrapper maw lancet longcoil parallax', 'cover mend', 'flank clear', 'guard aid'],
 ['flurry hail hoarfang rimeguard', 'frost guard', 'mend clear', 'flank aid'],
 ['icicle sleet', 'flank cover', 'mend clear', 'guard aid'],
 ['glaze hush brume', 'guard clear', 'rescue cover', 'frost aid'],
 ['cairn breakwater permafrost auger tallow', 'cover guard', 'frost clear', 'aid mend'],
 ['sextant whiteout toll', 'guard cover', 'flank clear', 'frost aid']
];
const layouts = new Map();
for(const [members,...pairs] of paths){
 const layout=pairs.map(pair=>pair.split(' '));
 need(layout.length===3&&layout.every(p=>p.length===2)&&new Set(layout.flat()).size===6,'Invalid signature choices');
 for(const id of members.split(' ')){
  need(!layouts.has(id),'Duplicate signature layout: '+id);
  layouts.set(id,layout);
 }
}

export function completeSignatureGrowth({byId,base,content}){
 need(content.familyVersion===1&&base.rules.maxLevel===15,'Unexpected signature training rules');
 for(const def of content.cards){
  if(def.kind!=='signature'||def.legacy)continue;
  const row=byId[def.id],owner=byId[def.actor],layout=layouts.get(def.actor);
  need(layout&&row?.ownerId===def.actor&&def.id==='family_'+def.actor&&owner?.signatureIds[0]===row.id&&
   !owner.legacy&&!row.legacy&&row!==base.byId[row.id]&&def.effect.handler==='mantle','Invalid family order: '+def.id);
  const old=base.byId[row.replaces];
  need((old?old.ownerId===owner.id&&old.rarity===row.rarity:row.replaces===null)&&
   row.replaces===(base.byId[owner.id].signatureIds[0]??null),'Signature link changed: '+row.id);
  // A replacement uses the order's original levels, even if the matching
  // crew milestone is earlier or later. New orders follow their owner.
  const tiers=(old||owner).milestones;
  need(tiers.length===3&&owner.milestones.length===3&&tiers.every(m=>m.choices.length===2),'Invalid milestone count: '+row.id);
  row.milestones=tiers.map((prior,i)=>{
   const id=row.id+'.'+(i+1),level=prior.level;
   const choices=layout[i].map((code,j)=>{
    const {name,benefit,params}=castReaction(code);
    const previous=old?.milestones[i].choices[j];
    const linked=j===0&&(i>0||previous?.requires?.length>0);
    const peerLevel=owner.milestones[i].level;
    const requires=linked?[{id:owner.id,level:peerLevel,atPeerMilestoneIndex:i}]:[];
    for(const gate of previous?.requires||[])need(linked&&gate.id===owner.id&&gate.level===peerLevel&&
     gate.atPeerMilestoneIndex===i,'Signature prerequisite changed: '+previous.id);
    return {id:id+(j?'.b':'.a'),name,summary:'After this order, '+benefit+'. Once per turn.',
     hook:'battle.reaction',params,requires,level,milestoneId:id,replaces:previous?.id??null,
     linkReason:linked?'Train the linked crew member to level '+peerLevel+' to unlock this choice.':null};
   });
   return {id,level,name:prior.name,choices};
  });
  row.grows=[{path:'progression.guardOnMarkedCast',label:'Shield if Marked when casting',values:Array.from({length:15},(_,i)=>Number(i>=9))}];
  row.trainable=true;
 }
}
