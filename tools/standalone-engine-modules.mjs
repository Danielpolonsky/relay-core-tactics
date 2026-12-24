import path from 'node:path';
export function moduleEncoder(read,moduleURL){
const compiled=new Map();
function embedded(name,chain=[]){
 if(compiled.has(name))return compiled.get(name);
 if(chain.includes(name)||!name.endsWith('.js')||name.startsWith('../')||path.isAbsolute(name))throw Error('Unexpected standalone module dependency: '+name);
 const text=read(name).replace(/(\b(?:from\s*|import\s*\(\s*|import\s+))(['"])(\.{1,2}\/[^'"]+?\.js)\2/g,
  (_,start,quote,local)=>start+JSON.stringify(embedded(path.posix.normalize(path.posix.join(path.posix.dirname(name),local)),[...chain,name])));
 const url=moduleURL(text);compiled.set(name,url);return url;
}
 return embedded;
}
