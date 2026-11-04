// Atomic D1 writes preserve the existing room/account revision checks.
export function cloudflareStore(database,namespace) {
 const db=database.withSession('first-primary');
 return {
  async getWithMetadata(key) {
   const row=await db.prepare('SELECT value, version FROM relay_records WHERE namespace = ? AND key = ?').bind(namespace,key).first();
   return row?{data:JSON.parse(row.value),etag:String(row.version)}:null;
  },
  async set(key,value,options={}) {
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
   const row=await db.prepare(query).bind(...values).first();
   return row?{modified:true,etag:String(row.version)}:{modified:false};
  }
 };
}
