"""Real Relay app routes, actual unit hold/I, not a static HTML reenactment."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, subprocess,sys
root=Path(__file__).resolve().parents[2];proof=root/'proof';proof.mkdir(exist_ok=True)
url='http://127.0.0.1:4189/'
legacy=subprocess.check_output(['git','show','aa83f4739835d1c5e4ef4dc4a0bc664eedf25f91:dist/painted-popup.js'],cwd=root,text=True)
receipt=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for dims in [(390,844),(390,759),(320,568),(1280,800)]:
  w,h=dims
  for before in ([True,False] if (w,h)==(390,844) else [False]):
   ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,device_scale_factor=1,service_workers='block',reduced_motion='reduce')
   if before:ctx.route('**/painted-popup.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=legacy))
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script("localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,sound:false,music:false}))")
   page.goto(url+'?board-test=1',wait_until='domcontentloaded');page.locator('#relay-boot').wait_for(state='detached',timeout=25000)
   m=page.locator('[id="unit-N:matriarch"]');m.wait_for(state='visible');m.focus();m.press('i');panel=page.locator('[data-card-inspected="matriarch"]');panel.wait_for();page.evaluate('document.fonts.ready');page.wait_for_timeout(100)
   if not before:page.locator('.regal-detail-paint').evaluate('(img)=>img.decode()')
   capture=f'{"legacy" if before else "regal"}-{w}x{h}'
   page.screenshot(path=str(proof/(capture+'-closed.png')),animations='disabled')
   if before:
    assert not errors,errors;ctx.close();continue
   assert panel.get_attribute('data-regal-art')=='matriarch'
   assert panel.locator('h2').inner_text()=='Matriarch'
   assert panel.locator('.regal-detail-rarity').inner_text()=='Legendary'
   assert panel.locator('.regal-detail-price').inner_text()=='12/12 HP'
   assert panel.locator('.regal-detail-rule').inner_text()=='Add 2 Spores. Once per turn.'
   rect=panel.evaluate('''el=>Object.fromEntries(['.regal-detail-title','.regal-detail-rarity','.regal-detail-price','.regal-detail-rule','.regal-detail-close','.regal-detail-more summary','.regal-detail-paint'].map(s=>{const n=el.querySelector(s),r=n.getBoundingClientRect();return [s,{x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,scrollW:n.scrollWidth,clientW:n.clientWidth,scrollH:n.scrollHeight,clientH:n.clientHeight}]}))''')
   for name,r in rect.items():
    assert -1<=r['x'] and -1<=r['y'] and r['right']<=w+1 and r['bottom']<=h+1,(capture,name,r)
   for name in ['.regal-detail-title','.regal-detail-rarity','.regal-detail-price','.regal-detail-rule']:
    r=rect[name];assert r['scrollH']<=r['clientH']+2 and r['scrollW']<=r['clientW']+2,(capture,name,r)
   assert rect['.regal-detail-close']['w']>=42 and rect['.regal-detail-close']['h']>=42
   assert rect['.regal-detail-more summary']['h']>=38
   summary=panel.locator('summary');summary.focus();summary.press('Enter');assert panel.locator('details').get_attribute('open') is not None
   facts=panel.locator('.regal-detail-more-content');assert facts.is_visible();assert 'Matriarch' in page.locator('h2').first.inner_text();assert 'Add 2 Spores' in facts.inner_text();assert 'Rival' in facts.inner_text();
   page.screenshot(path=str(proof/(capture+'-expanded.png')),animations='disabled')
   codex=panel.locator('[data-field-codex]');codex.scroll_into_view_if_needed();codex.click();page.locator('.crew-inspection').wait_for();assert page.locator('#back-to-match').inner_text()=='Back to Matriarch'
   page.locator('#back-to-match').click();panel.wait_for();assert panel.locator('details').get_attribute('open') is None
   panel.locator('[data-close]').click();panel.wait_for(state='detached');m.wait_for(state='visible')
   # Actual mouse press-and-hold path from the board, independent of keyboard.
   hit=m.locator('.unit-hit').bounding_box();page.mouse.move(hit['x']+hit['width']/2,hit['y']+hit['height']/2);page.mouse.down();page.wait_for_timeout(650);page.mouse.up();panel.wait_for();page.keyboard.press('Escape');panel.wait_for(state='detached')
   # Independently inspect a different General's existing detail, no mismatched art.
   other=page.locator('[id="unit-S:mechanarch"]');other.focus();other.press('i');old=page.locator('[data-card-inspected="mechanarch"]');old.wait_for();assert old.get_attribute('data-regal-art') is None;old.locator('[data-close]').click();old.wait_for(state='detached')
   assert not errors,(capture,errors);receipt.append({'viewport':[w,h],'closed+open+codex+close+longhold+fallback':'passed','rectangles':rect,'errors':errors});ctx.close();print(capture,'passed',flush=True)
 browser.close()
(proof/'popup-receipt.json').write_text(json.dumps(receipt,indent=2))
