from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,unicodedata,os
root=Path(__file__).resolve().parents[2];proof=root/'proof'/'catalog-all';proof.mkdir(parents=True,exist_ok=True);url=os.environ.get('RELAY_TEST_URL','http://127.0.0.1:4194/');records=[];issues=[];C=json.loads((root/'dist/content.json').read_text());manifest=json.loads((root/'tools/regal-detail/merged-art-manifest.json').read_text())['assets'];canon=lambda s:' '.join(unicodedata.normalize('NFKC',s).split())
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 c=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce');q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.set_default_timeout(10000);q.add_init_script("localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,sound:false,music:false}))");q.goto(url,wait_until='domcontentloaded');q.locator('#relay-boot').wait_for(state='detached',timeout=30000);q.locator('[data-home-tab="decks"]').click();q.locator('[data-catalog-tab="catalog"]').click();q.locator('#relay-dc-cards select').select_option('all')
 cards=[c for c in C['cards'] if not os.environ.get('RELAY_ONLY_IDS') or c['id'] in os.environ['RELAY_ONLY_IDS'].split(',')]
 for card in cards:
  id=card['id'];label=card['name'];pp=None
  try:
   tile=q.locator(f'#relay-dc-cards [data-def-info="{id}"]');tile.scroll_into_view_if_needed();tile.click();pp=q.locator('.regal-detail-popup');pp.wait_for();pp.locator('img.regal-detail-paint').evaluate('(im)=>im.decode()');q.evaluate('document.fonts.ready');assert pp.get_attribute('data-regal-art')==id
   name=pp.locator('h2').inner_text();rarity=pp.locator('.regal-detail-rarity').inner_text();price=pp.locator('.regal-detail-price').inner_text();rule=pp.locator('.regal-detail-rule').inner_text();assert canon(name)==canon(label),(name,label);assert canon(rarity)==manifest[id]['rarity'],(rarity,manifest[id]['rarity']);assert canon(price)==f"{card['energy']} Energy",price;assert canon(rule)==canon(card.get('assaultText') or card['text']),(rule,card['text']);assert pp.locator('.regal-detail-price .gold-bolt').count()==1
   rects=pp.evaluate('''el=>Object.fromEntries(['.regal-detail-title','.regal-detail-rarity','.regal-detail-price','.regal-detail-rule','.regal-detail-close','.regal-detail-more summary'].map(s=>{const n=el.querySelector(s),r=n.getBoundingClientRect();return [s,{x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,scrollW:n.scrollWidth,clientW:n.clientWidth,scrollH:n.scrollHeight,clientH:n.clientHeight}]}))''');
   for k,r in rects.items():
    assert r['x']>=-1 and r['y']>=-1 and r['right']<=391 and r['bottom']<=845,(k,r)
    if k in ['.regal-detail-title','.regal-detail-rarity','.regal-detail-price']:assert r['scrollW']<=r['clientW']+2 and r['scrollH']<=r['clientH']+2,(k,r)
   assert rects['.regal-detail-close']['w']>=42 and rects['.regal-detail-close']['h']>=42
   # Key facts remain reachable even when a lengthy rule needs scrolling.
   if rects['.regal-detail-rule']['scrollH']>rects['.regal-detail-rule']['clientH']+2:assert pp.locator('.regal-detail-rule').get_attribute('tabindex')=='0',('rule scroll not keyboard-focusable',rects['.regal-detail-rule'])
   pp.locator('summary').click();assert pp.locator('details[open]').count()==1;assert canon(pp.locator('.regal-facts-rule').inner_text())==canon(rule);assert pp.locator('.regal-detail-more-content').is_visible();pp.locator('summary').click();
   # One genuine actual game screenshot crop for each distinct catalog card.
   pp.screenshot(path=str(proof/(id+'.png')),animations='disabled');records.append({'id':id,'actualTitle':name,'actualRarity':rarity,'actualEnergy':price,'ruleScroll':rects['.regal-detail-rule']['scrollH']>rects['.regal-detail-rule']['clientH']+2,'geometry':rects,'nativeFacts':True});pp.locator('#def-back').click();q.locator('#relay-dc-cards').wait_for(state='visible');
  except Exception as e:
   issues.append({'id':id,'error':str(e)});print('FAIL',id,str(e)[:260],flush=True);q.screenshot(path=str(proof/(id+'-failure.png')),animations='disabled')
   if q.locator('#def-back').count():q.locator('#def-back').first.click();q.locator('#relay-dc-cards').wait_for(state='visible')
   else:break
  if len(records)%10==0:print('actual catalog passed',len(records),'of',len(cards),'issues',len(issues),flush=True)
 c.close();browser.close()
(proof/'receipt.json').write_text(json.dumps({'passed':len(records),'expected':len(cards),'issues':issues,'pageErrors':errors,'records':records},indent=2));print('FINAL',len(records),len(issues),len(errors));assert len(records)==len(cards) and not issues and not errors
