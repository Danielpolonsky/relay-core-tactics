import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
// Development-only durable storage. Production uses strongly consistent Netlify Blobs.
export function localStore(directory){
 fs.mkdirSync(directory,{recursive:true});
 const file=key=>path.join(directory,createHash('sha256').update(key).digest('hex')+'.json');
 const read=key=>{try{return JSON.parse(fs.readFileSync(file(key),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
 return {
  async getWithMetadata(key){const entry=read(key);return entry?{data:entry.data,etag:String(entry.version)}:null;},
  async set(key,value,options={}){const old=read(key);if(options.onlyIfNew&&old||options.onlyIfMatch!==undefined&&String(old?.version)!==options.onlyIfMatch)return {modified:false};const version=(old?.version||0)+1;fs.writeFileSync(file(key),JSON.stringify({version,data:JSON.parse(value)}));return {modified:true,etag:String(version)};}
 };
}
