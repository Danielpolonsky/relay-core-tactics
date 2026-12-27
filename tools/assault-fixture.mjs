// Shared private study fixture. Fixed presets, equal levels and the real opening rule.
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {composeMatch} from '../dist/progression/match.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
E.configure(content);
const catalog=releaseProgressionCatalog();
function deck(f){
 const id=({aliens:'assault_bloom_signal',frost:'assault_frost_hail'})[f]||'assault_'+f+'_easy';
 const d=E.completeDeck(content.assaultPresets.find(x=>x.id===id));
 E.validateDeck(d,{size:4});
 d.generalId=content.generals.find(g=>g.faction===f).id;
 return d;
}
export function assaultFixture(row){
 const {seed,mapId,seats,firstTeam,rankedOpening}=row;
 const [south,north]=seats.map(deck);
 const progression=composeMatch(catalog,{kind:'friend-equalized',south,north,equalLevel:3});
 return E.createMatch({south,north,seed,mapId,firstTeam,rankedOpening,progression,objective:'assault',deploymentMode:'paid',difficulty:'standard'});
}
