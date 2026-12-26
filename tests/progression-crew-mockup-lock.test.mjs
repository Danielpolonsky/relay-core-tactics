import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderCrewProgression} from '../dist/progression/crew-view.js';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {newCollection,viewItem,applyCommand,validateCollection} from '../dist/progression/collection.js';
import {getRarity} from '../dist/rarity.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../dist/'+p,import.meta.url)));
const content=read('content.json'),data=read('campaign/catalog.private.json');
const catalog=compileStagingCatalog({rows:data.rows,content,rules:data.rules,acceptedChoices:data.acceptedChoices,rarities:Object.fromEntries(data.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});
const fixture=()=>{const p=newCollection(catalog,{starters:['wisp']});p.items.wisp.level=5;p.items.wisp.copies=viewItem(catalog,p,'wisp').copiesRequired;p.stamps=2;validateCollection(p,catalog);return p;};
const show=(p,tab)=>renderCrewProgression({content,catalog,snapshot:()=>p,view:id=>viewItem(catalog,p,id),campaign:()=>({tracks:[{faction:'aliens',owned:true}]})},{crewId:'wisp',tab});
test('painted crew glyphs come only from real owned levels/copies and update after legal upgrade',()=>{
 let p=fixture(),v=viewItem(catalog,p,'wisp'),html=show(p,'upgrade');
 assert.match(html,/aria-label="Level 5"/);assert(html.includes('aria-label="Copies: '+v.copiesOwned+'/'+v.copiesRequired+'"'));
 assert.match(html,/class="cp-ink"/);assert.match(html,/aria-label="Lv 6"/);
 p=applyCommand(catalog,p,{type:'upgrade',id:'wisp'});v=viewItem(catalog,p,'wisp');html=show(p,'upgrade');
 assert.equal(v.level,6);assert.equal(v.copiesOwned,0);
 assert.match(html,/aria-label="Level 6"/);assert(html.includes('aria-label="Copies: 0/'+v.copiesRequired+'"'));
 assert.match(html,/aria-label="Lv 7"/);assert.match(html,/class="cp-ink-fallback">7<\/span>/);
 assert.doesNotMatch(html,/aria-label="Level 5"/);
});
test('painted Research Points follow actual independent persisted point state and true rule amounts',()=>{
 let p=fixture();p.stamps=1;validateCollection(p,catalog);
 let html=show(p,'research');assert(html.includes('>1/'+catalog.rules.stampCost+' Research Points<'));
 assert(html.includes('aria-valuenow="1"'));assert.match(html,/data-cp-action="track"[^>]*>Pin Wisp<\/button>/);
 p=applyCommand(catalog,p,{type:'track',id:'wisp'});html=show(p,'research');
 assert.match(html,/data-cp-action="track"[^>]*>Unpin Wisp<\/button>/);
 assert(html.includes('Reward: '+catalog.rules.researchCopies[catalog.byId.wisp.rarity]+' Wisp copies'));
 assert(html.includes('Qualifying loss or draw'));assert(html.includes('+'+catalog.rules.stampWin+' Research Point'+(catalog.rules.stampWin===1?'':'s')));assert(!html.includes('stamps</'))
});
