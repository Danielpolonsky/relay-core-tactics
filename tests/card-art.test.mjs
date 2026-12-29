// Card illustrations: every drawing belongs to a real card, the Circuit and neutral sets are complete,
// and each drawing is a well-formed fragment that stays inside its 64×64 box.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {painting} from '../dist/ferry/cards.js';
import {CARD_ART,cardIllustration,hasCardArt} from '../dist/card-art.js';
const C=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));
const byId=Object.fromEntries(C.cards.map(c=>[c.id,c])),crew=Object.fromEntries(C.characters.map(c=>[c.id,c]));
const factionOf=c=>c.kind==='signature'?crew[c.actor]?.faction:c.faction||'neutral';
// Factions whose spells are fully illustrated. Add a faction here when its batch lands (see CARD_ART.md).
const DONE=['robots','aliens','squirrels','frost','neutral'];
test('every illustration belongs to a real card',()=>{for(const id of Object.keys(CARD_ART))assert.ok(byId[id],'unknown card id '+id);});
test('finished factions have art for every non-building card',()=>{
 const missing=C.cards.filter(c=>DONE.includes(factionOf(c))&&c.effect.handler!=='build'&&!(c.id.startsWith('family_')?/fc-sheet-[0-7]\b/.test(painting(c.id)):hasCardArt(c.id))).map(c=>c.id);
 assert.deepEqual(missing,[],'cards still missing art');
});
test('drawings are well-formed and self-contained',()=>{
 for(const id of Object.keys(CARD_ART)){const svg=cardIllustration(id,48);
  assert.match(svg,/^<svg class="card-illo" viewBox="-32 -32 64 64"/);
  assert.ok(!/<(text|image|script|foreignObject)\b/.test(svg),id+': shapes only — no text, images or scripts');
  assert.ok(!/url\(|href=/.test(svg),id+': no external references or gradients by id');
  const open=(svg.match(/<g\b/g)||[]).length,close=(svg.match(/<\/g>/g)||[]).length;assert.equal(open,close,id+': balanced <g> groups');
  assert.ok(svg.length<4000,id+': keep each drawing small ('+svg.length+' chars)');}
});
test('cards without art fall back cleanly',()=>{assert.equal(cardIllustration('no_such_card'),'');assert.equal(hasCardArt('no_such_card'),false);});
