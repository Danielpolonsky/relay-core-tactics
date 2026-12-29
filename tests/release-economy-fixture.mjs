// Synthetic server-proof economics harness. This never authenticates a browser,
// issues a true production receipt or enables the live policy against staging.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as E from '../dist/engine.js';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {getRarity} from '../dist/rarity.js';
import {prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
import {TRACKS} from '../dist/progression/campaign.js';
import {validateRewardPolicy,settleVerifiedReward,openEarnedChest} from '../server/chest-economy.mjs';
import {LIVE_REWARD_POLICY} from '../server/release-economy.mjs';
export const content=JSON.parse(readFileSync(new URL('../dist/content.json',import.meta.url)));
const data=JSON.parse(readFileSync(new URL('../dist/campaign/catalog.private.json',import.meta.url)));
E.configure(content);
export const catalog=compileStagingCatalog({content,rows:data.rows,rules:data.rules,acceptedChoices:data.acceptedChoices,rarities:Object.fromEntries(data.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});
export const launchFixture=validateRewardPolicy({...structuredClone(LIVE_REWARD_POLICY),status:'private-test'},catalog,{allowPrivateTest:true});
export const factions=['robots','aliens','squirrels','frost'];
export const deck=f=>E.completeDeck(content.assaultPresets.find(x=>x.id===TRACKS.find(t=>t.faction===f).deckId));
export const played=f=>[...new Set([...deck(f).characters,...E.personalCards(deck(f)),...deck(f).commonCards])];
const dependencies={c:catalog,engine:E,content};
export const starter=f=>chooseStarter(dependencies,prepareAccountCollection(dependencies),f);
export const day=Date.parse('2026-12-23T12:00:00Z');
let seq=0;
export function proof(faction='robots',over={}){
 const matchId='launch-test-'+(++seq),generalId=content.generals.find(x=>x.faction===faction).id;
 const x={matchId,kind:'ranked',stageId:null,arenaId:'lily-pool',seat:'S',account:'tester',opponentAccount:'opponent',startedAt:day-120000,endedAt:day,
  completedPlayerTurns:12,winner:'S',resultReason:'generalDefeated',participationActions:6,opponentParticipationActions:5,contested:true,opponentContested:true,
  generalId,faction,opponentFaction:faction==='robots'?'aliens':'robots',playedCardIds:played(faction),...over};
 x.proofHash=createHash('sha256').update(JSON.stringify(x)).digest('hex');return x;
}
export const zero=max=>0,high=max=>max-1;
export function settle(p,q,policy=launchFixture,rng=zero){return settleVerifiedReward(catalog,p,q,policy,{rng});}
export const open=(profile,chestId,now=day+1)=>openEarnedChest(catalog,profile,chestId,{now});
export function rng(seed){let a=seed>>>0||1;return n=>{a^=a<<13;a^=a>>>17;a^=a<<5;return (a>>>0)%n;};}
