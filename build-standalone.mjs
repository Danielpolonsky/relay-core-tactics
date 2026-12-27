// Package the same browser and worker module graphs as the hosted game. Keep
// each dependency and asset once, even if several imports use it. This avoids
// recursively expanding data: URLs and creating a second copy of the engine.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {moduleEncoder} from './tools/standalone-engine-modules.mjs';

const src=path.join(import.meta.dirname,'dist');
const local=name=>{
 const file=path.resolve(src,name);
 if(!file.startsWith(src+path.sep))throw Error('Invalid standalone resource: '+name);
 return file;
};
const read=name=>fs.readFileSync(local(name),'utf8').replaceAll('\r\n','\n');
const serialize=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const types={'.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.json':'application/json'};

// Ferry uses its own landscapes and vector portraits. Some shared rules still
// draw the original paper, controls and battle effects. Keep those at source
// resolution, without packing every legacy theme referenced by dormant CSS.
const sharedArt=new Set([
 'foliage/tricks','foliage/war',
 'lagoon/carving','lagoon/icons','lagoon/kit','lagoon/trim','lagoon/home-wide',
 'garden/boards','garden/folio','garden/page','garden/deck-kit','garden/honors',
 'garden/gear','garden/leaves','garden/jade','garden/maple','garden/walnut',
 'garden/scroll','garden/workshop','garden/new-battle','garden/sign-brass',
 'garden/sign-ember','garden/sign-lagoon','garden/sign-ribbon',
].map(file=>file+'.webp'));
const included=name=>name.startsWith('ferry/')||sharedArt.has(name)||!/^\.(webp|png)$/.test(path.extname(name));

