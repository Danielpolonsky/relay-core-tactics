// One trigger per tier. Both sides spend the same one-use budget. These are
// native training reactions, so their results cannot start a reaction chain.
const effects={
 aid:['adjacentWoundedAlly','heal','restore 1 health to the adjacent crew ally missing the most health'],
 cover:['adjacentLowShieldAlly','shield','give 1 shield to the adjacent crew ally with the least shield'],
 tag:['adjacentEnemy','mark','Mark the first adjacent enemy crew member'],
 thaw:['self','thaw','thaw this crew member if Chilled or Frozen'],
 spore:['adjacentEnemy','spore','give 1 Spore to the first adjacent enemy crew member'],
 chill:['adjacentEnemy','chill','give 1 Chill to the first adjacent enemy crew member'],
 recover:['self','heal','restore 1 health to this crew member'],
 brace:['self','shield','give this crew member 1 shield']
};
const triggers={
 move:['After moving',{aid:'Aid on Arrival',cover:'Moving Cover',tag:'Trail Marker',thaw:'Warm Stride',spore:'Spore Trail',chill:'Icy Trail'}],
 basicHit:['After a damaging basic attack',{aid:'Combat Medic',cover:'Covering Fire',tag:'Spotter',thaw:'Break the Ice',spore:'Spore Strike',chill:'Frostbite'}],
 shielded:['After gaining shield',{aid:'Sheltered Aid',cover:'Shared Guard',tag:'Watchtower',thaw:'Insulation',spore:'Spore Screen',chill:'Cold Snap'}],
 ko:['After scoring a knockout',{recover:'Catch Your Breath',brace:'Hold the Line'}]
};
const move=(a,b)=>['move',a,b], jab=(a,b)=>['basicHit',a,b], guard=(a,b)=>['shielded',a,b];
const finish=['ko','recover','brace'];

