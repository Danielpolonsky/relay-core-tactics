// Only named, deterministic, bounded reactive mechanics can be expressed. More ambitious evolutions
// must earn a dedicated tested hook. Reactions never recursively trigger other evolution reactions.
export const REACTION_EVENTS=Object.freeze(['move','basicHit','ko','healed','shielded','cast','build','deploy','ownTurn','menderHeal','destroyStructure','freeze','thaw','fieldTriggered']);
export const REACTION_TARGETS=Object.freeze(['self','recipient','adjacentWoundedAlly','adjacentLowShieldAlly','adjacentEnemy']);
export const REACTION_ACTIONS=Object.freeze(['shield','heal','mark','thaw','chill','spore','readyMove','readyJab','cleanse']);
export function validateReaction(p){
 if(p&&Object.keys(p).some(k=>!['after','target','action','amount','limit'].includes(k)))throw Error('Unimplemented reaction constraint');
 if(!p||!REACTION_EVENTS.includes(p.after)||!REACTION_TARGETS.includes(p.target)||!REACTION_ACTIONS.includes(p.action)||!['command','ownerTurn'].includes(p.limit))throw Error('Unsupported triggered evolution');
 if(!Number.isInteger(p.amount)||p.amount<1||p.amount>3)throw Error('Invalid reaction amount');
 if(!['shield','heal','chill','spore'].includes(p.action)&&p.amount!==1)throw Error('Non-numeric reaction must use a single activation');
 if(p.target==='adjacentEnemy'&&!['mark','chill','spore'].includes(p.action)||p.target!=='adjacentEnemy'&&['mark','chill','spore'].includes(p.action)&&p.target!=='recipient')throw Error('Invalid friendly/enemy reaction');
}
