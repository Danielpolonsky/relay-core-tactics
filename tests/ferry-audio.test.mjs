import test from 'node:test'
import assert from 'node:assert/strict'
import {createAudio} from '../dist/ferry/audio.js'

function setup(t){
 const events=[],prefs={music:true,sound:false}
 const before=globalThis.AudioContext
 t.after(()=>{if(before)globalThis.AudioContext=before;else delete globalThis.AudioContext})
 globalThis.AudioContext=class {
  state='running'
  constructor(){events.push('context')}
  createGain(){return {gain:{},connect(n){return n}}}
  createDynamicsCompressor(){return {threshold:{},ratio:{},attack:{},release:{},connect(n){return n}}}
  suspend(){this.state='suspended'}
  resume(){this.state='running'}
 }
 const kit={FX:Object.fromEntries('hit heavy shot deploy block ko shield step general victory defeat play cycle draw spell robots'.split(' ').map(id=>[id,1])),
  startMusic(id){events.push(id);this.playing={id}},stopMusic(){this.playing=null},
  setPressure(v){this.pressure=v},fx(kind){events.push(kind)},duck(){},
  stopEffects(){this.stopped=true},stopAll(){this.stopMusic();this.stopEffects()}}
 return {events,prefs,kit,a:createAudio(()=>prefs,()=>kit)}
}
test('menu, battle and pressure follow input and visibility with separate mute preferences',t=>{
 const {events,a,kit,prefs}=setup(t)
 a.sync();a.scene(false);assert.deepEqual(events,[])
 a.unlock();a.cue('robots');assert.deepEqual(events,['context','menu'])
 a.scene(true,{units:{g:{isGeneral:true,health:4}}});assert.equal(kit.pressure,true)
 a.scene(true,{units:{g:{isGeneral:true,health:5}}});assert.equal(kit.pressure,false)
 prefs.sound=true;prefs.music=false;a.sync();assert.equal(kit.playing,null)
 a.cue('robots');a.hide(true);a.cue('hit');a.hide(false)
 assert.deepEqual(events,['context','menu','battle','robots'])
 prefs.music=true;a.sync();kit.stopped=false;prefs.sound=false;a.sync()
 assert.equal(kit.playing.id,'battle');assert.ok(kit.stopped)
 a.scene(false);assert.equal(kit.playing.id,'menu')
})
test('reduced motion still plays combat sounds and leaving cancels delayed rewards',async t=>{
 const {events,a,prefs}=setup(t)
 prefs.music=false;prefs.sound=true;a.unlock()
 const next={units:{},events:[{type:'damage',amount:4,absorbed:1},{type:'ko'}]}
 a.order({type:'general'},null,next,true)
 a.order({type:'cycle'},null,{units:{},events:[{type:'draw'}]},true)
 a.result(true);a.scene(false)
 await new Promise(resolve=>setTimeout(resolve,260))
 assert.deepEqual(events,['context','general','heavy','ko','cycle'])
})
