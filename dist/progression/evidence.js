// CI signs off each actual in-engine branch separately. This is a regression gate, not account authentication.
export const EVIDENCE_VERSION=1;
export function canonical(x){if(x===undefined)return null;if(x===null||typeof x!=='object')return x;
 return Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));}
export function choiceDefinition(row,m,e){return JSON.stringify(canonical({id:row.id,kind:row.kind,owner:row.ownerId||null,grows:row.grows||[],level:m.level,choice:e}));}
export function hasCombatReceipt(evidence,row,m,e,rulesId,protocol){if(evidence?.version!==EVIDENCE_VERSION||evidence.rulesId!==rulesId||evidence.engineProtocol!==protocol)return false;
 const r=evidence.cases?.[e.id];return r?.cardId===row.id&&r.definition===choiceDefinition(row,m,e)&&r.positive===true&&r.negative===true&&r.replay===true&&r.invariants===true;}
