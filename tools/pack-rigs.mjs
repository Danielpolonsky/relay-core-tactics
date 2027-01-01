// Lay the finished board rigs out for the hosted game, one unit at a time.
//   node tools/pack-rigs.mjs SOURCE
// SOURCE holds rig/<id>/rig.js (crew and generals), gb/<id>/rig.js (buildings; leave gb out to keep them) and
// units.js (crew with painted frames), and board.json when the maker already knows the
// sizes: {id:{size:[front,back],grow}}. The rigs are made elsewhere; this only splits
// each one into code, sheet and still pictures, so a match loads just its own units:
//   dist/rigs/<id>.js          that unit's own data
//   dist/rigs/<id>.webp        its sheet
//   dist/rigs/<id>-front.webp  its still, and -back.webp for crew
//   dist/rigs/engine-*.js      the player several rigs share
//   dist/ferry/crew/rig-list.js   who has one, how tall they stand, which card builds what
// It also refreshes the RIG_FILES line of dist/sw.js.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const from=path.resolve(process.argv[2]||''),dist=path.resolve(import.meta.dirname,'../dist'),out=path.join(dist,'rigs')
if(!process.argv[2]||!fs.existsSync(from+'/rig'))throw Error('Usage: node tools/pack-rigs.mjs SOURCE')
const sharp=createRequire(process.env.SHARP_FROM||import.meta.url)('sharp')
const C=JSON.parse(fs.readFileSync(dist+'/content.json')),round=(v,n)=>+v.toFixed(n)
// Without a gb folder the buildings tools/pack-buildings.mjs laid out stay exactly as they are.
const keep=fs.existsSync(from+'/gb')?[]:C.buildings.map(b=>b.id),kept=f=>keep.some(id=>f===id+'.js'||f===id+'.webp'||f===id+'-front.webp'||f===id+'-back.webp')
fs.mkdirSync(out,{recursive:true})
const player=f=>fs.readFileSync(path.join(out,f),'utf8').match(/from '\.\/(engine-\w+\.js)'/)?.[1],held=new Set(fs.readdirSync(out).filter(f=>f.endsWith('.js')&&kept(f)).map(player))
for(const f of fs.readdirSync(out))if(!kept(f)&&!held.has(f))fs.rmSync(path.join(out,f))
const picture=(file,url)=>fs.writeFileSync(path.join(out,file+'.webp'),Buffer.from(url.slice(url.indexOf(',')+1),'base64'))
const engines=new Map()
// Every rig is the same player around its own DATA. Keep one copy of each player.
function split(id,file){
 const lines=fs.readFileSync(file,'utf8').replaceAll('\r','').split('\n'),i=lines.findIndex(l=>l.startsWith('const DATA='))
 const data=JSON.parse(lines[i].slice('const DATA='.length).replace(/;?\s*$/,''))
 for(const [view,url] of Object.entries(data.still))picture(id+'-'+view,url)
 picture(id,data.image);delete data.image;delete data.still
 const code=lines.toSpliced(i,1).map(l=>l
  .replace(/^export const id=DATA\.id,image=DATA\.image,sheet=DATA\.sheet,still=DATA\.still,/,'const id=DATA.id,sheet=DATA.sheet,')
  .replace(/^export (const|function) /,'$1 ')).join('\n').trim()
 if(/^\s*(?:export|import)\b|DATA\.(?:image|still)/m.test(code))throw Error(id+' has a player this cannot split')
 const key=createHash('sha256').update(code).digest('hex').slice(0,8)
 if(!engines.has(key)){engines.set(key,'engine-'+key+'.js');fs.writeFileSync(path.join(out,'engine-'+key+'.js'),'export default DATA=>{\n'+code+'\nreturn {id,sheet,tall,MAX,info,rects,make}\n}\n')}
 fs.writeFileSync(path.join(out,id+'.js'),`import player from './${engines.get(key)}'\nexport default player(${JSON.stringify(data)})\n`)
}
// How large a still is in board units, and how much of its height is painted.
const board=fs.existsSync(from+'/board.json')?JSON.parse(fs.readFileSync(from+'/board.json')):{}
async function size(id){
 const R=(await import(pathToFileURL(path.join(out,id+'.js')))).default,all=[]
 for(const view of ['front','back']){
  const {data,info:{width:w,height:h}}=await sharp(path.join(out,id+'-'+view+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let a=h,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>60){a=Math.min(a,y);b=Math.max(b,y)}
  const fill=(b-a+1)/h;all.push(round(board[id]?.size[all.length/2]??R.tall/fill,1),round(fill,4))
 }
 if(board[id])all.push(round(board[id].grow,3))
 return all
}
const ids=dir=>fs.readdirSync(path.join(from,dir)).filter(id=>fs.existsSync(path.join(from,dir,id,'rig.js'))).sort()
const {units}=await import(pathToFileURL(path.join(from,'units.js')))
const crew=ids('rig').filter(id=>!units[id]),buildings=keep.length?[]:ids('gb'),SIZE={}
for(const id of crew){split(id,path.join(from,'rig',id,'rig.js'));SIZE[id]=await size(id)}
for(const id of buildings)split(id,path.join(from,'gb',id,'rig.js'))
// Painted frames: the sheet and stills go out as files, the numbers stay.
for(const [id,{image,still,...data}] of Object.entries(units)){
 picture(id,image);for(const [view,url] of Object.entries(still))picture(id+'-'+view,url)
 fs.writeFileSync(path.join(out,id+'.js'),'export default '+JSON.stringify({id,...data})+'\n')
 // Their still is the first painting, at that painting's own scale.
 SIZE[id]=['front','back'].flatMap(v=>[round(data.scale[v]*data.cell,1),round(-data.views[v].idle.f[0][5]/data.cell,4)])
}
const active=[...C.characters.filter(c=>!c.legacy),...C.generals].map(c=>c.id),lost=[...active.filter(id=>!SIZE[id]),...C.buildings.map(b=>b.id).filter(id=>!fs.existsSync(path.join(out,id+'.js')))]
if(lost.length)throw Error('No rig for '+lost.join(', '))
const list=path.join(dist,'ferry/crew/rig-list.js'),lines=n=>fs.readFileSync(list,'utf8').replaceAll('\r','').match(new RegExp('(?:^// .*\\n)?^export const '+n+'=.*\\n','m'))?.[0]||''
const HIGH={};for(const id of buildings)HIGH[id]=Math.round((await import(pathToFileURL(path.join(out,id+'.js')))).default.tall*.252)
const PLANS=Object.fromEntries(C.cards.filter(c=>buildings.includes(c.effect?.buildingId)).map(c=>[c.id,c.effect.buildingId]))
// Generals are on the board before any animation requests can finish.
// Include both views in the board bundle, including the single-file edition.
const GENERALS={}
for(const {id} of C.generals){
 GENERALS[id]={}
 for(const view of ['front','back']){
  const image=await sharp(path.join(out,id+'-'+view+'.webp')).resize(192).webp({quality:84}).toBuffer()
  GENERALS[id][view]='data:image/webp;base64,'+image.toString('base64')
 }
}
const structures=keep.length?['BUILDINGS','PLANS','BUILDERS'].map(lines).join(''):`// How far a building stands above its foot, in board units.
export const BUILDINGS=${JSON.stringify(HIGH)}
export const PLANS=${JSON.stringify(PLANS)}
`
fs.writeFileSync(list,`// Written by tools/pack-rigs.mjs. Who has a board rig in dist/rigs, and which card builds what.
// The size of the still in board units and the share of it the figure fills, front then back;
// a fifth number is how much larger than that the unit stands on the board.
export const CREW=${JSON.stringify(SIZE)}
export const PAINTED=${JSON.stringify(Object.keys(units))}
${structures}export const GENERALS=${JSON.stringify(GENERALS)}
`)
const files=fs.readdirSync(out).sort(),worker=path.join(dist,'sw.js'),text=fs.readFileSync(worker,'utf8'),line='const RIG_FILES='+JSON.stringify(files.map(f=>'rigs/'+f))+';'
if(/^const RIG_FILES=.*;/m.test(text))fs.writeFileSync(worker,text.replace(/^const RIG_FILES=.*;/m,()=>line))
console.log(crew.length,'rigs,',Object.keys(units).length,'painted,',buildings.length,'buildings,',engines.size,'players,',files.length,'files,',(files.reduce((n,f)=>n+fs.statSync(path.join(out,f)).size,0)/1048576).toFixed(1),'MiB')
