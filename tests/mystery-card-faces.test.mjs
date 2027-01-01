import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const at=p=>new URL('../dist/'+p,import.meta.url),read=p=>fs.readFileSync(at(p)),hash=b=>createHash('sha256').update(b).digest('hex');
const cards=JSON.parse(read('content.json')).cards.filter(c=>!c.fort&&c.effect.handler!=='mantle'),manifest=JSON.parse(read('foliage/locked/manifest.json'));
test('all original mystery lock faces retain native portrait raster and exact approved source generation provenance',()=>{
 assert.equal(cards.length,143);assert.equal(Object.keys(manifest).length,143);
 for(const c of cards){const id=c.id,m=manifest[id],b=read('foliage/locked/'+id+'.webp');assert.equal(m.sourceSVG,hash(read('foliage-atmosphere/'+id+'.svg')),id);assert.equal(hash(b),m.sha256,id);assert.equal(b.length,m.bytes,id);assert.equal(m.darkNamePixels,0,id);assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');const at=b.indexOf('VP8L');assert(at>=0,id);assert.equal(b[at+8],47,id);
 const dims=b.readUInt32LE(at+9);assert.equal((dims&0x3fff)+1,330,id);assert.equal(((dims>>>14)&0x3fff)+1,490,id);
 assert([363,387].includes(m.plaqueTop),id);
 }
});
test('critical first-paint mystery card variants are exact bytes, not rescaled source or viewport fragments',()=>{
 const b=read('garden/menu-first-paint.bin'),n=b.readUInt32BE(0),table=JSON.parse(b.subarray(4,4+n));
 const entries=Object.entries(table).filter(([path])=>path.startsWith('foliage/locked/'));assert.equal(entries.length,20);
 for(const [p,[offset,len,exact]] of entries){assert.equal(exact,1,p);assert.deepEqual(b.subarray(4+n+offset,4+n+offset+len),read(p),p);}
});
