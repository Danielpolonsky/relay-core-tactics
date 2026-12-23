from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path(__file__).resolve().parents[2];proof=root/'proof';url='http://127.0.0.1:4192/';records=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(390,844),(320,568),(1280,800)]:
  c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,service_workers='block',reduced_motion='reduce');q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.add_init_script("localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,sound:false,music:false}))");q.goto(url+'?board-test=1',wait_until='domcontentloaded');q.locator('#relay-boot').wait_for(state='detached',timeout=30000)
  for entity in ['N:matriarch','S:mechanarch','N:vesper','N:pip','N:rimeguard']:
   actor=q.locator(f'[id="unit-{entity}"]');actor.focus();actor.press('i');panel=q.locator('.regal-detail-popup');panel.wait_for();q.locator('.regal-detail-paint').evaluate('(im)=>im.decode()');q.evaluate('document.fonts.ready');name=entity.split(':')[1];prefix=f'{name}-{w}x{h}'
   assert panel.get_attribute('data-regal-art')==name
   s=panel.evaluate('''el=>Object.fromEntries(['.regal-detail-title','.regal-detail-rarity','.regal-detail-price','.regal-detail-rule','.regal-detail-close','.regal-detail-more summary','.regal-detail-paint'].map(s=>{const n=el.querySelector(s),r=n.getBoundingClientRect();return [s,{x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,scrollW:n.scrollWidth,clientW:n.clientWidth,scrollH:n.scrollHeight,clientH:n.clientHeight,text:n.innerText}]}))''')
   for k,r in s.items():
    assert r['x']>=-1 and r['y']>=-1 and r['right']<=w+1 and r['bottom']<=h+1,(prefix,k,r)
   for k in ['.regal-detail-title','.regal-detail-rarity','.regal-detail-price']:
    r=s[k];assert r['scrollH']<=r['clientH']+2 and r['scrollW']<=r['clientW']+2,(prefix,k,r)
   assert s['.regal-detail-close']['w']>=42 and s['.regal-detail-close']['h']>=42
   # Remove keyboard focus ring for visual receipt only; use actual button.
   pos=panel.bounding_box();q.mouse.click(pos['x']+pos['width']/2,pos['y']+pos['height']*.42);q.screenshot(path=str(proof/(prefix+'-closed.png')),animations='disabled');panel.locator('summary').click();assert panel.locator('details').get_attribute('open') is not None
   facts=panel.locator('.regal-detail-more-content');assert facts.is_visible();q.screenshot(path=str(proof/(prefix+'-expanded.png')),animations='disabled');codex=panel.locator('[data-field-codex]');codex.scroll_into_view_if_needed();codex.click();q.locator('.crew-inspection').wait_for();q.locator('#back-to-match').click();panel.wait_for();panel.locator('[data-close]').click();panel.wait_for(state='detached');records.append({'name':name,'viewport':[w,h],'rectangles':s,'closed_open_codex_back':True});print(prefix,'PASS',flush=True)
  assert not errors,errors;c.close()
 b.close()
(proof/'integration-samples.json').write_text(json.dumps(records,indent=2))
