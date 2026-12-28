// Temporary, local-only exhibition. Start with legal decks so setup and the
// normal multiplayer validator never need a mixed-faction exception.
import * as E from './engine.js';

const crew = ['patch','vesper','pip','rimeguard'];
const northPositions = [[-2,-1],[0,-3],[2,-2],[3,-1]];

export function createBoardTest(){
 const {C,CH}=E;
 const preset=faction=>C.assaultPresets.find(d=>d.faction===faction);
 const neutral=preset('robots').commonCards.filter(id=>!E.CA[id].faction);
 const deck=faction=>E.completeDeck({...preset(faction),commonCards:neutral});
 const s=E.createMatch({ultimates:false,objective:'assault',deploymentMode:'paid',mode:'solo',
  mapId:'atrium',south:deck('robots'),north:deck('aliens'),firstTeam:'S',
  seed:57,difficulty:'easy'});
 s.boardTest=true;
 for(const team of ['S','N']){
  const player=s.players[team];
  const originals=player.characterIds.map(id=>s.units[team+':'+id]);
  for(const unit of originals)delete s.units[unit.id];
  player.characterIds=[...crew];
  crew.forEach((characterId,i)=>{
   const id=team+':'+characterId;
   const unit=s.units[id]={...originals[i],id,characterId};
   if(team==='N'){
    const [q,r]=northPositions[i];
    Object.assign(unit,{position:{q,r},deployments:1,health:CH[characterId].maxHealth});
   }
  });
  // Retain the shuffled hand/draw order, replacing all card definitions so
  // each personal spell belongs to a unit that actually exists in this match.
  const mixed=E.completeDeck({characters:crew,commonCards:neutral});
  const ids=[...E.personalCards(mixed),...mixed.commonCards];
  ids.forEach((definitionId,i)=>{s.cardInstances[team+':c'+i].definitionId=definitionId});
 }
 // The approved exhibit represents a full allowance at the fifth round.
 s.globalTurn=9;
 s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;
 s.players.S.energy=C.rules.assault.maxEnergy;
 E.invariants(s);
 return s;
}
