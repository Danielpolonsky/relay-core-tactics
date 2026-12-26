import {readFileSync,writeFileSync,existsSync,mkdirSync,copyFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const roles=JSON.parse(readFileSync('design/studio/roles.json','utf8'))
const rules="Use design/studio/STUDIO.md and the matching project skill. Local design branch only. No deployment, paid services, purchases, overages, or production changes. Preserve all six original characters and matching card art. Use the 51 engine hexes and a camera 50 degrees above the board. Show the allied backs at the bottom and enemy fronts above, facing each other."
const exec=(args,input)=>{const r=spawnSync('t3',args,{input,encoding:'utf8',shell:process.platform==='win32',windowsHide:true,timeout:45000});if(r.status!==0)throw Error(r.stderr||r.stdout||String(r.error));return r.stdout.trim()}
const registry='design/studio/threads.local.json'
const arg=process.argv[2]
if(arg==='briefs')roles.forEach(r=>console.log(r.title,'·',r.provider,'·',r.skill))
else if(arg==='workflow'){
 const base=process.env.T3CODE_WORKFLOWS||join(process.env.T3CODE_HOME||join(homedir(),'.t3'),'workflows')
 if(!exec(['workflow','start','--help']).includes('workflow start'))throw Error('This T3 version lacks native Workflows. Use the project review, audit and capture actions.')
 mkdirSync(base,{recursive:true})
 const target=join(base,'relay-battle.ts')
 const template=readFileSync('design/studio/relay-battle.ts','utf8').replace(/^const project=.*$/m,'const project='+JSON.stringify(process.cwd()))
 if(existsSync(target)&&readFileSync(target,'utf8')!==template)throw Error('Different workflow exists. Review it before replacing.')
 writeFileSync(target,template)
 console.log('Workflow definitions installed. Check T3 Labs for availability.')
}else if(arg==='threads'){
 const existing=JSON.parse(exec(['thread','list','--project','.','--json']))
 const threads=Array.isArray(existing)?existing:existing.threads
 if(!Array.isArray(threads))throw Error('Unexpected thread list')
 const saved=existsSync(registry)?JSON.parse(readFileSync(registry,'utf8')):{}
 for(const r of roles){
  const label=r.title.replace(/^\d+ /,'')
  if(saved[r.title]||threads.some(t=>[r.title,'Relay '+label+' Readiness',label+' role readiness'].includes(t.title)))continue
  const m=r.provider==='claude'?process.env.RELAY_CLAUDE_MODEL:process.env.RELAY_CODEX_MODEL
  const provider=r.provider==='claude'?(process.env.RELAY_CLAUDE_PROVIDER||'claude'):(process.env.RELAY_CODEX_PROVIDER||'codex')
  if(!m||!/^[-a-zA-Z0-9_.:]+$/.test(m)||!/^[-a-zA-Z0-9_.:]+$/.test(provider)){console.log('No verified provider for',r.title);continue}
  if(!/^[A-Za-z0-9 ]+$/.test(r.title))throw Error('Invalid title')
  const intro=rules+' You are '+r.title+'. '+r.brief+' On this setup turn only, verify that you can read the '+r.skill+' skill and report readiness in one sentence. Do not generate or change anything.'
  saved[r.title]=exec(['thread','start','--provider',provider,'--model',m,'--title','"'+r.title+'"','.','-'],intro)
  writeFileSync(registry,JSON.stringify(saved,null,2))
 }
 console.log('Thread launch receipts:',Object.keys(saved).length)
}else throw Error('Use briefs, threads, or workflow')
