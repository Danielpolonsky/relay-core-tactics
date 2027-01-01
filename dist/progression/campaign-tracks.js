// Preserve both unlock encounters and their IDs. The optional third match
// belongs to an already-owned faction, including a player's starting crew.
const starterDecks={frost:'assault_frost_hail',aliens:'assault_bloom_signal'};
const route=(faction,first,second,mastery)=>Object.freeze({faction,deckId:starterDecks[faction]||'assault_'+faction+'_easy',opponents:Object.freeze([first,second,mastery].map(
 ([slug,name,portrait,deckId,tip,mapId],i)=>Object.freeze({id:faction+'-'+slug,name,portrait,deckId,tip,
  difficulty:['very-easy','easy','standard'][i],mapId:mapId||['atrium','depot'][i],mastery:i===2})))});
export const TRACKS=Object.freeze([
 route('robots',['repair-shift','The Repair Shift','patch','assault_recovery_team','Separate Patch from a wounded ally before the heal lands.'],
 ['forward-foundry','The Forward Foundry','architect','assault_circuit_foundry','Cut power to the turret by taking out its generator.'],
 ['beacon-watch','The Beacon Watch','relay','assault_circuit_engine','Draw Relay away from the others so its shields cannot spread.','causeway']),
 route('aliens',['spore-nursery','The Spore Nursery','mycel','assault_bloom_colony','Cleanse a Spored host before the colony can consume its Spores.'],
 ['rupture-grove','The Rupture Grove','oracle','assault_bloom_rupture','Break up your formation so Rupture cannot punish a clump.'],
 ['eclipse-garden','The Eclipse Garden','eclipse','assault_bloom_rift','Keep infected crew apart. Eclipse spreads Spores to adjacent allies.','crosscut']),
 route('squirrels',['stash-keepers','The Stash Keepers','nib','assault_bramble_stash','Contest the stash before its crew can turn supplies into a volley.'],
 ['burrow-watch','The Burrow Watch','waykeeper','assault_bramble_paths','Guard the far tunnel exit rather than chasing the first runner.'],
 ['pass-keepers','The Pass Keepers','scout','assault_bramble_ambush','Keep Scout isolated. Scout hits harder when a second rival stands by the target.','narrows']),
 route('frost',['snow-patrol','The Snow Patrol','flurry','assault_rime_control','Save energy to thaw the ally you need next.'],
 ['shatter-watch','The Shatter Watch','hoarfang','assault_rime_shatter','Cleanse Chill before the hunters turn a freeze into a shattering hit.'],
 ['icebound-gate','The Icebound Gate','icicle','assault_frost_hail','Watch the narrow lanes. Thaw a Chilled ally before Icicle closes in.','narrows'])
]);
export function rivalStatus(p,r,i){
 const o=r.opponents[i],owned=p.owned.includes(r.faction);
 if(p.clears.includes(o.id))return 'cleared';
 if(o.mastery)return owned?'ready':'locked';
 if(owned)return 'owned';
 return !p.owned.length||i>0&&!p.clears.includes(r.opponents[i-1].id)?'locked':'ready';
}

// A starter or a pre-existing roster skips its own two unlock encounters.
// Already-cleared encounters still count after the faction is unlocked.
export function campaignRivalCount(campaign){
 const route={owned:campaign?.owned?.length?campaign.owned:[TRACKS[0].faction],clears:campaign?.clears??[]};
 return TRACKS.reduce((n,track)=>n+track.opponents.filter((_,i)=>rivalStatus(route,track,i)!=='owned').length,0);
}
