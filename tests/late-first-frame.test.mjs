// The rival waits for an effect whose first frame is late (its clock is still held).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('a held clock counts as unseen, an ended or cancelled one does not',()=>{
 const src=readFileSync(new URL('../dist/ferry/combat.js',import.meta.url),'utf8'),line=src.match(/export const unseen=(.*)/)[1]
 const ask=(playState,currentTime)=>new Function('run','return ('+line+')()')({shows:[{until:760,clock:{playState,currentTime}}]})
 assert.equal(ask('paused',0),760);assert.equal(ask('running',200),560);assert.equal(ask('finished',760),0);assert.equal(ask('idle',null),0)
})
