// These literal expected values were authored before the JSON-history repair.
// Run independently to verify the three previously failing strict cases.
import base,{pendingHistoryCases} from './deferred-cases.mjs';
export default {...base,cases:pendingHistoryCases};
