import legacyFixture from './legacy-content.mjs';
import {readFileSync} from 'node:fs';
import * as engine from '../dist/engine.js';
import {compileCatalog} from '../dist/progression/catalog.js';
import {createCabinet} from '../dist/progression/client.js';
import {STAGING_RULES} from '../dist/progression/tuning.js';
import {getRarity} from '../dist/rarity.js';
export const content=structuredClone(legacyFixture);engine.configure(content);
const rows=[['crew',content.characters],['general',content.generals],['spell',content.cards]].flatMap(([kind,defs])=>defs.map(d=>{
 const ownerId=kind==='spell'&&d.kind==='signature'?d.actor:null;
 return {id:d.id,kind,ownerId,faction:d.faction||engine.CH[ownerId]?.faction||'neutral',rarity:getRarity(kind==='spell'?'card':'unit',d.id)};}));
export const c=compileCatalog({content,rows,rules:STAGING_RULES});
export function localMemory(){const data=new Map();let chain=Promise.resolve();return {data,transact:(key,fn)=>{const op=chain.then(()=>{const x=fn(structuredClone(data.get(key)));data.set(key,structuredClone(x));return structuredClone(x);});chain=op.catch(()=>{});return op;}};}
export const app=(db=localMemory(),accountScope='guest',rest={})=>createCabinet({engine,db,content,stagingCatalog:c,accountScope,...rest});
export {engine};
