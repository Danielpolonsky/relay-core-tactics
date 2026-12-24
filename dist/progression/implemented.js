import {bindings as brambleCommonBindings} from './bramble-common.js';
import {bindings as brambleOrderBindings} from './bramble-orders.js';
import {bindings as bownBindings} from './bramble-owned.js';
import {bindings as rimeSignatureBindings} from './rime-signatures.js';
import {fieldBindings as rimeFieldBindings} from './rime-fields.js';
import {bloomSpellBindings} from './bloom-spells-final.js';
import {bloomCompleteDeltas} from './bloom-crew-complete.js';
import {supplyBindings} from './bramble-supplies.js';
import {circuitBindings} from './circuit-crew.js';
import {circuitAreaBindings} from './circuit-area.js';
import {railBindings} from './rail-spells.js';
import {circuitFinalBindings} from './circuit-final.js';
import {circuitSupportBindings} from './circuit-support.js';
import {restraintBindings} from './bloom-restraints.js';
import {rimeBindings} from './rime-crew.js';
import {burstBindings} from './bloom-burst.js';
import {bloomFactionBindings} from './bloom-faction.js';
import {shoveBindings,markBindings} from './sight-posts.js';
import {purgeBindings} from './purge.js';
import {crossBindings} from './crossfire.js';
import {empBindings} from './emp-orders.js';
import {swapBindings} from './swap-orders.js';
import {brambleBindings} from './bramble-crew.js';
import {repairBindings} from './field-repair.js';
import {overloadBindings} from './overload.js';
import {generalChoices} from './generals.js';
import {bloomDeltas} from './bloom-crew.js';
import {formationBindings} from './formation.js';
// Maps the designer's stable choice IDs to an actual bounded engine operation.
// Same action name on another card is NOT enough to infer a mapping.
import {structureDeltas} from './structures.js';
import {PASSIVE_SPEC} from './passive-bindings.js';
import {OP_SPEC} from './operation-bindings.js';
export const CHOICE_BINDINGS={...brambleCommonBindings,...brambleOrderBindings,...bownBindings,...rimeSignatureBindings,...rimeFieldBindings,...bloomSpellBindings,...bloomCompleteDeltas,...supplyBindings,...circuitBindings,...circuitAreaBindings,...railBindings,...circuitFinalBindings,...circuitSupportBindings,...restraintBindings,...rimeBindings,...burstBindings,...bloomFactionBindings,...shoveBindings,...markBindings,...purgeBindings,...crossBindings,...empBindings,...swapBindings,...brambleBindings,...repairBindings,...overloadBindings,...generalChoices,...bloomDeltas,...formationBindings,...Object.fromEntries(Object.entries(PASSIVE_SPEC).map(([id,params])=>[id,{hook:'crew.passiveTrade',params}])),...Object.fromEntries(Object.values(structureDeltas).map(r=>[r.id,{hook:r.hook,name:r.name,summary:r.summary}])),...Object.fromEntries(Object.entries(OP_SPEC).map(([id,params])=>[id,{hook:'spell.operation',params}])),
 'cmd_dash.1.a':{hook:'dash.crossCrew'},'cmd_dash.1.b':{hook:'dash.leaveShield'},'cmd_dash.2.a':{hook:'dash.shareStep'},'cmd_dash.2.b':{hook:'dash.shedMark'},'cmd_dash.3.a':{hook:'dash.departureHandoff'},'cmd_dash.3.b':{hook:'dash.followThrough'},'ram.1.a':{hook:'ram.rubbleAdvance'},
 'sig_patch_up.2.a':{hook:'heal.splitBudget'},'sig_patch_up.2.b':{hook:'heal.pressureGuard'},
 'sig_patch_up.3.a':{hook:'heal.returnVisit'},'sig_patch_up.3.b':{hook:'heal.evacuate'}
};
