// Local, fixed-stat boards. Neither mode goes through collection or result settlement.
import * as E from './engine.js';
import {dayKey} from './extras.js';

export function customRival({objective,south,north,mapId,firstTeam,difficulty,seed}){
 const size=objective==='assault'?4:3;
 // Validate before createMatch, which otherwise fills missing cards in old decks.
 E.validateDeck(south,{size});
 E.validateDeck(north,{size});
 const state=E.createMatch({objective,south,north,mapId,firstTeam,difficulty,seed,mode:'solo',deploymentMode:'paid'});
 state.practiceSession={kind:'custom-rival'};
 E.invariants(state);
 return state;
}

// Authored mid-turn positions. Rows give character, axial q/r, optional HP and shield.
// Undeployed crew remain available at their normal cost. Hands use real deck instances.
const puzzles=[
 {title:'Second wind',energy:4,general:7,
  south:[['oak',2,-3],['kingnut',1,-2]],north:[['mycel',1,-3],['leech',3,-3]],
  cards:['sig_kingnut_decree','cmd_swap'],hint:'Royal Decree can give an ally a second basic attack. Spend the first one before casting it.'},
 {title:'Cold snap',energy:4,chilled:'loom',
  south:[['sleet',-1,1],['icicle',1,1]],north:[['loom',0,0,4]],
  cards:['sig_sleet_feather','sig_icicle_pierce'],hint:'Freeze the target first. Shard Pierce gets its biggest bonus against Frozen crew.'},
 {title:'The last pass',energy:2,carrier:'pip',
  south:[['pip',-1,1],['hazel',-1,2]],north:[['fuse',1,1]],
  cards:['cmd_guard'],hint:'Pass the core to a teammate who can still move. Finish on a glowing home pad.'},
 {title:'Chain reaction',energy:3,
  south:[['fuse',0,2],['glint',-1,1]],north:[['pip',0,0,2],['hazel',1,0,2],['nib',1,-1,1]],
  cards:['sig_scatterburst','sig_ricochet'],hint:'Aim Scatterburst at a two-health enemy adjacent to both others. Save one energy for a ranged attack.'},
 {title:'Colony feast',energy:3,
  south:[['vesper',1,1],['leech',0,2]],north:[['spark',0,0,4]],
  cards:['sig_leech_drain','sig_vesper_seed'],hint:'Spore Needle sets up a stronger Colony Drain. Keep both casters in range.'},
 {title:'Break the siege',energy:3,carrier:'coil',
  south:[['coil',-1,2],['hook',0,2]],north:[['thorn',-1,3,4]],
  cards:['sig_grapple','cmd_shove'],hint:'A rival beside the pad will block extraction. Use two basic attacks to clear the way.'},
 {title:'Long reach',energy:3,general:6,
  south:[['rook',1,-2],['patch',0,-2]],north:[['thorn',2,-2],['wisp',3,-3]],
  cards:['sig_lunge','cmd_dash'],hint:'Lunge can move Rook into reach without spending the basic attack.'},
 {title:'The opening',energy:3,
  south:[['patch',0,2],['loom',-1,2]],north:[['scout',0,0,3,1]],
  cards:['cmd_bolt','cmd_mark'],hint:'Scramble strips a shield and leaves a Mark. Check which attack benefits from it.'},
 {title:'Out of the ice',energy:2,carrier:'hail',frozen:'hail',
  south:[['hail',0,2],['drift',-2,2]],north:[['oak',1,0]],
  cards:['cmd_swap'],hint:'A Frozen carrier cannot walk. Use Thaw before moving onto a pad.'},
 {title:'Two for one',energy:3,
  south:[['glint',0,3],['zip',-2,2]],north:[['vesper',0,0,2],['mycel',1,-1,1]],
  cards:['sig_ricochet','cmd_dash'],hint:'Ricochet deals more damage to the first target. Check the health of each rival.'},
 {title:'The flank',energy:3,general:5,
  south:[['bramble',2,-3],['pip',0,-1]],north:[['glint',3,-3],['coil',2,-2]],
  cards:['cmd_strike','cmd_dash'],hint:'Get two allies adjacent to the general to strengthen Crossfire. Bramble can also attack.'},
 {title:'Clear the pad',energy:2,carrier:'maw',
  south:[['maw',0,2],['wisp',-2,2]],north:[['hazel',0,3,3]],
  cards:['sig_maw_bite','cmd_swap'],hint:'A basic attack costs only one energy. Leave enough to walk onto the cleared pad.'},
 {title:'Borrowed armor',energy:3,
  south:[['tuck',1,0],['oak',-1,1]],north:[['leech',0,0,5,2]],
  cards:['sig_tuck_rob','cmd_guard'],hint:'Steal the shield before striking. Use both basic attacks.'},
 {title:'The finishing bite',energy:4,general:6,
  south:[['maw',1,-2],['wisp',0,-1]],north:[['sleet',2,-2],['glaze',0,-3]],
  cards:['sig_maw_bite','sig_wisp_rift'],hint:'Maw can reach the general in one step. Devour and a basic attack are separate orders.'}
];
export const rotationLength=puzzles.length;

