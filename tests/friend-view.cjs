const assert=require('node:assert/strict');

async function waitForUnitsSettled(page){
 await page.waitForFunction(()=>[...document.querySelectorAll('#tokens .unit')].every(el=>{
  const actual=new DOMMatrix(getComputedStyle(el).transform),target=new DOMMatrix(el.style.transform);
  return Math.abs(actual.e-target.e)<.05&&Math.abs(actual.f-target.f)<.05;
 }));
}

async function assertOwnArmyBelow(page,{initial=false}={}){
 // A faction chip exists only when it carries a live counter. Board orientation
 // must also work for robot/squirrel Assault teams with no resource meter.
 await page.waitForFunction(()=>!!document.querySelector('#board')?.dataset.cx);
 await waitForUnitsSettled(page);
 if(await page.locator('[data-plaque][aria-label^="Your"]').isVisible()&&await page.locator('[data-plaque][aria-label^="Rival"]').isVisible()){
  const {own,rival,ferry}=await page.evaluate(()=>{
   const box=label=>{const r=document.querySelector('[data-plaque][aria-label^="'+label+'"]').getBoundingClientRect();return {left:r.left,right:r.right,y:r.y,height:r.height};};
   return {own:box('Your'),rival:box('Rival'),ferry:document.body.classList.contains('ferry-ui')};
  });
  if(ferry)assert.ok(own.left>=rival.right,'Ferry shows your counter on the right and the rival on the left');
  else assert.ok(own.y>rival.y,'Your faction chip is at the bottom');
  assert.ok(await page.locator('[data-plaque][aria-label^="Your"]').evaluate(el=>el.classList.contains('bottom')));
 }
 if(initial){
  const ys=async label=>page.locator('#tokens .unit[aria-label^="'+label+'"]').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return r.y+r.height/2;}));
  const ownUnits=await ys('Your'),rivalUnits=await ys('Rival');
  if(ownUnits.length&&rivalUnits.length){assert.ok(Math.min(...ownUnits)>Math.max(...rivalUnits),'Your deployed army is below the rival army');}else{assert.equal(ownUnits.length,0,'Heist crew start in reserve');assert.equal(rivalUnits.length,0,'Heist rival crew start in reserve');assert.ok(await page.locator('.return-summary').isVisible(),'Crew reserves remain accessible');}
 }
 const upright=await page.locator('#tokens .unit').evaluateAll(els=>els.every(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return m.a===1&&m.b===0&&m.c===0&&m.d===1;}));
 assert.ok(upright,'Unit artwork and labels remain upright');
}

async function assertOppositeBoards(host,guest){
 await Promise.all([waitForUnitsSettled(host),waitForUnitsSettled(guest)]);
 const positions=page=>page.evaluate(()=>{
  const b=document.querySelector('#board').dataset;
  return {cx:Number(b.cx),cy:(Number(b.minY)+Number(b.maxY))/2,units:Object.fromEntries([...document.querySelectorAll('#tokens .unit')].map(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return [el.id,{x:m.e,y:m.f}];}))};
 });
 const [a,b]=await Promise.all([positions(host),positions(guest)]);
 assert.deepEqual(Object.keys(a.units).sort(),Object.keys(b.units).sort());
 for(const [id,p] of Object.entries(a.units)){
  assert.ok(Math.abs(p.x+b.units[id].x-2*a.cx)<.1,id+' has opposite horizontal board positions');
  assert.ok(Math.abs(p.y+b.units[id].y-2*a.cy)<.1,id+' has opposite vertical board positions');
 }
}

module.exports={assertOwnArmyBelow,assertOppositeBoards};
