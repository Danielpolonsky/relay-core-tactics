// Package the same browser and worker module graphs as the hosted game. Keep
// each dependency and asset once, even if several imports use it. This avoids
// recursively expanding data: URLs and creating a second copy of the engine.
import fs from 'node:fs';
import {deflateRawSync} from 'node:zlib';
import {inflateOffline} from './tools/offline-inflate.mjs';
import path from 'node:path';
import {parseArgs} from 'node:util';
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

// app.js loads these only for a signed-in account, which an offline file never
// has (see standalonePractice). Leave them empty rather than shipping dead code.
const accountOnly=new Set(['account-ui-session','crew-view','catalog-view','rewards-view'].map(f=>'progression/'+f+'.js'));

export function packStrings(strings,tokens){
 const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
 if(tokens.length>alphabet.length)throw Error('Packing token needs more than one digit');
 const codes=new Map(tokens.map((t,i)=>[t,'~'+alphabet[i]]));
 codes.set('~','~~');
 const pattern=[...codes.keys()].sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
 const match=new RegExp(pattern,'g');
 return strings.map(text=>text.replace(match,t=>codes.get(t)));
}

// Serialized into the file, no server or import-map support needed. Blob URLs
// remain valid for the entire session, including lazy imports and new workers.
function unpack(resources,archive,entry,workerIndex){
 const [data,styles,modules]=JSON.parse(inflateOffline(...archive));
 Object.assign(resources,data);
 const files=Object.create(null),urls=[];
 const decode=(text,dict)=>text.replace(/~([~0-9a-zA-Z])/g,(_,i)=>i==='~'?'~':dict['0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(i)]);
 const sources=modules.map(code=>decode(code,styles.jsTokens));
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
 for(const sheet of styles.sheets){
  const style=document.createElement('style');
  style.textContent=resolve(decode(sheet,styles.tokens));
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
 for(const [index,source] of sources.entries()){
  const code=index===workerIndex
   ?'('+botBootstrap.toString()+')('+JSON.stringify(sources.slice(0,index+1))+')'
   :resolve(source);
  urls.push(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
 }
 const script=document.createElement('script');
 script.type='module';
 script.src=resolve(entry);
 document.head.append(script);
}

// Review files can be embedded with an opaque origin, no storage and no
// resolvable document base. Keep their practice entirely within this page.
// Do not replace native browser properties or touch an existing guest save.
function temporaryStores(){
 function store(){
  const data=new Map();
  return {
   get length(){return data.size;},
   key:i=>[...data.keys()][i]??null,
   getItem:k=>data.get(String(k))??null,
   setItem:(k,v)=>{data.set(String(k),String(v));},
   removeItem:k=>{data.delete(String(k));},
   clear:()=>data.clear()
  };
 }
 globalThis.relayPreviewLocal=store();
 globalThis.relayPreviewSession=store();
}
const temporaryHead=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline' blob:; img-src blob: data:; font-src blob: data:; media-src blob: data:; connect-src blob: data:; worker-src blob:; base-uri 'none'; form-action 'none'"><script>(${temporaryStores.toString()})()</script>`;
const temporaryCopy=text=>text.replaceAll('Match saves automatically on this device.','Reloading clears this practice match.')
 .replaceAll('Saved on this device','Saved until reload').replaceAll('on this device','in this preview')
 .replaceAll('● SAVED','● TEMP');
function temporaryModule(code){
 return temporaryCopy(code)
  .replace(/\blocalStorage\b/g,'relayPreviewLocal')
  .replace(/\bsessionStorage\b/g,'relayPreviewSession')
  .replace(/\b(?:window|globalThis)\.indexedDB\b/g,'undefined')
  .replaceAll('document.baseURI',"'file:///relay-guest/'");
}

export function buildStandalone(destination,{temporary=false}={}){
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
  styles.push(css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")]*))\s*\)/gi,(original,double,single,bare)=>{
   const value=(double??single??bare).trim();
   if(value.startsWith('data:')||value.startsWith('#'))return original;
   const name=path.posix.join(base,value);
   // Retain the cascade and geometry even for the inactive skins. Empty URLs
   // cannot request a sibling file or accidentally resolve to the HTML page.
   return included(name)?'url("'+media(name)+'")':'url("")';
  }));
  return '';
 }
 const source=read('index.html');
 if(!/<body\b[^>]*class="[^"]*\bferry-ui\b/.test(source))throw Error('Standalone media selection requires the Ferry renderer');
 // Landscapes are selected by map at runtime, including in practice previews.
 for(const file of fs.readdirSync(local('ferry')))if(/\.(png|webp)$/.test(file))media('ferry/'+file);
 const embed=moduleEncoder(name=>{
  if(accountOnly.has(name))return 'export {};';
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
  return temporary?temporaryModule(code):code;
 },code=>'relay-module:'+(modules.push(code)-1));
 const worker=embed('bot-worker.js'),app=embed('app.js');
 let html=source
  .replace(/<!--pwa-->[\s\S]*?<!--\/pwa-->/,'')
  .replace(/<link rel="(?:manifest|preload|modulepreload)"[^>]*>/g,'')
  .replace(/<style>([\s\S]*?)<\/style>|<link rel="stylesheet" href="([^"]+)">/g,(_,inline,file)=>file?style(read(file),path.posix.dirname(file)):style(inline))
  .replaceAll('"icon.svg"','"data:image/svg+xml;base64,'+Buffer.from(read('icon.svg')).toString('base64')+'"')
  .replace('<script type="module" src="app.js"></script>','');
 if(/<link rel="stylesheet"|<script[^>]*\ssrc=/.test(html)||!styles.length)throw Error('Unresolved standalone entry point');
 if(temporary){
  // Never run a second bootstrap that might open the host's real storage.
  const prefix='<head><meta charset="utf-8">';
  if(!html.includes(prefix)||/<script\b/i.test(html))throw Error('Unexpected guest preview shell');
  if(modules.some(code=>/\b(?:localStorage|sessionStorage|indexedDB)\b/.test(code)))throw Error('Unresolved preview storage');
  html=temporaryCopy(html).replace(prefix,()=>prefix+temporaryHead);
 }
 // Lossless CSS packing for the offline size limit. Escape literal tildes first
 // so selectors and quoted text survive without requiring a decompression API.
 // Encode in one pass so replacements never consume adjacent token codes.
 const tokens=[
  '!important','#modal-root','background','display:','border-radius:','box-shadow:','font-size:','position:','linear-gradient(','transform:',
  '.ferry-ui','html.sb:not(','.crew-progression-host','.spell-progression-page','align-items:center','justify-content:center','overflow:hidden',
  'position:absolute','position:relative','color:var(','width:100%','text-align:center','min-width:0','min-height:0','padding:0','margin:0',
  'display:flex','display:grid','display:none','display:block','border:0','box-shadow:none','text-shadow:none','no-repeat','place-items:center','.gallery'
 ];
 // Keep the artwork at full resolution. A separate dictionary for JS
 // compresses repeated source and markup without rewriting syntax.
 const jsTokens=['<','const ','return ','function ',' class="','position','stroke',' fill="','<path d="','</span>','<span','</div>','<div','this.','enumerationWork(','Math.','export ','data-','team','width','length','filter(','shield','false','true','null','Object.','</button>','" aria-label="','faction','name','state','<button ','relay-module:','require',
  'translate','transform','s.collectionRules','s.globalTurn','.includes','targetId','actorId','characterId','character','document.createElement',
  'assets','adjacent','ruleScroll','rarityFont','paper.webp','document.body.classList.contains','s.cardInstances','break','rarity','hidden',
  '.onclick','titleFont','ruleLines','priceIcon','factsFont','background','ultimate'];
 const sheets=packStrings(styles,tokens),sources=packStrings(modules,jsTokens);
 // Keep binary media separately addressable. Compress text together to share
 // dictionary matches between the two catalogs, styles and source modules.
 const data={};
 for(const [name,file] of Object.entries(resources))if(file[0]==='application/json'){data[name]=file;delete resources[name];}
 const raw=Buffer.from(JSON.stringify([data,{tokens,sheets,jsTokens},sources]));
 const archive=[deflateRawSync(raw,{level:9}).toString('base64'),raw.length];
 const script='<script>'+inflateOffline.toString()+';('+unpack.toString()+')('+[resources,archive,app,Number(worker.split(":")[1])].map(serialize).join(',')+')</script>';
 html=html.replace('</body>',()=>script+'</body>');
 for(const f of fs.readdirSync(local('fonts')).filter(f=>f.endsWith('LICENSE.txt')))html+='\n<!-- '+read('fonts/'+f).replaceAll('--','—')+' -->';
 fs.mkdirSync(path.dirname(destination),{recursive:true});
 fs.writeFileSync(destination,html);
 return {bytes:Buffer.byteLength(html),modules:modules.length,resources:Object.keys(resources).length+Object.keys(data).length};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {values,positionals}=parseArgs({allowPositionals:true,options:{temporary:{type:'boolean'}}});
 if(positionals.length>1||values.temporary&&!positionals[0])throw Error('Usage: node build-standalone.mjs [--temporary] OUTPUT.html');
 const destination=positionals[0]||path.join(import.meta.dirname,'RELAY.html');
 const {bytes,modules,resources}=buildStandalone(destination,values);
 console.log('Created standalone game:',destination,Math.round(bytes/1024)+' KB,',modules,'modules,',resources,'resources');
}
