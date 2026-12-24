// Individual transparent letterforms extracted from the approved progression art.
// Every displayed value is composed from the actual live value; unknown characters
// remain ordinary accessible text, using the softer body type rather than a preset.
const BOXES = {"lv":[2,2,19,18],"1":[25,2,11,19],"2":[40,2,13,19],"stat2":[57,2,13,21],"stat3":[74,2,14,21],"3":[92,2,10,13],"4":[106,2,10,14],"5":[120,2,11,16],"8":[135,2,14,18],"count1":[153,2,9,13],"count4":[166,2,10,14],"count3":[180,2,10,13],"cards":[194,2,44,16],"all-factions":[242,2,89,15],"heal":[335,2,41,17],"copies":[380,2,59,19],"slash":[443,2,8,16],"6":[455,2,11,17]};
const esc=v=>String(v??'').replace(/[&<>"]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[k]));
const gap=(w=3,text=' ')=>'<span class="ref-ink-gap" style="--ref-w:'+w+'">'+text+'</span>';
const glyph=(key,text,height)=>{
 const b=BOXES[key];if(!b)return '<span class="ref-ink-fallback" style="--ref-h:'+height+'">'+esc(text)+'</span>';
 const [x,y,w,h]=b,ww=w*height/h;
 return '<span class="ref-ink-glyph" style="--ref-w:'+ww.toFixed(3)+';--ref-h:'+height+';--ref-bw:'+(512/w*100).toFixed(5)+'%;--ref-bh:'+(128/h*100).toFixed(5)+'%;--ref-x:'+(x/(512-w)*100).toFixed(5)+'%;--ref-y:'+(y/(128-h)*100).toFixed(5)+'%">'+esc(text)+'</span>';
};
const line=html=>'<span class="ref-ink-line">'+html+'</span>';
function digits(value,height,kind=''){
 return [...String(value)].map(c=>glyph(c==='/'?'slash':kind&&BOXES[kind+c]?kind+c:c,c,height)).join(gap(.6,''));
}
export const referenceCount=n=>line(digits(n,13,'count')+gap(5)+((n===1)?glyph('card','Card',13):glyph('cards','Cards',14)));
export const referenceFaction=name=>name==='All Factions'?line(glyph('all-factions',name,15)):esc(name);
export const referenceLevel=n=>line(glyph('lv','Lv',18)+gap(6)+digits(n,19));
export const referenceStat=n=>line(digits(n,21,'stat'));
export const referenceHeal=()=>line(glyph('heal','Heal',17));
export const referenceCopies=(n,cost)=>line(glyph('copies','Copies:',18)+gap(6)+digits(n,18)+digits('/',17)+digits(cost,18));