// Slots are authored in the original milestone order. Only vacancies use
// this plan. A retained ability continues to occupy its own side of the pair.
const plans={
 // Engineers support connected groups. Shield gain can maintain the line
 // or tag an intruder. Solder and Architect prioritize reaching a new site.
 engineers:{
  patch:[guard('aid','cover'),move('thaw','aid'),jab('cover','tag')],
  coil:[guard('cover','tag'),jab('aid','thaw'),finish],
  volt:[guard('cover','aid'),jab('tag','thaw'),move('aid','cover')],
  bastion:[guard('aid','tag'),finish,jab('cover','thaw')],
  architect:[move('cover','tag'),jab('thaw','aid'),guard('aid','cover')],
  solder:[move('aid','cover'),guard('thaw','tag'),jab('cover','aid')]
 },
 // A copy never counts as a crew beneficiary. Mobile Mirrors support the
 // real ally at their destination, while ranged Mirrors can secure a KO.
 mirrors:{
  loom:[guard('cover','thaw'),move('tag','aid'),jab('aid','cover')],
  spark:[jab('tag','cover'),guard('aid','thaw'),finish],
  glint:[move('tag','cover'),finish,jab('thaw','aid')],
  relay:[move('cover','aid'),jab('aid','tag'),guard('thaw','cover')],
  parallax:[jab('cover','aid'),move('thaw','tag'),finish],
  crossbar:[guard('tag','aid'),jab('thaw','cover'),move('cover','aid')]
 },
 // Hook tags a pulled enemy. Ram instead protects a nearby ally when its
 // push clears the front. Rook benefits even if the defeated hex is blocked.
 magnets:{
  hook:[jab('tag','aid'),move('cover','thaw'),finish],
  rook:[finish,guard('cover','tag'),move('aid','thaw')],
  ram:[jab('cover','aid'),finish,move('tag','thaw')],
  gantry:[move('aid','tag'),guard('cover','thaw'),jab('cover','aid')],
  ohm:[guard('cover','tag'),move('thaw','aid'),finish],
  gyre:[guard('aid','cover'),jab('aid','thaw'),move('tag','cover')]
 },
 // Vesper already seeds a basic attack. Prism can reseed after spending a
 // Spore, while Tick can use its harvested shield to restart the cycle.
 sporecasters:{
  vesper:[move('spore','thaw'),jab('cover','tag'),finish],
  oracle:[guard('spore','cover'),move('aid','thaw'),jab('tag','cover')],
  brood:[move('spore','cover'),guard('aid','tag'),finish],
  prism:[jab('spore','tag'),finish,move('aid','cover')],
  tick:[guard('spore','aid'),jab('tag','thaw'),move('cover','aid')],
  puffball:[move('spore','tag'),guard('cover','thaw'),jab('aid','cover')]
 },
 // Support is evaluated after a passenger returns. A sheltered unit is
 // off-board and cannot receive the extra health or shield.
 hosts:{
  mycel:[guard('cover','aid'),jab('thaw','cover'),move('aid','tag')],
  leech:[jab('aid','cover'),guard('tag','thaw'),move('aid','cover')],
  grafter:[move('cover','aid'),guard('aid','thaw'),jab('tag','cover')],
  barnacle:[guard('aid','thaw'),move('cover','tag'),jab('cover','aid')],
  lichen:[move('aid','thaw'),jab('tag','cover'),guard('cover','aid')],
  gulper:[guard('cover','aid'),finish,jab('thaw','tag')]
 },
 puppeteers:{
  molt:[move('tag','thaw'),guard('aid','cover'),jab('cover','aid')],
  nexus:[jab('tag','cover'),finish,move('thaw','aid')],
  eclipse:[guard('tag','thaw'),jab('aid','cover'),move('cover','aid')],
  cuckoo:[move('tag','cover'),jab('aid','thaw'),guard('cover','aid')],
  cordyx:[jab('cover','tag'),move('aid','thaw'),finish],
  nightcap:[guard('tag','cover'),finish,jab('thaw','aid')]
 },
 // Burrowers choose what to do on arrival, while Trappers can maintain
 // pressure without having to trigger or replace an existing trap.
 burrowers:{
  pip:[guard('aid','tag'),move('cover','thaw'),jab('aid','cover')],
  tuck:[finish,jab('aid','thaw'),move('cover','tag')],
  scout:[move('aid','thaw'),jab('tag','cover'),finish],
  burrow:[move('cover','aid'),jab('thaw','tag'),guard('aid','cover')],
  maple:[move('aid','cover'),guard('tag','cover'),jab('aid','thaw')],
  waykeeper:[guard('aid','cover'),move('tag','thaw'),jab('cover','aid')]
 },
 trappers:{
  bramble:[guard('tag','cover'),jab('aid','thaw'),move('aid','cover')],
  cleaver:[jab('tag','thaw'),move('cover','aid'),finish],
  teasel:[move('tag','aid'),jab('cover','thaw'),guard('aid','cover')],
  filbert:[jab('tag','aid'),guard('thaw','cover'),move('aid','cover')],
  bracken:[guard('cover','thaw'),jab('tag','aid'),finish],
  hickory:[move('tag','aid'),finish,guard('cover','thaw')]
 },
 // Supplies support formation play without granting free Acorns or actions.
 quartermasters:{
  hazel:[guard('aid','cover'),jab('cover','tag'),move('thaw','aid')],
  oak:[guard('aid','cover'),finish,move('thaw','tag')],
  nib:[move('aid','tag'),jab('cover','thaw'),guard('cover','aid')],
  kingnut:[guard('cover','thaw'),jab('aid','tag'),move('aid','cover')],
  juniper:[move('cover','thaw'),guard('aid','tag'),jab('cover','aid')],
  sumac:[jab('tag','aid'),finish,guard('cover','thaw')]
 },
 // Winterborn seed the next cold attack. Avoid adding a second Chill to
 // Sleet's printed hit. Ridgewrights reward holding or crossing a choke.
 winterborn:{
  flurry:[move('chill','aid'),jab('tag','cover'),finish],
  sleet:[guard('chill','cover'),jab('tag','aid'),finish],
  icicle:[move('chill','cover'),finish,jab('tag','aid')],
  hail:[jab('chill','tag'),guard('aid','cover'),finish],
  glaze:[guard('chill','thaw'),move('cover','aid'),jab('tag','cover')],
  hoarfang:[jab('chill','cover'),finish,guard('aid','tag')]
 },
 ridgewrights:{
  rimeguard:[guard('tag','thaw'),jab('cover','aid'),finish],
  permafrost:[guard('aid','cover'),jab('thaw','tag'),finish],
  auger:[jab('tag','thaw'),finish,guard('cover','aid')],
  tallow:[move('aid','cover'),jab('thaw','tag'),finish],
  cairn:[move('tag','thaw'),jab('cover','aid'),guard('cover','aid')],
  breakwater:[guard('cover','aid'),move('tag','thaw'),finish]
 },
 // A Mark here is on a crew member, distinct from a forecast on a hex.
 forecasters:{
  whiteout:[jab('tag','cover'),move('aid','thaw'),guard('aid','cover')],
  sextant:[jab('aid','thaw'),guard('tag','cover'),finish],
  brume:[move('tag','cover'),guard('thaw','aid'),jab('aid','cover')],
  toll:[jab('cover','aid'),finish,guard('tag','thaw')],
  aurora:[guard('aid','thaw'),move('aid','cover'),jab('cover','tag')],
  hush:[guard('aid','tag'),jab('cover','thaw'),move('aid','cover')]
 },
 // Runners favor Move. Drift's recoil can break adjacency on a basic hit.
 runners:{
  zip:[move('cover','tag'),guard('aid','thaw'),finish],
  wisp:[move('tag','thaw'),jab('aid','cover'),finish],
  dart:[move('cover','aid'),guard('thaw','tag'),jab('aid','cover')],
  drift:[move('aid','thaw'),finish,guard('cover','tag')],
  outrider:[move('tag','cover'),jab('thaw','aid'),finish],
  skiff:[move('aid','cover'),jab('aid','thaw'),guard('tag','cover')]
 },
 // Strikers favor finishing blows. Guardians can reinforce another ally
 // without being able to pass a shield reaction back and forth.
 strikers:{
  maw:[finish,jab('tag','thaw'),move('cover','aid')],
  flint:[jab('aid','cover'),finish,move('tag','thaw')],
  scrapper:[jab('cover','tag'),guard('aid','thaw'),finish],
  fresnel:[jab('aid','tag'),finish,move('cover','thaw')],
  longcoil:[jab('cover','thaw'),finish,guard('tag','aid')],
  lancet:[move('tag','aid'),jab('cover','thaw'),finish]
 },
 guardians:{
  thorn:[guard('aid','cover'),jab('tag','thaw'),move('cover','aid')],
  willow:[move('cover','aid'),jab('tag','aid'),guard('cover','thaw')],
  sentinel:[guard('aid','tag'),move('aid','cover'),jab('cover','thaw')],
  carapace:[guard('cover','thaw'),jab('aid','tag'),finish],
  snowcap:[jab('cover','aid'),guard('thaw','tag'),move('aid','cover')],
  tusk:[move('cover','thaw'),guard('tag','aid'),finish]
 }
};

