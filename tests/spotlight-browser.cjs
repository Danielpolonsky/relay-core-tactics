// Exercise the current guided battles using actual controls at each viewport.
// The independent Easy AI, losses, replay and Undo are in training-independent.cjs.
// Resume across devices and interrupted inspections have their own regression tests.
const {spawnSync}=require('node:child_process')
const {join}=require('node:path')
const offline=process.argv.includes('--offline')
const cases=offline?[[1,320,568],[3,390,844]]:[[1,1365,950],[1,390,844],[2,360,640],[3,320,568]]
for(const args of cases){
 const child=spawnSync(process.execPath,[join(__dirname,'training-browser.cjs'),...args.map(String),...(offline?['--offline']:[])],{stdio:'inherit'})
 if(child.error)throw child.error
 if(child.status!==0)process.exit(1)
}
