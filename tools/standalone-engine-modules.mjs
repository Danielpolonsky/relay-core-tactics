import path from 'node:path';

// The hosted release and single-file game follow the same local module edges.
// Keep import(), side-effect imports and re-exports, including revision queries.
export function mapImports(name,source,convert){
 const reference=/(\b(?:from\s*|import\s*\(\s*|import\s*))(['"`])(\.{1,2}\/[^'"`\s?#]+?\.m?js)(?:[?#][^'"`\s]*)?\2/g;
 return source.replace(reference,(_,start,quote,specifier)=>{
  const relative=path.posix.join(path.posix.dirname(name),specifier);
  if(relative.startsWith('../'))throw Error('Module outside release: '+name+' → '+specifier);
  return start+JSON.stringify(convert(relative));
 });
}

export function moduleEncoder(read,moduleURL){
 const compiled=new Map();
 function embedded(name,chain=[]){
  if(compiled.has(name))return compiled.get(name);
  if(chain.includes(name)||!name.match(/\.m?js$/)||name.startsWith('../')||path.isAbsolute(name))throw Error('Unexpected standalone module dependency: '+[...chain,name].join(' → '));
  const text=mapImports(name,read(name),child=>embedded(child,[...chain,name]));
  const url=moduleURL(text,name);
  compiled.set(name,url);
  return url;
 }
 return embedded;
}
