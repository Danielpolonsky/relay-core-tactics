// Mobile-size Chromium, simulated keyboard. Uses isolated accounts and real
// game rules. This does not test a physical device or a screen reader.
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const {localServices,fresh,username,password,stages}=require('./ferry-journey.cjs')

async function keyboard(page,selector,activate=true){
 await page.locator(selector).first().waitFor()
 for(let i=0;i<80;i++){
  if(await page.evaluate(q=>document.activeElement.matches(q),selector)){
   if(activate)await page.keyboard.press('Enter')
   return
  }
  await page.keyboard.press('Tab')
 }
 throw Error('Could not tab to '+selector)
}

async function accessibility(page){
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Accessibility.enable')
 return async()=>{
  const {nodes}=await cdp.send('Accessibility.getFullAXTree')
  const tree=nodes.filter(n=>!n.ignored).map(n=>({
   role:n.role.value,name:n.name?.value||'',description:n.description?.value||''
  }))
  for(const n of tree)if(['dialog','button','textbox','radio','link','tab','heading'].includes(n.role)){
   assert.ok(n.name.trim(),'Unnamed '+n.role)
  }
  return tree
 }
}

async function main(){
 const services=await localServices(),browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const first=await fresh(browser,services)
  const intro=await accessibility(first)
  await first.locator('#first-tutorial-start').waitFor()
  assert.deepEqual((await intro()).find(n=>n.role==='dialog'),{
   role:'dialog',name:'Your first battle',description:'Learn to move, attack and win in four training battles.'
  })
  // The approved playbill copy has no glossary terms, only its two choices.
  assert.deepEqual((await intro()).filter(n=>n.role==='button').map(n=>n.name),['Start training','Skip training'])
  await keyboard(first,'#first-tutorial-start')
  await first.locator('#ferry-lesson[data-step="objective"]').waitFor()
  const lesson=await intro()
  assert.ok(lesson.some(n=>n.role==='StaticText'&&n.name.includes('The red general has 3 health. Reduce it to zero to win.')))
  for(const name of ['Next','Pause training'])assert.ok(lesson.some(n=>n.role==='button'&&n.name===name),name)
  await keyboard(first,'#lesson-next')
  await first.locator('#ferry-lesson[data-step="protect"]').waitFor()
  assert.ok((await intro()).some(n=>n.role==='StaticText'&&n.name.includes('Protect your general.')))
  await first.context().close()

  const p=await fresh(browser,services),tree=await accessibility(p)
  const key=(selector,activate)=>keyboard(p,selector,activate)
  await key('#first-tutorial-skip')
  await p.locator('#battle').waitFor()
  assert.ok((await tree()).some(n=>n.role==='dialog'&&n.name==='RELAY Core Tactics'))
  await key('#battle')
  await key('#play-create')
  await key('#acct-user',false)
  await p.keyboard.type(username)
  await key('#acct-pass',false)
  await p.keyboard.type(password)
  await tree()
  await key('#account-submit')
  await p.locator('[data-pick="0"]').waitFor()
  assert.ok((await tree()).some(n=>n.role==='heading'&&n.name==='Choose your faction'))
  await key('[data-pick="0"]')
  await key('[data-confirm]')
  await p.locator('[data-rival]').first().waitFor()
  await tree()
  const rival='[data-rival="'+stages[0]+'"]'
  if(!await p.locator(rival).isVisible())await key('[data-trail-faction="squirrels"]')
  await key(rival)
  await p.locator('#tokens .ff-token').first().waitFor()
  await p.locator('.deploy-card.ready').first().waitFor()
  const checkEnergy=async(round,energy,max)=>{
   const meter=(await tree()).filter(n=>n.role==='image'&&n.name.startsWith('Round '))
   assert.equal(meter.length,1)
   assert.ok(meter[0].name.startsWith('Round '+round+'. '+energy+' energy left of '+max))
   assert(!meter[0].description.includes('energy left'))
  }
  await checkEnergy(1,2,2)
  await key('[data-deploy-pick="S:patch"]')
  const tile=p.locator('#tiles .available:focus')
  await tile.waitFor()
  const coords=await tile.getAttribute('data-hex')
  assert.match(await tile.getAttribute('aria-label'),/legal target/)
  await p.keyboard.press('Enter')
  if(await p.locator('#confirm').isVisible())await key('#confirm')
  await p.locator('[id="unit-S:patch"] .ff-token').waitFor()
  const at=coords.replace(',',', ')
  const patch='Your Patch. 5 health, 0 shield'
  const names=await tree()
  assert.ok(names.some(n=>n.name.includes(at+'. '+patch)&&!n.name.includes('legal target')))
  assert.ok(names.some(n=>n.name===patch&&n.description.startsWith('Hex '+at+'.')))
  await checkEnergy(1,1,2)
  await key('#end-turn')
  await p.waitForFunction(()=>document.querySelector('#energy')?.getAttribute('aria-label')?.startsWith('Round 2. 3 energy left')&&
    !document.querySelector('#end-turn').disabled,null,{timeout:90000})
  await checkEnergy(2,3,3)
  assert.deepEqual(services.errors,[])
  console.log('PASS readable introduction, keyboard account and starter, first Campaign deployment, tile and unit descriptions, energy and next turn')
 }finally{await browser.close();services.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
