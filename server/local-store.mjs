import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
// Development-only durable storage. Replace a complete record in one rename.
export function localStore(directory){
 fs.mkdirSync(directory,{recursive:true});
 const file=key=>path.join(directory,createHash('sha256').update(key).digest('hex')+'.json');
 const read=key=>{try{return JSON.parse(fs.readFileSync(file(key),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
 return {
  async getWithMetadata(key){const entry=read(key);return entry?{data:entry.data,etag:String(entry.version)}:null;},
  async set(key,value,options={}){
   const old=read(key);
   if(options.onlyIfNew&&old||options.onlyIfMatch!==undefined&&String(old?.version)!==options.onlyIfMatch)return {modified:false};
   const version=(old?.version||0)+1,destination=file(key),temp=destination+'.'+randomUUID()+'.tmp';
   const bytes=JSON.stringify({version,data:JSON.parse(value)});
   try{
    fs.writeFileSync(temp,bytes,{flag:'wx',mode:0o600});
    fs.renameSync(temp,destination);
   }catch(error){
    if(error.code!=='EEXIST')fs.rmSync(temp,{force:true});
    throw error;
   }
   return {modified:true,etag:String(version)};
  }
 };
}
