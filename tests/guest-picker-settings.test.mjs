import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import C from '../dist/content.json' with {type:'json'}
import {wireLanternHome} from '../dist/ferry/lantern-home.js'

const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8')
function part(start,end='\n'){
 const i=app.indexOf(start),j=app.indexOf(end,i+start.length)
 assert(i>=0&&j>i,start)
 return app.slice(i,j)
}
const prefs='relay.settings.v1',choice='relay.activeDeck.v1',journal='relay.decks.recovery.v1'
const original={assault:C.assaultPresets[1].id,heist:C.presets[0].id}
const changed={...original,assault:C.assaultPresets[2].id}
function device(){
 const data=new Map([[prefs,JSON.stringify({sound:true,coach:0,activeDeck:original})]])
 return {
  getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),
  setItem(k,v){if(this.blocked===k)throw Error('quota');data.set(k,v)},
  read:k=>JSON.parse(data.get(k)??null)
 }
}

// Run the app's storage and Home handlers with separate tab state and a shared device.
function tab(localStorage){
 const noop=()=>{},elements={},messages=[]
 const $=id=>elements[id]??={style:{},classList:{toggle:noop},setAttribute:noop,removeAttribute:noop}
 const context=vm.createContext({localStorage,C,$,window:{},account:{signedIn:false},state:{},starterTrial:null,
  syncState:'synced',lastDeletedDeck:null,setCollectionLevels:noop,syncAccount:noop,toast:m=>messages.push(m),
  matchMedia:()=>({matches:false}),document:{body:$('body')},navigator:{},audio:null,syncMusic:noop,icon:noop,refreshOptions:noop})
 const run=code=>vm.runInContext(code,context)
 run([
  part("const SAVE='relay.match.v7'",'function collectionState('),
  part('const collectionDecks='),part('function validDecks('),part('function saveSettings(', 'function renderCoach('),
  part('function applySettings(', '// Only report a saved local battle'),
  part("if($('#home-sound'))$('#home-sound').onclick="),
  part('const DECK_PIN=','function deleteDeck('),
  part('function currentDeckOwner()', 'function syncAccount()'),
  'applySettings()'
 ].join('\n'))
 wireLanternHome({matches:()=>true,querySelector:$,querySelectorAll:()=>[],addEventListener:noop},{
  decks:run('collectionDecks'),active:run('activeDeck'),choose:run('setActiveDeck'),changed:noop,describe:d=>d,help:noop
 })
 return {run,messages,click:id=>$(id).onclick()}
}

test('Next deck keeps newer sound and coaching progress and migrates both legacy choices',()=>{
 const storage=device(),other=tab(storage),home=tab(storage)
 other.click('#home-sound')
 other.run('coachStep(0)')
 const before=storage.read(prefs)
 assert.equal(before.sound,false)
 assert.equal(before.coach,1)
 assert.equal(storage.read(choice),null)
 home.click('#deck-next')
 assert.deepEqual(storage.read(choice),changed)
 assert.deepEqual(storage.read(prefs),{...before,activeDeck:changed})
 assert.equal(tab(storage).run('activeDeck().id'),changed.assault)
})

test('stale settings writes preserve the new deck without granting permission to edit it',()=>{
 const storage=device(),home=tab(storage),other=tab(storage)
 home.click('#deck-next')
 other.click('#home-sound')
 assert.deepEqual(storage.read(prefs).activeDeck,changed)
 other.run('coachStep(0)')
 assert.deepEqual(storage.read(prefs).activeDeck,changed)
 other.click('#deck-previous')
 assert.match(other.messages.at(-1),/changed in another tab/)
 assert.deepEqual(storage.read(choice),changed)
 storage.removeItem(choice)
 assert.equal(tab(storage).run('activeDeck().id'),changed.assault)
})

test('refused deck writes leave the legacy choice and newer settings intact',()=>{
 const storage=device(),home=tab(storage)
 tab(storage).click('#home-sound')
 const before=storage.getItem(prefs)
 storage.blocked=choice
 home.click('#deck-next')
 assert.match(home.messages.at(-1),/could not be saved/)
 assert.equal(home.run('activeDeck().id'),original.assault)
 assert.equal(storage.getItem(prefs),before)
 assert.equal(storage.getItem(choice),null)
 assert.equal(storage.getItem(journal),null)
})

test('applying preferences during training keeps the pre-lesson threat setting and the newer guest choice',()=>{
 const storage=device(),lesson=tab(storage)
 tab(storage).click('#deck-next')
 lesson.run('let tutorialReturn={threat:false}; settings.threat=true; settings.motion=false; applySettings()')
 assert.equal(storage.read(prefs).motion,false)
 assert.equal(storage.read(prefs).threat,false)
 assert.equal(lesson.run('settings.threat'),true)
 assert.deepEqual(storage.read(prefs).activeDeck,changed)
})