// Serialized into the file, no server or import-map support needed. Blob URLs
// remain valid for the entire session, including lazy imports and new workers.
function unpack(resources,styles,modules,entry,workerIndex){
 const files=Object.create(null),urls=[];
 for(const [name,[type,encoded]] of Object.entries(resources)){
  const bytes=type==='application/json'?JSON.stringify(encoded):
   Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  files[name]=URL.createObjectURL(new Blob([bytes],{type}));
 }
 globalThis.RELAY_STANDALONE=1;
 globalThis.RELAY_MEDIA=files;
 function resolve(text){
  return text.replace(/relay-media:([\w./-]+)/g,(_,name)=>files[name])
   .replace(/relay-module:(\d+)/g,(_,i)=>urls[i]);
 }
 for(const parts of styles){
  const style=document.createElement('style');
  style.textContent=resolve(parts.join('!important'));
  document.head.append(style);
 }
 // Chromium rejects module workers at blob: URLs on opaque file: origins.
 // A classic worker can import its own graph. Build the dependency URLs in
 // that realm, holding early messages only until the real handler is bound.
 function botBootstrap(sources){
  const pending=[],urls=[];
  self.onmessage=e=>pending.push(e);
  for(const source of sources){
   const code=source.replace(/relay-module:(\d+)/g,(_,i)=>urls[i]);
   urls.push(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  }
  import(urls.at(-1)).then(()=>{
   for(const event of pending)self.onmessage(event);
   pending.length=0;
  }).catch(err=>setTimeout(()=>{throw err},0));
 }
 for(const [index,source] of modules.entries()){
  const code=index===workerIndex
   ?'('+botBootstrap.toString()+')('+JSON.stringify(modules.slice(0,index+1))+')'
   :resolve(source);
  urls.push(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
 }
 const script=document.createElement('script');
 script.type='module';
 script.src=resolve(entry);
 document.head.append(script);
}

export function buildStandalone(destination){
 const resources=Object.create(null),styles=[],modules=[],fonts=new Map();
 function media(name){
  if(!resources[name]){
   const type=types[path.extname(name)];
   if(!type)throw Error('Unsupported standalone resource: '+name);
   // Keep catalogs as JSON in the script. Base64 would add a third to
   // the text size and leave too little room for the Playbill artwork.
   if(type==='application/json'){
    const data=JSON.parse(read(name));
    if(JSON.stringify(data).includes('"__proto__":'))throw Error('Unsafe embedded catalog key');
    resources[name]=[type,data];
   }else{
    const data=fs.readFileSync(local(name)).toString('base64');
    // The deck catalog and game can use the same font under different paths.
    // Point both stylesheet references at one resource only if the bytes match.
    if(type==='font/ttf'){
     if(fonts.has(data))return 'relay-media:'+fonts.get(data);
     fonts.set(data,name);
    }
    resources[name]=[type,data];
   }
  }
  return 'relay-media:'+name;
 }
 function style(css,base='.'){
  // Store the repeated priority marker as a JSON list boundary. Joining it
  // back at load time preserves even quoted strings and comments verbatim.
  styles.push(css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")]*))\s*\)/gi,(original,double,single,bare)=>{
   const value=(double??single??bare).trim();
   if(value.startsWith('data:')||value.startsWith('#'))return original;
   const name=path.posix.join(base,value);
   // Retain the cascade and geometry even for the inactive skins. Empty URLs
   // cannot request a sibling file or accidentally resolve to the HTML page.
   return included(name)?'url("'+media(name)+'")':'url("")';
  }).split('!important'));
  return '';
 }
 const source=read('index.html');
 if(!/<body\b[^>]*class="[^"]*\bferry-ui\b/.test(source))throw Error('Standalone media selection requires the Ferry renderer');
 // Landscapes are selected by map at runtime, including in practice previews.
 for(const file of fs.readdirSync(local('ferry')))if(/\.(png|webp)$/.test(file))media('ferry/'+file);
 const embed=moduleEncoder(name=>{
  let code=read(name);
  if(name==='app.js'){
   // Keep the real fetch responses for JSON consumers. This is important for
   // code paths checking response.ok, e.g. evolution descriptions.
   code=code.replace(/fetch\('(content\.json|lessons\.json|campaign\/catalog\.private\.json)'\)/g,(_,f)=>"fetch('"+media(f)+"')")
    .replace("new Worker('bot-worker.js',{type:'module'})",()=>"new Worker('"+worker+"')");
  }
  // A blob: URL has no relative base. Keep the current path semantics for
  // helper modules that derive a base on import. Crew's own worker URL is real.
  if(name!=='crew-motion.js'&&code.includes('import.meta.url')){
   const base='new URL('+JSON.stringify(name)+',document.baseURI).href';
   code=code.replaceAll('import.meta.url',base);
  }
  if(name==='ferry/field.js')code=code.replaceAll('ferry/land${i}.png',"${RELAY_MEDIA['ferry/land'+i+'.png']}");
  if(name==='ferry/world.js')code=code.replaceAll('ferry/land${sheet}.png',"${RELAY_MEDIA['ferry/land'+sheet+'.png']}");
  if(name==='menu-paints.js')code=code.replace("const url=new URL(src,base).href","const url=RELAY_MEDIA[src]||new URL(src,base).href");
  code=code.replace(/(?:\.\/)?((?:ferry|lagoon|foliage|garden)\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png))/g,(original,f)=>included(f)?media(f):original);
  return code;
 },code=>'relay-module:'+(modules.push(code)-1));
 const worker=embed('bot-worker.js'),app=embed('app.js');
 let html=source
  .replace(/<!--pwa-->[\s\S]*?<!--\/pwa-->/,'')
  .replace(/<link rel="(?:manifest|preload|modulepreload)"[^>]*>/g,'')
  .replace(/<style>([\s\S]*?)<\/style>|<link rel="stylesheet" href="([^"]+)">/g,(_,inline,file)=>file?style(read(file),path.posix.dirname(file)):style(inline))
  .replaceAll('"icon.svg"','"data:image/svg+xml;base64,'+Buffer.from(read('icon.svg')).toString('base64')+'"')
  .replace('<script type="module" src="app.js"></script>','');
 if(/<link rel="stylesheet"|<script[^>]*\ssrc=/.test(html)||!styles.length)throw Error('Unresolved standalone entry point');
 const script='<script>('+unpack.toString()+')('+[resources,styles,modules,app,Number(worker.split(":")[1])].map(serialize).join(',')+')</script>';
 html=html.replace('</body>',()=>script+'</body>');
 for(const f of fs.readdirSync(local('fonts')).filter(f=>f.endsWith('LICENSE.txt')))html+='\n<!-- '+read('fonts/'+f).replaceAll('--','—')+' -->';
 fs.mkdirSync(path.dirname(destination),{recursive:true});
 fs.writeFileSync(destination,html);
 return {bytes:Buffer.byteLength(html),modules:modules.length,resources:Object.keys(resources).length};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const destination=process.argv[2]||path.join(import.meta.dirname,'RELAY.html');
 const {bytes,modules,resources}=buildStandalone(destination);
 console.log('Created standalone game:',destination,Math.round(bytes/1024)+' KB,',modules,'modules,',resources,'resources');
}
