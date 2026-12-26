const {workflow,agent,ask,stop,title}=T3
const project="RELAY_PROJECT_PATH"
const rules="Only make mockups until Daniel explicitly approves the exact PNG for each screen. Require control.mjs build-gate for that screen before any game edits. Use design/studio/STUDIO.md and the matching project skill. Local design branch only. No deployment, paid services, purchases, overages, or production changes. Preserve all six original characters and matching card art. Use the 51 engine hexes and a camera 50 degrees above the board. Show the allied backs at the bottom and enemy fronts above, facing each other."
const roles=[{"title":"01 Creative Director","provider":"codex","skill":"relay-art-director","brief":"Compare the shortlisted concepts against the six actual characters. Collect decisions and separate selection from battle approval."},{"title":"02 UI Designer","provider":"claude","skill":"relay-screen","brief":"Plan the editable battle composition from the selected concept. Preserve the source roster and the playable space."},{"title":"03 Asset Studio","provider":"codex","skill":"relay-assets","brief":"Catalog and prepare consistent art from the real Relay reference sprites. Keep all original identities."},{"title":"04 Implementation","provider":"codex","skill":"relay-implement","brief":"Require explicit approval of the exact screen mockup and a passing build-gate before any game edits. Preserve the engine and input."},{"title":"05 Visual QA","provider":"claude","skill":"relay-visual-qa","brief":"Review screenshots and interactions independently. Record untested views and do not edit runtime files."},{"title":"06 Orchestrator","provider":"codex","skill":"relay-consistency","brief":"Track decisions and work order. Maintain the shared component inventory and enforce approval gates."}]
const run=(i,brief,options={})=>({project,title:roles[i].title,brief:rules+' Read the '+roles[i].skill+' instructions. '+brief,timeout:'30 minutes',...options})
workflow('relay-battle-review',{version:2,concurrency:1,payload:Schema.Struct({})},Effect.fn(function*(){
 yield* title('Relay • Battle art review')
 const audit=yield* agent('compare',run(0,'Compare the eight latest studio proofs to the supplied roster. Give a concise ranked shortlist with reasons. Read only.'))
 const pick=yield* ask('direction',{title:'Which study should guide the battle prototype?',data:{review:audit.value},choices:['01','02','03','04','05','06','07','08','Hold']})
 if(Option.isNone(pick)||pick.value.choice==='Hold')return yield* stop('Await owner choice')
 const id=pick.value.choice
 yield* agent('record',run(0,'Record the owner selection '+id+' using control.mjs select. No battle lock yet.'))
 yield* agent('layout',run(1,'Draft an editable battle composition based on '+id+'. Write only to design/studio/drafts.'))
 yield* agent('art',run(2,'Prepare assets for '+id+' using approved source art. Only write design/studio/drafts.'))
 const proof=yield* agent('mockup',run(1,'Present Daniel with the final proposed static battle mockup at design/studio/drafts/battle.png. Show the actual image. Run node design/studio/control.mjs mockup battle and return its hash and a link to the exact PNG. No game edits.',{returns:Schema.Struct({hash:Schema.String,link:Schema.String})}))
 if(!/^[a-f0-9]{64}$/.test(proof.value.hash)||!proof.value.link)return yield* stop('Missing review evidence')
 const approval=yield* ask('approve-mockup',{title:'Approve this exact battle mockup for implementation? Hold if you cannot see it or want revisions.',data:{study:id,image:proof.value.link,hash:proof.value.hash},choices:['Hold','Approve this mockup']})
 if(Option.isNone(approval)||approval.value.choice!=='Approve this mockup')return yield* stop('Await explicit mockup approval')
 const record=yield* agent('save-approval',run(0,'Daniel explicitly approved this exact battle PNG in the workflow. Run node design/studio/control.mjs approve-mockup battle '+proof.value.hash+' "Explicit T3 approval of this battle mockup" and then node design/studio/control.mjs build-gate battle. Return true only if both pass. No game edits.',{returns:Schema.Struct({verified:Schema.Boolean})}))
 if(!record.value.verified)return yield* stop('Approval verification failed')
 const code=yield* agent('battle',run(3,'Run node design/studio/control.mjs build-gate battle and stop on failure. Match the approved battle.png for '+id+' in a LOCAL playable battle preview. Run the real capture suite and show the result.'))
 for(let pass=0;pass<=3;pass++){
  const check=yield* agent('qa-'+pass,run(4,'Run visual QA on the actual battle against approved design/studio/drafts/battle.png for '+id+'. Missing or broken captures always fail. Report concrete defects.',{returns:Schema.Struct({passed:Schema.Boolean,notes:Schema.String})}))
  if(check.value.passed){
   const ok=yield* ask('accept',{title:'Approve the rendered Relay battle as the reference for other screens?',data:{review:check.value.notes},choices:['Approve','Hold']})
   if(Option.isNone(ok)||ok.value.choice!=='Approve')return yield* stop('Battle awaiting approval')
   yield* agent('lock',run(0,'Owner approved the tested rendered battle. Verify the latest 393-crew capture belongs to that build before locking it. If missing stop and explain.'))
   return yield* agent('inventory',run(5,'Verify the lock, inventory remaining screens and prepare the migration order. Do not publish or edit any game screens.'))
  }
  if(pass<3)yield* agent('fix-'+pass,{thread:code.thread,brief:rules+' Fix only these visual defects and repeat capture. '+check.value.notes})
 }
 return yield* stop('Three revisions reached. Return evidence for human review.')
}))
workflow('relay-screen-audit',{version:1,concurrency:1,payload:Schema.Struct({})},Effect.fn(function*(){
 yield* agent('inventory',run(5,'Run control.mjs audit and record actual CSS and renderer findings. No edits to game files.'))
 const qa=yield* agent('evidence',run(4,'Review current captures and list any unverified states separately. No edits.'))
 return qa.value
}))
