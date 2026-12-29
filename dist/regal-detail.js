// Woven, card-specific scenic detail panels. Only native larger detail views;
// the game never replaces a mini card or derives rules from art metadata.
import {REGAL_DETAIL_ART} from './regal-detail-manifest.js';
import { collectionDetail, ferryCollection } from './ferry/collection.js'
export {REGAL_DETAIL_ART};
const clean=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BAKED={title:[24.4,9.3,75.6,14.75],rarity:[43.55,60.35,66.55,64.55],price:[44.18,67.45,66.18,71.65],rule:[10.7,75.15,89.3,82.45],facts:[20.5,84.5,79.5,93.1],close:[82,6.05,98.2,16.65]};
const DYNAMIC={title:[25,8.8,75,16.15],rarity:[34.5,60.45,66.6,64.75],price:[34.5,67.25,66.6,72.0],rule:[10.7,73.75,89.3,83.4],facts:[25.3,84.5,74.7,93.1],close:[82,6.05,98.2,16.65]};
export function regalDetailAsset(id){return Object.hasOwn(REGAL_DETAIL_ART,id)?REGAL_DETAIL_ART[id]:null;}
const photoCache=new Map();
// Warm *one* actual art identity on inspection intent; never fetch an entire
// faction on battle/home paint. Browser cache decodes it during the 500ms hold.
export function warmRegalDetail(id){if(ferryCollection())return;const art=regalDetailAsset(id);if(!art||typeof Image!=='function'||photoCache.has(art.paint))return;const im=new Image();im.decoding='async';photoCache.set(art.paint,im);im.src=art.paint;im.decode?.().catch(()=>{});if(photoCache.size>12)photoCache.delete(photoCache.keys().next().value);}
function slotStyle(name,box){const [l,t,r,b]=box.map(Number);if(![l,t,r,b].every(Number.isFinite)||l<0||t<0||r>100||b>100||r<=l||b<=t)throw Error('Invalid scenic slot '+name);return `--${name}-left:${l}%;--${name}-top:${t}%;--${name}-width:${(r-l).toFixed(4)}%;--${name}-height:${(b-t).toFixed(4)}%;`;}
const priceSymbol=hp=>hp?'<img class="regal-heart" src="regal-detail-assets/heart.webp" alt="" aria-hidden="true">':'<i class="gold-bolt" aria-hidden="true"></i>';
const raritySymbol=badge=>`<span class="regal-rarity-symbol" aria-hidden="true">${badge||''}</span>`;
export function renderRegalDetail({guided=false,id,title,rarity,rarityBadge,rule='',cost,printedCost,owner,target,notes='',extra='',actions='',priceLabel=null,factsLabel='Card facts',closeMode='battle',detailStats=[]}){
 if(ferryCollection()){
   const detail=collectionDetail({guided,id,title,rarity,rule,cost,printedCost,owner,target,notes,extra,actions,priceLabel,closeMode,detailStats})
   if(detail)return detail
 }
 const art=regalDetailAsset(id);if(!art||art.rarity!==rarity)return null;
 const price=priceLabel==null?Number(cost)+' Energy':String(priceLabel),isHealth=/\bHP$/.test(price),isBaked=art.priceIcon==='health';
 if(isBaked&&!isHealth)return null;
 const shortPrice=price.replace(/\s*\/\s*/g,'/').replace(/^(\d+) energy to deploy$/i,'$1 Energy'),shownPrice=clean(shortPrice),variation=priceLabel==null&&printedCost!=null&&printedCost!==cost;
 const factLabel=clean(factsLabel),name=clean(title),more=owner||target||notes||extra||actions||detailStats.length||variation||price!==shortPrice;
 const stats=Array.isArray(detailStats)&&detailStats.length?`<dl class="regal-detail-stat-grid">${detailStats.map(([label,value])=>`<div><dt>${clean(label)}</dt><dd>${clean(value)}</dd></div>`).join('')}</dl>`:'';
 const details=`${variation?`<p><strong>Printed cost:</strong> ${Number(printedCost)} energy</p>`:''}${price!==shortPrice&&!isHealth?`<p><strong>Deploy:</strong> ${clean(price)}</p>`:''}${target?`<p><strong>Target:</strong> ${clean(target)}</p>`:''}${owner?`<p><strong>Played by:</strong> ${clean(owner)}</p>`:''}${notes}${extra}`;
 let layout={...(isBaked?BAKED:DYNAMIC),...(art.layout||{})};
 const ruleLength=String(rule).replace(/<[^>]+>/g,'').length;
 const titleSize=art.name===title?art.titleFont||7.4:Math.min(6.1,72/Math.max(1,String(title).length)),ruleFocus=' tabindex="0" aria-label="Card rule"';
 // Matriarch keeps its approved single-line typography; long actual rules have
 // a little more parchment and remain keyboard-scrollable instead of clipping.
 if(isBaked&&ruleLength>63&&!art.layout?.rule)layout.rule=[10.7,73.8,89.3,83.5];
 const vars=Object.entries(layout).map(([k,b])=>slotStyle(k,b)).join('')+`--regal-ratio:${art.width}/${art.height};--regal-paper:url('${art.paper}');--regal-title-font:${titleSize}cqw;--regal-rarity-font:${art.rarityFont||4.05}cqw;--regal-facts-font:${art.factsFont||4.25}cqw;--regal-rule-font:${art.ruleFont||4.15}cqw;--regal-rule-ceiling:${(art.ruleLines||3)*(art.ruleFont||4.15)*1.12}cqw`;
 return `<article class="regal-detail-popup${ruleLength>63?' regal-long-rule':''}${ruleLength>130?' regal-very-long-rule':''}" data-card-inspected="${clean(id)}" data-regal-art="${clean(art.id)}" data-regal-icon-mode="${isBaked?'baked':'dynamic'}" aria-label="${name} card details" style="${vars}">
  <img class="regal-detail-paint" aria-hidden="true" alt="" src="${art.paint}" width="${art.width}" height="${art.height}" draggable="false" decoding="async">
  <h2 class="regal-detail-title"><span class="regal-copy">${name}</span></h2>
  <button class="regal-detail-close${closeMode==='builder'?' wb-sheet-close':''}" type="button" data-close ${closeMode==='deck'?'id="def-back"':''} aria-label="${closeMode==='deck'?'Back to Card Catalog':'Close card details'}"><span class="sr-only">Close</span></button>
  <div class="regal-detail-rarity" aria-label="${clean(rarity)} rarity">${isBaked?'':raritySymbol(rarityBadge)}<span class="regal-copy">${clean(rarity)}</span></div>
  <p class="regal-detail-price" aria-label="${clean(price)}">${isBaked?'':priceSymbol(isHealth)}<span class="regal-copy">${shownPrice}</span></p>
  <p class="regal-detail-rule"${ruleFocus}><span class="regal-copy">${rule}</span></p>
  ${more?`<details class="regal-detail-more"><summary><span>${factLabel}</span><span class="regal-chevron" aria-hidden="true"></span></summary><div class="regal-detail-expanded${actions?' has-actions':''}"><div class="regal-detail-more-content" role="region" aria-label="${factLabel}" tabindex="0"><header class="regal-facts-heading"><h3><span class="regal-facts-label">${factLabel}</span></h3><div class="regal-fact-seals"><b>${raritySymbol(rarityBadge)}<span>${clean(rarity)}</span></b><b aria-label="${clean(price)}">${priceSymbol(isHealth)}<span>${shownPrice}</span></b></div></header><div class="regal-facts-rule">${rule}</div>${stats}${details}</div>${actions?`<div class="regal-detail-fixed-actions" role="group" aria-label="Card detail actions">${actions}</div>`:''}</div></details>`:''}
 </article>`;
}
