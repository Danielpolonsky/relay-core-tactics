import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {createTraining,current,advance,allowed} from '../dist/training.js';
import {instruction} from '../dist/training-view.js';

E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));

function order(run){
 const spec=current(run.s,run.step,run.version);
 if(spec.expect==='end')return {type:'end'};
 if(spec.expect==='cycle')return {type:'cycle',cardId:spec.id};
 if(spec.expect==='ultimateSignal')return {type:'ultimateSignal',targetId:spec.targetId};
 if(run.step==='finish')return {type:'basic',action:'jab',actorId:'S:sentinel',targetId:'N:matriarch'};
 const mode=spec.action||(spec.expect==='play'?'printed':spec.expect);
 const found=E.legalActions(run.s,{mode,actorId:spec.actorId,cardId:spec.expect==='play'?spec.id:null}).find(c=>allowed(run.s,run.step,c,run.version));
 assert.ok(found,run.step+' has no legal guided order');
 return found;
}
// Visit every checkpoint of a battle, as a returning player could resume at any of them.
function visit(n,version,check){
 let run={...createTraining(n,21,version),version};
 for(let i=0;run.step&&i<80;i++){
  const spec=current(run.s,run.step,version);
  check(run,spec);
  if(spec.freeplay)return;
  const event=['inspect','crew','eye','next','actions'].includes(spec.expect)?{type:spec.expect,id:spec.id||'S:zip'}:order(run);
  run={...advance(run.s,run.step,event,version),version};
 }
}
const ui=run=>({step:run.step,hint:0,units:run.s.units,cards:run.s.cardInstances,actor:null,card:null,mode:null});

test('Crew and cards share one view, so no checkpoint sends the player to another',()=>{
 let checked=0;
 for(const [version,battles] of [[3,[1,3]],[2,[1,2,3]]])for(const n of battles)visit(n,version,(run,spec)=>{
  checked++;
  const said=[instruction(spec,{...ui(run),version}),spec.text,...spec.hints,...Object.values(spec.cues||{})].join(' ');
  assert.doesNotMatch(said,/(Open|Switch to|back to|under|Tap) (Crew|Actions)\b/,version+':'+n+':'+run.step);
 });
 assert.ok(checked>20);
});

// Short screens drop the lesson's title to keep the board clear, so a line may
// never lean on it. Any "it" or "he" must follow the name it stands for.
test('Every live lesson line names who it means without its title',()=>{
 const seen=new Set();
 for(const n of [1,3])visit(n,3,(run,spec)=>{
  for(const line of new Set([spec.text,...spec.hints,...Object.values(spec.cues||{})])){
   const at=run.step+': '+line,pronoun=line.search(/\b(it|its|he|him|his|she|her|they|them|their|this one)\b/i);
   if(pronoun>=0)assert.match(line.slice(0,pronoun),/\b(Kiro|Volt|Ram|Mycel|Sleet|Scrapper|Wintermere|general|crew member|War Protocol|Capacitor|Crossfire|Overload|Ram Order|Pylon|ultimate|lit hex)\b/,at);
   assert.match(line,/\b(Tap|tap|Drag|Slide|hold|Defeat|Get|Move|Overdrive|Ram|Crossfire|Finish)\b/,at+' says what to do');
   assert.ok(!seen.has(line),at+' is said twice');seen.add(line);
  }
 });
 assert.ok(seen.size>35);
});