function puzzleDeck(rows,size,cards=[]){
 const characters=rows.map(([id])=>id),faction=E.CH[characters[0]].faction;
 for(const unit of E.C.characters){
  if(characters.length===size)break;
  if(unit.faction===faction&&!characters.includes(unit.id))characters.push(unit.id);
 }
 const commonCards=cards.filter(id=>E.CA[id].kind==='common');
 return E.completeDeck({characters,commonCards});
}

export function dailyTactic(day=dayKey()){
 // The fixed positions, reserve crews and signature cards use the original rules.
 // Select that catalog before building either deck, including for Heist puzzles.
 return E.withLegacy(()=>buildDailyTactic(day));
}

function buildDailyTactic(day){
 // Count calendar days, independent of daylight saving transitions. Use the
 // same local date as Daily Battle, but never its reward or receipt fields.
 const date=new Date(day+'T00:00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==day)throw Error('Invalid puzzle date');
 const ordinal=+date/86400000,index=((ordinal%rotationLength)+rotationLength)%rotationLength;
 const p=puzzles[index],size=p.carrier?3:4;
 const s=E.createMatch({objective:p.carrier?'heist':'assault',mode:'solo',deploymentMode:'paid',
  mapId:'atrium',seed:ordinal+1,firstTeam:'S',south:puzzleDeck(p.south,size,p.cards),north:puzzleDeck(p.north,size)});
 // Advance to a full energy allowance, then set the remaining budget.
 let board=s;
 while(E.energyAllowance(board)<E.C.rules.maxEnergy||board.activeTeam!=='S')board=E.apply(board,{type:'end'},{record:false});
 const player=board.players.S;
 player.energy=p.energy;
 for(const [team,rows] of [['S',p.south],['N',p.north]]){
  for(const [id,q,r,hp,shield=0] of rows){
   const u=board.units[team+':'+id];
   Object.assign(u,{position:{q,r},health:hp??E.unitMaxHealth(u),shield,deployments:1});
  }
 }
 if(p.general)E.general(board,'N').health=p.general;
 if(p.carrier)board.core={mode:'carried',carrierId:'S:'+p.carrier};
 if(p.chilled)board.units['N:'+p.chilled].chill=1;
 if(p.frozen)board.units['S:'+p.frozen].frozen={untilOwnerTurn:player.turnsStarted};
 const pool=[...player.hand,...player.drawPile];
 player.hand=p.cards.map(card=>{
  const i=pool.findIndex(id=>board.cardInstances[id].definitionId===card);
  if(i<0)throw Error('Missing puzzle card '+card);
  return pool.splice(i,1)[0];
 });
 player.hand.push(...pool.splice(0,E.C.rules.startingHand-player.hand.length));
 player.drawPile=pool;
 const goal=p.carrier?'End your turn with extraction armed.':p.general?'Defeat the enemy general this turn.':'Knock out all deployed enemy crew this turn.';
 board.practiceSession={kind:'daily-tactic',day,title:p.title,hint:p.hint,goal,
  target:p.carrier?'extract':p.general?'general':'crew'};
 E.invariants(board);
 return board;
}

// Accept any legal solution. In particular, reaching a pad is not enough:
// the engine must arm extraction after checking contest and Frozen status.
export function tacticResult(s){
 const session=s.practiceSession;
 if(session?.kind!=='daily-tactic')return null;
 const won=session.target==='extract'?s.extraction?.team==='S':
  session.target==='general'?s.phase==='ended'&&s.winner==='S'&&E.general(s,'N').health===0:
  !E.alive(s,'N').some(u=>!u.isGeneral);
 if(won)return 'solved';
 if(s.phase==='ended'||s.activeTeam!=='S'||(!s.players.S.energy&&session.target!=='extract'))return 'missed';
 return null;
}
