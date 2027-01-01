// Run from the project root after fetching origin/main and preparing the final files.
// Always increment the published version, so re-running before publication is safe.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trimEnd();
const base=git('rev-parse','origin/main');
const previous=JSON.parse(git('show',base+':package.json')).version;
assert.match(previous,/^\d+\.\d+\.\d+$/);
const version=previous.replace(/\d+$/,n=>String(Number(n)+1))+(process.argv.includes('--private')?'-private.5':'');
const prior=git('show',base+':dist/sw.js').match(/const VERSION='([^']+)'/)[1];
const edits=new Map();
function replace(path,pattern,value){
 const input=edits.get(path)??readFileSync(path,'utf8');
 assert.match(input,pattern,'Missing release field in '+path);
 edits.set(path,input.replace(pattern,value));
}
replace('package.json',/"version": "[^"]+"/,'"version": "'+version+'"');
replace('package-lock.json',/^  "version": "[^"]+"/m,'  "version": "'+version+'"');
replace('package-lock.json',/("": \{\s+"name": "[^"]+",\s+"version": )"[^"]+"/,'$1"'+version+'"');
replace('dist/ferry/bug-report.js',/const REPORT_VERSION='[^']+'/, "const REPORT_VERSION='"+version+"'");
replace('dist/ferry/world.js',/const RELEASE_VERSION='[^']+'/, "const RELEASE_VERSION='"+version+"'");

// New files have no predecessor cache entry. Refresh modified files and directory aliases.
const changed=new Set();
const digest=createHash('sha256');
const tracked=git('ls-tree','-r','-z',base,'dist').split('\0').filter(Boolean)
 .map(row=>row.split('\t')).filter(([,path])=>path!=='dist/sw.js'&&existsSync(path));
// Let Git normalize line endings just as it will for publication.
// Include newly added shell assets in the cache digest on the first release.
for(const path of git('diff','--cached','--name-only','--diff-filter=A','-z',base,'--','dist').split('\0').filter(Boolean)){
 if(existsSync(path))tracked.push(['new',path]);
}
const hashes=execFileSync('git',['hash-object','--stdin-paths'],{
 input:tracked.map(([,path])=>path).join('\n')+'\n',encoding:'utf8'
}).trim().split('\n');
for(const [i,[meta,path]] of tracked.entries()){
 const oid=edits.has(path)?execFileSync('git',['hash-object','--path='+path,'--stdin'],{
  input:edits.get(path),encoding:'utf8'
 }).trim():hashes[i];
 const published=meta.split(' ')[2];
 if(oid===published)continue;
 // Some historical files already contain mixed line endings in the repository.
 if(!edits.has(path)&&git('hash-object','--no-filters',path)===published)continue;
 digest.update(path).update(oid);
 const key=path.slice(5);
 // These routes bypass sw.js entirely. Campaign caches only its directory URL.
 if(/^(?:about|privacy|google-auth)\//.test(key))continue;
 if(key!=='campaign/index.html')changed.add(key);
 if(key.endsWith('/index.html')||key==='index.html')changed.add(key.slice(0,-10)||'./');
}
const files=JSON.stringify([...changed].sort());
const cache='relay-ferry-v'+version+'-'+digest.digest('hex').slice(0,16);
const worker='dist/sw.js',test='tests/menu-assets.test.mjs';
replace(worker,/const VERSION='[^']+'/, "const VERSION='"+cache+"'");
replace(worker,/const PRIOR='[^']+'/, "const PRIOR='"+prior+"'");
replace(worker,/const UPDATED=new Set\(.*?\);/,'const UPDATED=new Set('+files+');');
replace(test,/prior='relay-ferry-[^']+'/, "prior='"+prior+"'");
replace(test,/const VERSION='relay-ferry-[^']+'/, "const VERSION='"+cache+"'");
replace(test,/base='[0-9a-f]{40}'/, "base='"+base+"'");
replace(test,/const refreshed=.*?;/,'const refreshed='+files+';');
for(const [path,content] of edits)writeFileSync(path,content);
console.log('Relay v'+version,'from',base,'refreshing',files);
