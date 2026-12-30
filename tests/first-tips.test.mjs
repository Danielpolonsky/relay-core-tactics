import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as E from '../dist/engine.js'
import {firstTip} from '../dist/first-tips.js'
import {createTraining} from '../dist/training.js'

E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))))

test('Each unfamiliar effect is explained once, one at a time',()=>{
 const {s}=createTraining(3,21,3)
 assert.equal(firstTip(E,s,[]),null)
 const u=s.units['S:ram'],turn=s.players.S.turnsStarted
 u.spores=2;u.chill=1
 const first=firstTip(E,s,[])
 assert.deepEqual(first,{key:'tip:chill',text:'Ram has Chill. At 3, crew freeze.'})
 assert.equal(firstTip(E,s,['tip:chill']).key,'tip:spores')
 assert.equal(firstTip(E,s,['tip:chill','tip:spores']),null)
 u.root={untilOwnerTurn:turn}
 assert.match(firstTip(E,s,['tip:chill','tip:spores']).text,/Rooted and can’t walk/)
 const live=E.createMatch({familyVersion:1,ultimates:true,objective:'assault',deploymentMode:'paid',mode:'solo',seed:2,
  south:E.C.assaultPresets.find(d=>d.id==='assault_squirrels_easy'),north:E.C.assaultPresets.find(d=>d.id==='assault_frost_easy')})
 assert.equal(firstTip(E,live,[]),null)
 const banked=E.apply({...live,players:live.players},{type:'end'})
 assert.equal(firstTip(E,banked,[]),null)
 live.family={...live.family,bramblefolk:{S:{acorns:1,trap:null,tunnel:null,tripTurn:0}}}
 assert.equal(firstTip(E,live,[]).key,'tip:acorns')
})
