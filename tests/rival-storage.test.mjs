import test from 'node:test';
import assert from 'node:assert/strict';
import {openBotOpponents,savePracticeResult,practiceOpponentStats} from '../dist/bot-opponent-ui.js';
import * as E from '../dist/engine.js';
import {BOT_PROFILES,attachPracticeBot,botMatchOptions} from '../dist/bot-opponents.js';
import content from '../dist/content.json' with {type:'json'};
E.configure(content);
const p=BOT_PROFILES[0],south=content.assaultPresets.find(d=>d.faction==='robots'&&d.recommended);
const initial=attachPracticeBot(E.createMatch({...botMatchOptions(p,{south,objective:'assault'}),seed:11}),p.id);
function deny(t){
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new DOMException('Storage denied','SecurityError')}});
 t.after(()=>old?Object.defineProperty(globalThis,'localStorage',old):delete globalThis.localStorage);
}
test('Denied getter still allows selecting a rival and seeing Challenge',t=>{
 deny(t);
 let view='';
 const row={dataset:{aiProfile:p.id}},root={querySelector:()=>({}),querySelectorAll:q=>q==='[data-ai-profile]'?[row]:[]};
 const old=globalThis.document;globalThis.document={querySelector:()=>root};
 t.after(()=>globalThis.document=old);
 openBotOpponents({content,modal:html=>view=html});
 assert.match(view,/Practice Hall/);row.onclick();assert.match(view,/id="ai-challenge"/);
});
test('Denied getter returns failed receipt instead of throwing',t=>{
 deny(t);assert.equal(savePracticeResult({...initial,phase:'ended',winner:'S'},initial),'failed');
});
test('Malformed history row cannot block a rival profile',()=>{
 assert.equal(practiceOpponentStats(p.id,{getItem:()=>JSON.stringify({results:[null,{id:p.id,result:'won'}]})}).wins,1);
});
