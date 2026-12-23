import {renderRegalDetail} from './regal-detail.js';
// The chrome is sampled from the owner-approved illustrated Dash inspector; the card and facts are real UI.
const clean=value=>String(value??'').replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
export function paintedPopup(props){
 const scenic=renderRegalDetail(props);if(scenic)return scenic;
 const {id,title,frame,rarity,rarityBadge,rule,cost,printedCost,owner,target,notes='',extra='',actions='',priceLabel=null,factsLabel='Card facts',closeMode='battle'}=props;
 const dash=id==='cmd_dash',shortTitle=clean(title),seal=rarityBadge||clean(rarity);
 return `<article class="painted-card-popup" aria-label="${shortTitle} card details" data-card-inspected="${clean(id)}">
  <svg class="painted-card-chrome" viewBox="90 356 674 979" aria-hidden="true" focusable="false">
   <defs><clipPath id="relay-popup-skin-mask"><path d="M91 583 Q95 505 145 461 Q169 450 186 438 Q180 425 173 409 Q198 400 218 410 Q241 382 286 388 Q325 388 352 398 Q371 369 425 356 Q454 370 474 391 Q504 380 542 393 Q586 391 620 421 L657 441 Q672 405 715 420 Q760 428 764 473 Q762 506 742 518 Q761 546 756 593 L754 1200 Q753 1304 642 1326 L477 1326 Q437 1341 406 1329 L219 1327 Q101 1316 96 1213 Z"/></clipPath>
     <image id="relay-inspector-approved-art" href="painted-popup-assets/approved-popup.webp" x="0" y="0" width="853" height="1844"/>
   </defs>
   <g clip-path="url(#relay-popup-skin-mask)">
    <use href="#relay-inspector-approved-art"/>
    <svg x="232" y="550" width="391" height="525" viewBox="163 537 54 524" preserveAspectRatio="none"><use href="#relay-inspector-approved-art"/></svg>
    <svg x="151" y="1073" width="542" height="174" viewBox="166 1075 32 174" preserveAspectRatio="none"><use href="#relay-inspector-approved-art"/></svg>
    ${dash?'':'<svg x="282" y="446" width="289" height="65" viewBox="286 448 36 62" preserveAspectRatio="none"><use href="#relay-inspector-approved-art"/></svg>'}
   </g>
  </svg>
  <h2 class="${dash?'sr-only':'painted-card-title'}">${shortTitle}</h2>
  <button class="painted-card-close" type="button" data-close ${closeMode==='deck'?'id="def-back"':''} aria-label="${closeMode==='deck'?'Back to Card Catalog':'Close card details'}"><span class="sr-only">Close</span></button>
  <div class="painted-card-face-area">${frame}</div>
  <div class="painted-card-facts"><div class="painted-card-rarity-token" aria-label="${clean(rarity)} rarity">${seal}</div>
   <p class="painted-card-rule">${rule}</p>
   <p class="painted-card-cost-line"><strong>${priceLabel==null?Number(cost)+' Energy':clean(priceLabel)}</strong>${priceLabel!=null||printedCost===cost?'':` <small>(printed ${Number(printedCost)})</small>`}</p>
   ${owner||target||notes||extra||actions?`<details class="painted-card-more"><summary>${clean(factsLabel)}</summary><div class="painted-card-more-content">${target?`<p><strong>Target:</strong> ${clean(target)}</p>`:''}${owner?`<p><strong>Played by:</strong> ${clean(owner)}</p>`:''}${notes}${extra}${actions}</div></details>`:''}
  </div>
 </article>`;
}
