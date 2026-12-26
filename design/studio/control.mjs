import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const [cmd='status',arg,reason]=process.argv.slice(2)
const studio='design/studio/', root=studio+'decisions/', log=root+'events.jsonl'
const digest=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const events=fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(x=>JSON.parse(x)):[]
const latest=events.at(-1)||{state:'exploring'}
const add=e=>{fs.mkdirSync(root,{recursive:true});fs.appendFileSync(log,JSON.stringify({...e,at:new Date().toISOString()})+'\n');console.log(e)}
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const dirs=JSON.parse(fs.readFileSync(studio+'directions.json'))
function reference(screen){
 check(/^[a-z][a-z0-9-]{0,60}$/.test(screen||''),'Use a screen name such as battle')
 if(screen==='battle')check(latest.state==='battle-only','Choose a direction for this battle mockup first')
 else check(latest.state==='approved'&&fs.existsSync(latest.file)&&latest.hash===digest(latest.file),'Approve the rendered battle first')
 const file=studio+'drafts/'+screen+'.png'
 check(fs.existsSync(file)&&fs.readFileSync(file).subarray(0,8).toString('hex')==='89504e470d0a1a0a','Supply the exact PNG mockup at '+file)
 return {screen,file,hash:digest(file),decision:latest.at,id:latest.id}
}
function verify(screen){
 const ref=reference(screen), p=root+screen+'.json'
 check(fs.existsSync(p),'HOLD for explicit approval of '+ref.file)
 const receipt=JSON.parse(fs.readFileSync(p,'utf8'))
 check(receipt.hash===ref.hash&&receipt.decision===ref.decision&&receipt.id===ref.id,'HOLD for approval of this revision')
 return ref
}
if(cmd==='status'){
 console.log(latest,dirs.map(d=>d.id+' '+d.name).join(' | '))
 console.log('Reference',digest('dist/lagoon/overhead.webp'))
} else if(cmd==='select'){
 check(dirs.some(d=>d.id===arg)&&reason?.trim(),'Provide a valid ID and the owner decision')
 add({state:'battle-only',id:arg,reason})
} else if(cmd==='mockup'){
 console.log(JSON.stringify(reference(arg)))
} else if(cmd==='approve-mockup'){
 const ref=reference(arg),note=process.argv[5]?.trim()
 check(reason===ref.hash&&note,'Requires the hash Daniel saw and his explicit approval')
 fs.mkdirSync(root,{recursive:true})
 const receipt={...ref,note,approvedAt:new Date().toISOString()}
 fs.appendFileSync(root+'mockup-history.jsonl',JSON.stringify(receipt)+'\n')
 fs.writeFileSync(root+arg+'.json',JSON.stringify(receipt,null,2))
 console.log('Recorded',ref)
} else if(cmd==='build-gate'){
 console.log('Verified',verify(arg))
} else if(cmd==='lock'){
 verify('battle')
 check(latest.state==='battle-only'&&reason?.trim(),'Select a direction and document explicit approval first')
 check(/^artifacts[\\/]studio[\\/]\d+-crew\.png$/.test(arg)&&fs.existsSync(arg),'Requires a battle capture from the current build')
 const png=fs.readFileSync(arg)
 check(png.toString('hex',0,8)==='89504e470d0a1a0a','Not a PNG')
 const hash=digest(arg),file=root+hash+'.png'
 if(!fs.existsSync(file))fs.copyFileSync(arg,file,fs.constants.COPYFILE_EXCL)
 add({state:'approved',id:latest.id,reason,file,hash})
} else if(cmd==='gate'){
 check(latest.state==='approved'&&fs.existsSync(latest.file)&&latest.hash===digest(latest.file),'HOLD until Daniel approves the rendered battle')
 console.log('Verified',latest.id,latest.file)
} else if(cmd==='audit'){
 const read=p=>fs.readFileSync('dist/'+p,'utf8')
 const css=[...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1])
 const sheets=css.map(file=>({file,overrides:(read(file).match(/!important/g)||[]).length}))
 const cards=['app.js','deck-catalog.js','painted-popup.js','regal-detail.js'].flatMap(file=>read(file).split('\n').flatMap((s,i)=>/function (battleFaceHTML|inspectorFace|workshopArt|realmCard|renderDecksCatalog|paintedPopup|renderRegalDetail)\(/.test(s)?[file+':'+(i+1)+' '+s.split('(')[0].trim()]:[]))
 const out={sheets,cards,total:sheets.reduce((s,x)=>s+x.overrides,0)}
 fs.mkdirSync('artifacts/studio',{recursive:true});fs.writeFileSync('artifacts/studio/audit.json',JSON.stringify(out,null,2));console.log(css.length,'sheets,',out.total,'overrides',cards)
} else throw Error('Unknown operation')
