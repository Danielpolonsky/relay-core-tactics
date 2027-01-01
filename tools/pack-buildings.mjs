// Lay the building rigs out for the hosted game, leaving crew and generals exactly as they are.
//   node tools/pack-buildings.mjs SOURCE
// SOURCE holds <id>/rig.js for every building in content.json. The files are the ones tools/pack-rigs.mjs describes; a building has one view.
// It refreshes the building lines of dist/ferry/crew/rig-list.js and the RIG_FILES line of dist/sw.js, and drops players no rig uses.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const from=path.resolve(process.argv[2]||''),dist=path.resolve(import.meta.dirname,'../dist'),out=path.join(dist,'rigs')
const C=JSON.parse(fs.readFileSync(dist+'/content.json')),ids=C.buildings.map(b=>b.id).sort()
const lost=ids.filter(id=>!fs.existsSync(path.join(from,id,'rig.js')))
if(!process.argv[2]||lost.length)throw Error('Usage: node tools/pack-buildings.mjs SOURCE. No rig for '+lost.join(', '))
const picture=(file,url)=>fs.writeFileSync(path.join(out,file+'.webp'),Buffer.from(url.slice(url.indexOf(',')+1),'base64'))
for(const id of ids){
 const lines=fs.readFileSync(path.join(from,id,'rig.js'),'utf8').replaceAll('\r','').split('\n'),i=lines.findIndex(l=>l.startsWith('const DATA='))
 const data=JSON.parse(lines[i].slice('const DATA='.length).replace(/;?\s*$/,''))
 picture(id+'-front',data.still.front);picture(id,data.image);delete data.image;delete data.still
 if(fs.existsSync(path.join(out,id+'-back.webp')))fs.copyFileSync(path.join(out,id+'-front.webp'),path.join(out,id+'-back.webp')) // the first eleven keep their old second name
 const code=lines.toSpliced(i,1).map(l=>l
  .replace(/^export const id=DATA\.id,image=DATA\.image,sheet=DATA\.sheet,still=DATA\.still,/,'const id=DATA.id,sheet=DATA.sheet,')
  .replace(/^export (const|function) /,'$1 ')).join('\n').trim()
 if(/^\s*(?:export|import)\b|DATA\.(?:image|still)/m.test(code))throw Error(id+' has a player this cannot split')
 const engine='engine-'+createHash('sha256').update(code).digest('hex').slice(0,8)+'.js'
 fs.writeFileSync(path.join(out,engine),'export default DATA=>{\n'+code+'\nreturn {id,sheet,tall,MAX,info,rects,make}\n}\n')
 fs.writeFileSync(path.join(out,id+'.js'),`import player from './${engine}'\nexport default player(${JSON.stringify(data)})\n`)
}
const used=new Set(fs.readdirSync(out).filter(f=>f.endsWith('.js')&&!f.startsWith('engine-')).map(f=>fs.readFileSync(path.join(out,f),'utf8').match(/from '\.\/(engine-\w+\.js)'/)?.[1]))
for(const f of fs.readdirSync(out))if(f.startsWith('engine-')&&!used.has(f))fs.rmSync(path.join(out,f))
const HIGH={};for(const id of ids)HIGH[id]=Math.round((await import(pathToFileURL(path.join(out,id+'.js')))).default.tall*.252)
const PLANS=Object.fromEntries(C.cards.filter(c=>ids.includes(c.effect?.buildingId)).map(c=>[c.id,c.effect.buildingId]))
const BUILDERS=Object.fromEntries(C.buildings.filter(b=>b.builderId).map(b=>[b.builderId,b.id]))
const list=path.join(dist,'ferry/crew/rig-list.js');let text=fs.readFileSync(list,'utf8').replaceAll('\r','')
text=text.replace(/^\/\/ Who builds what without a card\.\n|^export const BUILDERS=.*\n/gm,'')
 .replace(/^export const BUILDINGS=.*$/m,()=>'export const BUILDINGS='+JSON.stringify(HIGH))
 .replace(/^export const PLANS=.*$/m,()=>'export const PLANS='+JSON.stringify(PLANS)+'\n// Who builds what without a card.\nexport const BUILDERS='+JSON.stringify(BUILDERS))
fs.writeFileSync(list,text)
const files=fs.readdirSync(out).sort(),worker=path.join(dist,'sw.js')
fs.writeFileSync(worker,fs.readFileSync(worker,'utf8').replace(/^const RIG_FILES=.*;/m,()=>'const RIG_FILES='+JSON.stringify(files.map(f=>'rigs/'+f))+';'))
console.log(ids.length,'buildings,',files.length,'files in dist/rigs,',(ids.reduce((n,id)=>n+['.js','.webp','-front.webp'].reduce((m,e)=>m+fs.statSync(path.join(out,id+e)).size,0),0)/1048576).toFixed(2),'MiB of buildings')
