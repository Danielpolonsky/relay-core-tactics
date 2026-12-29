// The published version-zero boards refer to the old printed powers.
// Recover the exact embedded data that saved games and replays use.
import {legacyContent} from '../dist/family/catalog.js'
import content from '../dist/content.json' with {type:'json'}
export default legacyContent(content)
