// Candidate calibration for private playtests; no paid packs, currencies or random rolls.
// Arrays are per-level incremental copy costs. General XP thresholds are cumulative, per played General.
import {MILESTONES} from './catalog.js';
export const GENERAL_XP_INCREMENTS=[20,25,30,35,40,45,50,60,70,80,90,100,110,125];
export const STAGING_RULES={...MILESTONES,id:'cabinet-15-draft-1',costs:{
 common:[2,3,4,5,6,8,10,12,14,16,18,20,23,27],uncommon:[2,2,3,4,5,6,7,8,10,11,13,15,17,20],
 rare:[1,2,2,3,3,4,5,6,7,8,9,10,12,14],epic:[1,1,2,2,2,3,3,4,4,5,6,7,8,10],legendary:[1,1,1,1,2,2,2,3,3,4,4,5,6,7]},
 wildcardUnit:{common:2,uncommon:3,rare:4,epic:6,legendary:12},stampCost:3,stampWin:2,stampLoss:1,minimumLossTurns:4,minimumLossActions:2,researchCopies:{common:6,uncommon:4,rare:3,epic:2,legendary:1},
 generalXPThresholds:GENERAL_XP_INCREMENTS.reduce((a,x)=>[...a,a.at(-1)+x],[0]),generalXPWin:12,generalXPLoss:8,generalXPFirstClear:15,allowRespec:true};
// Never promise access to only a 3-character deck on the four-crew assault ladder.
export const STARTER_PRESETS=['assault_robots_easy','assault_aliens_easy','assault_squirrels_easy','assault_frost_easy'];
