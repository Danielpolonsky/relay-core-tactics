from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2];proof=root/'proof';url=os.environ.get('RELAY_TEST_URL','http://127.0.0.1:4193/');records=[];proof.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(390,844),(320,568)]:
  c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block',reduced_motion='reduce');q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.add_init_script("localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,sound:false,music:false}))");q.goto(url,wait_until='domcontentloaded');q.locator('#relay-boot').wait_for(state='detached',timeout=30000)
  q.locator('[data-home-tab="decks"]').click();q.locator('[data-catalog-tab="catalog"]').click()
  for id in ['cmd_dash','cmd_jam','sig_vesper_seed','fac_rime_shatter','build_tunnel_entrance','sig_patch_up']:
   card=q.locator(f'#relay-dc-cards [data-def-info="{id}"]');card.scroll_into_view_if_needed();card.click();pp=q.locator('.regal-detail-popup');pp.wait_for();pp.locator('img.regal-detail-paint').evaluate('(im)=>im.decode()');assert pp.get_attribute('data-regal-art')==id
   assert pp.locator('.regal-detail-price').inner_text().endswith('Energy');assert pp.locator('.regal-detail-rarity .regal-rarity-symbol svg').count()==1
   pp.locator('summary').click();assert pp.locator('details[open]').count()==1;assert pp.locator('.regal-detail-more-content').is_visible();q.screenshot(path=str(proof/f'catalog-{id}-{w}-open.png'),animations='disabled');pp.locator('summary').click();q.screenshot(path=str(proof/f'catalog-{id}-{w}-closed.png'),animations='disabled');pp.locator('#def-back').click();pp.wait_for(state='detached');q.locator('.relay-deck-catalog').wait_for();records.append(['catalog',id,w]);print('catalog',id,w,'PASS',flush=True)
  # Actual workshop from the catalog deck edit. Verify same add/remove controls.
  q.locator('[data-catalog-tab="my"]').click();print('edit btns',q.locator('[data-edit-deck],[data-sb-edit],[data-dc-edit],#new-deck').count(),flush=True)
  btn=q.locator('.dc-edit[data-sb-edit]').first;btn.click();q.locator('.deck-builder').wait_for()
  # Real current crew list. Select available scenic character's Details.
  peeks=q.locator('[data-peek]').evaluate_all('(xs)=>xs.map(x=>x.dataset.peek)');print('peeks',peeks,flush=True)
  # Available neutral ability toggles into actual shared library.
  q.locator('[data-tab="neutral"]').click();q.locator('.wb-lib [data-card-info="cmd_dash"]').scroll_into_view_if_needed();q.locator('.wb-lib [data-card-info="cmd_dash"]').click();pp=q.locator('.regal-detail-popup');pp.wait_for();assert pp.get_attribute('data-regal-art')=='cmd_dash';assert q.locator('[data-sheet-minus="cmd_dash"]').count()==1;assert q.locator('[data-sheet-plus="cmd_dash"]').count()==1
  q.screenshot(path=str(proof/f'workshop-dash-{w}.png'),animations='disabled');n=q.locator('.regal-builder-actions .pips').get_attribute('aria-label');assert n=='2 of 2 in deck',n;q.locator('[data-sheet-minus="cmd_dash"]').click();pp.wait_for();assert q.locator('.regal-builder-actions .pips').get_attribute('aria-label')=='1 of 2 in deck';q.locator('[data-sheet-plus="cmd_dash"]').click();pp.wait_for();assert q.locator('.regal-builder-actions .pips').get_attribute('aria-label')=='2 of 2 in deck';q.locator('.wb-sheet-close').click();pp.wait_for(state='detached');records.append(['workshop-spell-add-remove','cmd_dash',w]);
  # Actual General sheet and existing native Close focus restoration.
  q.locator('[data-general-info]').click();pp.wait_for();assert pp.get_attribute('data-regal-art')=='mechanarch';q.screenshot(path=str(proof/f'workshop-mechanarch-{w}.png'),animations='disabled');q.locator('.wb-sheet-close').click();pp.wait_for(state='detached');records.append(['workshop-general','mechanarch',w]);
  # Actual crew preview, use codex and verify exact existing remove/add actions.
  q.locator('[data-peek="patch"]').scroll_into_view_if_needed();q.locator('[data-peek="patch"]').click();pp.wait_for();assert pp.get_attribute('data-regal-art')=='patch';assert q.locator('#pick-detail').inner_text()=='Remove from team';q.screenshot(path=str(proof/f'workshop-patch-{w}.png'),animations='disabled');pp.locator('summary').click();print('accordion',pp.locator('details').get_attribute('open'),pp.locator('[data-roster-codex]').evaluate("x=>({rect:x.getBoundingClientRect().toJSON(),display:getComputedStyle(x).display,vis:getComputedStyle(x).visibility,html:x.parentElement.parentElement.outerHTML.slice(0,300)})"),flush=True);q.screenshot(path=str(proof/f'workshop-patch-{w}-open.png'),animations='disabled');assert pp.locator('details[open]').count()==1,'crew facts accordion did not open';pp.locator('[data-roster-codex]').click();q.locator('.crew-inspection').wait_for();q.locator('[data-close]').click();pp.wait_for();q.locator('#pick-detail').click();pp.wait_for(state='detached');q.locator('[data-peek="patch"]').click();pp.wait_for();assert q.locator('#pick-detail').inner_text()=='Add to team';q.locator('#pick-detail').click();pp.wait_for(state='detached');records.append(['workshop-crew-remove-add','patch',w]);
  assert not errors,errors;c.close()
 b.close()
(proof/'workshop-receipt.json').write_text(json.dumps(records,indent=2))
