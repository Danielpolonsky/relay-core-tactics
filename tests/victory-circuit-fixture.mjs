// A Circuit win, so the result painting can be compared with the approved sample.
import fs from 'node:fs'
import {play} from './match-results-fixtures.mjs'
const [,,base,out]=process.argv,f=JSON.parse(fs.readFileSync(base))
for(let seed=1;seed<60;seed++){
 const m=play(seed,'assault_circuit_engine','assault_bloom_colony')
 if(m.state.winner==='S'&&m.state.resultReason==='generalDefeated'){f.win={seed,...m};break}
}
fs.writeFileSync(out,JSON.stringify(f));console.log(f.win.seed)
