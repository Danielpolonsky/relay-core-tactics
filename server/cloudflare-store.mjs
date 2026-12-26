// A collection contains every settlement and reveal so a retry can never
// pay twice. Keep existing inline JSON readable, including on partial rollout.
// The marker is deliberately not JSON. A pre-paging reader fails closed.
const prefix='@relay-collection-v1:';
const pageSize=1_000_000;
const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const head='SELECT value, version FROM relay_records WHERE namespace = ? AND key = ?';
const collection=(ns,key)=>ns==='progression'&&key.startsWith('collections/');
const pageNamespace=key=>'progression-pages/'+key;

function pagesFor(value){
 // encodeInto stops at a complete Unicode code point, even on a page boundary.
 if(value.length<=Math.floor(pageSize/3))return [];
 const buffer=new Uint8Array(pageSize),pages=[];
 for(let pos=0;pos<value.length;){
  const {read,written}=encoder.encodeInto(value.slice(pos),buffer);
  pos+=read;
  if(!pages.length&&pos===value.length)return [];
  pages.push(decoder.decode(buffer.subarray(0,written)));
 }
 return pages;
}

async function readCollection(db,namespace,key){
 // Reread the head together with its pages in a single snapshot. A newer
 // version may already have replaced the marker from the initial lookup.
 const {results:[row,...pages]}=await db.prepare(
  'SELECT 0 AS part, value, version FROM relay_records WHERE namespace = ? AND key = ? '+
  'UNION ALL SELECT CAST(key AS INTEGER), value, version FROM relay_records WHERE namespace = ? ORDER BY part'
 ).bind(namespace,key,pageNamespace(key)).all();
 if(!row||row.part!==0)throw Error('Missing collection header');
 if(row.value.startsWith(prefix)){
  if(!pages.length||row.value!==prefix+pages.length||pages.some((p,i)=>p.part!==i+1||p.version!==row.version))
   throw Error('Incomplete collection pages');
  row.value=pages.map(p=>p.value).join('');
 }
 return row;
}

async function writeCollection(db,namespace,key,options,pages,save){
 // D1 runs the batch in one transaction. A failed CAS is a *successful*
 // statement affecting zero rows, so every page change needs its own guard.
 const where=' FROM relay_records WHERE namespace = ? AND key = ?';
 const guard=options.onlyIfNew?'NOT EXISTS (SELECT 1'+where+')':
  options.onlyIfMatch!==undefined?'EXISTS (SELECT 1'+where+' AND version = ?)':'1';
 const args=options.onlyIfNew?[namespace,key]:
  options.onlyIfMatch!==undefined?[namespace,key,Number(options.onlyIfMatch)]:[];
 const ns=pageNamespace(key);
 const batch=[db.prepare('DELETE FROM relay_records WHERE namespace = ? AND '+guard).bind(ns,...args)];
 for(const [i,page] of pages.entries()){
  batch.push(db.prepare(
   'INSERT INTO relay_records (namespace,key,value,version) SELECT ?,?,?,COALESCE((SELECT version'+where+'),0)+1 WHERE '+guard
  ).bind(ns,String(i+1),page,namespace,key,...args));
 }
 const results=await db.batch([...batch,save]);
 return results.at(-1).results[0];
}

// Atomic D1 writes preserve the existing room/account revision checks.
export function cloudflareStore(database,namespace) {
 const db=database.withSession('first-primary');
 return {
  async getWithMetadata(key) {
   let row=await db.prepare(head).bind(namespace,key).first();
   if(row&&collection(namespace,key)&&row.value.startsWith(prefix))row=await readCollection(db,namespace,key);
   return row?{data:JSON.parse(row.value),etag:String(row.version)}:null;
  },
  async set(key,value,options={}) {
   const isCollection=collection(namespace,key);
   const pages=isCollection?pagesFor(value):[];
   if(pages.length)value=prefix+pages.length;
   let query,values;
   if(options.onlyIfNew) {
    query='INSERT INTO relay_records (namespace, key, value, version) VALUES (?, ?, ?, 1) ON CONFLICT(namespace, key) DO NOTHING RETURNING version';
    values=[namespace,key,value];
   } else if(options.onlyIfMatch!==undefined) {
    query='UPDATE relay_records SET value = ?, version = version + 1 WHERE namespace = ? AND key = ? AND version = ? RETURNING version';
    values=[value,namespace,key,Number(options.onlyIfMatch)];
   } else {
    query='INSERT INTO relay_records (namespace, key, value, version) VALUES (?, ?, ?, 1) ON CONFLICT(namespace, key) DO UPDATE SET value = excluded.value, version = relay_records.version + 1 RETURNING version';
    values=[namespace,key,value];
   }
   const save=db.prepare(query).bind(...values);
   // Inline replacements also retire any old pages. Small single-statement
   // stores have no pages. Never fall back to a split non-atomic write.
   const row=pages.length||(isCollection&&!options.onlyIfNew&&db.batch)
    ?await writeCollection(db,namespace,key,options,pages,save):await save.first();
   return row?{modified:true,etag:String(row.version)}:{modified:false};
  }
 };
}
