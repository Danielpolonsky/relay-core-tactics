// Atlas rectangles are [left, top, width, height] in the original illustration.
const atlas={"north":[3,3,591,122],"south":[599,3,562,113],"energy":[1166,3,166,102],"eye":[1337,3,94,94],"pause":[1436,3,94,97],"gear":[3,129,99,99],"hand":[107,129,99,100],"move":[211,129,202,106],"jab":[418,129,182,100],"end":[605,129,257,105],"shard":[867,129,98,131],"gem":[970,129,102,137],"heart":[1077,129,82,36],"price":[1164,129,70,45],"mechanarch":[1239,129,275,52],"wintermere":[3,270,292,52],"art0":[300,270,139,218],"art1":[444,270,135,218],"art2":[584,270,135,218],"art3":[724,270,136,218],"art4":[865,270,138,218],"rim":[1008,270,154,237],"kingbriar":[1167,270,316,72],"matriarch":[3,511,316,58],"confirm":[324,511,192,48],"cancel":[521,511,165,51],"w0":[691,511,52,64],"w1":[748,511,31,64],"w2":[784,511,46,64],"w3":[835,511,44,64],"w4":[884,511,52,64],"w5":[941,511,45,64],"w6":[991,511,48,64],"w7":[1044,511,43,64],"w8":[1092,511,48,64],"w9":[1145,511,46,64],"w10":[1196,511,39,64],"b0":[1240,511,50,64],"b1":[1295,511,30,64],"b2":[1330,511,45,64],"b3":[1380,511,43,64],"b4":[1428,511,52,64],"b5":[1485,511,45,64],"b6":[3,579,46,64],"b7":[54,579,44,64],"b8":[103,579,47,64],"b9":[155,579,45,64],"b10":[205,579,39,64],"tile":[249,579,204,284],"coral":[458,579,204,284],"aqua":[667,579,204,284],"gold":[876,579,204,284],"piecewintermere":[1085,579,144,166],"pieceflurry":[1234,579,144,149],"piecesleet":[1383,579,148,132],"piecesentinel":[3,867,144,150],"piecepatch":[152,867,133,123],"piecemechanarch":[290,867,162,165],"W":1536,"H":1034};
// These two extracted plaques carry 5–8 pixels of the old pond between the
// crown and the rounded end. Follow the actual silhouette, not its atlas box.
// Working in native atlas coordinates preserves the textured gold bevel.
const plaqueContours={
 north:'M0 62C0 27 25 0 61 0C80 0 91 6 104 12Q113 16 135 16H535C565 16 588 34 589 62C589 90 570 109 540 110H129Q108 110 98 115Q84 122 58 122C24 122 0 97 0 65Z',
 south:'M0 56C0 24 21 0 57 0Q78 0 96 8Q107 12 119 12H506C537 12 560 30 560 58C560 86 539 104 511 105H117Q107 105 98 107Q82 113 56 113C25 113 0 92 0 57Z'
};
export function loadArt(defs){
 if(document.getElementById('carvings'))return;
 defs.insertAdjacentHTML('beforeend',`
 <linearGradient id="crystal-shine" x1="0" y1="0" x2=".35" y2="1">
 <stop stop-color="white" stop-opacity=".85"/><stop offset=".46" stop-color="white" stop-opacity=".15"/><stop offset=".66" stop-color="white" stop-opacity=".36"/><stop offset="1" stop-color="#05223e" stop-opacity=".36"/>
 </linearGradient>
 <linearGradient id="crystal-bevel" x2=".12" y2="1">
 <stop stop-color="#ffffff"/><stop offset=".5" stop-color="#fffde3" stop-opacity=".68"/><stop offset="1" stop-color="#1f1737" stop-opacity=".28"/>
 </linearGradient>`);
 defs.insertAdjacentHTML('beforeend',
  '<image id="carvings" width="'+atlas.W+'" height="'+atlas.H+'" href="lagoon/carving.webp"/>'+Object.keys(atlas).filter(k=>Array.isArray(atlas[k])).map(k=>'<clipPath id="cut-'+k+'">'+(plaqueContours[k]?'<path d="'+plaqueContours[k]+'"/>':'<rect width="'+atlas[k][2]+'" height="'+atlas[k][3]+'"/>')+'</clipPath>').join(''));
}
// Everything shares one texture, even when the controls are separate accessible buttons.
export function stamp(key,x,y,w,h,cls=''){
 const [l,t,a,b]=atlas[key];
 return `<g class="etch ${cls}" aria-hidden="true" pointer-events="none" transform="translate(${x} ${y}) scale(${w/a} ${h/b})"><g clip-path="url(#cut-${key})"><use x="${-l}" y="${-t}" href="#carvings"/></g></g>`;
}
function digits(value,cx,cy,height,ink='w'){
 const keys=String(value).split('').map(d=>ink+(d==='/'?10:d));
 const w=keys.map(k=>atlas[k][2]/64*height),gap=height*.035;
 let x=cx-(w.reduce((a,b)=>a+b,0)+(w.length-1)*gap)/2;
 return keys.map((key,i)=>{const s=stamp(key,x,cy-height/2,w[i],height);x+=w[i]+gap;return s}).join('');
}
export function tile(key,x,y,cls){
 // The painted face is 200 by 232, its centre (102,120). The side wall extends below.
 return stamp(key,x-38.93,y-45.3,77.86,107.21,cls);
}
export function figure(id,standard){
 const key='piece'+id,cut=atlas[key];
 if(!cut)return standard;
 const w={mechanarch:103,wintermere:94,patch:86,flurry:99,sleet:103,sentinel:95}[id];
 const h=w*cut[3]/cut[2];
 return stamp(key,-w/2+(id==='mechanarch'?5:0),15-h,w,h);
}
export function health(hp,shield,dots){
 const offset=shield?-6:0;
 return '<g pointer-events="none" class="toy-health" transform="translate('+offset+' 0)">'+stamp('heart',-26,-11,52,23)+digits(hp,9,0,17.5)+
 (shield?'<g transform="translate(30 -7)"><path d="M0 -11L10 -7Q11 7 0 12Q-11 7 -10 -7Z" fill="#2877ac" stroke="#c7fdff" stroke-width="2"/>'+digits(shield,0,0,12)+'</g>':'')+
 (dots?dots.map((on,i)=>on?'':'<circle cx="'+(i?10:-10)+'" cy="13" r="2.5" fill="#572d1d" stroke="#ffe5a0"/>').join(''):'')+'</g>';
}
function panel(w,h,body,cls=''){
 return `<svg class="enamel ${cls}" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="100%" height="100%">${body}</svg>`;
}
// Prewarm the shared sheet in parallel, without gating Home. The small vector plaque
// keeps both names and health readable if a player starts before the painting arrives.
if(typeof Image!=='undefined'){const ink=new Image();ink.onload=()=>{const ready=()=>document.documentElement.classList.add('relay-hud-ink-ready');if(ink.decode)ink.decode().then(ready,()=>{});else ready();};ink.src=new URL('./lagoon/carving.webp',import.meta.url).href;}
const generalLabel={mechanarch:'Mechanarch',kingbriar:'King Briar',matriarch:'Matriarch',wintermere:'Wintermere'};
const xmlValue=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[c]);
export function plaqueArt(id,hp,max,own,alias=''){
 const fit=alias.length>13?' textLength="286" lengthAdjust="spacingAndGlyphs"':'';
 const name=atlas[id],len=Math.min(292,49*name[2]/name[3]),height=len*name[3]/name[2];
 const basic='<g class="ve-basic-ink"><rect x="5" y="6" rx="46" width="570" height="103" fill="#eed294" stroke="#9f682f" stroke-width="7"/><circle cx="61" cy="55" r="43" fill="'+(own?'#288a81':'#b94e3b')+'" stroke="#f4ba64" stroke-width="5"/><path d="M37 46l13 7 11-18 11 18 13-7-7 28H44Z" fill="#ffe091" stroke="#9e6428" stroke-width="3"/><rect x="429" y="26" rx="27" width="117" height="56" fill="'+(own?'#377c70':'#ac533d')+'"/><text x="276" y="67" text-anchor="middle"'+fit+' style="font:900 '+Math.max(21,Math.min(38,445/(alias||generalLabel[id]).length))+'px Lagoon,Georgia,serif;fill:#4e321f;stroke:none">'+xmlValue(alias||generalLabel[id])+'</text><text x="487" y="65" text-anchor="middle" style="font:900 33px Lagoon,Georgia,serif;fill:#fff5d6;stroke:none">'+hp+'/'+max+'</text></g>';
 return basic+'<g class="ve-painted-ink">'+stamp(own?'south':'north',0,0,580,118)+(alias?'<text x="278" y="58" text-anchor="middle" dominant-baseline="middle"'+fit+' style="font-family:Lagoon,Georgia,serif!important;font-weight:900!important;font-size:'+Math.max(22,Math.min(44,470/Math.max(1,[...alias].length)))+'px!important;fill:#492816!important;stroke:none!important">'+xmlValue(alias)+'</text>':stamp(id,278-len/2,55-height/2,len,height))+
 digits(hp+'/'+max,own?499:500,55,31)+'</g>';
}
export function plaque(id,hp,max,own,alias=''){return panel(580,118,plaqueArt(id,hp,max,own,alias))}
export function energy(now,max){return panel(166,102,stamp('energy',0,0,166,102)+digits(now+'/'+max,108,46,34,'b'))}
export function control(key){
 const [,,w,h]=atlas[key];
 return panel(w,h,stamp(key,0,0,w,h));
}
export function artCard(d,cost){
 const index={cmd_guard:1,fac_rime_icebolt:2,cmd_repair:3,sig_patch_up:3,fac_reboot:4}[d.id];
 return panel(154,237,(index!=null?stamp('art'+index,7,7,140,219):'')+(d.id==='sig_patch_up'?stamp('piecepatch',80,151,69,64):'')+stamp('rim',0,0,154,237)+stamp('price',6,6,72,47)+digits(cost,52,28,26,'b'),'card-paint')
}





