import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');

test('Settings, package and offline release use the same new Relay version',()=>{
 const {version}=JSON.parse(read('package.json'));
 assert.match(version,/^\d+\.\d+\.\d+(?:-private\.[1-9]\d*)?$/);
 assert.ok(read('dist/ferry/bug-report.js').includes("const REPORT_VERSION='"+version+"'"));
 const lock=JSON.parse(read('package-lock.json'));
 assert.equal(lock.version,version);
 assert.equal(lock.packages[''].version,version);
 const view=read('dist/ferry/world.js');
 assert.ok(view.includes("const RELEASE_VERSION='"+version+"'"));
 assert.ok(view.includes("release.textContent='v'+RELEASE_VERSION"));
 const sw=read('dist/sw.js');
 assert.ok(sw.includes("const VERSION='relay-ferry-v"+version+"-"));
 assert.ok(JSON.parse(sw.match(/const UPDATED=new Set\((.+?)\);/)[1]).includes('ferry/world.js'));
 const prior=sw.match(/const PRIOR='([^']+)'/)[1];
 const base=read('tests/menu-assets.test.mjs').match(/base='([a-f0-9]{40})'/)[1];
 const old=spawnSync('git',['show',base+':dist/sw.js'],{cwd:root,encoding:'utf8'});
 if(old.status===0)assert.ok(old.stdout.includes("const VERSION='"+prior+"'"));
 const prev=prior.match(/^relay-ferry-v(\d+\.\d+\.\d+)-/);
 if(prev)assert.ok(version.localeCompare(prev[1],'en',{numeric:true})>0,'Bump the live version');
});
