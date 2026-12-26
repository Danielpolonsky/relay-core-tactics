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
if(cmd==='status'){
 console.log(latest,dirs.map(d=>d.id+' '+d.name).join(' | '))
 console.log('Reference',digest('dist/lagoon/overhead.webp'))
} else if(cmd==='select'){
 check(dirs.some(d=>d.id===arg)&&reason?.trim(),'Provide a valid ID and the owner decision')
 add({state:'battle-only',id:arg,reason})
} else if(cmd==='lock'){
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