// The pedestal is the board hex itself. Only the polished stones project above it.
export function crystal(x,y,rose){
 // Compact toward the centre of the *top* face. Neither the cluster nor its
 // contact shadow runs into the next obstacle tile, even in adjacent rows.
 const [lit,body,side,line]=rose?
 ['#ffcec0','#eb8b91','#b56379','#8e5366']:
 ['#b1f0db','#69cbbb','#439795','#346e77'];
 function stone(dx,dy,angle,scale){
  return `<g transform="translate(${dx} ${dy}) rotate(${angle}) scale(${scale})">
   <path d="M-9 -18 Q-9 -21 -7 -23 L-1 -33 Q0 -35 2 -33 L9 -22 Q10 -20 10 -18 L9 -2 Q8 1 1 3 Q-6 2 -9 -1Z" fill="${body}" stroke="${line}" stroke-width="1.8" stroke-linejoin="round"/>
   <path d="M1 -32L8 -21 1 -15 -7 -21Z" fill="${lit}"/>
   <path d="M1 -15L9 -20 8 -2 1 2Z" fill="${side}"/>
   <path d="M-6 -19L-5 -5" stroke="${lit}" opacity=".57" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;
 }
 return `<g class="tile-crate" aria-hidden="true" pointer-events="none" transform="translate(${x} ${y})">
  <ellipse cy="12" rx="24" ry="8" fill="#364e42" opacity=".20"/>
  <ellipse cy="11" rx="17" ry="4.2" fill="#354d44" opacity=".22"/>
  ${stone(-10,9,-25,.69)}${stone(1,7,5,1.07)}${stone(10,12,29,.66)}${stone(-2,14,-14,.48)}
 </g>`;
}
// Rounded, hand-lettered Cycle wordmark. Accessible name remains on the button.
export function cycle(){
 return panel(174,88,`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#532a12">
 <path stroke-width="6.5" d="M36 37A14 14 0 1 0 36 48M37 26V37H26"/><path fill="#532a12" stroke="none" d="M39 38L37 25 24 38Z"/>
 <path stroke-width="8.6" d="M76 29C53 14 44 64 76 51M88 34Q88 61 105 48M106 34V52Q106 69 91 64M131 35C112 28 111 62 132 53M143 24V53M154 44L169 43C169 27 150 31 154 48Q156 59 169 53" transform="translate(6 0) scale(.902 1)"/>
 </g>`);
}

// Each general has a different ability. Keep the price visible even in the
// compact circular control, with the full rules on the selected order.
export function command(name,cost){
 const id={'Royal Infection':12,'Winter’s Grasp':25,'Breakthrough Order':11}[name];
 const emblem=id==null?'<image href="foliage/war.webp" x="8" y="6" width="82" height="82"/>':
 '<svg x="10" y="8" width="79" height="79" viewBox="'+(id%6*128)+' '+(Math.floor(id/6)*128)+' 128 128" overflow="hidden"><image href="foliage/tricks.webp" width="768" height="640"/></svg>';
 return panel(105,105,`<defs><radialGradient id="commandJade" cx=".38" cy=".22" r=".78"><stop stop-color="#6df1d6"/><stop offset=".54" stop-color="#10a796"/><stop offset="1" stop-color="#04525c"/></radialGradient></defs>
 <circle cx="50" cy="54" r="48" fill="#824412"/><circle cx="50" cy="49" r="47" fill="#ffc95c" stroke="#fff2b2" stroke-width="3"/>
 <circle cx="50" cy="49" r="41" fill="url(#commandJade)" stroke="#b56b1c" stroke-width="3"/>${emblem}
 <rect x="50" y="69" width="54" height="33" rx="14" fill="#fff1c1" stroke="#864912" stroke-width="3"/>
 <path d="M66 74 56 88H64L61 97 74 82H67L72 74Z" fill="#ef9816" stroke="#bd6900" stroke-width="1.5"/>${digits(cost,87,85,23,'b')}`,'command-seal')
}
