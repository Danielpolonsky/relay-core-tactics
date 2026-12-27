import test from 'node:test'
import assert from 'node:assert/strict'
import {lanternTime,lanternVisit} from '../dist/ferry/lantern-time.js'

const hour=3_600_000,base=Date.UTC(2026,11,27,19)
test('a whole day takes one hour and daylight changes continuously',()=>{
 const value=m=>lanternTime(base+m*60000)
 assert.equal(value(0).daylight,0)
 assert.equal(value(30).daylight,1)
 for(const minutes of [15,45])assert(Math.abs(value(minutes).daylight-.5)<1e-10)
 for(let s=0;s<3600;s++){
  const at=lanternTime(base+s*1000),next=lanternTime(base+(s+1)*1000)
  assert.equal(at.seconds,s)
  assert.equal(at.phase,s/3600)
  assert(at.daylight>=0&&at.daylight<=1)
  assert(Math.abs(next.daylight-at.daylight)<.005)
  assert(s<1800?at.daylight<=next.daylight:at.daylight>=next.daylight)
 }
})
test('sampling after play, reload or sleep does not depend on a running timer',t=>{
 t.mock.method(Date,'now',()=>base+120000)
 const initial=lanternTime()
 assert.equal(initial.seconds,120)
 Date.now.mock.mockImplementation(()=>base+hour*4+27*60000)
 const returned=lanternTime()
 assert.equal(returned.cycle,initial.cycle+4)
 assert.equal(returned.phase,.45)
 assert.equal(returned.daylight,1)
 assert.equal(lanternTime(base-1).seconds,3599.999)
 assert.equal(lanternTime(base).phase,0)
})
test('successive visits vary independently of daylight and saved matches',()=>{
 const start=lanternTime(base)
 const visits=new Set()
 for(let i=0;i<10000;i++){
  const seed=lanternVisit()
  assert.equal(seed,seed>>>0)
  visits.add(seed)
 }
 assert.equal(visits.size,10000)
 assert.deepEqual(lanternTime(base),start)
})