function replacement(m,prior,slot,after,effect,order){
 const [target,action,text]=effects[effect], [when,names]=triggers[after];
 const name=names[effect];
 if(!name)throw Error('Invalid crew reaction for '+prior.id);
 // Preserve the original signature's own threshold, which can differ from
 // the crew level. A new order is linked only where the old one was linked.
 const requires=(prior.requires||[]).map(g=>{
  if(!order.replaces||g.id!==order.replaces)throw Error('Unexpected crew link for '+prior.id);
  return {...g,id:order.id};
 });
 return {
  id:m.id+'.family.'+after+'.'+effect+(slot?'.b':'.a'),replaces:prior.id,
  milestoneId:m.id,level:m.level,name,summary:when+', '+text+'. Once per owner turn.',
  hook:'battle.reaction',params:{after,target,action,amount:1,limit:'ownerTurn'},
  requires,linkReason:requires.length?'Train '+order.name+' to unlock this branch.':null
 };
}

export function completeCrewBranches({byId,base,content}){
 if(content.familyVersion!==1||base.familyVersion)throw Error('Expected a family projection of the original collection');
 for(const row of Object.values(byId)){
  if(row.kind!=='crew'||row.legacy)continue;
  const plan=plans[row.family]?.[row.id],order=byId[row.signatureIds[0]];
  if(!plan||row===base.byId[row.id]||order?.ownerId!==row.id||row.milestones.length!==plan.length)
   throw Error('Invalid crew branch projection for '+row.id);
  for(const [i,m] of row.milestones.entries()){
   const [after,a,b]=plan[i];
   if(m.choices.length!==2||a===b)throw Error('Invalid crew pair for '+m.id);
   for(const [slot,prior] of m.choices.entries()){
    if(prior.disabled!==true)continue;
    m.choices[slot]=replacement(m,prior,slot,after,slot?b:a,order);
   }
  }
 }
}
