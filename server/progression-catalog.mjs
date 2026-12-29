// Release gate: only a catalog passing the actual full per-branch combat
// evidence may power the production authoritative economy. The private QA
// host may explicitly instantiate the conservative staging catalog separately.
import content from '../dist/content.json' with {type:'json'};
import design from '../dist/campaign/catalog.private.json' with {type:'json'};
import familyEvidence from './family-evidence.json' with {type:'json'};
import evidence from './progression-evidence.json' with {type:'json'};
import {compileRelease,compileStagingCatalog} from '../dist/progression/release.js';
import {getRarity} from '../dist/rarity.js';
const rarities=Object.fromEntries(design.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]));
let release=null,staging=null;
export function releaseProgressionCatalog(){
 return release??=compileRelease({content,rows:design.rows,rules:design.rules,rarities,evidence,familyEvidence});
}
export function stagingProgressionCatalog(){
 return staging??=compileStagingCatalog({content,rows:design.rows,rules:design.rules,rarities,acceptedChoices:design.acceptedChoices});
}
