// The same artwork at menu resolution is available in a single critical request.
// Never show Home or wait on a set of unrelated high-resolution images after a tap.
const packURL=new URL('./garden/menu-first-paint.bin',import.meta.url);
const small=new Map(),full=new Map(),base=new URL('./',import.meta.url);
const prop=src=>'--mp-'+src.split('/').pop().replace('.webp','');
const cssURL=u=>'url("'+u+'")';
const load=async(url)=>{
 const image=new Image();image.decoding='async';
 const loaded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject});
 image.src=url;await loaded;if(image.decode)await image.decode();
 return image;
};
// Keep first-player menu and chapter art decoded, not only requested.
// A tutorial can last long enough for unreferenced images to be discarded.
const firstPlayerPaints=['home-menu-assets/panel.webp','garden/page.webp','garden/folio.webp','garden/sign-brass.webp','garden/sign-lagoon.webp','first-chapter-assets/crest.webp','first-chapter-assets/back.webp','first-chapter-assets/campaign.webp','first-chapter-assets/signin.webp','first-chapter-assets/practice.webp','first-chapter-assets/campaign-plaque.webp','lagoon/sunpool-wide.webp'];
export const menuPaintsReady=(async()=>{
 // Harbor scenes use native vectors. Avoid decoding the retired menu atlas
 // and its high-resolution backup pages before the first action.
 if(globalThis.document?.body?.classList.contains('ferry-ui'))return true;
 const firstPlayerReady=Promise.race([Promise.all(firstPlayerPaints.map(sharper)),new Promise(resolve=>setTimeout(resolve,4500))]);
 try {
  const r=await fetch(packURL);if(!r.ok)throw Error(r.statusText);
  const bytes=await r.arrayBuffer(),n=new DataView(bytes).getUint32(0);
  const table=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n)));
  const rules=[];
  await Promise.all(Object.entries(table).map(async([src,[offset,length,exact]])=>{
   const url=URL.createObjectURL(new Blob([new Uint8Array(bytes,4+n+offset,length)],{type:src.endsWith('.svg')?'image/svg+xml':'image/webp'}));
   const image=await load(url);small.set(src,{url,image,exact:Boolean(exact)});
   if(!src.startsWith('foliage/')&&!src.startsWith('foliage-atmosphere/'))rules.push(prop(src)+':'+cssURL(url));
  }));
  const style=document.createElement('style');style.textContent=':root{'+rules.join(';')+'}';document.head.append(style);
  await firstPlayerReady;
  return true;
 }catch{
  // Old installed clients can have the original files in Cache Storage without
  // this pack. Recover from those assets without a reload or a per-tap timeout.
  await Promise.all(['garden/dock.webp','garden/factions.webp','garden/learn.webp','lagoon/home-wide.webp','deck-catalog-assets/decks-approved.webp','garden/foundry.webp','garden/deck-kit.webp'].map(sharper));
  await firstPlayerReady;
  return false;
 }
})();
export function sharper(src){
 const first=small.get(src);if(first?.exact)return Promise.resolve(first);
 let p=full.get(src);if(p)return p;
 const url=new URL(src,base).href;
 p=load(url).then(image=>{
  if(!src.startsWith('foliage/')&&!src.startsWith('foliage-atmosphere/'))document.documentElement.style.setProperty(prop(src),cssURL(url));
  const item={url,image,exact:true};small.set(src,item);return item;
 }).catch(()=>{full.delete(src);return null});full.set(src,p);return p;
}
export const menuPaintURL=src=>small.get(src)?.url||src;
export function paintLanding(placeholder,upgrade=true){
 if(!placeholder)return;
 const src='garden/'+placeholder.closest('[data-approved-secondary]').dataset.approvedSecondary+'.webp', attrs=[...placeholder.attributes].filter(a=>a.name!=='src').map(a=>[a.name,a.value]);
 let on=placeholder;const show=item=>{if(!item||on===item.image||!on.isConnected)return;
  for(const [name,value] of attrs)item.image.setAttribute(name,value);
  on.replaceWith(item.image);on=item.image;
 };
 show(small.get(src));if(upgrade)sharper(src).then(show);
}
