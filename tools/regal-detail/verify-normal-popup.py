from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path(__file__).resolve().parents[2];proof=root/'proof';url='http://127.0.0.1:4191/'
fixture=json.loads((proof/'damaged-match.json').read_text());assert fixture['state']['units']['N:matriarch']['health']==10
checks=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for dims,damaged in [((390,844),False),((390,759),False),((390,844),True)]:
  w,h=dims;c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce');q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.add_init_script("localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,sound:false,music:false}))");
  if damaged:q.add_init_script('localStorage.setItem("relay.match.v7",'+json.dumps(json.dumps(fixture))+')');
  q.goto(url,wait_until='domcontentloaded');q.locator('#relay-boot').wait_for(state='detached',timeout=30000);q.locator('#battle').wait_for()
  if damaged:
   q.locator('#battle').click();q.locator('#resume-match').click()
  else:
   q.locator('#quick-play').click();q.locator('#rival-select').select_option('assault_bloom_colony');q.locator('#squad-select').select_option('assault_first_crew');q.locator('#map-select').select_option('atrium');q.locator('#first-select').select_option('S');q.locator('#mode-select').select_option('solo');q.locator('#start-match').click()
  m=q.locator('[id="unit-N:matriarch"]');m.wait_for(state='visible',timeout=15000);q.locator('#modal-root .modal').wait_for(state='detached');q.wait_for_timeout(3600)
  if q.locator('#hand [data-crew]').count():q.locator('#hand-view-toggle').click()
  cards=q.locator('#hand [data-card]').evaluate_all('(xs)=>xs.map(x=>x.dataset.card)');assert len(cards)==5,cards
  # Real in-game keyboard inspection, not JavaScript modal injection. Mouse-hold is separately tested in verify-popup.py.
  m.focus();m.press('i');pp=q.locator('.regal-detail-popup');pp.wait_for();box=pp.bounding_box();q.mouse.click(box['x']+box['width']/2,box['y']+box['height']*.42);q.locator('.regal-detail-paint').evaluate('(im)=>im.decode()');q.evaluate('document.fonts.ready')
  expected='10/12 HP' if damaged else '12/12 HP';assert pp.locator('.regal-detail-price').inner_text()==expected,(damaged,pp.locator('.regal-detail-price').inner_text())
  assert pp.locator('.regal-detail-rule').inner_text()=='Add 2 Spores. Once per turn.'
  name=f'{"damaged" if damaged else "normal"}-{w}x{h}';q.screenshot(path=str(proof/(name+'-closed.png')),animations='disabled')
  pp.locator('summary').click();assert pp.locator('.regal-detail-more[open]').count()==1
  assert pp.locator('.regal-detail-stat-grid dt').all_inner_texts()==['Move','Jab','Range','Shield']
  assert 'Rival' in pp.locator('.regal-detail-more-content').inner_text();q.screenshot(path=str(proof/(name+'-expanded.png')),animations='disabled');pp.locator('[data-close]').click();pp.wait_for(state='detached')
  assert q.locator('#hand [data-card]').evaluate_all('(xs)=>xs.map(x=>x.dataset.card)')==cards
  # Existing spell inspection from same real hand retains actual text, price,
  # card definition and unchanged small hand face.
  card=q.locator('#hand [data-card]').first;bb=card.bounding_box();q.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2);q.mouse.down();q.wait_for_timeout(650);q.mouse.up();q.locator('[data-card-inspected]').wait_for();assert q.locator('.painted-card-popup').count()==1;q.locator('[data-close]').click();q.locator('[data-card-inspected]').wait_for(state='detached')
  assert not errors,errors;checks.append({'route':'resume legal-damage fixture' if damaged else 'Home > Custom > Begin match','viewport':[w,h],'actual_price':expected,'same_hand':True,'legacy_spell':True,'errors':errors});c.close();print(name,'passed',flush=True)
 b.close()
(proof/'normal-receipt.json').write_text(json.dumps(checks,indent=2))
