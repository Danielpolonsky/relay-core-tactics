import test from 'node:test'
import assert from 'node:assert/strict'
import {createAudio} from '../dist/ferry/audio.js'
import {readFileSync} from 'node:fs'

// The moving board tells these through ferry/combat.js. With motion off that
// timeline never runs, so the same outcomes have to be heard from audio.js.
test('reduced motion still sounds building and a destroyed building',t=>{
 const before=globalThis.AudioContext,heard=[]
 t.after(()=>{if(before)globalThis.AudioContext=before;else delete globalThis.AudioContext})
 const node=()=>({gain:{},threshold:{},ratio:{},attack:{},release:{},connect(n){return n}})
 globalThis.AudioContext=class{state='running';createGain=node;createDynamicsCompressor=node}
 const names=[...readFileSync(new URL('../dist/ferry/sound.js',import.meta.url),'utf8').matchAll(/^\s{2}(\w+):\[/gm)].map(m=>m[1])
 const audio=createAudio(()=>({sound:true,music:false}),()=>({FX:Object.fromEntries(names.map(n=>[n,1])),fx:n=>heard.push(n),setPressure(){},stopMusic(){},stopEffects(){},duck(){}}))
 audio.unlock()
 const play=(...events)=>{heard.length=0;audio.order({type:'basic'},{players:{}},{units:{},events},true);return [...heard]}
 assert.deepEqual(play({type:'build'}),['deploy'])
 assert.deepEqual(play({type:'damage',amount:2},{type:'buildingDestroyed'}),['hit','ko'])
 assert.deepEqual(play({type:'damage',amount:2},{type:'ko'},{type:'buildingDestroyed'}),['hit','ko'],'one fall, one sound')
})
