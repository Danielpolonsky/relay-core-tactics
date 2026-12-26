const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process')
process.chdir(path.resolve(__dirname,'../..'))
const root=path.join(os.homedir(),'AppData','Local','ms-playwright')
if(!process.env.RELAY_BROWSER_EXE&&process.platform==='win32'&&fs.existsSync(root)){
 const pathToShell=fs.readdirSync(root).filter(x=>/^chromium_headless_shell-\d+$/.test(x)).sort().reverse().map(x=>path.join(root,x,'chrome-headless-shell-win64/chrome-headless-shell.exe')).find(x=>fs.existsSync(x))
 if(pathToShell)process.env.RELAY_BROWSER_EXE=pathToShell
}
for(const [name,...args] of [['control.mjs','status'],['control.mjs','audit'],['proof.cjs'],['capture.cjs']]){
 console.log('Checking',name,...args)
 const result=spawnSync(process.execPath,[path.join(__dirname,name),...args],{stdio:'inherit',windowsHide:true,timeout:150000})
 if(result.status!==0){console.error('Review required:',name,result.error?.message||'');process.exitCode=1}
}
