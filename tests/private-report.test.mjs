import test from 'node:test'
import assert from 'node:assert/strict'
import {reportLabel} from '../dist/ferry/bug-report.js'
test('Private report context excludes card, room and account details',()=>{
 for(const data of ['#room=PRIVATE','hand-N:pip','my-account','unit-S:zip','family_volt','?access_token=SECRET','password','cards\nHome']){
  assert.equal(reportLabel('Online battle / '+data),'Online battle')
  assert.equal(reportLabel(data),'Dialog')
 }
 assert.equal(reportLabel('Campaign / starter / Guide'),'Campaign / starter / Guide')
})

test('Private report drafts distinguish activities without including player or match data',()=>{
 for(const label of ['Battle picker','Match setup','Pause','Pause / Settings','Result','Confirm concede',
   'Deck confirmation','Replay','Ranked queue','Friend lobby','Card inspector','Battle / Construction','Battle / Deploy',
   'Tutorial 3 / construct','Campaign / rewards','Tutorial 3 / sight / Lesson pause']){
  assert.equal(reportLabel(label+' / family_volt / S:zip / #room=secret / my-account'),label)
 }
 assert.equal(reportLabel('Pause / Pause / Settings'),'Pause / Settings')
 assert.equal(reportLabel('room-123 / My deck / guess'),'Dialog')
})
